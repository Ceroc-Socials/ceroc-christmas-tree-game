import { RosterConfig, TeacherEntry, TreeEntry } from './types';

export const DEFAULT_BADGE_LOGO_URL = '/ceroc-badge.svg';

export const SAMPLE_TREES: TreeEntry[] = [
  {
    id: 'tree-1',
    label: 'Tree 1',
    photoUrl: '/src/assets/images/tree_1.jpg',
  },
  {
    id: 'tree-2',
    label: 'Tree 2',
    photoUrl: '/src/assets/images/tree_2.jpg',
  },
  {
    id: 'tree-3',
    label: 'Tree 3',
    photoUrl: '/src/assets/images/tree_4.jpg',
  },
  {
    id: 'tree-4',
    label: 'Tree 4',
    photoUrl: '/src/assets/images/tree_3.jpg',
  },
  {
    id: 'tree-5',
    label: 'Tree 5',
    photoUrl: '/src/assets/images/tree_5.jpg',
  },
  {
    id: 'tree-6',
    label: 'Tree 6',
    photoUrl: '/src/assets/images/tree_6.jpg',
  },
];

export const SAMPLE_TEACHERS: TeacherEntry[] = [
  {
    id: 'teacher-1',
    name: 'Sophie Bennett',
    photoUrl: '/src/assets/images/teacher_1.jpg',
    assignedTreeId: 'tree-1',
  },
  {
    id: 'teacher-2',
    name: 'Oliver Hughes',
    photoUrl: '/src/assets/images/teacher_2.jpg',
    assignedTreeId: 'tree-2',
  },
  {
    id: 'teacher-3',
    name: 'Chloe Griffiths',
    photoUrl: '/src/assets/images/teacher_3.jpg',
    assignedTreeId: 'tree-3',
  },
  {
    id: 'teacher-4',
    name: 'Marcus Grant',
    photoUrl: '/src/assets/images/teacher_4.jpg',
    assignedTreeId: 'tree-4',
  },
  {
    id: 'teacher-5',
    name: 'Priya Patel',
    photoUrl: '/src/assets/images/teacher_5.jpg',
    assignedTreeId: 'tree-5',
  },
  {
    id: 'teacher-6',
    name: 'Callum Reid',
    photoUrl: '/src/assets/images/teacher_6.jpg',
    assignedTreeId: 'tree-6',
  },
];

export function createDefaultRoster(): RosterConfig {
  return {
    teachers: SAMPLE_TEACHERS.map((t) => ({ ...t })),
    trees: SAMPLE_TREES.map((tree) => ({ ...tree })),
    badgeLogoUrl: DEFAULT_BADGE_LOGO_URL,
  };
}
