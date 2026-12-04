import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import { ManageTeachersModal } from './components/ManageTeachersModal';
import { TeacherCard } from './components/TeacherCard';
import { TreeCard } from './components/TreeCard';
import {
  buildShuffledBoard,
  calculateEndOfRoundScore,
  evaluateInstantGuess,
  placeTeacherOnTree,
  removeTeacherFromTree,
} from './game/matchLogic';
import { DEFAULT_BADGE_LOGO_URL } from './game/sampleRoster';
import {
  EndOfRoundScore,
  GameMode,
  InstantWrongFeedback,
  RosterConfig,
  TeacherEntry,
  TreeEntry,
} from './game/types';
import { playTone } from './utils/sound';
import { loadRosterConfig, saveRosterConfig } from './utils/storage';

export default function App() {
  const [roster, setRoster] = useState<RosterConfig>(() => loadRosterConfig());
  const [mode, setMode] = useState<GameMode>('instant');

  const [shuffledTeachers, setShuffledTeachers] = useState<TeacherEntry[]>([]);
  const [shuffledTrees, setShuffledTrees] = useState<TreeEntry[]>([]);

  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  const [draggedTeacherId, setDraggedTeacherId] = useState<string | null>(null);
  const [dragOverTreeId, setDragOverTreeId] = useState<string | null>(null);

  // Instant check state: treeId -> teacherId for confirmed matches
  const [instantMatches, setInstantMatches] = useState<Record<string, string>>({});
  const [wrongFeedbackByTree, setWrongFeedbackByTree] = useState<
    Record<string, InstantWrongFeedback>
  >({});
  const [instantAttempts, setInstantAttempts] = useState(0);

  // End-of-round state: treeId -> teacherId
  const [endPlacements, setEndPlacements] = useState<Record<string, string>>({});
  const [endScore, setEndScore] = useState<EndOfRoundScore | null>(null);

  const [isManageOpen, setIsManageOpen] = useState(false);

  const startNewRound = useCallback((activeRoster: RosterConfig) => {
    const activeTreeIds = new Set(activeRoster.teachers.map((t) => t.assignedTreeId));
    const roundTrees = activeRoster.trees.filter((tr) => activeTreeIds.has(tr.id));
    const { shuffledTeachers: nextTeachers, shuffledTrees: nextTrees } = buildShuffledBoard(
      activeRoster.teachers,
      roundTrees,
    );
    setShuffledTeachers(nextTeachers);
    setShuffledTrees(nextTrees);
    setSelectedTeacherId(null);
    setDraggedTeacherId(null);
    setDragOverTreeId(null);
    setInstantMatches({});
    setWrongFeedbackByTree({});
    setInstantAttempts(0);
    setEndPlacements({});
    setEndScore(null);
  }, []);

  useEffect(() => {
    startNewRound(roster);
  }, [roster, startNewRound]);

  const totalPairs = shuffledTeachers.length;
  const instantMatchedCount = Object.keys(instantMatches).length;
  const isInstantComplete = totalPairs > 0 && instantMatchedCount === totalPairs;
  const endPlacedCount = Object.keys(endPlacements).length;
  const isEndComplete = Boolean(endScore);

  useEffect(() => {
    const complete = mode === 'instant' ? isInstantComplete : isEndComplete;
    document.body.dataset.state = complete ? 'gameover' : 'playing';
  }, [mode, isInstantComplete, isEndComplete]);

  const matchedTeacherIds = useMemo(
    () => new Set(Object.values(instantMatches)),
    [instantMatches],
  );

  const placedTreeByTeacherId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [treeId, teacherId] of Object.entries(endPlacements)) {
      const tree = shuffledTrees.find((tr) => tr.id === treeId);
      if (tree) {
        map[teacherId] = tree.label;
      }
    }
    return map;
  }, [endPlacements, shuffledTrees]);

  const teachersById = useMemo(() => {
    const map: Record<string, TeacherEntry> = {};
    for (const t of shuffledTeachers) {
      map[t.id] = t;
    }
    return map;
  }, [shuffledTeachers]);

  const selectedTeacher = selectedTeacherId ? teachersById[selectedTeacherId] : undefined;

  const handleModeChange = (nextMode: GameMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    startNewRound(roster);
  };

  const applyTeacherToTree = (teacherId: string, treeId: string) => {
    const teacher = teachersById[teacherId];
    if (!teacher) return;

    if (mode === 'instant') {
      if (instantMatches[treeId] || matchedTeacherIds.has(teacherId)) return;

      setInstantAttempts((prev) => prev + 1);
      const isCorrect = evaluateInstantGuess(shuffledTeachers, teacherId, treeId);
      if (isCorrect) {
        const nextMatches = { ...instantMatches, [treeId]: teacherId };
        setInstantMatches(nextMatches);
        setWrongFeedbackByTree((prev) => {
          const next = { ...prev };
          delete next[treeId];
          return next;
        });
        setSelectedTeacherId(null);
        if (Object.keys(nextMatches).length === totalPairs) {
          playTone('win');
        } else {
          playTone('match');
        }
      } else {
        setWrongFeedbackByTree((prev) => ({
          ...prev,
          [treeId]: {
            treeId,
            teacherId,
            teacherName: teacher.name,
          },
        }));
        setSelectedTeacherId(null);
        playTone('wrong');
      }
    } else {
      if (endScore) return;
      setEndPlacements((prev) => placeTeacherOnTree(prev, teacherId, treeId));
      setSelectedTeacherId(null);
      playTone('place');
    }
  };

  const handleSelectTeacher = (teacherId: string) => {
    if (mode === 'instant' && matchedTeacherIds.has(teacherId)) return;
    if (mode === 'end-of-round' && endScore) return;
    setSelectedTeacherId((prev) => (prev === teacherId ? null : teacherId));
  };

  const handleSelectTree = (treeId: string) => {
    if (selectedTeacherId) {
      applyTeacherToTree(selectedTeacherId, treeId);
      return;
    }
    if (mode === 'end-of-round' && !endScore && endPlacements[treeId]) {
      // Tapping a paired tree when no teacher is selected picks up that teacher to move easily
      setSelectedTeacherId(endPlacements[treeId]);
    }
  };

  const handleDragStart = (e: DragEvent<HTMLButtonElement>, teacherId: string) => {
    e.dataTransfer.setData('text/plain', teacherId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTeacherId(teacherId);
    setSelectedTeacherId(teacherId);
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
      applyTeacherToTree(teacherId, treeId);
    }
  };

  const handleRetryWrong = (treeId: string) => {
    setWrongFeedbackByTree((prev) => {
      const next = { ...prev };
      delete next[treeId];
      return next;
    });
  };

  const handleRemovePlaced = (treeId: string) => {
    if (endScore) return;
    setEndPlacements((prev) => removeTeacherFromTree(prev, treeId));
  };

  const handleCheckScore = () => {
    if (endPlacedCount < totalPairs) return;
    const result = calculateEndOfRoundScore(shuffledTeachers, shuffledTrees, endPlacements);
    setEndScore(result);
    setSelectedTeacherId(null);
    if (result.score === result.total) {
      playTone('win');
    } else {
      playTone('match');
    }
  };

  const handleSaveRoster = (nextRoster: RosterConfig) => {
    saveRosterConfig(nextRoster);
    setRoster(nextRoster);
  };

  const progressText =
    mode === 'instant'
      ? `${instantMatchedCount} / ${totalPairs} Matched`
      : endScore
        ? `Score: ${endScore.score} / ${endScore.total}`
        : `${endPlacedCount} / ${totalPairs} Placed`;

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0B0B0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            {/* Clean Circular Ceroc Badge Slot (never stretched, squished, or recoloured) */}
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-black shrink-0 flex items-center justify-center">
              <img
                src={roster.badgeLogoUrl || DEFAULT_BADGE_LOGO_URL}
                alt="Ceroc"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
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

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setIsManageOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-[#1A1A20] hover:bg-[#25252E] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#FFA956]" aria-hidden="true" />
              Manage teachers
            </button>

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
              aria-pressed={mode === 'instant'}
              className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'instant'
                  ? 'bg-[#F87B03] text-black'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Instant check
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('end-of-round')}
              aria-pressed={mode === 'end-of-round'}
              className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'end-of-round'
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
              {mode === 'instant' && instantAttempts > 0 && (
                <>
                  <span aria-hidden="true" className="text-neutral-600">
                    ·
                  </span>
                  <span className="text-neutral-300">
                    {instantAttempts} {instantAttempts === 1 ? 'guess' : 'guesses'}
                  </span>
                </>
              )}
            </div>

            {mode === 'end-of-round' && !endScore && (
              <button
                type="button"
                onClick={handleCheckScore}
                disabled={endPlacedCount < totalPairs}
                className={`px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                  endPlacedCount === totalPairs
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
        {mode === 'instant' && isInstantComplete && (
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
                Completed in {instantAttempts} {instantAttempts === 1 ? 'guess' : 'guesses'}.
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

        {mode === 'end-of-round' && endScore && (
          <section
            aria-live="polite"
            data-testid="round-summary"
            className="rounded-xl bg-[#16161B] border border-[#D6336C]/60 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="font-display text-3xl uppercase leading-none text-white tabular-nums">
                You Scored {endScore.score} / {endScore.total}
              </h2>
              <p className="text-sm text-neutral-200 mt-1">
                {endScore.score === endScore.total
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

        {/* Responsive Matching Grid: Teachers + Christmas Trees */}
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

            <div className="grid grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {shuffledTeachers.map((teacher) => (
                <TeacherCard
                  key={teacher.id}
                  teacher={teacher}
                  isSelected={selectedTeacherId === teacher.id}
                  isMatched={mode === 'instant' && matchedTeacherIds.has(teacher.id)}
                  placedTreeLabel={
                    mode === 'end-of-round' ? placedTreeByTeacherId[teacher.id] : undefined
                  }
                  onSelect={handleSelectTeacher}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                />
              ))}
            </div>
          </section>

          {/* Christmas Trees Column */}
          <section aria-labelledby="trees-heading" className="lg:col-span-7 space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="trees-heading"
                className="font-display text-2xl sm:text-3xl uppercase text-white"
              >
                Christmas Trees
              </h2>
              <span className="text-xs text-neutral-400">
                {mode === 'end-of-round' && !endScore && endPlacedCount < totalPairs
                  ? `Place all ${totalPairs} to check your score`
                  : 'Drop or tap here to pair'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {shuffledTrees.map((tree) => {
                const matchedTeacherId = instantMatches[tree.id];
                const placedTeacherId = endPlacements[tree.id];
                return (
                  <TreeCard
                    key={tree.id}
                    tree={tree}
                    mode={mode}
                    canAcceptSelection={Boolean(selectedTeacherId)}
                    isDragTarget={dragOverTreeId === tree.id}
                    matchedTeacher={
                      matchedTeacherId ? teachersById[matchedTeacherId] : undefined
                    }
                    placedTeacher={
                      placedTeacherId ? teachersById[placedTeacherId] : undefined
                    }
                    wrongFeedback={wrongFeedbackByTree[tree.id]}
                    endOfRoundCorrect={endScore?.resultsByTreeId[tree.id]}
                    isChecked={Boolean(endScore)}
                    onSelectTree={handleSelectTree}
                    onRetryWrong={handleRetryWrong}
                    onRemovePlaced={handleRemovePlaced}
                    onDragOver={handleDragOverTree}
                    onDragLeave={handleDragLeaveTree}
                    onDrop={handleDropOnTree}
                  />
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Tap-to-Match Selection Prompt (shown only while a teacher is selected, well within 15% cap) */}
      {selectedTeacher && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#16161B] border-t border-[#D6336C] px-4 py-2.5 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-white truncate">
            Selected: <span className="text-[#FFA956]">{selectedTeacher.name}</span> — tap a tree
          </p>
          <button
            type="button"
            onClick={() => setSelectedTeacherId(null)}
            className="px-3 py-1.5 min-h-[36px] rounded-md bg-white/10 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* Manage Teachers Modal */}
      <ManageTeachersModal
        isOpen={isManageOpen}
        roster={roster}
        onClose={() => setIsManageOpen(false)}
        onSave={handleSaveRoster}
      />
    </div>
  );
}
