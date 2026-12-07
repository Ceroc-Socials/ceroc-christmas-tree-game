import { Check } from 'lucide-react';
import type { DragEvent } from 'react';
import { TeacherEntry } from '../game/types';
import { formatFestiveTreeLabel } from '../utils/assetPaths';
import { ResilientImage } from './ResilientImage';

interface TeacherCardProps {
  teacher: TeacherEntry;
  isSelected: boolean;
  isMatched: boolean;
  isInteractionBlocked?: boolean;
  placedTreeLabel?: string;
  pairNumber?: number;
  onSelect: (teacherId: string) => void;
  onDragStart: (e: DragEvent<HTMLButtonElement>, teacherId: string) => void;
  onDragEnd: () => void;
}

export function TeacherCard({
  teacher,
  isSelected,
  isMatched,
  isInteractionBlocked = false,
  placedTreeLabel,
  pairNumber,
  onSelect,
  onDragStart,
  onDragEnd,
}: TeacherCardProps) {
  const displayPlacedTree = placedTreeLabel
    ? formatFestiveTreeLabel(placedTreeLabel)
    : undefined;

  const isDisabled = isMatched || isInteractionBlocked;

  const statusText = isMatched
    ? 'Matched'
    : isSelected
      ? 'Selected'
      : displayPlacedTree
        ? `On ${displayPlacedTree}`
        : null;

  const badgeIsBerry = (pairNumber ?? 1) % 2 === 1;

  return (
    <button
      type="button"
      draggable={!isDisabled}
      onDragStart={(e) => onDragStart(e, teacher.id)}
      onDragEnd={onDragEnd}
      onClick={() => onSelect(teacher.id)}
      disabled={isDisabled}
      aria-pressed={isSelected}
      data-matched={isMatched ? 'true' : 'false'}
      aria-label={
        isMatched
          ? `${teacher.name}, matched`
          : isSelected
            ? `${teacher.name}, currently selected. Tap a tree to place, or tap again to cancel`
            : placedTreeLabel
              ? `${teacher.name}, currently placed on ${placedTreeLabel}. Tap to move or swap`
              : `Select ${teacher.name} to match with a Christmas tree`
      }
      data-testid={`teacher-card-${teacher.id}`}
      className={`group relative flex flex-col text-left rounded-xl overflow-hidden transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87B03] border ${
        isMatched
          ? 'bg-[#131915] border-[#22C55E]/40 opacity-75 cursor-default'
          : isInteractionBlocked
            ? 'bg-[#171316] border-[rgba(255,215,160,0.14)] opacity-85 cursor-wait'
            : isSelected
              ? 'bg-[#22171A] border-[#FFD180]/60 ring-2 ring-[#D6336C] shadow-[0_0_24px_rgba(214,51,108,0.34)] -translate-y-0.5 cursor-pointer'
              : 'bg-[#171316] border-[rgba(255,215,160,0.14)] hover:bg-[#1E171B] hover:border-[#F87B03]/60 hover:shadow-[0_0_20px_rgba(248,123,3,0.18)] hover:-translate-y-0.5 cursor-grab active:cursor-grabbing'
      }`}
    >
      <div className="relative w-full aspect-[4/4.2] sm:aspect-[4/4.5] bg-[#131012] overflow-hidden">
        <ResilientImage
          src={teacher.photoUrl}
          alt={teacher.name}
          fallbackLabel={teacher.name}
          className={`w-full h-full object-cover object-top transition-transform duration-200 ${
            !isDisabled ? 'group-hover:scale-[1.03]' : ''
          }`}
        />

        {/* Subtle warm vignette so studio portraits blend harmoniously with cosy tree cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171316] via-[#171316]/20 to-transparent opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#F87B03]/8 via-transparent to-[#D6336C]/8 mix-blend-screen"
        />

        {/* Numbered festive pill badge for placed pairs */}
        {pairNumber !== undefined && placedTreeLabel && !isMatched && (
          <span
            className={`absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm ${
              badgeIsBerry
                ? 'bg-[#D6336C] text-white'
                : 'bg-[#F87B03] text-black'
            }`}
          >
            #{pairNumber}
          </span>
        )}

        {isMatched && (
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white bg-[#131D16]/95 border border-[#22C55E]/55 px-2.5 py-1 rounded-full shadow-md">
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
              Matched
            </span>
          </div>
        )}
      </div>

      <div className="px-2 sm:px-3 py-2 flex flex-col gap-0.5 min-h-[48px] sm:min-h-[52px] justify-center">
        <span className="font-display text-[17px] sm:text-[20px] xl:text-[21px] leading-[1.05] tracking-[0.02em] uppercase text-white truncate">
          {teacher.name}
        </span>
        {statusText && (
          <span
            className={`text-[11px] font-semibold tracking-wide truncate ${
              isSelected
                ? 'text-[#FF8BB4]'
                : isMatched
                  ? 'text-[#4ADE80]'
                  : 'text-[#FFA956]'
            }`}
          >
            {statusText}
          </span>
        )}
      </div>
    </button>
  );
}
