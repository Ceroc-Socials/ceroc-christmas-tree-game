import { RotateCcw, Share2, Volume2, VolumeX } from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import { AmbientBackdrop, HeaderFairyLights } from './components/AmbientBackdrop';
import { ResilientImage } from './components/ResilientImage';
import { ResultsModal } from './components/ResultsModal';
import { Snowfall } from './components/Snowfall';
import { TeacherCard } from './components/TeacherCard';
import { TreeCard } from './components/TreeCard';
import { TreeLightboxModal } from './components/TreeLightboxModal';

const HostPasscodeModal = lazy(() =>
  import('./components/HostPasscodeModal').then((m) => ({
    default: m.HostPasscodeModal,
  })),
);
const ManageTeachersModal = lazy(() =>
  import('./components/ManageTeachersModal').then((m) => ({
    default: m.ManageTeachersModal,
  })),
);
import { createInitialRoundState, roundReducer } from './game/matchLogic';
import { createDefaultRoster, DEFAULT_BADGE_LOGO_URL } from './game/sampleRoster';
import { GameMode, PersonalBests, RosterConfig, TeacherEntry } from './game/types';
import { shouldOpenHostGateFromUrl } from './utils/hostGate';
import {
  computeNextPersonalBests,
  loadPersonalBests,
  savePersonalBests,
} from './utils/shareScore';
import { playTone, triggerHaptic } from './utils/sound';

