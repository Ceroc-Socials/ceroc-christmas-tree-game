import { Check, RotateCcw, X, ZoomIn } from 'lucide-react';
import type { DragEvent } from 'react';
import { GameMode, InstantWrongFeedback, TeacherEntry, TreeEntry } from '../game/types';
import { ResilientImage } from './ResilientImage';

interface TreeCardProps {
  tree: TreeEntry;
  mode: GameMode;
  canAcceptSelection: boolean;
  isDragTarget: boolean;
  matchedTeacher?: TeacherEntry;
  placedTeacher?: TeacherEntry;
  correctTeacher?: TeacherEntry;
  wrongFeedback?: InstantWrongFeedback;
  endOfRoundCorrect?: boolean;
  isChecked: boolean;
  isRevealed: boolean;
  onSelectTree: (treeId: string) => void;
  onInspectTree: (treeId: string, opener: HTMLButtonElement) => void;
  onRetryWrong: (treeId: string) => void;
  onRemovePlaced: (treeId: string) => void;
  onDragStartPlaced: (e: DragEvent<HTMLElement>, teacherId: string) => void;
  onDragEndPlaced: () => void;
  onDragOver: (e: DragEvent<HTMLDivElement>, treeId: string) => void;
  onDragLeave: (treeId: string) => void;
  onDrop: (e: DragEvent<HTMLDivElement>, treeId: string) => void;
}

