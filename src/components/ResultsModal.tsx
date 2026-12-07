import { Check, Eye, RotateCcw, Share2, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PersonalBests, RoundState } from '../game/types';
import { buildShareSummary, PUBLIC_GAME_URL } from '../utils/shareScore';
import { SparkleBurst } from './AmbientBackdrop';

interface ResultsModalProps {
  isOpen: boolean;
  round: RoundState;
  personalBests: PersonalBests;
  isNewBest: boolean;
  onClose: () => void;
  onPlayAgain: () => void;
}

export function ResultsModal({
  isOpen,
  round,
  personalBests,
  isNewBest,
  onClose,
  onPlayAgain,
}: ResultsModalProps) {
  const [shareToast, setShareToast] = useState<string | null>(null);
  const shareButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setShareToast(null);
    const frameId = window.requestAnimationFrame(() => {
      shareButtonRef.current?.focus();
    });
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shareUrl =
    typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')
      ? `${window.location.origin}${window.location.pathname}`
      : PUBLIC_GAME_URL;

  const summary = buildShareSummary(round, shareUrl);
  const isPerfect = summary.score === summary.total && summary.total > 0;

  const handleShare = async () => {
    const canNativeShare =
      typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    if (canNativeShare) {
      try {
        await navigator.share({
          title: 'Match The Teacher To Their Christmas Tree',
          text: summary.shareText,
        });
        setShareToast('Score ready to share!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        // Fall through to clipboard fallback if native share is blocked or unavailable
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary.shareText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summary.shareText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setShareToast('Copied to clipboard! Paste into WhatsApp or Facebook');
    } catch {
      setShareToast('Copy unavailable here — select and copy your emoji card above');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="results-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-[#171215] border border-[#FFD180]/30 shadow-[0_0_52px_rgba(214,51,108,0.24)] p-5 sm:p-6 space-y-5">
        <SparkleBurst variant="finale" />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#FFD180] mb-1">
              <span aria-hidden="true" className="text-[#D6336C]">✦</span>
              Merry Ceroc Christmas
              <span aria-hidden="true" className="text-[#F87B03]">✦</span>
            </p>
            {isNewBest && (
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFA956] mb-1 ml-2">
                <Trophy className="w-3.5 h-3.5 text-[#F87B03]" aria-hidden="true" />
                New best
              </p>
            )}
            <h2
              id="results-modal-title"
              className="font-display text-4xl uppercase leading-none text-white [text-shadow:0_0_18px_rgba(248,123,3,0.3)] tabular-nums"
            >
              {round.mode === 'instant' || isPerfect
                ? `All ${summary.total} Matched`
                : `You Scored ${summary.score} / ${summary.total}`}
            </h2>
            <p className="text-sm text-neutral-200 mt-1.5">
              {isPerfect
                ? 'Showstopper! Every Ceroc teacher paired cleanly to their Christmas tree on the first try.'
                : round.mode === 'instant'
                  ? `What a festive freestyle! ${summary.score} of ${summary.total} matched first try across ${round.instantAttempts} ${
                      round.instantAttempts === 1 ? 'guess' : 'guesses'
                    }.`
                  : 'Every teacher’s Christmas tree and festive story is now unlocked below — Merry Christmas from Ceroc!'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close results"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Spoiler-Free Wordle-Style Emoji Summary Card */}
        <div className="rounded-xl bg-[#100D10] border border-[rgba(255,215,160,0.16)] p-4 space-y-2 text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#FFD180]">
            Spoiler-Free Score Card
          </div>
          <div
            data-testid="share-emoji-grid"
            aria-label={`Result grid: ${summary.emojiGrid}`}
            className="text-2xl sm:text-3xl tracking-widest py-1 select-all"
          >
            {summary.emojiGrid}
          </div>
          <div className="text-xs font-semibold text-[#FFA956] tabular-nums">
            {summary.headline}
          </div>
        </div>

        {/* Device Personal Bests (local-only, zero PII) */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-[#1F181B] border border-white/5 px-2.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400 whitespace-nowrap">
              Best Score
            </div>
            <div className="font-display text-2xl text-white tabular-nums mt-0.5">
              {personalBests.bestScoreLabel}
            </div>
          </div>
          <div className="rounded-lg bg-[#1F181B] border border-white/5 px-2.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400 whitespace-nowrap">
              Played
            </div>
            <div className="font-display text-2xl text-white tabular-nums mt-0.5">
              {personalBests.roundsPlayed}
            </div>
          </div>
          <div className="rounded-lg bg-[#1F181B] border border-white/5 px-2.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400 whitespace-nowrap">
              {personalBests.bestPerfectGuesses !== null ? 'Best Run' : 'Full Houses'}
            </div>
            <div className="font-display text-2xl text-[#FFD180] tabular-nums mt-0.5">
              {personalBests.bestPerfectGuesses !== null
                ? `${personalBests.bestPerfectGuesses} tries`
                : personalBests.perfectRounds}
            </div>
          </div>
        </div>

        {/* Primary Share Action + Secondary Board / Replay */}
        <div className="space-y-2.5">
          <button
            ref={shareButtonRef}
            type="button"
            onClick={handleShare}
            data-testid="share-score-button"
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#D6336C] hover:bg-[#b82759] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            Share score
          </button>

          {shareToast && (
            <div
              role="status"
              data-testid="share-toast"
              className="rounded-lg bg-[#1D2A1F] border border-[#F87B03]/50 px-3.5 py-2 text-xs font-semibold text-white flex items-center justify-center gap-1.5 text-center"
            >
              <Check className="w-3.5 h-3.5 text-[#FFA956] shrink-0" aria-hidden="true" />
              <span>{shareToast}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              View board
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              data-start="true"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F87B03] hover:bg-[#FFA956] text-xs sm:text-sm font-bold text-black inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
