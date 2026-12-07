import {
  DEFAULT_BADGE_LOGO_URL,
  normalizeAssetPath,
  sanitizePlainText,
} from '../utils/assetPaths';
import {
  RoundAttemptRecord,
  RosterConfig,
  RoundState,
  TeacherEntry,
  TreeEntry,
  WrongBounceEntry,
} from './types';

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Shuffles teachers and trees independently so cards do not align identically
 * row-for-row when there are 2 or more pairs.
 */
export function buildShuffledBoard(
  teachers: TeacherEntry[],
  trees: TreeEntry[],
  rng: () => number = Math.random,
): { shuffledTeachers: TeacherEntry[]; shuffledTrees: TreeEntry[] } {
  const shuffledTeachers = shuffleArray(teachers, rng);
  let shuffledTrees = shuffleArray(trees, rng);

  if (shuffledTeachers.length >= 2 && shuffledTrees.length === shuffledTeachers.length) {
    const allAligned = shuffledTeachers.every(
      (teacher, idx) => teacher.assignedTreeId === shuffledTrees[idx]?.id,
    );
    if (allAligned) {
      shuffledTrees = [...shuffledTrees.slice(1), shuffledTrees[0]];
    }
  }

  return { shuffledTeachers, shuffledTrees };
}

export function isTeacherCorrectForTree(
  teachers: TeacherEntry[],
  teacherId: string,
  treeId: string,
): boolean {
  const teacher = teachers.find((t) => t.id === teacherId);
  if (!teacher) return false;
  return teacher.assignedTreeId === treeId;
}

/**
 * Places a teacher onto an open tree in the provisional draft layer.
 * Ensures each teacher can only sit on one open tree at a time,
 * and swaps two unlocked teachers cleanly when moved onto another occupied open tree.
 */
export function placeTeacherOnTree(
  placements: Record<string, string>,
  teacherId: string,
  treeId: string,
): Record<string, string> {
  let previousTreeOfTeacher: string | undefined;
  for (const [existingTreeId, existingTeacherId] of Object.entries(placements)) {
    if (existingTeacherId === teacherId) {
      previousTreeOfTeacher = existingTreeId;
      break;
    }
  }

  const displacedTeacherId = placements[treeId];
  const next: Record<string, string> = {};

  for (const [existingTreeId, existingTeacherId] of Object.entries(placements)) {
    if (existingTeacherId !== teacherId && existingTreeId !== treeId) {
      next[existingTreeId] = existingTeacherId;
    }
  }

  next[treeId] = teacherId;

  if (
    previousTreeOfTeacher &&
    previousTreeOfTeacher !== treeId &&
    displacedTeacherId &&
    displacedTeacherId !== teacherId
  ) {
    next[previousTreeOfTeacher] = displacedTeacherId;
  }

  return next;
}

export function removeTeacherFromTree(
  placements: Record<string, string>,
  treeId: string,
): Record<string, string> {
  const next = { ...placements };
  delete next[treeId];
  return next;
}

/**
 * Assigns a tree to a teacher in the host roster editor.
 * Swaps assigned trees if another teacher already owns that tree.
 */
export function assignTreeWithSwap(
  teachers: TeacherEntry[],
  teacherId: string,
  newTreeId: string,
): TeacherEntry[] {
  const targetTeacher = teachers.find((t) => t.id === teacherId);
  if (!targetTeacher) return teachers;
  if (targetTeacher.assignedTreeId === newTreeId) return teachers;

  const previousTreeId = targetTeacher.assignedTreeId;
  return teachers.map((teacher) => {
    if (teacher.id === teacherId) {
      return { ...teacher, assignedTreeId: newTreeId };
    }
    if (teacher.assignedTreeId === newTreeId) {
      return { ...teacher, assignedTreeId: previousTreeId };
    }
    return teacher;
  });
}

