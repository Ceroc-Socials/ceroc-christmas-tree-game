import { validateRoster } from '../game/matchLogic';
import { RosterConfig, TeacherEntry, TreeEntry } from '../game/types';
import {
  sanitizePlainText,
  toPublishedAssetPath,
  validateCustomImageUrl,
} from './assetPaths';

export const GITHUB_REPO_OWNER = 'glowsocial-uk';
export const GITHUB_REPO_NAME = 'ceroc-christmas-tree-game';
export const GITHUB_BRANCH = 'main';
export const GITHUB_API_BASE = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const PUBLISHED_DATA_PATH = 'src/data/publishedGameData.json';
export const GITHUB_ACTIONS_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/actions`;

const DATA_URL_EXTRACT_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i;

export interface PendingUploadBlob {
  repoPath: string;
  publishedPath: string;
  base64Content: string;
}

export interface PublishPayloadPlan {
  uploads: PendingUploadBlob[];
  publishedDataJson: string;
  publishedRoster: RosterConfig;
}

export interface PublishResult {
  commitSha: string;
  commitUrl: string;
  uploadedFilesCount: number;
  pairCount: number;
}

function slugifySegment(raw: string, fallback: string): string {
  const cleaned = sanitizePlainText(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  return cleaned || fallback;
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function extFromMimeSubtype(subtype: string): string {
  const lower = subtype.toLowerCase();
  if (lower === 'jpeg' || lower === 'jpg') return 'jpg';
  if (lower === 'png') return 'png';
  if (lower === 'webp') return 'webp';
  if (lower === 'gif') return 'gif';
  return 'jpg';
}

export function validateRosterForPublish(
  roster: RosterConfig,
): { valid: boolean; error?: string } {
  const baseCheck = validateRoster(roster.teachers, roster.trees);
  if (!baseCheck.valid) {
    return { valid: false, error: baseCheck.errors[0] };
  }

  const treeById = new Map(roster.trees.map((tr) => [tr.id, tr]));

  for (let i = 0; i < roster.teachers.length; i++) {
    const teacher = roster.teachers[i];
    const cleanName = sanitizePlainText(teacher.name);
    if (!cleanName) {
      return {
        valid: false,
        error: `Pair #${i + 1}: enter a teacher name before publishing.`,
      };
    }

    const teacherUrlCheck = validateCustomImageUrl(teacher.photoUrl);
    if (!teacherUrlCheck.valid || !teacherUrlCheck.sanitized) {
      return {
        valid: false,
        error: `${cleanName}: upload a teacher photo or paste an https:// image URL before publishing.`,
      };
    }

    const pairedTree = treeById.get(teacher.assignedTreeId);
    if (!pairedTree) {
      return {
        valid: false,
        error: `${cleanName}: assign a Christmas tree before publishing.`,
      };
    }

    const cleanLabel = sanitizePlainText(pairedTree.label);
    if (!cleanLabel) {
      return {
        valid: false,
        error: `Pair #${i + 1}: enter a Christmas tree label before publishing.`,
      };
    }

    const treeUrlCheck = validateCustomImageUrl(pairedTree.photoUrl);
    if (!treeUrlCheck.valid || !treeUrlCheck.sanitized) {
      return {
        valid: false,
        error: `${cleanName} (${cleanLabel}): upload a tree photo or paste an https:// image URL before publishing.`,
      };
    }
  }

  return { valid: true };
}

export function preparePublishPayload(
  roster: RosterConfig,
  bundledImagesByFilename?: Record<string, string>,
): PublishPayloadPlan {
  const uploadsByContentHash = new Map<string, PendingUploadBlob>();
  const uploads: PendingUploadBlob[] = [];

  const resolveForPublish = (
    rawUrl: string,
    prefix: string,
    nameHint: string,
  ): string => {
    const trimmed = rawUrl.trim();
    const dataMatch = DATA_URL_EXTRACT_RE.exec(trimmed);
    if (dataMatch) {
      const subtype = dataMatch[1];
      const base64Content = dataMatch[2];
      const hash = fnv1aHex(base64Content);
      const existing = uploadsByContentHash.get(hash);
      if (existing) {
        return existing.publishedPath;
      }
      const ext = extFromMimeSubtype(subtype);
      const slug = slugifySegment(nameHint, prefix);
      const filename = `${prefix}-${slug}-${hash}.${ext}`;
      const publishedPath = `uploads/${filename}`;
      const repoPath = `public/${publishedPath}`;
      const blobEntry: PendingUploadBlob = {
        repoPath,
        publishedPath,
        base64Content,
      };
      uploadsByContentHash.set(hash, blobEntry);
      uploads.push(blobEntry);
      return publishedPath;
    }

    return toPublishedAssetPath(trimmed, bundledImagesByFilename);
  };

  const publishedTrees: TreeEntry[] = roster.trees.map((tr, idx) => ({
    id: tr.id,
    label: sanitizePlainText(tr.label) || `Tree ${idx + 1}`,
    photoUrl: resolveForPublish(tr.photoUrl, 'tree', tr.label || `tree-${idx + 1}`),
  }));

  const publishedTeachers: TeacherEntry[] = roster.teachers.map((t, idx) => ({
    id: t.id,
    name: sanitizePlainText(t.name) || `Teacher ${idx + 1}`,
    photoUrl: resolveForPublish(t.photoUrl, 'teacher', t.name || `teacher-${idx + 1}`),
    assignedTreeId: t.assignedTreeId,
    ...(sanitizePlainText(t.funFact || '')
      ? { funFact: sanitizePlainText(t.funFact || '') }
      : {}),
  }));

  const badgePath =
    resolveForPublish(roster.badgeLogoUrl || 'ceroc-logo.png', 'logo', 'ceroc-logo') ||
    'ceroc-logo.png';

  const seasonTitle =
    sanitizePlainText(roster.seasonTitle || '') || 'Ceroc Christmas Party Game';

  const publishedRoster: RosterConfig = {
    teachers: publishedTeachers,
    trees: publishedTrees,
    badgeLogoUrl: badgePath,
    seasonTitle,
  };

  const publishedDataJson = `${JSON.stringify(
    {
      version: 1,
      seasonTitle,
      badgeLogoUrl: badgePath,
      trees: publishedTrees,
      teachers: publishedTeachers,
    },
    null,
    2,
  )}\n`;

  return {
    uploads,
    publishedDataJson,
    publishedRoster,
  };
}

