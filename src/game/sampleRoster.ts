import teacher1Img from '../assets/images/teacher_1.jpg';
import teacher2Img from '../assets/images/teacher_2.jpg';
import teacher3Img from '../assets/images/teacher_3.jpg';
import teacher4Img from '../assets/images/teacher_4.jpg';
import teacher5Img from '../assets/images/teacher_5.jpg';
import teacher6Img from '../assets/images/teacher_6.jpg';
import tree1Img from '../assets/images/tree_1.jpg';
import tree2Img from '../assets/images/tree_2.jpg';
import tree3Img from '../assets/images/tree_3.jpg';
import tree4Img from '../assets/images/tree_4.jpg';
import tree5Img from '../assets/images/tree_5.jpg';
import tree6Img from '../assets/images/tree_6.jpg';
import { DEFAULT_BADGE_LOGO_URL } from '../utils/assetPaths';
import { RosterConfig, TeacherEntry, TreeEntry } from './types';

export { DEFAULT_BADGE_LOGO_URL };

export const BUNDLED_IMAGES_BY_FILENAME: Record<string, string> = {
  'teacher_1.jpg': teacher1Img,
  'teacher_2.jpg': teacher2Img,
  'teacher_3.jpg': teacher3Img,
  'teacher_4.jpg': teacher4Img,
  'teacher_5.jpg': teacher5Img,
  'teacher_6.jpg': teacher6Img,
  'tree_1.jpg': tree1Img,
  'tree_2.jpg': tree2Img,
  'tree_3.jpg': tree3Img,
  'tree_4.jpg': tree4Img,
  'tree_5.jpg': tree5Img,
  'tree_6.jpg': tree6Img,
};

export const SAMPLE_TREES: TreeEntry[] = [
  {
    id: 'tree-1',
    label: 'Tree 1',
    photoUrl: tree1Img,
  },
  {
    id: 'tree-2',
    label: 'Tree 2',
    photoUrl: tree2Img,
  },
  {
    id: 'tree-3',
    label: 'Tree 3',
    photoUrl: tree4Img,
  },
  {
    id: 'tree-4',
    label: 'Tree 4',
    photoUrl: tree3Img,
  },
  {
    id: 'tree-5',
    label: 'Tree 5',
    photoUrl: tree5Img,
  },
  {
    id: 'tree-6',
    label: 'Tree 6',
    photoUrl: tree6Img,
  },
];

export const SAMPLE_TEACHERS: TeacherEntry[] = [
  {
    id: 'teacher-1',
    name: 'Sophie Bennett',
    photoUrl: teacher1Img,
    assignedTreeId: 'tree-1',
    funFact: 'Warm gold baubles & fairy lights — Sophie decorates hers right after her Tuesday class.',
  },
  {
    id: 'teacher-2',
    name: 'Oliver Hughes',
    photoUrl: teacher2Img,
    assignedTreeId: 'tree-2',
    funFact: 'Cool silver stars & midnight-blue glow — inspired by Oliver’s late-night chill-out sets.',
  },
  {
    id: 'teacher-3',
    name: 'Chloe Griffiths',
    photoUrl: teacher3Img,
    assignedTreeId: 'tree-3',
    funFact: 'Frosted snow branches with Ceroc orange baubles — Chloe picked every ornament to match the brand.',
  },
  {
    id: 'teacher-4',
    name: 'Marcus Grant',
    photoUrl: teacher4Img,
    assignedTreeId: 'tree-4',
    funFact: 'Classic crimson ribbons & tartan — Marcus goes traditional with a big red bow on top.',
  },
  {
    id: 'teacher-5',
    name: 'Priya Patel',
    photoUrl: teacher5Img,
    assignedTreeId: 'tree-5',
    funFact: 'Ceroc pink & magenta glass spheres — Priya’s signature sparkle at every winter freestyle.',
  },
  {
    id: 'teacher-6',
    name: 'Callum Reid',
    photoUrl: teacher6Img,
    assignedTreeId: 'tree-6',
    funFact: 'Dried orange slices, cinnamon & rustic wicker — Callum keeps his cottage tree cosy.',
  },
];

export function createDefaultRoster(): RosterConfig {
  return {
    teachers: SAMPLE_TEACHERS.map((t) => ({ ...t })),
    trees: SAMPLE_TREES.map((tree) => ({ ...tree })),
    badgeLogoUrl: DEFAULT_BADGE_LOGO_URL,
    seasonTitle: 'Ceroc Christmas Party Game',
  };
}