export function validateRoster(
  teachers: TeacherEntry[],
  trees: TreeEntry[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (teachers.length < 1) {
    errors.push('Add at least 1 teacher and Christmas tree pair to play.');
  }
  if (trees.length < teachers.length) {
    errors.push('Each teacher needs a matching Christmas tree.');
  }
  const treeIds = new Set(trees.map((t) => t.id));
  const usedTreeIds = new Set<string>();

  for (const teacher of teachers) {
    if (!teacher.name.trim()) {
      errors.push('Every teacher must have a name.');
      break;
    }
    if (!teacher.assignedTreeId || !treeIds.has(teacher.assignedTreeId)) {
      errors.push(`Select a valid Christmas tree for ${teacher.name || 'each teacher'}.`);
      break;
    }
    if (usedTreeIds.has(teacher.assignedTreeId)) {
      errors.push('Each teacher must be assigned to a unique Christmas tree.');
      break;
    }
    usedTreeIds.add(teacher.assignedTreeId);
  }

  return { valid: errors.length === 0, errors };
}

export function serializeRosterExport(roster: RosterConfig): string {
  return JSON.stringify(
    {
      version: 1,
      seasonTitle:
        sanitizePlainText(roster.seasonTitle || '') || 'Ceroc Christmas Party Game',
      badgeLogoUrl:
        normalizeAssetPath(roster.badgeLogoUrl || '') || DEFAULT_BADGE_LOGO_URL,
      teachers: roster.teachers,
      trees: roster.trees,
    },
    null,
    2,
  );
}

export function parseRosterImport(
  rawJson: string,
  bundledImagesByFilename?: Record<string, string>,
): { roster?: RosterConfig; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { error: 'That file is not valid JSON. Choose a Ceroc roster .json file.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: 'Invalid roster format.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.teachers) || !Array.isArray(obj.trees)) {
    return { error: 'Roster file must contain teachers and trees arrays.' };
  }

  const trees: TreeEntry[] = obj.trees
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const cleanLabel =
        typeof item.label === 'string' ? sanitizePlainText(item.label) : '';
      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `tree-${idx + 1}`,
        label: cleanLabel || `Tree ${idx + 1}`,
        photoUrl:
          typeof item.photoUrl === 'string'
            ? normalizeAssetPath(item.photoUrl, bundledImagesByFilename)
            : '',
      };
    });

  const teachers: TeacherEntry[] = obj.teachers
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const cleanName = typeof item.name === 'string' ? sanitizePlainText(item.name) : '';
      const cleanFact =
        typeof item.funFact === 'string' ? sanitizePlainText(item.funFact) : '';
      return {
        id:
          typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `teacher-${idx + 1}`,
        name: cleanName,
        photoUrl:
          typeof item.photoUrl === 'string'
            ? normalizeAssetPath(item.photoUrl, bundledImagesByFilename)
            : '',
        assignedTreeId:
          typeof item.assignedTreeId === 'string' ? item.assignedTreeId.trim() : '',
        funFact: cleanFact || undefined,
      };
    });

  const check = validateRoster(teachers, trees);
  if (!check.valid) {
    return { error: check.errors[0] };
  }

  const rawBadge = typeof obj.badgeLogoUrl === 'string' ? obj.badgeLogoUrl : '';
  const rawTitle = typeof obj.seasonTitle === 'string' ? sanitizePlainText(obj.seasonTitle) : '';

  return {
    roster: {
      teachers,
      trees,
      badgeLogoUrl:
        normalizeAssetPath(rawBadge, bundledImagesByFilename) || DEFAULT_BADGE_LOGO_URL,
      seasonTitle: rawTitle || undefined,
    },
  };
}

export interface PublishedGameDataShape {
  version?: number;
  seasonTitle?: string;
  badgeLogoUrl?: string;
  trees: Array<{
    id: string;
    label: string;
    photoUrl: string;
  }>;
  teachers: Array<{
    id: string;
    name: string;
    photoUrl: string;
    assignedTreeId: string;
    funFact?: string;
  }>;
}

