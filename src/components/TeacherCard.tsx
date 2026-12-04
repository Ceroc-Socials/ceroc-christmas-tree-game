import { Check } from 'lucide-react';
import type { DragEvent } from 'react';
import { TeacherEntry } from '../game/types';
import { ResilientImage } from './ResilientImage';

interface TeacherCardProps {
  teacher: TeacherEntry;
  isSelected: boolean;
  isMatched: boolean;
  placedTreeLabel?: string;
  onSelect: (teacherId: string) => void;
  onDragStart: (e: DragEvent<HTMLButtonElement>, teacherId: string) => void;
  onDragEnd: () => void;
}

export function TeacherCard({
  teacher,
  isSelected,
  isMatched,
  placedTreeLabel,
  onSelect,
  onDragStart,
  onDragEnd,
}: TeacherCardProps) {
  const statusText = isMatched
    ? 'Matched'
    : isSelected
      ? 'Selected'
      : placedTreeLabel
        ? `On ${placedTreeLabel}`
        : null;

  return (
    <button
      type="button"
      draggable={!isMatched}
      onDragStart={(e) => onDragStart(e, teacher.id)}
      onDragEnd={onDragEnd}
      onClick={() => onSelect(teacher.id)}
      disabled={isMatched}
      aria-pressed={isSelected}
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
      className={`group relative flex flex-col text-left rounded-xl overflow-hidden transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87B03] ${
        isMatched
          ? 'bg-[#141418] opacity-55 cursor-default'
          : isSelected
            ? 'bg-[#211A14] ring-2 ring-[#F87B03] -translate-y-0.5 cursor-pointer'
            : 'bg-[#16161B] hover:bg-[#1E1E25] hover:-translate-y-0.5 cursor-grab active:cursor-grabbing'
      }`}
    >
      <div className="relative w-full aspect-[4/4.2] sm:aspect-[4/4.5] bg-[#101014] overflow-hidden">
        <ResilientImage
          src={teacher.photoUrl}
          alt={teacher.name}
          fallbackLabel={teacher.name}
          className={`w-full h-full object-cover object-top transition-transform duration-200 ${
            !isMatched ? 'group-hover:scale-[1.03]' : ''
          }`}
        />
        {isMatched && (
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white bg-black/80 px-2.5 py-1 rounded-md">
              <Check className="w-3.5 h-3.5 text-[#F87B03]" aria-hidden="true" />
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
                ? 'text-[#FFA956]'
                : isMatched
                  ? 'text-[#FFA956]'
                  : 'text-neutral-300'
            }`}
          >
            {statusText}
          </span>
        )}
      </div>
    </button>
  );
}