function mapGitHubErrorMessage(status: number, fallbackMessage?: string): string {
  if (status === 401) {
    return 'GitHub token was rejected or expired. Check your Fine-Grained Personal Access Token and try again.';
  }
  if (status === 403 || status === 404) {
    return 'GitHub denied access to glowsocial-uk/ceroc-christmas-tree-game. Make sure the token has Contents: Read and write permission on this repository.';
  }
  if (status === 409 || status === 422) {
    return 'GitHub branch main was updated while publishing. Please wait a moment and click Publish Live to Site again.';
  }
  return fallbackMessage || `GitHub API error (HTTP ${status}).`;
}

async function githubRequest<T>(
  fetchFn: typeof fetch,
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetchFn(`${GITHUB_API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  if (!response.ok) {
    let apiDetail = '';
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody?.message) {
        apiDetail = errBody.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(mapGitHubErrorMessage(response.status, apiDetail));
  }

  return (await response.json()) as T;
}

export async function publishRosterToGitHub(params: {
  roster: RosterConfig;
  token: string;
  bundledImagesByFilename?: Record<string, string>;
  onProgress?: (stepMessage: string) => void;
  fetchFn?: typeof fetch;
}): Promise<PublishResult> {
  const {
    roster,
    token,
    bundledImagesByFilename,
    onProgress,
    fetchFn = fetch,
  } = params;

  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error('Enter your GitHub Fine-Grained Personal Access Token first.');
  }

  onProgress?.('Validating all teacher and tree pairs…');
  const check = validateRosterForPublish(roster);
  if (!check.valid) {
    throw new Error(check.error || 'Please complete all teacher and tree fields before publishing.');
  }

  const plan = preparePublishPayload(roster, bundledImagesByFilename);

  onProgress?.('Connecting to GitHub repository (main)…');
  const refData = await githubRequest<{ object: { sha: string } }>(
    fetchFn,
    `/git/ref/heads/${GITHUB_BRANCH}`,
    cleanToken,
  );
  const headCommitSha = refData.object.sha;

  const commitData = await githubRequest<{ tree: { sha: string } }>(
    fetchFn,
    `/git/commits/${headCommitSha}`,
    cleanToken,
  );
  const baseTreeSha = commitData.tree.sha;

  const treeEntries: Array<{
    path: string;
    mode: '100644';
    type: 'blob';
    sha: string;
  }> = [];

  if (plan.uploads.length > 0) {
    for (let i = 0; i < plan.uploads.length; i++) {
      const upload = plan.uploads[i];
      onProgress?.(
        `Uploading compressed image ${i + 1} of ${plan.uploads.length}…`,
      );
      const blob = await githubRequest<{ sha: string }>(
        fetchFn,
        '/git/blobs',
        cleanToken,
        {
          method: 'POST',
          body: JSON.stringify({
            content: upload.base64Content,
            encoding: 'base64',
          }),
        },
      );
      treeEntries.push({
        path: upload.repoPath,
        mode: '100644',
        type: 'blob',
        sha: blob.sha,
      });
    }
  }

  onProgress?.('Saving publishedGameData.json…');
  const jsonBlob = await githubRequest<{ sha: string }>(
    fetchFn,
    '/git/blobs',
    cleanToken,
    {
      method: 'POST',
      body: JSON.stringify({
        content: plan.publishedDataJson,
        encoding: 'utf-8',
      }),
    },
  );
  treeEntries.push({
    path: PUBLISHED_DATA_PATH,
    mode: '100644',
    type: 'blob',
    sha: jsonBlob.sha,
  });

  onProgress?.('Creating single atomic commit on main…');
  const newTree = await githubRequest<{ sha: string }>(
    fetchFn,
    '/git/trees',
    cleanToken,
    {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    },
  );

  const newCommit = await githubRequest<{ sha: string; html_url?: string }>(
    fetchFn,
    '/git/commits',
    cleanToken,
    {
      method: 'POST',
      body: JSON.stringify({
        message: `Publish live Ceroc lineup (${roster.teachers.length} pairs)`,
        tree: newTree.sha,
        parents: [headCommitSha],
      }),
    },
  );

  await githubRequest<{ object: { sha: string } }>(
    fetchFn,
    `/git/refs/heads/${GITHUB_BRANCH}`,
    cleanToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        sha: newCommit.sha,
      }),
    },
  );

  return {
    commitSha: newCommit.sha,
    commitUrl:
      newCommit.html_url ||
      `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/commit/${newCommit.sha}`,
    uploadedFilesCount: plan.uploads.length,
    pairCount: roster.teachers.length,
  };
}
