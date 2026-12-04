export type GameMode = 'instant' | 'end-of-round';

export interface TeacherEntry {
  id: string;
  name: string;
  photoUrl: string;
  assignedTreeId: string;
  funFact?: string;
}

export interface TreeEntry {
  id: string;
  label: string;
  photoUrl: string;
}

export interface RosterConfig {
  teachers: TeacherEntry[];
  trees: TreeEntry[];
  badgeLogoUrl: string;
  seasonTitle?: string;
}

export interface InstantWrongFeedback {
  treeId: string;
  teacherId: string;
  teacherName: string;
  attemptSeq: number;
}

export interface EndOfRoundScore {
  score: number;
  total: number;
  resultsByTreeId: Record<string, boolean>;
}

export interface RoundState {
  mode: GameMode;
  shuffledTeachers: TeacherEntry[];
  shuffledTrees: TreeEntry[];
  selectedTeacherId: string | null;
  instantMatches: Record<string, string>;
  wrongAttemptTreeIds: Record<string, boolean>;
  firstTryByTreeId: Record<string, boolean>;
  wrongFeedbackByTree: Record<string, InstantWrongFeedback>;
  instantAttempts: number;
  endPlacements: Record<string, string>;
  endScore: EndOfRoundScore | null;
  lastOutcome: 'none' | 'match' | 'wrong' | 'win' | 'place';
}

export interface PersonalBests {
  roundsPlayed: number;
  bestAccuracyPct: number;
  bestScoreLabel: string;
  bestPerfectGuesses: number | null;
  perfectRounds: number;
}
