import { PersonalBests, RoundState } from '../game/types';

export const PUBLIC_GAME_URL =
  'https://glowsocial-uk.github.io/ceroc-christmas-tree-game/';

const PERSONAL_BESTS_KEY = 'ceroc_christmas_tree_bests_v2';

export const EMPTY_PERSONAL_BESTS: PersonalBests = {
  roundsPlayed: 0,
  bestRounds: null,
  bestScoreLabel: '—',
  firstTryWins: 0,
};

export interface ShareScoreResult {
  total: number;
  roundsTaken: number;
  isFirstTry: boolean;
  roundRows: string[];
  emojiGrid: string;
  headline: string;
  shareText: string;
}

export function buildRoundRows(round: RoundState): string[] {
  if (round.roundHistory.length > 0) {
    return round.roundHistory.map((entry) =>
      entry.statuses.map((status) => (status === 'locked' ? '🟢' : '🟠')).join(''),
    );
  }

  return [
    round.shuffledTrees
      .map((tree) => (round.lockedMatches[tree.id] ? '🟢' : '🟠'))
      .join(''),
  ];
}

export function buildEmojiGrid(round: RoundState): string {
  return buildRoundRows(round).join('\n');
}

export function buildShareSummary(
  round: RoundState,
  shareUrl: string = PUBLIC_GAME_URL,
): ShareScoreResult {
  const total = round.shuffledTeachers.length;
  const roundsTaken = Math.max(1, round.roundAttempts || round.roundHistory.length || 1);
  const isFirstTry = roundsTaken === 1 && round.isComplete;
  const roundRows = buildRoundRows(round);
  const emojiGrid = roundRows.join('\n');

  const headline = isFirstTry
    ? 'Solved in 1 Round — First-Try Showstopper!'
    : `Solved in ${roundsTaken} Rounds!`;

  const shareHeadline = isFirstTry
    ? `${total}/${total} First-Try Showstopper! (1 Round)`
    : `All ${total} Matched in ${roundsTaken} Rounds!`;

  const shareText = `🎄 Match The Teacher To Their Christmas Tree: ${shareHeadline}\n${emojiGrid}\nPlay: ${shareUrl}`;

  return {
    total,
    roundsTaken,
    isFirstTry,
    roundRows,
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
    const bestRounds =
      typeof parsed.bestRounds === 'number' && parsed.bestRounds >= 1
        ? parsed.bestRounds
        : null;
    return {
      roundsPlayed: typeof parsed.roundsPlayed === 'number' ? parsed.roundsPlayed : 0,
      bestRounds,
      bestScoreLabel:
        bestRounds !== null
          ? `${bestRounds} ${bestRounds === 1 ? 'Round' : 'Rounds'}`
          : '—',
      firstTryWins:
        typeof parsed.firstTryWins === 'number' ? parsed.firstTryWins : 0,
    };
  } catch {
    return EMPTY_PERSONAL_BESTS;
  }
}

export function computeNextPersonalBests(
  prev: PersonalBests,
  round: RoundState,
): { next: PersonalBests; isNewBest: boolean } {
  const roundsTaken = Math.max(1, round.roundAttempts || round.roundHistory.length || 1);
  const isFirstTry = roundsTaken === 1 && round.isComplete;

  let isNewBest = false;
  let bestRounds = prev.bestRounds;
  let bestScoreLabel = prev.bestScoreLabel;

  if (prev.roundsPlayed === 0 || bestRounds === null || roundsTaken < bestRounds) {
    bestRounds = roundsTaken;
    bestScoreLabel = `${roundsTaken} ${roundsTaken === 1 ? 'Round' : 'Rounds'}`;
    isNewBest = true;
  }

  const next: PersonalBests = {
    roundsPlayed: prev.roundsPlayed + 1,
    bestRounds,
    bestScoreLabel,
    firstTryWins: prev.firstTryWins + (isFirstTry ? 1 : 0),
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
