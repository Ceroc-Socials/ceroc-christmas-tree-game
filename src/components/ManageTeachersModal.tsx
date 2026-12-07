import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  assignTreeWithSwap,
  parseRosterImport,
  serializeRosterExport,
  validateRoster,
} from '../game/matchLogic';
import {
  BUNDLED_IMAGES_BY_FILENAME,
  createDefaultRoster,
  DEFAULT_BADGE_LOGO_URL,
} from '../game/sampleRoster';
import { RosterConfig, TeacherEntry, TreeEntry } from '../game/types';
import {
  normalizeAssetPath,
  sanitizePlainText,
  validateCustomImageUrl,
} from '../utils/assetPaths';
import {
  GITHUB_ACTIONS_URL,
  publishRosterToGitHub,
  type PublishResult,
} from '../utils/githubPublish';
import {
  DEFAULT_JPEG_QUALITY,
  DEFAULT_MAX_IMAGE_DIMENSION,
  estimateDataUrlBytes,
  readImageFileAsDataUrl,
} from '../utils/imageUpload';
import { generateOgBannerDataUrl } from '../utils/ogBannerGenerator';
import { ResilientImage } from './ResilientImage';

interface ManageTeachersModalProps {
  isOpen: boolean;
  roster: RosterConfig;
  onClose: () => void;
  onSave: (nextRoster: RosterConfig) => void;
  onLockHost: () => void;
}

type ModalTab = 'teachers' | 'trees';

const ACCEPTED_PHOTO_TYPES =
  '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

function formatImageSizeLabel(url: string): string | null {
  if (!url.startsWith('data:image/')) return null;
  const bytes = estimateDataUrlBytes(url);
  if (bytes <= 0) return 'Uploaded photo ready';
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `Compressed photo ready (${kb} KB)`;
}

