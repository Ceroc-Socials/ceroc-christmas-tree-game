import { useEffect, useState, type CSSProperties } from 'react';

interface SnowfallProps {
  enabled: boolean;
}

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  tint: 'white' | 'champagne';
  glow: boolean;
  desktopOnly: boolean;
}

// Deterministic mix of crisp white and warm champagne flakes across depths (18 mobile, 38 desktop)
const SNOWFLAKES: SnowflakeSpec[] = [
  // Mobile + Desktop set (18 visible atmospheric flakes)
  { id: 0, leftPct: 4, sizePx: 3.5, opacity: 0.62, durationSec: 12.5, delaySec: -4, driftPx: 16, tint: 'white', glow: true, desktopOnly: false },
  { id: 1, leftPct: 10, sizePx: 2.5, opacity: 0.45, durationSec: 16.5, delaySec: -11, driftPx: -12, tint: 'champagne', glow: false, desktopOnly: false },
  { id: 2, leftPct: 16, sizePx: 5, opacity: 0.72, durationSec: 10.8, delaySec: -2, driftPx: 20, tint: 'white', glow: true, desktopOnly: false },
  { id: 3, leftPct: 22, sizePx: 3, opacity: 0.48, durationSec: 15, delaySec: -8, driftPx: -16, tint: 'champagne', glow: false, desktopOnly: false },
  { id: 4, leftPct: 29, sizePx: 4, opacity: 0.65, durationSec: 13.2, delaySec: -6, driftPx: 14, tint: 'white', glow: true, desktopOnly: false },
  { id: 5, leftPct: 35, sizePx: 2.5, opacity: 0.42, durationSec: 17.5, delaySec: -14, driftPx: -10, tint: 'white', glow: false, desktopOnly: false },
  { id: 6, leftPct: 41, sizePx: 4.5, opacity: 0.68, durationSec: 11.8, delaySec: -3, driftPx: 18, tint: 'champagne', glow: true, desktopOnly: false },
  { id: 7, leftPct: 48, sizePx: 3, opacity: 0.5, durationSec: 15.5, delaySec: -9, driftPx: -14, tint: 'white', glow: false, desktopOnly: false },
  { id: 8, leftPct: 54, sizePx: 5.5, opacity: 0.74, durationSec: 10.4, delaySec: -7, driftPx: 18, tint: 'white', glow: true, desktopOnly: false },
  { id: 9, leftPct: 60, sizePx: 2.5, opacity: 0.44, durationSec: 17, delaySec: -12, driftPx: -12, tint: 'champagne', glow: false, desktopOnly: false },
  { id: 10, leftPct: 66, sizePx: 4, opacity: 0.64, durationSec: 12.2, delaySec: -5, driftPx: 16, tint: 'white', glow: true, desktopOnly: false },
  { id: 11, leftPct: 72, sizePx: 3, opacity: 0.52, durationSec: 14.8, delaySec: -10, driftPx: -15, tint: 'champagne', glow: false, desktopOnly: false },
  { id: 12, leftPct: 78, sizePx: 4.5, opacity: 0.7, durationSec: 11.5, delaySec: -1, driftPx: 14, tint: 'white', glow: true, desktopOnly: false },
  { id: 13, leftPct: 84, sizePx: 2.5, opacity: 0.46, durationSec: 16.2, delaySec: -13, driftPx: -11, tint: 'white', glow: false, desktopOnly: false },
  { id: 14, leftPct: 89, sizePx: 5, opacity: 0.72, durationSec: 11.2, delaySec: -4.5, driftPx: 16, tint: 'champagne', glow: true, desktopOnly: false },
  { id: 15, leftPct: 93, sizePx: 3, opacity: 0.5, durationSec: 14.5, delaySec: -9.5, driftPx: -13, tint: 'white', glow: false, desktopOnly: false },
  { id: 16, leftPct: 96, sizePx: 3.5, opacity: 0.58, durationSec: 13, delaySec: -2.8, driftPx: 12, tint: 'champagne', glow: true, desktopOnly: false },
  { id: 17, leftPct: 13, sizePx: 3.5, opacity: 0.56, durationSec: 13.8, delaySec: -15, driftPx: -14, tint: 'white', glow: false, desktopOnly: false },

  // Extra Desktop/Tablet set (+20 flakes = 38 total on >= 640px viewports)
  { id: 18, leftPct: 7, sizePx: 3, opacity: 0.48, durationSec: 15.5, delaySec: -9, driftPx: -13, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 19, leftPct: 18, sizePx: 4, opacity: 0.6, durationSec: 12.8, delaySec: -5, driftPx: 15, tint: 'white', glow: true, desktopOnly: true },
  { id: 20, leftPct: 25, sizePx: 2.5, opacity: 0.42, durationSec: 18, delaySec: -15, driftPx: -11, tint: 'white', glow: false, desktopOnly: true },
  { id: 21, leftPct: 32, sizePx: 5, opacity: 0.7, durationSec: 11.4, delaySec: -3, driftPx: 17, tint: 'champagne', glow: true, desktopOnly: true },
  { id: 22, leftPct: 38, sizePx: 3, opacity: 0.5, durationSec: 14.6, delaySec: -11, driftPx: -14, tint: 'white', glow: false, desktopOnly: true },
  { id: 23, leftPct: 45, sizePx: 4, opacity: 0.62, durationSec: 13, delaySec: -7, driftPx: 13, tint: 'white', glow: true, desktopOnly: true },
  { id: 24, leftPct: 51, sizePx: 2.5, opacity: 0.44, durationSec: 16.8, delaySec: -12, driftPx: -13, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 25, leftPct: 57, sizePx: 4.5, opacity: 0.66, durationSec: 12, delaySec: -2, driftPx: 16, tint: 'white', glow: true, desktopOnly: true },
  { id: 26, leftPct: 63, sizePx: 3, opacity: 0.52, durationSec: 15.2, delaySec: -8, driftPx: -15, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 27, leftPct: 69, sizePx: 5.5, opacity: 0.74, durationSec: 10.6, delaySec: -4, driftPx: 15, tint: 'white', glow: true, desktopOnly: true },
  { id: 28, leftPct: 75, sizePx: 2.5, opacity: 0.44, durationSec: 17.4, delaySec: -14, driftPx: -11, tint: 'white', glow: false, desktopOnly: true },
  { id: 29, leftPct: 81, sizePx: 4, opacity: 0.64, durationSec: 12.6, delaySec: -6, driftPx: 14, tint: 'champagne', glow: true, desktopOnly: true },
  { id: 30, leftPct: 86, sizePx: 3, opacity: 0.5, durationSec: 15, delaySec: -10, driftPx: 12, tint: 'white', glow: false, desktopOnly: true },
  { id: 31, leftPct: 91, sizePx: 4.5, opacity: 0.68, durationSec: 11.8, delaySec: -1, driftPx: -12, tint: 'white', glow: true, desktopOnly: true },
  { id: 32, leftPct: 2, sizePx: 3, opacity: 0.52, durationSec: 14.4, delaySec: -7.5, driftPx: 11, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 33, leftPct: 27, sizePx: 3.5, opacity: 0.56, durationSec: 13.6, delaySec: -3.2, driftPx: -15, tint: 'white', glow: false, desktopOnly: true },
  { id: 34, leftPct: 43, sizePx: 3, opacity: 0.48, durationSec: 15.8, delaySec: -12.5, driftPx: 14, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 35, leftPct: 68, sizePx: 3.5, opacity: 0.58, durationSec: 13.4, delaySec: -6.4, driftPx: -14, tint: 'white', glow: true, desktopOnly: true },
  { id: 36, leftPct: 79, sizePx: 3, opacity: 0.5, durationSec: 14.9, delaySec: -11.3, driftPx: 15, tint: 'champagne', glow: false, desktopOnly: true },
  { id: 37, leftPct: 98, sizePx: 4, opacity: 0.6, durationSec: 12.7, delaySec: -5.2, driftPx: -13, tint: 'white', glow: true, desktopOnly: true },
];

