import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useReducer, useState, type DragEvent } from 'react';
import { HostPasscodeModal } from './components/HostPasscodeModal';
import { ManageTeachersModal } from './components/ManageTeachersModal';
import { ResilientImage } from './components/ResilientImage';
import { TeacherCard } from './components/TeacherCard';
import { TreeCard } from './components/TreeCard';
import { createInitialRoundState, roundReducer } from './game/matchLogic';
import { createDefaultRoster, DEFAULT_BADGE_LOGO_URL } from './game/sampleRoster';
import { GameMode, RosterConfig, TeacherEntry } from './game/types';
import { shouldOpenHostGateFromUrl } from './utils/hostGate';
import { playTone } from './utils/sound';

export default function App() {
  // All roster edits remain strictly ephemeral in client-side state for this
  // active browser session; zero personal data is stored or tracked.
  const [roster, setRoster] = useState<RosterConfig>(() => createDefaultRoster());
  const [round, dispatch] = useReducer(roundReducer, roster, (initialRoster) =>
    createInitialRoundState(initialRoster, 'instant'),
  );

  const [draggedTeacherId, setDraggedTeacherId] = useState<string | null>(null);
  const [dragOverTreeId, setDragOverTreeId] = useState<string | null>(null);

  // Discreet host gate state (UI convenience only; never persisted)
  const [isHostUnlocked, setIsHostUnlocked] = useState(false);
  const [isPasscodeOpen, setIsPasscodeOpen] = useState(() =>
    typeof window !== 'undefined'
      ? shouldOpenHostGateFromUrl(window.location.search, window.location.hash)
      : false,
  );
  const [isManageOpen, setIsManageOpen] = useState(false);

  const totalPairs = round.shuffledTeachers.length;
  const instantMatchedCount = Object.keys(round.instantMatches).length;
  const isInstantComplete = totalPairs > 0 && instantMatchedCount === totalPairs;
  const endPlacedCount = Object.keys(round.endPlacements).length;
  const isEndComplete = Boolean(round.endScore);

  useEffect(() => {
    const complete = round.mode === 'instant' ? isInstantComplete : isEndComplete;
    document.body.dataset.state = complete ? 'gameover' : 'playing';
  }, [round.mode, isInstantComplete, isEndComplete]);

  useEffect(() => {
    if (round.lastOutcome !== 'none') {
      playTone(round.lastOutcome);
    }
  }, [round.lastOutcome, round.instantAttempts, round.endPlacements, round.endScore]);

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

  const selectedTeacher = round.selectedTeacherId
    ? teachersById[round.selectedTeacherId]
    : undefined;

  const startNewRound = (nextRoster: RosterConfig = roster, nextMode?: GameMode) => {
    setDraggedTeacherId(null);
    setDragOverTreeId(null);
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

  const handleDragStart = (e: DragEvent<HTMLButtonElement>, teacherId: string) => {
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
        ? `Score: ${round.endScore.score} / ${round.endScore.total}`
        : `${endPlacedCount} / ${totalPairs} Placed`;

  const teacherGridCols =
    totalPairs <= 2 ? 'grid-cols-2 max-w-md' : 'grid-cols-3 lg:grid-cols-3';

  const treeGridCols =
    totalPairs <= 2
      ? 'grid-cols-2 max-w-lg'
      : totalPairs >= 7
        ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'
        : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col">
      {/* Clean Player Header */}
      <header className="border-b border-white/10 bg-[#0B0B0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            {/* Official Ceroc logo placed cleanly against dark header surface without stretching or clipping */}
            <div className="h-12 sm:h-14 w-auto shrink-0 flex items-center justify-center">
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
              <h1 className="font-display text-2xl sm:text-4xl lg:text-[40px] uppercase leading-[0.95] text-white text-balance">
                Match The Teacher To Their Christmas Tree
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 mt-1">
                Drag a teacher portrait onto a tree, or tap a teacher then tap their Christmas tree.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => startNewRound(roster)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-white text-black hover:bg-[#FFA956] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play again
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 pb-20 sm:pb-8 space-y-5">
        {/* Mode & Progress Toolbar */}
        <section
          aria-label="Game controls"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/10"
        >
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#16161B] w-fit">
            <button
              type="button"
              onClick={() => handleModeChange('instant')}
              aria-pressed={round.mode === 'instant'}
              className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                round.mode === 'instant'
                  ? 'bg-[#F87B03] text-black'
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
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              End-of-round score
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 flex-wrap">
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              <span data-testid="progress-counter" className="text-[#FFA956]">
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
                    ? 'bg-[#D6336C] hover:bg-[#b82759] text-white cursor-pointer'
                    : 'bg-[#1D1D24] text-neutral-400 cursor-not-allowed'
                }`}
              >
                Check score
              </button>
            )}
          </div>
        </section>

        {/* Round Completion / Score Summary */}
        {round.mode === 'instant' && isInstantComplete && (
          <section
            aria-live="polite"
            data-testid="round-summary"
            className="rounded-xl bg-[#16161B] border border-[#F87B03]/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display text-3xl uppercase leading-none text-[#FFA956]">
                All {totalPairs} Matched
              </h2>
              <p className="text-sm text-neutral-200 mt-1 tabular-nums">
                Completed in {round.instantAttempts}{' '}
                {round.instantAttempts === 1 ? 'guess' : 'guesses'}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startNewRound(roster)}
              data-start="true"
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-white text-sm font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              Play again
            </button>
          </section>
        )}

        {round.mode === 'end-of-round' && round.endScore && (
          <section
            aria-live="polite"
            data-testid="round-summary"
            className="rounded-xl bg-[#16161B] border border-[#D6336C]/60 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display text-3xl uppercase leading-none text-white tabular-nums">
                You Scored {round.endScore.score} / {round.endScore.total}
              </h2>
              <p className="text-sm text-neutral-200 mt-1">
                {round.endScore.score === round.endScore.total
                  ? 'Full house — every teacher matched to their tree.'
                  : 'Check the cards below to see which pairs were right.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startNewRound(roster)}
              data-start="true"
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#D6336C] hover:bg-[#b82759] text-white text-sm font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              Play again
            </button>
          </section>
        )}

        {totalPairs === 0 ? (
          <section className="rounded-xl bg-[#16161B] border border-white/10 p-8 text-center space-y-3">
            <h2 className="font-display text-3xl uppercase text-white">
              No Pairs Ready Yet
            </h2>
            <p className="text-sm text-neutral-300">
              Open Host controls below to add teacher and Christmas tree pairs.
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
                  className="font-display text-2xl sm:text-3xl uppercase text-white"
                >
                  Teachers
                </h2>
                <span className="text-xs text-neutral-400">
                  {selectedTeacher
                    ? `Selected: ${selectedTeacher.name}`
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
                  className="font-display text-2xl sm:text-3xl uppercase text-white"
                >
                  Christmas Trees
                </h2>
                <span className="text-xs text-neutral-400">
                  {round.mode === 'end-of-round' &&
                  !round.endScore &&
                  endPlacedCount < totalPairs
                    ? `Place all ${totalPairs} to check your score`
                    : 'Drop or tap here to pair'}
                </span>
              </div>

              <div className={`grid gap-3.5 sm:gap-4 ${treeGridCols}`}>
                {round.shuffledTrees.map((tree) => {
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
                      wrongFeedback={round.wrongFeedbackByTree[tree.id]}
                      endOfRoundCorrect={round.endScore?.resultsByTreeId[tree.id]}
                      isChecked={Boolean(round.endScore)}
                      onSelectTree={handleSelectTree}
                      onRetryWrong={(id) => dispatch({ type: 'RETRY_WRONG', treeId: id })}
                      onRemovePlaced={(id) =>
                        dispatch({ type: 'REMOVE_PLACED', treeId: id })
                      }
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

      {/* Discreet Footer Host Access */}
      <footer className="border-t border-white/5 bg-[#0B0B0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4 text-xs text-neutral-500">
          <span>Ceroc Christmas Party Game</span>
          <button
            type="button"
            onClick={handleOpenHostControls}
            className="min-h-[36px] px-2 text-xs text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
          >
            {isHostUnlocked ? 'Host controls (unlocked)' : 'Host controls'}
          </button>
        </div>
      </footer>

      {/* Mobile Tap-to-Match Selection Prompt */}
      {selectedTeacher && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#16161B] border-t border-[#D6336C] px-4 py-2.5 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-white truncate">
            Selected: <span className="text-[#FFA956]">{selectedTeacher.name}</span> — tap a tree
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SELECT_TEACHER', teacherId: null })}
            className="px-3 py-1.5 min-h-[36px] rounded-md bg-white/10 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* Discreet Host Passcode Modal */}
      <HostPasscodeModal
        isOpen={isPasscodeOpen}
        onClose={() => setIsPasscodeOpen(false)}
        onUnlock={handlePasscodeUnlock}
      />

      {/* Staff / Host Manage Teachers Modal */}
      <ManageTeachersModal
        isOpen={isManageOpen}
        roster={roster}
        onClose={() => setIsManageOpen(false)}
        onSave={handleSaveRoster}
        onLockHost={handleLockHost}
      />
    </div>
  );
}