export default function App() {
  // All roster edits remain strictly ephemeral in client-side state for this
  // active browser session; zero personal data is stored or tracked.
  const [roster, setRoster] = useState<RosterConfig>(() => createDefaultRoster());
  const [round, dispatch] = useReducer(roundReducer, roster, (initialRoster) =>
    createInitialRoundState(initialRoster, 'instant'),
  );

  const [draggedTeacherId, setDraggedTeacherId] = useState<string | null>(null);
  const [dragOverTreeId, setDragOverTreeId] = useState<string | null>(null);

  // Muted-by-default Web Audio chime toggle
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  // Subtle falling snow background toggle
  const [isSnowEnabled, setIsSnowEnabled] = useState(true);

  // Tree photo lightbox
  const [inspectedTreeId, setInspectedTreeId] = useState<string | null>(null);
  const lightboxOpenerRef = useRef<HTMLButtonElement | null>(null);

  // Progressive stagger reveal for "Reveal at the end" mode (300ms per card)
  const [revealedCount, setRevealedCount] = useState(0);

  // Results & Share Modal + Local Device Personal Bests
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [personalBests, setPersonalBests] = useState<PersonalBests>(() =>
    loadPersonalBests(),
  );
  const [isNewBest, setIsNewBest] = useState(false);
  const scoredRoundRef = useRef(false);

  // Discreet host gate state (UI convenience only; never persisted)
  const [isHostUnlocked, setIsHostUnlocked] = useState(false);
  const [isPasscodeOpen, setIsPasscodeOpen] = useState(() =>
    typeof window !== 'undefined'
      ? shouldOpenHostGateFromUrl(window.location.search, window.location.hash)
      : false,
  );
  const [isManageOpen, setIsManageOpen] = useState(false);

  const totalPairs = round.shuffledTeachers.length;
  const totalTrees = round.shuffledTrees.length;
  const instantMatchedCount = Object.keys(round.instantMatches).length;
  const isInstantComplete = totalPairs > 0 && instantMatchedCount === totalPairs;
  const endPlacedCount = Object.keys(round.endPlacements).length;
  const isEndChecked = Boolean(round.endScore);
  const isEndRevealFinished = isEndChecked && revealedCount >= totalTrees;

  useEffect(() => {
    const complete = round.mode === 'instant' ? isInstantComplete : isEndRevealFinished;
    document.body.dataset.state = complete ? 'gameover' : 'playing';
  }, [round.mode, isInstantComplete, isEndRevealFinished]);

  // Tactile haptics + gated Web Audio chime feedback on gameplay actions
  useEffect(() => {
    if (round.lastOutcome !== 'none') {
      triggerHaptic(round.lastOutcome);
      playTone(round.lastOutcome, isSoundEnabled);
    }
  }, [
    round.lastOutcome,
    round.instantAttempts,
    round.endPlacements,
    round.endScore,
    isSoundEnabled,
  ]);

  // Staggered 300ms X-Factor payoff reveal for "Reveal at the end" mode
  useEffect(() => {
    if (round.mode !== 'end-of-round' || !round.endScore) {
      setRevealedCount(0);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || totalTrees === 0) {
      setRevealedCount(totalTrees);
      return;
    }

    setRevealedCount(0);
    let current = 0;
    const intervalId = window.setInterval(() => {
      current += 1;
      setRevealedCount(current);
      if (current >= totalTrees) {
        window.clearInterval(intervalId);
      }
    }, 300);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [round.mode, round.endScore, totalTrees]);

  // Record personal bests & open ResultsModal once completion/reveal settles
  useEffect(() => {
    const completed = round.mode === 'instant' ? isInstantComplete : isEndRevealFinished;
    if (!completed) {
      scoredRoundRef.current = false;
      return;
    }
    if (scoredRoundRef.current) return;
    scoredRoundRef.current = true;

    setPersonalBests((prev) => {
      const { next, isNewBest: beaten } = computeNextPersonalBests(prev, round);
      savePersonalBests(next);
      setIsNewBest(beaten);
      return next;
    });

    const delayMs = round.mode === 'instant' ? 320 : 380;
    const timerId = window.setTimeout(() => {
      if (round.mode === 'end-of-round') {
        triggerHaptic('win');
        playTone('win', isSoundEnabled);
      }
      setIsResultsOpen(true);
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    round,
    isInstantComplete,
    isEndRevealFinished,
    isSoundEnabled,
  ]);

  // Escape clears active teacher selection when no overlay dialog is open
  useEffect(() => {
    const anyOverlayOpen =
      Boolean(inspectedTreeId) || isResultsOpen || isPasscodeOpen || isManageOpen;
    if (anyOverlayOpen || !round.selectedTeacherId) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dispatch({ type: 'SELECT_TEACHER', teacherId: null });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectedTreeId, isResultsOpen, isPasscodeOpen, isManageOpen, round.selectedTeacherId]);

  const matchedTeacherIds = useMemo(
    () => new Set(Object.values(round.instantMatches)),
    [round.instantMatches],
  );

  const placedTreeByTeacherId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [treeId, teacherId] of Object.entries(round.endPlacements)) {
      const tree = round.shuffledTrees.find((tr) => tr.id === treeId);
      if (tree) {
        map[teacherId] = tree.label;
      }
    }
    return map;
  }, [round.endPlacements, round.shuffledTrees]);

  const teachersById = useMemo(() => {
    const map: Record<string, TeacherEntry> = {};
    for (const t of round.shuffledTeachers) {
      map[t.id] = t;
    }
    return map;
  }, [round.shuffledTeachers]);

  const correctTeacherByTreeId = useMemo(() => {
    const map: Record<string, TeacherEntry> = {};
    for (const t of round.shuffledTeachers) {
      map[t.assignedTreeId] = t;
    }
    return map;
  }, [round.shuffledTeachers]);

  const { pairNumberByTreeId, pairNumberByTeacherId } = useMemo(() => {
    const treeNums: Record<string, number> = {};
    const teacherNums: Record<string, number> = {};
    const source = round.mode === 'instant' ? round.instantMatches : round.endPlacements;
    let index = 1;
    for (const [treeId, teacherId] of Object.entries(source)) {
      treeNums[treeId] = index;
      teacherNums[teacherId] = index;
      index += 1;
    }
    return { pairNumberByTreeId: treeNums, pairNumberByTeacherId: teacherNums };
  }, [round.mode, round.instantMatches, round.endPlacements]);

  const selectedTeacher = round.selectedTeacherId
    ? teachersById[round.selectedTeacherId]
    : undefined;

  const startNewRound = (nextRoster: RosterConfig = roster, nextMode?: GameMode) => {
    setDraggedTeacherId(null);
    setDragOverTreeId(null);
    setRevealedCount(0);
    setIsResultsOpen(false);
    setIsNewBest(false);
    scoredRoundRef.current = false;
    dispatch({ type: 'RESET_ROUND', roster: nextRoster, mode: nextMode });
  };

  const handleModeChange = (nextMode: GameMode) => {
    if (nextMode === round.mode) return;
    startNewRound(roster, nextMode);
  };

  const handleSelectTeacher = (teacherId: string) => {
    dispatch({ type: 'SELECT_TEACHER', teacherId });
  };

  const handleSelectTree = (treeId: string) => {
    if (round.selectedTeacherId) {
      dispatch({
        type: 'PAIR_TEACHER_TREE',
        teacherId: round.selectedTeacherId,
        treeId,
      });
      return;
    }
    if (round.mode === 'end-of-round' && !round.endScore && round.endPlacements[treeId]) {
      dispatch({ type: 'SELECT_TEACHER', teacherId: round.endPlacements[treeId] });
    }
  };

  const handleInspectTree = (treeId: string, opener: HTMLButtonElement) => {
    lightboxOpenerRef.current = opener;
    setInspectedTreeId(treeId);
  };

  const handleCloseLightbox = () => {
    setInspectedTreeId(null);
    window.requestAnimationFrame(() => {
      lightboxOpenerRef.current?.focus();
    });
  };

  const handleDragStart = (e: DragEvent<HTMLElement>, teacherId: string) => {
    e.dataTransfer.setData('text/plain', teacherId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTeacherId(teacherId);
    if (round.selectedTeacherId !== teacherId) {
      dispatch({ type: 'SELECT_TEACHER', teacherId });
    }
  };

  const handleDragEnd = () => {
    setDraggedTeacherId(null);
    setDragOverTreeId(null);
  };

  const handleDragOverTree = (e: DragEvent<HTMLDivElement>, treeId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTreeId !== treeId) {
      setDragOverTreeId(treeId);
    }
  };

  const handleDragLeaveTree = (treeId: string) => {
    if (dragOverTreeId === treeId) {
      setDragOverTreeId(null);
    }
  };

  const handleDropOnTree = (e: DragEvent<HTMLDivElement>, treeId: string) => {
    e.preventDefault();
    const teacherId = e.dataTransfer.getData('text/plain') || draggedTeacherId;
    setDraggedTeacherId(null);
    setDragOverTreeId(null);
    if (teacherId) {
      dispatch({ type: 'PAIR_TEACHER_TREE', teacherId, treeId });
    }
  };

  const handleSaveRoster = (nextRoster: RosterConfig) => {
    setRoster(nextRoster);
    startNewRound(nextRoster);
  };

  const handleOpenHostControls = () => {
    if (isHostUnlocked) {
      setIsManageOpen(true);
    } else {
      setIsPasscodeOpen(true);
    }
  };

  const handlePasscodeUnlock = () => {
    setIsHostUnlocked(true);
    setIsPasscodeOpen(false);
    setIsManageOpen(true);
  };

  const handleLockHost = () => {
    setIsHostUnlocked(false);
    setIsManageOpen(false);
  };

  const progressText =
    round.mode === 'instant'
      ? `${instantMatchedCount} / ${totalPairs} Matched`
      : round.endScore
        ? isEndRevealFinished
          ? `Score: ${round.endScore.score} / ${round.endScore.total}`
          : `Revealing ${revealedCount} / ${totalTrees}...`
        : `${endPlacedCount} / ${totalPairs} Placed`;

  const liveAnnouncement = useMemo(() => {
    if (round.lastOutcome === 'win') {
      return round.mode === 'instant'
        ? `All ${totalPairs} teachers matched to their Christmas trees.`
        : `Round finished. You scored ${round.endScore?.score ?? 0} out of ${totalPairs}.`;
    }
    if (round.lastOutcome === 'match') {
      return `Match confirmed. ${instantMatchedCount} of ${totalPairs} matched.`;
    }
    if (round.lastOutcome === 'wrong') {
      return 'Not a match. Try pairing another tree.';
    }
    if (round.lastOutcome === 'place') {
      return `Teacher placed. ${endPlacedCount} of ${totalPairs} placed.`;
    }
    if (selectedTeacher) {
      return `Selected ${selectedTeacher.name}. Choose a Christmas tree to pair.`;
    }
    return '';
  }, [
    round.lastOutcome,
    round.mode,
    round.endScore,
    totalPairs,
    instantMatchedCount,
    endPlacedCount,
    selectedTeacher,
  ]);

  const teacherGridCols =
    totalPairs <= 2 ? 'grid-cols-2 max-w-md' : 'grid-cols-3 lg:grid-cols-3';

  const treeGridCols =
    totalPairs <= 2
      ? 'grid-cols-2 max-w-lg'
      : totalPairs >= 7
        ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
        : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="relative min-h-screen bg-[#09090C] text-white flex flex-col">
      <AmbientBackdrop />
      <Snowfall enabled={isSnowEnabled} />

      {/* Screen-reader live match feedback */}
      <div aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Clean Single-Row Player Header with delicate fairy-light dots and warm shimmer divider */}
      <header className="relative z-10 pt-3 sm:pt-2.5">
        <HeaderFairyLights />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Official Ceroc logo kept untouched with generous breathing room */}
            <div className="h-12 sm:h-14 w-auto px-0.5 shrink-0 flex items-center justify-center">
              <ResilientImage
                src={roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL}
                alt="Ceroc logo"
                fallbackLabel="Ceroc"
                width={625}
                height={696}
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] uppercase leading-[0.95] text-white text-balance [text-shadow:0_0_24px_rgba(248,123,3,0.38),0_2px_10px_rgba(255,209,128,0.18)]">
                Match The Teacher To Their Christmas Tree
              </h1>
              <p className="text-xs sm:text-sm font-medium text-[#FFA956] mt-1">
                Tap a teacher then tap their Christmas tree, or drag portraits on desktop.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setIsSnowEnabled((prev) => !prev)}
              aria-pressed={isSnowEnabled}
              aria-label={isSnowEnabled ? 'Turn falling snow off' : 'Turn falling snow on'}
              data-testid="snow-toggle"
              className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold tracking-wide inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
                isSnowEnabled
                  ? 'bg-[#171316] border-[rgba(255,215,160,0.22)] text-[#FFD180] hover:text-white hover:border-[#FFD180]/50'
                  : 'bg-[#121013] border-white/10 text-neutral-400 hover:text-neutral-200 hover:border-white/25'
              }`}
            >
              {isSnowEnabled ? 'SNOW: ON' : 'SNOW: OFF'}
            </button>

            <button
              type="button"
              onClick={() => setIsSoundEnabled((prev) => !prev)}
              aria-pressed={isSoundEnabled}
              aria-label={isSoundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              data-testid="sound-toggle"
              className={`min-w-[44px] min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isSoundEnabled
                  ? 'bg-[#221814] border-[#F87B03] text-[#FFA956]'
                  : 'bg-[#171316] border-[rgba(255,215,160,0.16)] text-neutral-300 hover:text-white hover:border-[#FFA956]/40'
              }`}
            >
              {isSoundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F87B03]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isSoundEnabled ? 'Sound on' : 'Muted'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => startNewRound(roster)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-white text-black hover:bg-[#FFD180] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_18px_rgba(255,209,128,0.18)]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play again
            </button>
          </div>
        </div>

        {/* Crisp white divider with warm champagne-gold / orange festive shimmer underline */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-[1px] w-full bg-gradient-to-r from-white/15 via-white/75 to-white/15" />
          <div className="header-gold-shimmer h-[2px] w-2/3 sm:w-1/2 mx-auto bg-gradient-to-r from-transparent via-[#FFD180]/90 via-[#F87B03]/85 to-transparent" />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 pb-24 sm:pb-8 space-y-5">
        {/* Mode & Progress Toolbar */}
        <section
          aria-label="Game controls"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[rgba(255,215,160,0.14)]"
        >
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#171316] border border-[rgba(255,215,160,0.14)] w-fit">
            <button
              type="button"
              onClick={() => handleModeChange('instant')}
              aria-pressed={round.mode === 'instant'}
              className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                round.mode === 'instant'
                  ? 'bg-[#F87B03] text-black font-bold shadow-[0_0_16px_rgba(248,123,3,0.35)]'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Instant check
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('end-of-round')}
              aria-pressed={round.mode === 'end-of-round'}
              className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                round.mode === 'end-of-round'
                  ? 'bg-[#F87B03] text-black font-bold shadow-[0_0_16px_rgba(248,123,3,0.35)]'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Reveal at the end
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 flex-wrap">
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              <span
                data-testid="progress-counter"
                className="inline-flex items-center gap-1.5 text-[#FFD180]"
              >
                <span aria-hidden="true" className="text-[#D6336C]">✦</span>
                {progressText}
              </span>
              {round.mode === 'instant' && round.instantAttempts > 0 && (
                <>
                  <span aria-hidden="true" className="text-neutral-600">
                    ·
                  </span>
                  <span className="text-neutral-300">
                    {round.instantAttempts} {round.instantAttempts === 1 ? 'guess' : 'guesses'}
                  </span>
                </>
              )}
            </div>

            {round.mode === 'end-of-round' && !round.endScore && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'CHECK_SCORE' })}
                disabled={endPlacedCount < totalPairs || totalPairs === 0}
                className={`px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                  totalPairs > 0 && endPlacedCount === totalPairs
                    ? 'bg-[#D6336C] hover:bg-[#b82759] text-white cursor-pointer shadow-[0_0_20px_rgba(214,51,108,0.35)]'
                    : 'bg-[#1D181B] text-neutral-400 border border-white/10 cursor-not-allowed'
                }`}
              >
                Reveal matches
              </button>
            )}
          </div>
        </section>

        {/* Inline Summary Banner (when round is complete and ResultsModal was dismissed to inspect board) */}
        {((round.mode === 'instant' && isInstantComplete) ||
          (round.mode === 'end-of-round' && isEndRevealFinished && round.endScore)) && (
          <section
            aria-live="polite"
            data-testid="round-summary"
            className="rounded-xl bg-[#191316] border border-[#FFD180]/40 shadow-[0_0_28px_rgba(214,51,108,0.2)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display text-3xl uppercase leading-none text-[#FFD180] tabular-nums">
                {round.mode === 'instant'
                  ? `✦ All ${totalPairs} Matched`
                  : `✦ You Scored ${round.endScore?.score ?? 0} / ${totalPairs}`}
              </h2>
              <p className="text-sm text-neutral-200 mt-1 tabular-nums">
                {round.mode === 'instant'
                  ? `Completed in ${round.instantAttempts} ${
                      round.instantAttempts === 1 ? 'guess' : 'guesses'
                    }.`
                  : round.endScore?.score === totalPairs
                    ? 'Full house — every teacher matched to their Christmas tree.'
                    : 'Every tree’s true teacher and festive clue is unlocked below.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => setIsResultsOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                Share score
              </button>
              <button
                type="button"
                onClick={() => startNewRound(roster)}
                data-start="true"
                className="px-5 py-2.5 min-h-[44px] rounded-lg bg-white hover:bg-[#FFD180] text-black text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Play again
              </button>
            </div>
          </section>
        )}

        {totalPairs === 0 ? (
          <section className="rounded-xl bg-[#16161B] border border-white/10 p-8 text-center space-y-3">
            <h2 className="font-display text-3xl uppercase text-white">
              No Pairs Ready Yet
            </h2>
            <p className="text-sm text-neutral-300">
              Select Edit Roster in the footer below to add teacher and Christmas tree pairs.
            </p>
          </section>
        ) : (
          /* Responsive Matching Grid: Teachers + Christmas Trees */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
            {/* Teachers Column */}
            <section aria-labelledby="teachers-heading" className="lg:col-span-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="teachers-heading"
                  className="font-display text-2xl sm:text-3xl uppercase text-white whitespace-nowrap shrink-0"
                >
                  Teachers
                </h2>
                <span className="text-xs text-neutral-400 text-right truncate">
                  {selectedTeacher
                    ? `Placing: ${selectedTeacher.name}`
                    : 'Tap or drag a portrait'}
                </span>
              </div>

              <div className={`grid gap-2.5 sm:gap-3 ${teacherGridCols}`}>
                {round.shuffledTeachers.map((teacher) => (
                  <TeacherCard
                    key={teacher.id}
                    teacher={teacher}
                    isSelected={round.selectedTeacherId === teacher.id}
                    isMatched={
                      round.mode === 'instant' && matchedTeacherIds.has(teacher.id)
                    }
                    placedTreeLabel={
                      round.mode === 'end-of-round'
                        ? placedTreeByTeacherId[teacher.id]
                        : undefined
                    }
                    pairNumber={pairNumberByTeacherId[teacher.id]}
                    onSelect={handleSelectTeacher}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  />
                ))}
              </div>
            </section>

            {/* Christmas Trees Column */}
            <section aria-labelledby="trees-heading" className="lg:col-span-7 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="trees-heading"
                  className="font-display text-2xl sm:text-3xl uppercase text-white whitespace-nowrap shrink-0"
                >
                  Christmas Trees
                </h2>
                <span className="text-xs text-[#FFA956]/85 text-right truncate">
                  {round.mode === 'end-of-round' &&
                  !round.endScore &&
                  endPlacedCount < totalPairs
                    ? `Place all ${totalPairs} · Tap zoom to inspect`
                    : 'Tap zoom to inspect ornaments'}
                </span>
              </div>

              <div className={`grid gap-3.5 sm:gap-4 ${treeGridCols}`}>
                {round.shuffledTrees.map((tree, idx) => {
                  const matchedTeacherId = round.instantMatches[tree.id];
                  const placedTeacherId = round.endPlacements[tree.id];
                  return (
                    <TreeCard
                      key={tree.id}
                      tree={tree}
                      mode={round.mode}
                      canAcceptSelection={Boolean(round.selectedTeacherId)}
                      isDragTarget={dragOverTreeId === tree.id}
                      matchedTeacher={
                        matchedTeacherId ? teachersById[matchedTeacherId] : undefined
                      }
                      placedTeacher={
                        placedTeacherId ? teachersById[placedTeacherId] : undefined
                      }
                      correctTeacher={correctTeacherByTreeId[tree.id]}
                      pairNumber={pairNumberByTreeId[tree.id]}
                      wrongFeedback={round.wrongFeedbackByTree[tree.id]}
                      endOfRoundCorrect={round.endScore?.resultsByTreeId[tree.id]}
                      isChecked={isEndChecked}
                      isRevealed={isEndChecked && idx < revealedCount}
                      onSelectTree={handleSelectTree}
                      onInspectTree={handleInspectTree}
                      onRetryWrong={(id) => dispatch({ type: 'RETRY_WRONG', treeId: id })}
                      onRemovePlaced={(id) =>
                        dispatch({ type: 'REMOVE_PLACED', treeId: id })
                      }
                      onDragStartPlaced={handleDragStart}
                      onDragEndPlaced={handleDragEnd}
                      onDragOver={handleDragOverTree}
                      onDragLeave={handleDragLeaveTree}
                      onDrop={handleDropOnTree}
                    />
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Reassuring Privacy Footer & Discreet Builder Separation */}
      <footer className="relative z-10 border-t border-[rgba(255,215,160,0.1)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 text-xs text-neutral-400">
          <div className="space-y-0.5">
            <div className="font-medium text-neutral-300">
              {roster.seasonTitle || 'Ceroc Christmas Party Game'}
            </div>
            <p className="text-neutral-400 leading-relaxed">
              No accounts or personal data are collected or stored on any server, and no ad or tracking cookies are used.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenHostControls}
            data-testid="edit-roster-trigger"
            className="min-h-[36px] px-2.5 self-start sm:self-center text-xs font-medium text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isHostUnlocked ? 'Edit Roster (unlocked)' : 'Edit Roster'}
          </button>
        </div>
      </footer>

      {/* Mobile One-Thumb Sticky Placing Prompt (no backdrop-blur for smooth mobile performance) */}
      {selectedTeacher && (
        <div
          data-testid="mobile-placing-bar"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#171215] border-t-2 border-[#D6336C] shadow-[0_-6px_24px_rgba(0,0,0,0.6)] px-4 py-2.5 flex items-center justify-between gap-3"
        >
          <p className="text-xs leading-snug font-semibold text-white">
            Placing: <span className="text-[#FFD180]">{selectedTeacher.name}</span> — tap a tree or tap again to cancel
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SELECT_TEACHER', teacherId: null })}
            className="px-3.5 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Full-Screen Tree Ornament Lightbox */}
      <TreeLightboxModal
        trees={round.shuffledTrees}
        activeTreeId={inspectedTreeId}
        onSelectTreeId={setInspectedTreeId}
        onClose={handleCloseLightbox}
      />

      {/* End-of-Round / Victory Share & Personal Bests Modal */}
      <ResultsModal
        isOpen={isResultsOpen}
        round={round}
        personalBests={personalBests}
        isNewBest={isNewBest}
        onClose={() => setIsResultsOpen(false)}
        onPlayAgain={() => startNewRound(roster)}
      />

      {/* Lazy-Loaded Host Gate & Management Modals */}
      <Suspense fallback={null}>
        {isPasscodeOpen && (
          <HostPasscodeModal
            isOpen={isPasscodeOpen}
            onClose={() => setIsPasscodeOpen(false)}
            onUnlock={handlePasscodeUnlock}
          />
        )}
        {isManageOpen && (
          <ManageTeachersModal
            isOpen={isManageOpen}
            roster={roster}
            onClose={() => setIsManageOpen(false)}
            onSave={handleSaveRoster}
            onLockHost={handleLockHost}
          />
        )}
      </Suspense>
    </div>
  );
}
