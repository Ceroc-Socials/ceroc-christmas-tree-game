import { GameMode, PersonalBests, RoundState } from '../game/types';

export const PUBLIC_GAME_URL =
  'https://glowsocial-uk.github.io/ceroc-christmas-tree-game/';

const PERSONAL_BESTS_KEY = 'ceroc_christmas_tree_bests_v1';

export const EMPTY_PERSONAL_BESTS: PersonalBests = {
  roundsPlayed: 0,
  bestAccuracyPct: 0,
  bestScoreLabel: '—',
  bestPerfectGuesses: null,
  perfectRounds: 0,
};

export interface ShareScoreResult {
  score: number;
  total: number;
  emojiGrid: string;
  headline: string;
  shareText: string;
}

export function buildEmojiGrid(round: RoundState): string {
  if (round.mode === 'instant') {
    return round.shuffledTrees
      .map((tree) => (round.firstTryByTreeId[tree.id] ? '🟢' : '🟠'))
      .join('');
  }

  return round.shuffledTrees
    .map((tree) => (round.endScore?.resultsByTreeId[tree.id] ? '🟢' : '🔴'))
    .join('');
}

export function buildShareSummary(
  round: RoundState,
  shareUrl: string = PUBLIC_GAME_URL,
): ShareScoreResult {
  const total = round.shuffledTeachers.length;
  const emojiGrid = buildEmojiGrid(round);

  if (round.mode === 'instant') {
    const firstTryCount = round.shuffledTrees.filter(
      (tree) => round.firstTryByTreeId[tree.id],
    ).length;
    const headline = `${firstTryCount}/${total} First Try (${round.instantAttempts} ${
      round.instantAttempts === 1 ? 'guess' : 'guesses'
    })`;
    const shareText = `🎄 Match The Teacher To Their Christmas Tree: ${firstTryCount}/${total} First Try!\n${emojiGrid}\nGuesses: ${round.instantAttempts}\nPlay: ${shareUrl}`;
    return {
      score: firstTryCount,
      total,
      emojiGrid,
      headline,
      shareText,
    };
  }

  const endScore = round.endScore?.score ?? 0;
  const headline = `${endScore}/${total} Matched`;
  const shareText = `🎄 Match The Teacher To Their Christmas Tree: ${endScore}/${total}!\n${emojiGrid}\nPlay: ${shareUrl}`;
  return {
    score: endScore,
    total,
    emojiGrid,
    headline,
    shareText,
  };
}

export function loadPersonalBests(): PersonalBests {
  if (typeof window === 'undefined') return EMPTY_PERSONAL_BESTS;
  try {
    const raw = window.localStorage.getItem(PERSONAL_BESTS_KEY);
    if (!raw) return EMPTY_PERSONAL_BESTS;
    const parsed = JSON.parse(raw) as Partial<PersonalBests>;
    return {
      roundsPlayed: typeof parsed.roundsPlayed === 'number' ? parsed.roundsPlayed : 0,
      bestAccuracyPct:
        typeof parsed.bestAccuracyPct === 'number' ? parsed.bestAccuracyPct : 0,
      bestScoreLabel:
        typeof parsed.bestScoreLabel === 'string' && parsed.bestScoreLabel
          ? parsed.bestScoreLabel
          : '—',
      bestPerfectGuesses:
        typeof parsed.bestPerfectGuesses === 'number' ? parsed.bestPerfectGuesses : null,
      perfectRounds: typeof parsed.perfectRounds === 'number' ? parsed.perfectRounds : 0,
    };
  } catch {
    return EMPTY_PERSONAL_BESTS;
  }
}

export function computeNextPersonalBests(
  prev: PersonalBests,
  round: RoundState,
): { next: PersonalBests; isNewBest: boolean } {
  const total = Math.max(1, round.shuffledTeachers.length);
  const summary = buildShareSummary(round);
  const accuracyPct = Math.round((summary.score / total) * 100);
  const isPerfectScore = summary.score === total;

  let isNewBest = false;
  let bestAccuracyPct = prev.bestAccuracyPct;
  let bestScoreLabel = prev.bestScoreLabel;
  let bestPerfectGuesses = prev.bestPerfectGuesses;

  if (prev.roundsPlayed === 0 || accuracyPct > prev.bestAccuracyPct) {
    bestAccuracyPct = accuracyPct;
    bestScoreLabel = `${summary.score}/${total}`;
    isNewBest = true;
  }

  if (round.mode === 'instant' && isPerfectScore) {
    if (
      prev.bestPerfectGuesses === null ||
      round.instantAttempts < prev.bestPerfectGuesses
    ) {
      bestPerfectGuesses = round.instantAttempts;
      isNewBest = true;
    }
  }

  const next: PersonalBests = {
    roundsPlayed: prev.roundsPlayed + 1,
    bestAccuracyPct,
    bestScoreLabel,
    bestPerfectGuesses,
    perfectRounds: prev.perfectRounds + (isPerfectScore ? 1 : 0),
  };

  return { next, isNewBest };
}

export function savePersonalBests(bests: PersonalBests): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PERSONAL_BESTS_KEY, JSON.stringify(bests));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getModeLabel(mode: GameMode): string {
  return mode === 'instant' ? 'Instant check' : 'Reveal at the end';
}