export function buildRosterFromPublishedData(
  data: PublishedGameDataShape,
  bundledImagesByFilename?: Record<string, string>,
): RosterConfig {
  const trees: TreeEntry[] = (data.trees || []).map((tree, idx) => ({
    id: tree.id?.trim() || `tree-${idx + 1}`,
    label: sanitizePlainText(tree.label || '') || `Tree ${idx + 1}`,
    photoUrl: normalizeAssetPath(tree.photoUrl || '', bundledImagesByFilename),
  }));

  const teachers: TeacherEntry[] = (data.teachers || []).map((teacher, idx) => ({
    id: teacher.id?.trim() || `teacher-${idx + 1}`,
    name: sanitizePlainText(teacher.name || '') || `Teacher ${idx + 1}`,
    photoUrl: normalizeAssetPath(teacher.photoUrl || '', bundledImagesByFilename),
    assignedTreeId: teacher.assignedTreeId?.trim() || trees[idx]?.id || '',
    funFact: teacher.funFact ? sanitizePlainText(teacher.funFact) || undefined : undefined,
  }));

  return {
    teachers,
    trees,
    badgeLogoUrl:
      normalizeAssetPath(data.badgeLogoUrl || '', bundledImagesByFilename) ||
      DEFAULT_BADGE_LOGO_URL,
    seasonTitle: sanitizePlainText(data.seasonTitle || '') || 'Ceroc Christmas Party Game',
  };
}

export type RoundAction =
  | { type: 'RESET_ROUND'; roster: RosterConfig; rng?: () => number }
  | { type: 'SELECT_TEACHER'; teacherId: string | null }
  | { type: 'PAIR_TEACHER_TREE'; teacherId: string; treeId: string }
  | { type: 'REMOVE_PLACED'; treeId: string }
  | { type: 'SUBMIT_CHECK' }
  | { type: 'CLEAR_BOUNCED_TREES' };

export function createInitialRoundState(
  roster: RosterConfig,
  rng: () => number = Math.random,
): RoundState {
  const activeTreeIds = new Set(roster.teachers.map((t) => t.assignedTreeId));
  const roundTrees = roster.trees.filter((tr) => activeTreeIds.has(tr.id));
  const { shuffledTeachers, shuffledTrees } = buildShuffledBoard(
    roster.teachers,
    roundTrees,
    rng,
  );

  return {
    shuffledTeachers,
    shuffledTrees,
    selectedTeacherId: null,
    lockedMatches: {},
    draftPlacements: {},
    bouncingWrongTrees: {},
    roundAttempts: 0,
    roundHistory: [],
    lastCheckSummary: null,
    isComplete: false,
    lastOutcome: 'none',
  };
}