export function Snowfall({ enabled }: SnowfallProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);
    handleChange();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  if (!enabled || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      data-testid="snowfall-layer"
      className="fixed inset-0 z-[1] pointer-events-none overflow-hidden select-none"
    >
      {SNOWFLAKES.map((flake) => {
        const bgColor = flake.tint === 'champagne' ? '#FFE4B5' : '#FFFFFF';
        const glowColor =
          flake.tint === 'champagne'
            ? 'rgba(255, 209, 128, 0.55)'
            : 'rgba(255, 255, 255, 0.55)';

        const style: CSSProperties & { '--snow-drift': string } = {
          left: `${flake.leftPct}%`,
          width: `${flake.sizePx}px`,
          height: `${flake.sizePx}px`,
          opacity: flake.opacity,
          backgroundColor: bgColor,
          boxShadow: flake.glow ? `0 0 ${flake.sizePx * 2}px ${glowColor}` : undefined,
          animationDuration: `${flake.durationSec}s`,
          animationDelay: `${flake.delaySec}s`,
          '--snow-drift': `${flake.driftPx}px`,
        };

        return (
          <span
            key={flake.id}
            className={`snowflake-particle absolute top-0 rounded-full ${
              flake.desktopOnly ? 'hidden sm:block' : 'block'
            }`}
            style={style}
          />
        );
      })}
    </div>
  );
}