export function ManageTeachersModal({
  isOpen,
  roster,
  onClose,
  onSave,
  onLockHost,
}: ManageTeachersModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('teachers');
  const [teachers, setTeachers] = useState<TeacherEntry[]>([]);
  const [trees, setTrees] = useState<TreeEntry[]>([]);
  const [badgeLogoUrl, setBadgeLogoUrl] = useState(DEFAULT_BADGE_LOGO_URL);
  const [seasonTitle, setSeasonTitle] = useState('Ceroc Christmas Party Game');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Ephemeral GitHub Fine-Grained PAT held strictly in component memory (never stored or logged)
  const [githubToken, setGithubToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setTeachers(roster.teachers.map((t) => ({ ...t })));
      setTrees(roster.trees.map((tr) => ({ ...tr })));
      setBadgeLogoUrl(roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL);
      setSeasonTitle(roster.seasonTitle || 'Ceroc Christmas Party Game');
      setErrorMsg(null);
      setStatusMsg(null);
      setActiveTab('teachers');
      setPublishProgress(null);
      setPublishResult(null);
    } else if (!isOpen && wasOpenRef.current) {
      // Wipe token from temporary memory whenever modal closes
      setGithubToken('');
      setShowToken(false);
      setIsPublishing(false);
      setPublishProgress(null);
      setPublishResult(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, roster]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPublishing) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isPublishing, onClose]);

  if (!isOpen) return null;

  const handleTeacherField = (
    teacherId: string,
    field: 'name' | 'photoUrl' | 'funFact',
    value: string,
  ) => {
    setTeachers((prev) =>
      prev.map((t) => (t.id === teacherId ? { ...t, [field]: value } : t)),
    );
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleAssignTree = (teacherId: string, newTreeId: string) => {
    setTeachers((prev) => assignTreeWithSwap(prev, teacherId, newTreeId));
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleTeacherPhotoUpload = async (
    teacherId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, {
        maxDimension: DEFAULT_MAX_IMAGE_DIMENSION,
        quality: DEFAULT_JPEG_QUALITY,
      });
      handleTeacherField(teacherId, 'photoUrl', dataUrl);
      const kb = Math.max(1, Math.round(estimateDataUrlBytes(dataUrl) / 1024));
      setStatusMsg(`Teacher portrait resized & compressed (${kb} KB).`);
    } catch {
      setErrorMsg('Could not process that teacher photo. Try a .jpg, .png, or .webp image.');
    }
  };

  const handleTreeField = (
    treeId: string,
    field: 'label' | 'photoUrl',
    value: string,
  ) => {
    setTrees((prev) =>
      prev.map((tr) => (tr.id === treeId ? { ...tr, [field]: value } : tr)),
    );
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleTreePhotoUpload = async (
    treeId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, {
        maxDimension: DEFAULT_MAX_IMAGE_DIMENSION,
        quality: DEFAULT_JPEG_QUALITY,
      });
      handleTreeField(treeId, 'photoUrl', dataUrl);
      const kb = Math.max(1, Math.round(estimateDataUrlBytes(dataUrl) / 1024));
      setStatusMsg(`Christmas tree photo resized & compressed (${kb} KB).`);
    } catch {
      setErrorMsg('Could not process that tree photo. Try a .jpg, .png, or .webp image.');
    }
  };

  const handleBadgeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, {
        maxDimension: 400,
        preserveTransparency: true,
      });
      setBadgeLogoUrl(dataUrl);
      setPublishResult(null);
    } catch {
      setErrorMsg('Could not load that logo image.');
    }
  };

  const handleAddTeacherPair = () => {
    const suffix = `${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
    const nextNumber = trees.length + 1;
    const newTreeId = `tree-${suffix}-${nextNumber}`;
    const newTeacherId = `teacher-${suffix}-${nextNumber}`;

    setTrees((prev) => [
      ...prev,
      {
        id: newTreeId,
        label: `Tree ${nextNumber}`,
        photoUrl: '',
      },
    ]);
    setTeachers((prev) => [
      ...prev,
      {
        id: newTeacherId,
        name: `Teacher ${teachers.length + 1}`,
        photoUrl: '',
        assignedTreeId: newTreeId,
        funFact: '',
      },
    ]);
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleRemoveTeacher = (teacherId: string) => {
    if (teachers.length <= 1) {
      setErrorMsg('Keep at least 1 teacher and Christmas tree pair to play.');
      return;
    }
    const target = teachers.find((t) => t.id === teacherId);
    const nextTeachers = teachers.filter((t) => t.id !== teacherId);
    setTeachers(nextTeachers);
    if (target && trees.length > nextTeachers.length) {
      const stillUsed = nextTeachers.some((t) => t.assignedTreeId === target.assignedTreeId);
      if (!stillUsed) {
        setTrees((prev) => prev.filter((tr) => tr.id !== target.assignedTreeId));
      }
    }
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleAddTree = () => {
    const nextNumber = trees.length + 1;
    setTrees((prev) => [
      ...prev,
      {
        id: `tree-${Date.now().toString().slice(-5)}-${nextNumber}`,
        label: `Tree ${nextNumber}`,
        photoUrl: '',
      },
    ]);
    setPublishResult(null);
  };

  const handleRemoveTree = (treeId: string) => {
    const assignedTo = teachers.find((t) => t.assignedTreeId === treeId);
    if (assignedTo) {
      setErrorMsg(
        `${assignedTo.name} is currently assigned to this tree. Reassign them first before deleting it.`,
      );
      return;
    }
    if (trees.length <= teachers.length) {
      setErrorMsg('You need at least one Christmas tree per teacher.');
      return;
    }
    setTrees((prev) => prev.filter((tr) => tr.id !== treeId));
    setErrorMsg(null);
    setPublishResult(null);
  };

  const handleResetToDefault = () => {
    const sample = createDefaultRoster();
    setTeachers(sample.teachers);
    setTrees(sample.trees);
    setBadgeLogoUrl(sample.badgeLogoUrl);
    setSeasonTitle(sample.seasonTitle || 'Ceroc Christmas Party Game');
    setErrorMsg(null);
    setPublishResult(null);
    setStatusMsg(`Restored published Ceroc lineup (${sample.teachers.length} pairs).`);
  };

  const buildValidatedRoster = (): { roster?: RosterConfig; error?: string } => {
    const cleanedTeachers: TeacherEntry[] = [];
    for (const t of teachers) {
      const urlCheck = validateCustomImageUrl(t.photoUrl);
      if (!urlCheck.valid) {
        return {
          error: `${sanitizePlainText(t.name) || 'Teacher'}: ${urlCheck.error}`,
        };
      }
      cleanedTeachers.push({
        ...t,
        name: sanitizePlainText(t.name),
        funFact: sanitizePlainText(t.funFact || '') || undefined,
        photoUrl: normalizeAssetPath(urlCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME),
      });
    }

    const cleanedTrees: TreeEntry[] = [];
    for (const tr of trees) {
      const urlCheck = validateCustomImageUrl(tr.photoUrl);
      if (!urlCheck.valid) {
        return {
          error: `${sanitizePlainText(tr.label) || 'Tree'}: ${urlCheck.error}`,
        };
      }
      cleanedTrees.push({
        ...tr,
        label: sanitizePlainText(tr.label) || 'Christmas tree',
        photoUrl: normalizeAssetPath(urlCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME),
      });
    }

    const badgeCheck = validateCustomImageUrl(badgeLogoUrl);
    if (!badgeCheck.valid) {
      return { error: `Header logo: ${badgeCheck.error}` };
    }

    const check = validateRoster(cleanedTeachers, cleanedTrees);
    if (!check.valid) {
      return { error: check.errors[0] };
    }

    return {
      roster: {
        teachers: cleanedTeachers,
        trees: cleanedTrees,
        badgeLogoUrl:
          normalizeAssetPath(badgeCheck.sanitized, BUNDLED_IMAGES_BY_FILENAME) ||
          DEFAULT_BADGE_LOGO_URL,
        seasonTitle: sanitizePlainText(seasonTitle) || 'Ceroc Christmas Party Game',
      },
    };
  };

  const handleExportRosterJson = () => {
    const result = buildValidatedRoster();
    if (!result.roster) {
      setErrorMsg(result.error || 'Could not validate roster.');
      return;
    }

    const payload = serializeRosterExport(result.roster);

    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ceroc-christmas-trees-roster.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setErrorMsg(null);
    setStatusMsg('Exported roster JSON file for future seasons.');
  };

  const handleImportRosterJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseRosterImport(text, BUNDLED_IMAGES_BY_FILENAME);
      if (!result.roster) {
        setErrorMsg(result.error || 'Could not import that roster file.');
        return;
      }
      setTeachers(result.roster.teachers);
      setTrees(result.roster.trees);
      setBadgeLogoUrl(result.roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL);
      setSeasonTitle(result.roster.seasonTitle || 'Ceroc Christmas Party Game');
      setErrorMsg(null);
      setPublishResult(null);
      setStatusMsg(
        `Imported ${result.roster.teachers.length} teacher & tree pairs. Click Save & play or Publish Live to Site.`,
      );
    } catch {
      setErrorMsg('Could not read the selected roster JSON file.');
    }
  };

  const handleSave = () => {
    const result = buildValidatedRoster();
    if (!result.roster) {
      setErrorMsg(result.error || 'Could not validate roster.');
      return;
    }

    onSave(result.roster);
    onClose();
  };

  const handlePublishLive = async () => {
    const validated = buildValidatedRoster();
    if (!validated.roster) {
      setErrorMsg(validated.error || 'Could not validate roster.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setPublishResult(null);
    setIsPublishing(true);
    setPublishProgress('Preparing lineup…');

    try {
      setPublishProgress('Generating live 1200x630 social preview card…');
      const ogBannerDataUrl = await generateOgBannerDataUrl(
        validated.roster,
        BUNDLED_IMAGES_BY_FILENAME,
      );

      const result = await publishRosterToGitHub({
        roster: validated.roster,
        token: githubToken,
        bundledImagesByFilename: BUNDLED_IMAGES_BY_FILENAME,
        ogBannerDataUrl,
        onProgress: (msg) => setPublishProgress(msg),
      });
      setPublishResult(result);
      setPublishProgress(null);
      // Apply the updated lineup locally right away so the host can preview immediately
      onSave(validated.roster);
    } catch (err) {
      setPublishProgress(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not publish changes to GitHub. Check your token and try again.',
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-teachers-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#141216] border border-[rgba(255,215,160,0.2)] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div>
            <h2
              id="manage-teachers-title"
              className="font-display text-3xl uppercase leading-none text-white"
            >
              Manage Teachers &amp; Photos
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 mt-1">
              Edit pairs, resize photos automatically, test locally, or publish live to GitHub Pages.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPublishing}
            aria-label="Close manage teachers"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/10 bg-[#100F13] flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-black/60 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('teachers')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'teachers'
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Teachers &amp; Pairs ({teachers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('trees')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'trees'
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Trees, Backup &amp; Badge ({trees.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={isPublishing}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-[#FFA956] px-3 py-2 min-h-[40px] rounded-lg hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset to published
            </button>
            <button
              type="button"
              onClick={onLockHost}
              disabled={isPublishing}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white px-3 py-2 min-h-[40px] rounded-lg hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Lock host view
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg bg-[#D6336C]/20 border border-[#D6336C] px-4 py-3 text-sm font-medium text-white"
            >
              {errorMsg}
            </div>
          )}
          {statusMsg && !errorMsg && (
            <div
              role="status"
              className="rounded-lg bg-[#1F1A15] border border-[#F87B03]/60 px-4 py-3 text-sm font-medium text-[#FFA956]"
            >
              {statusMsg}
            </div>
          )}

          {activeTab === 'teachers' ? (
            <>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <p className="text-xs sm:text-sm text-neutral-300">
                  Supports 3 to 15+ pairs. Uploaded photos auto-resize to max 800px (&lt; 90 KB JPEG).
                </p>
                <button
                  type="button"
                  onClick={handleAddTeacherPair}
                  disabled={isPublishing}
                  data-testid="add-pair-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add pair
                </button>
              </div>

              <div className="space-y-4">
                {teachers.map((teacher, index) => {
                  const assignedTree = trees.find((tr) => tr.id === teacher.assignedTreeId);
                  const teacherSizeLabel = formatImageSizeLabel(teacher.photoUrl);
                  const treeSizeLabel = assignedTree
                    ? formatImageSizeLabel(assignedTree.photoUrl)
                    : null;

                  return (
                    <div
                      key={teacher.id}
                      data-testid={`manage-pair-${index}`}
                      className="rounded-xl bg-[#1A181D] border border-[rgba(255,215,160,0.12)] p-4 grid grid-cols-1 md:grid-cols-[96px_1fr_96px] gap-4 items-start"
                    >
                      {/* Teacher & Tree Previews (both visible on mobile; split left/right on desktop) */}
                      <div className="flex items-center justify-center gap-3 md:contents">
                        <div className="w-24 h-28 rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
                          <ResilientImage
                            src={teacher.photoUrl}
                            alt={teacher.name || `Teacher ${index + 1}`}
                            fallbackLabel={teacher.name || `Teacher ${index + 1}`}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        {assignedTree && (
                          <div className="md:hidden w-24 h-28 rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
                            <ResilientImage
                              src={assignedTree.photoUrl}
                              alt={assignedTree.label}
                              fallbackLabel={assignedTree.label}
                              className="w-full h-full object-cover object-center"
                            />
                          </div>
                        )}
                      </div>

                      {/* Inputs */}
                      <div className="space-y-3 min-w-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`teacher-name-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Teacher name
                            </label>
                            <input
                              id={`teacher-name-${teacher.id}`}
                              type="text"
                              value={teacher.name}
                              onChange={(e) =>
                                handleTeacherField(teacher.id, 'name', e.target.value)
                              }
                              placeholder="e.g. Sophie Bennett"
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`teacher-tree-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Assigned Christmas tree
                            </label>
                            <select
                              id={`teacher-tree-${teacher.id}`}
                              value={teacher.assignedTreeId}
                              onChange={(e) =>
                                handleAssignTree(teacher.id, e.target.value)
                              }
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            >
                              {trees.map((tr) => {
                                const currentOwner = teachers.find(
                                  (other) =>
                                    other.id !== teacher.id &&
                                    other.assignedTreeId === tr.id,
                                );
                                return (
                                  <option key={tr.id} value={tr.id}>
                                    {tr.label}
                                    {currentOwner ? ` (swap with ${currentOwner.name})` : ''}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-end">
                          <div>
                            <label
                              htmlFor={`teacher-url-${teacher.id}`}
                              className="block text-xs font-semibold text-neutral-300 mb-1"
                            >
                              Teacher photo (https:// URL or upload)
                            </label>
                            <input
                              id={`teacher-url-${teacher.id}`}
                              type="url"
                              value={teacher.photoUrl.startsWith('data:') ? '' : teacher.photoUrl}
                              onChange={(e) =>
                                handleTeacherField(teacher.id, 'photoUrl', e.target.value)
                              }
                              placeholder={
                                teacherSizeLabel || 'Paste https:// image URL or upload'
                              }
                              className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload portrait
                              <input
                                type="file"
                                accept={ACCEPTED_PHOTO_TYPES}
                                onChange={(e) => handleTeacherPhotoUpload(teacher.id, e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveTeacher(teacher.id)}
                              disabled={isPublishing}
                              aria-label={`Remove ${teacher.name || 'teacher'}`}
                              className="h-10 w-10 flex items-center justify-center rounded-lg bg-white/5 hover:bg-[#D6336C]/25 text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {assignedTree && (
                          <div className="pt-2.5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] gap-2.5 items-end">
                            <div>
                              <label
                                htmlFor={`pair-tree-label-${assignedTree.id}`}
                                className="block text-[11px] font-semibold text-neutral-300 mb-1"
                              >
                                Tree label
                              </label>
                              <input
                                id={`pair-tree-label-${assignedTree.id}`}
                                type="text"
                                value={assignedTree.label}
                                onChange={(e) =>
                                  handleTreeField(assignedTree.id, 'label', e.target.value)
                                }
                                placeholder="e.g. Tree 1"
                                className="w-full h-9 px-2.5 rounded-md bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`pair-tree-url-${assignedTree.id}`}
                                className="block text-[11px] font-semibold text-neutral-300 mb-1"
                              >
                                Tree photo (https:// URL or upload)
                              </label>
                              <input
                                id={`pair-tree-url-${assignedTree.id}`}
                                type="url"
                                value={
                                  assignedTree.photoUrl.startsWith('data:')
                                    ? ''
                                    : assignedTree.photoUrl
                                }
                                onChange={(e) =>
                                  handleTreeField(assignedTree.id, 'photoUrl', e.target.value)
                                }
                                placeholder={
                                  treeSizeLabel || 'Paste https:// URL or upload'
                                }
                                className="w-full h-9 px-2.5 rounded-md bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                              />
                            </div>
                            <label className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload tree
                              <input
                                type="file"
                                accept={ACCEPTED_PHOTO_TYPES}
                                onChange={(e) => handleTreePhotoUpload(assignedTree.id, e)}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor={`teacher-fact-${teacher.id}`}
                            className="block text-xs font-semibold text-neutral-300 mb-1"
                          >
                            Festive hint / fun fact (unlocked when matched)
                          </label>
                          <input
                            id={`teacher-fact-${teacher.id}`}
                            type="text"
                            value={teacher.funFact || ''}
                            onChange={(e) =>
                              handleTeacherField(teacher.id, 'funFact', e.target.value)
                            }
                            placeholder="Optional ornament clue or festive note..."
                            className="w-full h-9 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                          />
                        </div>
                      </div>

                      {/* Desktop Assigned Tree Thumbnail */}
                      <div className="hidden md:block w-24 h-28 rounded-lg overflow-hidden bg-black border border-white/10 shrink-0">
                        {assignedTree ? (
                          <ResilientImage
                            src={assignedTree.photoUrl}
                            alt={assignedTree.label}
                            fallbackLabel={assignedTree.label}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {/* Season & Backup Tools (Host Longevity) */}
              <div className="rounded-xl bg-[#1A181D] border border-white/10 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-white">
                      Season Backup &amp; Event Label
                    </h3>
                    <p className="text-xs text-neutral-300 mt-0.5">
                      Save your lineup as a JSON file to reload in future Christmas seasons.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportRosterJson}
                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FFA956]" aria-hidden="true" />
                      Export JSON
                    </button>
                    <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5 text-[#FFA956]" aria-hidden="true" />
                      Import JSON
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleImportRosterJson}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="season-title-input"
                    className="block text-xs font-semibold text-neutral-300 mb-1"
                  >
                    Footer event label
                  </label>
                  <input
                    id="season-title-input"
                    type="text"
                    value={seasonTitle}
                    onChange={(e) => setSeasonTitle(e.target.value)}
                    placeholder="e.g. Ceroc Christmas Party 2026"
                    className="w-full h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#F87B03]"
                  />
                </div>
              </div>

              {/* Header Ceroc Logo Section */}
              <div className="rounded-xl bg-[#1A181D] border border-white/10 p-4 space-y-3">
                <h3 className="font-display text-2xl uppercase text-white">
                  Header Ceroc Logo
                </h3>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#0B0B0D] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                    <ResilientImage
                      src={badgeLogoUrl || DEFAULT_BADGE_LOGO_URL}
                      alt="Ceroc logo preview"
                      fallbackLabel="Ceroc"
                      width={625}
                      height={696}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label
                      htmlFor="badge-logo-url"
                      className="block text-xs font-semibold text-neutral-300"
                    >
                      Approved logo image URL (rendered without stretching or recolouring)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="badge-logo-url"
                        type="url"
                        value={badgeLogoUrl.startsWith('data:') ? '' : badgeLogoUrl}
                        onChange={(e) => setBadgeLogoUrl(e.target.value)}
                        placeholder={
                          badgeLogoUrl.startsWith('data:')
                            ? 'Uploaded logo ready'
                            : 'Paste logo URL or upload'
                        }
                        className="flex-1 min-w-[200px] h-10 px-3 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                      />
                      <label className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Upload logo
                        <input
                          type="file"
                          accept={ACCEPTED_PHOTO_TYPES}
                          onChange={handleBadgeUpload}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setBadgeLogoUrl(DEFAULT_BADGE_LOGO_URL)}
                        className="h-10 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                      >
                        Use default
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Christmas Trees List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-2xl uppercase text-white">
                    Christmas Tree Photos
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddTree}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add tree
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {trees.map((tree) => {
                    const assignedTeacher = teachers.find(
                      (t) => t.assignedTreeId === tree.id,
                    );
                    const treeSizeLabel = formatImageSizeLabel(tree.photoUrl);
                    return (
                      <div
                        key={tree.id}
                        className="rounded-xl bg-[#1A181D] border border-white/10 p-3.5 flex gap-3.5 items-start"
                      >
                        <div className="w-20 h-24 rounded-lg overflow-hidden bg-black shrink-0">
                          <ResilientImage
                            src={tree.photoUrl}
                            alt={tree.label}
                            fallbackLabel={tree.label}
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <label
                              htmlFor={`tree-label-${tree.id}`}
                              className="block text-[11px] font-semibold text-neutral-300 mb-1"
                            >
                              Card label
                            </label>
                            <input
                              id={`tree-label-${tree.id}`}
                              type="text"
                              value={tree.label}
                              onChange={(e) =>
                                handleTreeField(tree.id, 'label', e.target.value)
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0E0E12] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`tree-url-${tree.id}`}
                              className="block text-[11px] font-semibold text-neutral-300 mb-1"
                            >
                              Tree image URL
                            </label>
                            <input
                              id={`tree-url-${tree.id}`}
                              type="url"
                              value={tree.photoUrl.startsWith('data:') ? '' : tree.photoUrl}
                              onChange={(e) =>
                                handleTreeField(tree.id, 'photoUrl', e.target.value)
                              }
                              placeholder={treeSizeLabel || 'Paste URL or upload'}
                              className="w-full h-9 px-2.5 rounded-lg bg-[#0E0E12] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F87B03]"
                            />
                          </div>
                          {!assignedTeacher && (
                            <p className="text-[11px] text-[#FFA956]">
                              Unassigned — link to a teacher to include in rounds
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-0.5">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              Upload
                              <input
                                type="file"
                                accept={ACCEPTED_PHOTO_TYPES}
                                onChange={(e) => handleTreePhotoUpload(tree.id, e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleRemoveTree(tree.id)}
                              aria-label={`Delete ${tree.label}`}
                              className="p-1.5 rounded-md bg-white/5 hover:bg-[#D6336C]/25 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Publish Live to Everyone (Atomic GitHub Commit) */}
          <section
            aria-labelledby="publish-live-heading"
            data-testid="publish-live-section"
            className="rounded-xl bg-[#1A1418] border border-[#F87B03]/35 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3
                  id="publish-live-heading"
                  className="font-display text-2xl uppercase text-white flex items-center gap-2"
                >
                  <Globe className="w-5 h-5 text-[#F87B03]" aria-hidden="true" />
                  Publish Live to Everyone
                </h3>
                <p className="text-xs text-neutral-300 mt-1 leading-relaxed">
                  Saves all {teachers.length} teacher &amp; tree pairs and compressed photos directly
                  to <span className="text-[#FFD180]">Ceroc-Socials/ceroc-christmas-tree-game</span>{' '}
                  (<code className="text-neutral-200">main</code>) in one atomic commit. GitHub Pages
                  updates live for every player in ~1–2 minutes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
              <div>
                <label
                  htmlFor="github-pat-input"
                  className="block text-xs font-semibold text-neutral-200 mb-1"
                >
                  GitHub Fine-Grained Personal Access Token
                </label>
                <div className="relative">
                  <input
                    id="github-pat-input"
                    data-testid="github-token-input"
                    type={showToken ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="github_pat_... (Contents: Read & write on this repo)"
                    disabled={isPublishing}
                    className="w-full h-11 pl-3 pr-10 rounded-lg bg-[#0D0C10] border border-white/15 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#F87B03] disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((prev) => !prev)}
                    aria-label={showToken ? 'Hide GitHub token' : 'Show GitHub token'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
                  >
                    {showToken ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-neutral-400 mt-1">
                  Held strictly in temporary memory while this window is open—never stored in cookies or browser storage.
                </p>
              </div>

              <button
                type="button"
                onClick={handlePublishLive}
                disabled={isPublishing}
                data-testid="publish-live-btn"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-[#F87B03] hover:bg-[#FFA956] text-black font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed sm:mb-5"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Publishing…
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4" aria-hidden="true" />
                    Publish Live to Site
                  </>
                )}
              </button>
            </div>

            {publishProgress && (
              <div
                role="status"
                className="flex items-center gap-2 text-xs font-medium text-[#FFD180] bg-black/40 border border-[#F87B03]/30 rounded-lg px-3 py-2"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>{publishProgress}</span>
              </div>
            )}

            {publishResult && (
              <div
                role="status"
                data-testid="publish-success-banner"
                className="rounded-lg bg-emerald-950/50 border border-emerald-500/50 px-4 py-3 space-y-1.5 text-xs text-emerald-100"
              >
                <div className="flex items-center gap-2 font-semibold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Committed {publishResult.pairCount} pairs
                    {publishResult.uploadedFilesCount > 0
                      ? ` and ${publishResult.uploadedFilesCount} compressed photo${
                          publishResult.uploadedFilesCount === 1 ? '' : 's'
                        }`
                      : ''}{' '}
                    to main!
                  </span>
                </div>
                <p className="text-emerald-100/90">
                  {publishResult.ogImageUpdated
                    ? 'Updated the live 1200x630 social share preview banner & index.html. '
                    : ''}
                  GitHub Pages is rebuilding automatically and will be live for all players in 1–2 minutes.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <a
                    href={publishResult.commitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#FFD180] hover:underline"
                  >
                    View commit ({publishResult.commitSha.slice(0, 7)})
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={GITHUB_ACTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#FFA956] hover:underline"
                  >
                    Watch deploy progress
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-white/10 bg-[#100F13] flex-wrap">
          <span className="text-xs text-neutral-400">
            &ldquo;Save &amp; play&rdquo; previews in this tab only; &ldquo;Publish Live to Site&rdquo; updates everyone.
          </span>
          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isPublishing}
              className="px-4 py-2.5 min-h-[44px] rounded-lg bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isPublishing}
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              Save &amp; play
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
