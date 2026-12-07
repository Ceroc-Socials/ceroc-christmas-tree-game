import { Check, X, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { TeacherEntry, TreeEntry, WrongBounceEntry } from '../game/types';
import { formatFestiveTreeLabel } from '../utils/assetPaths';
import { SparkleBurst } from './AmbientBackdrop';
import { ResilientImage } from './ResilientImage';

interface TreeCardProps {
  tree: TreeEntry;
  canAcceptSelection: boolean;
  isDragTarget: boolean;
  isInteractionBlocked: boolean;
  matchedTeacher?: TeacherEntry;
  placedTeacher?: TeacherEntry;
  bouncingWrong?: WrongBounceEntry;
  pairNumber?: number;
  onSelectTree: (treeId: string) => void;
  onInspectTree: (treeId: string, opener: HTMLButtonElement) => void;
  onRemovePlaced: (treeId: string) => void;
  onDragStartPlaced: (e: DragEvent<HTMLElement>, teacherId: string) => void;
  onDragEndPlaced: () => void;
  onDragOver: (e: DragEvent<HTMLDivElement>, treeId: string) => void;
  onDragLeave: (treeId: string) => void;
  onDrop: (e: DragEvent<HTMLDivElement>, treeId: string) => void;
}

export function TreeCard({
  tree,
  canAcceptSelection,
  isDragTarget,
  isInteractionBlocked,
  matchedTeacher,
  placedTeacher,
  bouncingWrong,
  pairNumber,
  onSelectTree,
  onInspectTree,
  onRemovePlaced,
  onDragStartPlaced,
  onDragEndPlaced,
  onDragOver,
  onDragLeave,
  onDrop,
}: TreeCardProps) {
  const isLocked = Boolean(matchedTeacher);
  const isBouncingWrong = Boolean(bouncingWrong) && !isLocked;
  const isDisabled = isLocked || isInteractionBlocked;

  const prevMatchedRef = useRef(isLocked);
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    if (isLocked && !prevMatchedRef.current) {
      setBurstKey((k) => k + 1);
      setShowBurst(true);
      const timerId = window.setTimeout(() => setShowBurst(false), 820);
      prevMatchedRef.current = isLocked;
      return () => window.clearTimeout(timerId);
    }
    if (!isLocked) {
      setShowBurst(false);
    }
    prevMatchedRef.current = isLocked;
  }, [isLocked]);

  const festiveDisplayLabel = formatFestiveTreeLabel(tree.label);
  const badgeIsBerry = (pairNumber ?? 1) % 2 === 1;

  let surfaceClass =
    'bg-[#171316] border-[rgba(255,215,160,0.14)] hover:border-[#FFA956]/45 hover:shadow-[0_0_22px_rgba(248,123,3,0.18)]';
  if (isLocked) {
    surfaceClass =
      'bg-[#141C17] border-[#FFD180]/60 ring-2 ring-[#22C55E]/70 shadow-[0_0_24px_rgba(34,197,94,0.2)]';
  } else if (isBouncingWrong) {
    surfaceClass =
      'bg-[#1E1217] border-[#D6336C]/85 ring-2 ring-[#D6336C] shadow-[0_0_26px_rgba(214,51,108,0.3)] animate-shake';
  } else if (isDragTarget && !isDisabled) {
    surfaceClass =
      'bg-[#231914] border-[#FFD180]/70 ring-2 ring-[#F87B03] shadow-[0_0_28px_rgba(248,123,3,0.3)]';
  } else if (placedTeacher) {
    surfaceClass = canAcceptSelection && !isDisabled
      ? 'bg-[#1C1518] border-[#FFA956]/60 ring-2 ring-[#F87B03]/85 hover:ring-[#FFA956]'
      : 'bg-[#191417] border-[#FFA956]/45 ring-1 ring-[#FFA956]/60';
  } else if (canAcceptSelection && !isDisabled) {
    surfaceClass =
      'bg-[#191417] border-[#F87B03]/55 ring-1 ring-[#D6336C]/65 hover:ring-2 hover:ring-[#F87B03] hover:shadow-[0_0_24px_rgba(214,51,108,0.24)]';
  }

  // Reveal funFact caption ONLY when the tree is permanently locked in as a confirmed match
  const unlockedFunFact = matchedTeacher?.funFact;

  return (
    <div
      key={isBouncingWrong && bouncingWrong ? `bounce-${bouncingWrong.attemptSeq}` : 'steady'}
      onDragOver={(e) => {
        if (!isDisabled) onDragOver(e, tree.id);
      }}
      onDragLeave={() => onDragLeave(tree.id)}
      onDrop={(e) => {
        if (!isDisabled) onDrop(e, tree.id);
      }}
      data-testid={`tree-card-${tree.id}`}
      data-locked={isLocked ? 'true' : 'false'}
      data-bouncing={isBouncingWrong ? 'true' : 'false'}
      className={`relative flex flex-col rounded-xl border transition-all duration-200 ${surfaceClass}`}
    >
      {showBurst && <SparkleBurst key={burstKey} variant="card" />}

      {/* Image area with sibling zoom button (never nested buttons) */}
      <div className="relative w-full aspect-[4/4.3] bg-[#110E10] rounded-t-[11px] overflow-hidden">
        <button
          type="button"
          onClick={() => {
            if (!isDisabled) onSelectTree(tree.id);
          }}
          disabled={isDisabled}
          aria-label={
            matchedTeacher
              ? `${tree.label}, matched with ${matchedTeacher.name}`
              : placedTeacher
                ? canAcceptSelection && !isDisabled
                  ? `Swap selected teacher onto ${tree.label} (currently ${placedTeacher.name})`
                  : `${tree.label}, provisionally paired with ${placedTeacher.name}`
                : canAcceptSelection && !isDisabled
                  ? `Place selected teacher on ${tree.label}`
                  : `${tree.label}`
          }
          className={`group relative w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F87B03] ${
            isDisabled ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          <ResilientImage
            src={tree.photoUrl}
            alt={tree.label}
            fallbackLabel={tree.label}
            className={`w-full h-full object-cover object-center transition-transform duration-200 ${
              !isDisabled ? 'group-hover:scale-[1.02]' : ''
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#171316]/90 via-[#171316]/30 to-transparent"
          />

          {canAcceptSelection && !isDisabled && !isBouncingWrong && (
            <div className="absolute inset-0 bg-[#D6336C]/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-xs font-bold uppercase tracking-wider bg-[#F87B03] text-black px-3 py-1.5 rounded-full shadow-md">
                {placedTeacher ? 'Tap to swap' : 'Tap to pair'}
              </span>
            </div>
          )}
        </button>

        {/* Locked-in celebratory badge vs provisional Pair #N badge */}
        {matchedTeacher ? (
          <span
            data-testid={`tree-matched-badge-${tree.id}`}
            className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-md bg-[#16311F]/95 text-[#4ADE80] border border-[#22C55E]/60"
          >
            <Check className="w-3 h-3 text-[#4ADE80]" aria-hidden="true" />
            MATCHED
          </span>
        ) : (
          pairNumber !== undefined &&
          placedTeacher && (
            <span
              data-testid={`tree-pair-badge-${tree.id}`}
              className={`absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-md ${
                isBouncingWrong
                  ? 'bg-[#D6336C] text-white'
                  : badgeIsBerry
                    ? 'bg-[#D6336C] text-white'
                    : 'bg-[#F87B03] text-black'
              }`}
            >
              <span
                aria-hidden="true"
                className={
                  isBouncingWrong || badgeIsBerry ? 'text-[#FFD180]' : 'text-black'
                }
              >
                ✦
              </span>
              {isBouncingWrong ? 'Try again' : `Pair #${pairNumber}`}
            </span>
          )
        )}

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
          <span className="w-8 h-8 rounded-full bg-black/75 group-hover/zoom:bg-[#F87B03] text-white group-hover/zoom:text-black border border-[#FFD180]/30 flex items-center justify-center transition-colors">
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </span>
        </button>
      </div>

      <div className="px-3 py-2.5 flex flex-col gap-1.5 rounded-b-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h3 className="font-display text-lg sm:text-[21px] leading-none uppercase text-white flex items-center gap-1.5 min-w-0">
            <span
              aria-hidden="true"
              className="text-[#FFD180] text-xs sm:text-sm leading-none shrink-0"
            >
              ✦
            </span>
            <span>{festiveDisplayLabel}</span>
          </h3>
          {matchedTeacher && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4ADE80] shrink-0">
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
              Locked
            </span>
          )}
          {isBouncingWrong && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8BB4] shrink-0">
              <X className="w-3.5 h-3.5 text-[#D6336C]" aria-hidden="true" />
              Not this tree
            </span>
          )}
        </div>

        {/* Locked Confirmed Teacher Row */}
        {matchedTeacher && (
          <div className="flex items-center gap-2.5 pt-1.5 border-t border-[#22C55E]/25">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-black ring-2 ring-[#FFD180]/60 shrink-0">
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

        {/* Provisional Draft Teacher Row (or visibly shaking wrong placement for ~900ms) */}
        {!matchedTeacher && placedTeacher && (
          <div
            draggable={!isDisabled}
            onDragStart={(e) => {
              if (!isDisabled) onDragStartPlaced(e, placedTeacher.id);
            }}
            onDragEnd={onDragEndPlaced}
            className={`flex items-center justify-between gap-2 pt-1.5 border-t ${
              isBouncingWrong
                ? 'border-[#D6336C]/35'
                : 'border-[rgba(255,215,160,0.12)]'
            } ${!isDisabled ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-full overflow-hidden bg-black shrink-0 ${
                  isBouncingWrong
                    ? 'ring-2 ring-[#D6336C]'
                    : 'ring-1 ring-[#FFA956]/40'
                }`}
              >
                <ResilientImage
                  src={placedTeacher.photoUrl}
                  alt={placedTeacher.name}
                  fallbackLabel={placedTeacher.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-white truncate">
                  {placedTeacher.name}
                </span>
                {isBouncingWrong && (
                  <span className="block text-[11px] font-medium text-[#FF8BB4]">
                    Returning to tray...
                  </span>
                )}
              </div>
            </div>
            {!isDisabled && (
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

        {/* Unlocked Festive Hint / Fun Fact — ONLY visible after match is locked in */}
        {unlockedFunFact && unlockedFunFact.trim().length > 0 && (
          <p
            data-testid={`tree-fun-fact-${tree.id}`}
            className="text-xs leading-relaxed text-[#FFD180]/90 pt-1 border-t border-white/10"
          >
            {unlockedFunFact}
          </p>
        )}

        {/* Open Slot Prompt Line */}
        {!matchedTeacher && !placedTeacher && (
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