export function roundReducer(state: RoundState, action: RoundAction): RoundState {
  const isResolvingBounce = Object.keys(state.bouncingWrongTrees).length > 0;

  switch (action.type) {
    case 'RESET_ROUND': {
      return createInitialRoundState(action.roster, action.rng);
    }

    case 'SELECT_TEACHER': {
      if (state.isComplete || isResolvingBounce) return state;

      if (action.teacherId === null) {
        return { ...state, selectedTeacherId: null, lastOutcome: 'none' };
      }

      const exists = state.shuffledTeachers.some((t) => t.id === action.teacherId);
      if (!exists) return state;

      const isLockedTeacher = Object.values(state.lockedMatches).includes(action.teacherId);
      if (isLockedTeacher) return state;

      return {
        ...state,
        selectedTeacherId:
          state.selectedTeacherId === action.teacherId ? null : action.teacherId,
        lastOutcome: 'none',
      };
    }

    case 'PAIR_TEACHER_TREE': {
      if (state.isComplete || isResolvingBounce) return state;

      const teacher = state.shuffledTeachers.find((t) => t.id === action.teacherId);
      const treeExists = state.shuffledTrees.some((tr) => tr.id === action.treeId);
      if (!teacher || !treeExists) return state;

      // Locked trees and locked teachers can never be displaced or swapped
      if (state.lockedMatches[action.treeId]) return state;
      if (Object.values(state.lockedMatches).includes(teacher.id)) return state;

      return {
        ...state,
        draftPlacements: placeTeacherOnTree(
          state.draftPlacements,
          teacher.id,
          action.treeId,
        ),
        selectedTeacherId: null,
        lastOutcome: 'place',
      };
    }

    case 'REMOVE_PLACED': {
      if (state.isComplete || isResolvingBounce) return state;
      if (state.lockedMatches[action.treeId]) return state;
      if (!state.draftPlacements[action.treeId]) return state;

      return {
        ...state,
        draftPlacements: removeTeacherFromTree(state.draftPlacements, action.treeId),
        lastOutcome: 'none',
      };
    }

    case 'SUBMIT_CHECK': {
      if (state.isComplete || isResolvingBounce) return state;
      if (state.shuffledTeachers.length === 0) return state;

      const openTrees = state.shuffledTrees.filter((tr) => !state.lockedMatches[tr.id]);
      if (openTrees.length === 0) return state;

      // Require every open tree to have a teacher placed before checking
      const allOpenTreesPaired = openTrees.every((tr) =>
        Boolean(state.draftPlacements[tr.id]),
      );
      if (!allOpenTreesPaired) return state;

      const nextAttempts = state.roundAttempts + 1;
      const nextLocked = { ...state.lockedMatches };
      const nextDraft = { ...state.draftPlacements };
      const nextBouncing: Record<string, WrongBounceEntry> = {};

      let newlyLockedCount = 0;
      let missedCount = 0;

      for (const tree of openTrees) {
        const placedTeacherId = state.draftPlacements[tree.id];
        const isCorrect = isTeacherCorrectForTree(
          state.shuffledTeachers,
          placedTeacherId,
          tree.id,
        );
        if (isCorrect) {
          nextLocked[tree.id] = placedTeacherId;
          delete nextDraft[tree.id];
          newlyLockedCount += 1;
        } else {
          missedCount += 1;
          const placedTeacher = state.shuffledTeachers.find(
            (t) => t.id === placedTeacherId,
          );
          nextBouncing[tree.id] = {
            treeId: tree.id,
            teacherId: placedTeacherId,
            teacherName: placedTeacher?.name ?? 'Teacher',
            attemptSeq: nextAttempts,
          };
        }
      }

      const totalLocked = Object.keys(nextLocked).length;
      const totalPairs = state.shuffledTeachers.length;
      const isComplete = totalLocked === totalPairs && missedCount === 0;

      const historyRecord: RoundAttemptRecord = {
        roundNumber: nextAttempts,
        lockedCount: totalLocked,
        newlyLockedCount,
        missedCount,
        statuses: state.shuffledTrees.map((tree) =>
          nextLocked[tree.id] ? 'locked' : 'missed',
        ),
      };

      return {
        ...state,
        lockedMatches: nextLocked,
        draftPlacements: nextDraft,
        bouncingWrongTrees: nextBouncing,
        roundAttempts: nextAttempts,
        roundHistory: [...state.roundHistory, historyRecord],
        lastCheckSummary: {
          roundNumber: nextAttempts,
          totalLocked,
          newlyLocked: newlyLockedCount,
          missedCount,
          totalPairs,
        },
        selectedTeacherId: null,
        isComplete,
        lastOutcome: isComplete
          ? 'win'
          : newlyLockedCount > 0
            ? 'match'
            : 'wrong',
      };
    }

    case 'CLEAR_BOUNCED_TREES': {
      if (!isResolvingBounce) return state;

      const nextDraft = { ...state.draftPlacements };
      for (const treeId of Object.keys(state.bouncingWrongTrees)) {
        delete nextDraft[treeId];
      }

      return {
        ...state,
        draftPlacements: nextDraft,
        bouncingWrongTrees: {},
        lastOutcome: 'none',
      };
    }
  }
}