export function TreeCard({
  tree,
  mode,
  canAcceptSelection,
  isDragTarget,
  matchedTeacher,
  placedTeacher,
  correctTeacher,
  wrongFeedback,
  endOfRoundCorrect,
  isChecked,
  isRevealed,
  onSelectTree,
  onInspectTree,
  onRetryWrong,
  onRemovePlaced,
  onDragStartPlaced,
  onDragEndPlaced,
  onDragOver,
  onDragLeave,
  onDrop,
}: TreeCardProps) {
  const isLocked = mode === 'instant' ? Boolean(matchedTeacher) : isChecked;
  const hasWrongFeedback = mode === 'instant' && Boolean(wrongFeedback) && !matchedTeacher;
  const showEndOutcome = mode === 'end-of-round' && isChecked && isRevealed;

  let ringClass = 'ring-1 ring-white/10';
  if (isDragTarget && !isLocked) {
    ringClass = 'ring-2 ring-[#F87B03] bg-[#1F1A15]';
  } else if (mode === 'instant' && matchedTeacher) {
    ringClass = 'ring-2 ring-[#F87B03]';
  } else if (hasWrongFeedback) {
    ringClass = 'ring-2 ring-[#D6336C] animate-shake';
  } else if (showEndOutcome) {
    ringClass = endOfRoundCorrect ? 'ring-2 ring-[#F87B03]' : 'ring-2 ring-[#D6336C]';
  } else if (mode === 'end-of-round' && placedTeacher) {
    ringClass = canAcceptSelection
      ? 'ring-2 ring-[#F87B03]/85 hover:ring-[#FFA956]'
      : 'ring-1 ring-[#FFA956]/70';
  } else if (canAcceptSelection && !isLocked) {
    ringClass = 'ring-1 ring-[#F87B03]/80 hover:ring-2 hover:ring-[#F87B03]';
  }

  const unlockedFunFact =
    mode === 'instant'
      ? matchedTeacher?.funFact
      : showEndOutcome
        ? correctTeacher?.funFact
        : undefined;

  return (
    <div
      key={hasWrongFeedback && wrongFeedback ? `wrong-${wrongFeedback.attemptSeq}` : 'steady'}
      onDragOver={(e) => onDragOver(e, tree.id)}
      onDragLeave={() => onDragLeave(tree.id)}
      onDrop={(e) => onDrop(e, tree.id)}
      data-testid={`tree-card-${tree.id}`}
      className={`flex flex-col rounded-xl overflow-hidden bg-[#16161B] transition-all duration-200 ${ringClass}`}
    >
      {/* Image area with sibling zoom button (never nested buttons) */}
      <div className="relative w-full aspect-[4/4.3] bg-[#101014] overflow-hidden">
        <button
          type="button"
          onClick={() => {
            if (!isLocked) onSelectTree(tree.id);
          }}
          disabled={isLocked}
          aria-label={
            matchedTeacher
              ? `${tree.label}, matched with ${matchedTeacher.name}`
              : placedTeacher
                ? canAcceptSelection && !isChecked
                  ? `Swap selected teacher onto ${tree.label} (currently ${placedTeacher.name})`
                  : `${tree.label}, paired with ${placedTeacher.name}`
                : canAcceptSelection
                  ? `Place selected teacher on ${tree.label}`
                  : `${tree.label}`
          }
          className={`group relative w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F87B03] ${
            isLocked ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          <ResilientImage
            src={tree.photoUrl}
            alt={tree.label}
            fallbackLabel={tree.label}
            className={`w-full h-full object-cover object-center transition-transform duration-200 ${
              !isLocked ? 'group-hover:scale-[1.02]' : ''
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
          />

          {canAcceptSelection && !isLocked && !hasWrongFeedback && (
            <div className="absolute inset-0 bg-[#F87B03]/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-xs font-semibold uppercase tracking-wider bg-[#F87B03] text-black px-3 py-1.5 rounded-md">
                {placedTeacher ? 'Tap to swap' : 'Tap to match'}
              </span>
            </div>
          )}
        </button>

        {/* Discrete Magnifying-Glass Lightbox Trigger (44x44 touch target) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInspectTree(tree.id, e.currentTarget);
          }}
          aria-label={`Zoom in on ${tree.label}`}
          data-testid={`inspect-tree-${tree.id}`}
          className="absolute top-1.5 right-1.5 z-10 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87B03] cursor-pointer group/zoom"
        >
          <span className="w-8 h-8 rounded-full bg-black/75 group-hover/zoom:bg-[#F87B03] text-white group-hover/zoom:text-black border border-white/20 flex items-center justify-center transition-colors">
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </div>

      <div className="px-3 py-2.5 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-xl sm:text-2xl leading-none uppercase text-white truncate">
            {tree.label}
          </h3>
          {mode === 'instant' && matchedTeacher && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFA956] shrink-0">
              <Check className="w-3.5 h-3.5 text-[#F87B03]" aria-hidden="true" />
              Matched
            </span>
          )}
          {mode === 'end-of-round' && isChecked && !isRevealed && (
            <span className="text-xs font-semibold text-neutral-400 shrink-0">
              Checking...
            </span>
          )}
          {showEndOutcome && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                endOfRoundCorrect ? 'text-[#FFA956]' : 'text-[#FF7AA8]'
              }`}
            >
              {endOfRoundCorrect ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#F87B03]" aria-hidden="true" />
                  Correct
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5 text-[#D6336C]" aria-hidden="true" />
                  {correctTeacher ? `Was ${correctTeacher.name}` : 'Incorrect'}
                </>
              )}
            </span>
          )}
        </div>

        {/* Instant Check: Matched Teacher Row */}
        {mode === 'instant' && matchedTeacher && (
          <div className="flex items-center gap-2.5 pt-1 border-t border-white/10">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-black shrink-0">
              <ResilientImage
                src={matchedTeacher.photoUrl}
                alt={matchedTeacher.name}
                fallbackLabel={matchedTeacher.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <span className="text-sm font-semibold text-white truncate">
              {matchedTeacher.name}
            </span>
          </div>
        )}

        {/* Instant Check: Wrong Guess + Retry */}
        {hasWrongFeedback && wrongFeedback && (
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
            <span className="text-xs font-medium text-[#FF8BB4] truncate">
              Not {wrongFeedback.teacherName} — try again
            </span>
            <button
              type="button"
              onClick={() => onRetryWrong(tree.id)}
              aria-label={`Retry matching ${tree.label}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#FFA956] px-2.5 py-1.5 min-h-[36px] rounded-md bg-white/10 hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {/* Reveal at the End: Placed Teacher Row (draggable to another tree to swap!) */}
        {mode === 'end-of-round' && placedTeacher && (
          <div
            draggable={!isChecked}
            onDragStart={(e) => {
              if (!isChecked) onDragStartPlaced(e, placedTeacher.id);
            }}
            onDragEnd={onDragEndPlaced}
            className={`flex items-center justify-between gap-2 pt-1 border-t border-white/10 ${
              !isChecked ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-black shrink-0">
                <ResilientImage
                  src={placedTeacher.photoUrl}
                  alt={placedTeacher.name}
                  fallbackLabel={placedTeacher.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <span className="text-sm font-semibold text-white truncate">
                {placedTeacher.name}
              </span>
            </div>
            {!isChecked && (
              <button
                type="button"
                onClick={() => onRemovePlaced(tree.id)}
                aria-label={`Remove ${placedTeacher.name} from ${tree.label}`}
                className="text-xs font-semibold text-neutral-300 hover:text-white px-2.5 py-1.5 min-h-[36px] rounded-md bg-white/10 hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        )}

        {/* Unlocked Festive Hint / Fun Fact */}
        {unlockedFunFact && unlockedFunFact.trim().length > 0 && (
          <p className="text-xs leading-relaxed text-neutral-300 pt-1 border-t border-white/5">
            {unlockedFunFact}
          </p>
        )}

        {/* Empty Prompt Line */}
        {!matchedTeacher && !hasWrongFeedback && !placedTeacher && (
          <p className="text-xs text-neutral-400">
            {canAcceptSelection
              ? 'Tap tree or drop teacher here'
              : 'Select or drag a teacher here'}
          </p>
        )}
      </div>
    </div>
  );
}
