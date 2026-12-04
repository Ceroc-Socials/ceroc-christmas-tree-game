export type GameMode = 'instant' | 'end-of-round';

export interface TeacherEntry {
  id: string;
  name: string;
  photoUrl: string;
  assignedTreeId: string;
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
  wrongFeedbackByTree: Record<string, InstantWrongFeedback>;
  instantAttempts: number;
  endPlacements: Record<string, string>;
  endScore: EndOfRoundScore | null;
  lastOutcome: 'none' | 'match' | 'wrong' | 'win' | 'place';
}
