import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignTreeWithSwap,
  buildShuffledBoard,
  calculateEndOfRoundScore,
  evaluateInstantGuess,
  placeTeacherOnTree,
  removeTeacherFromTree,
  validateRoster,
} from './matchLogic';
import { SAMPLE_TEACHERS, SAMPLE_TREES } from './sampleRoster';

test('evaluateInstantGuess returns true only for the assigned tree', () => {
  assert.equal(evaluateInstantGuess(SAMPLE_TEACHERS, 'teacher-1', 'tree-1'), true);
  assert.equal(evaluateInstantGuess(SAMPLE_TEACHERS, 'teacher-1', 'tree-2'), false);
  assert.equal(evaluateInstantGuess(SAMPLE_TEACHERS, 'missing', 'tree-1'), false);
});

test('placeTeacherOnTree moves a teacher cleanly without duplicating across trees', () => {
  let placements: Record<string, string> = {};
  placements = placeTeacherOnTree(placements, 'teacher-1', 'tree-2');
  assert.deepEqual(placements, { 'tree-2': 'teacher-1' });

  // Moving teacher-1 to tree-3 removes them from tree-2
  placements = placeTeacherOnTree(placements, 'teacher-1', 'tree-3');
  assert.deepEqual(placements, { 'tree-3': 'teacher-1' });

  // Placing teacher-2 onto tree-3 replaces teacher-1 cleanly
  placements = placeTeacherOnTree(placements, 'teacher-2', 'tree-3');
  assert.deepEqual(placements, { 'tree-3': 'teacher-2' });

  placements = removeTeacherFromTree(placements, 'tree-3');
  assert.deepEqual(placements, {});
});

test('calculateEndOfRoundScore totals exact matches out of total teachers', () => {
  const placements: Record<string, string> = {
    'tree-1': 'teacher-1', // correct
    'tree-2': 'teacher-2', // correct
    'tree-3': 'teacher-3', // correct
    'tree-4': 'teacher-4', // correct
    'tree-5': 'teacher-5', // correct
    'tree-6': 'teacher-1', // wrong (and duplicate simulated)
  };
  const result = calculateEndOfRoundScore(SAMPLE_TEACHERS, SAMPLE_TREES, placements);
  assert.equal(result.score, 5);
  assert.equal(result.total, 6);
  assert.equal(result.resultsByTreeId['tree-1'], true);
  assert.equal(result.resultsByTreeId['tree-6'], false);
});

test('assignTreeWithSwap swaps assigned trees between two teachers', () => {
  const updated = assignTreeWithSwap(SAMPLE_TEACHERS, 'teacher-1', 'tree-3');
  const t1 = updated.find((t) => t.id === 'teacher-1');
  const t3 = updated.find((t) => t.id === 'teacher-3');
  assert.equal(t1?.assignedTreeId, 'tree-3');
  assert.equal(t3?.assignedTreeId, 'tree-1');
});

test('buildShuffledBoard avoids trivial 1-to-1 row alignment', () => {
  const twoTeachers = SAMPLE_TEACHERS.slice(0, 2);
  const twoTrees = SAMPLE_TREES.slice(0, 2);
  // Deterministic rng returning 0.99 leaves Fisher-Yates identity order before anti-alignment adjustment
  const { shuffledTeachers, shuffledTrees } = buildShuffledBoard(
    twoTeachers,
    twoTrees,
    () => 0.99,
  );
  const allAligned = shuffledTeachers.every(
    (teacher, idx) => teacher.assignedTreeId === shuffledTrees[idx].id,
  );
  assert.equal(allAligned, false);
});

test('validateRoster accepts valid sample roster and rejects duplicate tree assignments', () => {
  assert.equal(validateRoster(SAMPLE_TEACHERS, SAMPLE_TREES).valid, true);

  const duplicateTeachers = SAMPLE_TEACHERS.map((t) => ({
    ...t,
    assignedTreeId: 'tree-1',
  }));
  const invalid = validateRoster(duplicateTeachers, SAMPLE_TREES);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length > 0);
});
