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
  desktopOnly: boolean;
}

// Deterministic specs across desktop (28) and mobile (14) so particles never jitter on re-render.
const SNOWFLAKES: SnowflakeSpec[] = [
  // Mobile + Desktop set (14 moderate flakes evenly distributed across viewport)
  { id: 0, leftPct: 5, sizePx: 3, opacity: 0.34, durationSec: 13, delaySec: -4, driftPx: 14, desktopOnly: false },
  { id: 1, leftPct: 12, sizePx: 2, opacity: 0.24, durationSec: 17, delaySec: -11, driftPx: -12, desktopOnly: false },
  { id: 2, leftPct: 19, sizePx: 4, opacity: 0.38, durationSec: 11.5, delaySec: -2, driftPx: 18, desktopOnly: false },
  { id: 3, leftPct: 27, sizePx: 2.5, opacity: 0.26, durationSec: 15.5, delaySec: -8, driftPx: -16, desktopOnly: false },
  { id: 4, leftPct: 34, sizePx: 3, opacity: 0.32, durationSec: 14, delaySec: -6, driftPx: 12, desktopOnly: false },
  { id: 5, leftPct: 42, sizePx: 2, opacity: 0.22, durationSec: 18, delaySec: -14, driftPx: -10, desktopOnly: false },
  { id: 6, leftPct: 50, sizePx: 3.5, opacity: 0.36, durationSec: 12.5, delaySec: -3, driftPx: 15, desktopOnly: false },
  { id: 7, leftPct: 58, sizePx: 2.5, opacity: 0.28, durationSec: 16, delaySec: -9, driftPx: -14, desktopOnly: false },
  { id: 8, leftPct: 65, sizePx: 3, opacity: 0.34, durationSec: 13.5, delaySec: -7, driftPx: 16, desktopOnly: false },
  { id: 9, leftPct: 73, sizePx: 2, opacity: 0.22, durationSec: 17.5, delaySec: -12, driftPx: -12, desktopOnly: false },
  { id: 10, leftPct: 80, sizePx: 4, opacity: 0.36, durationSec: 12, delaySec: -5, driftPx: 14, desktopOnly: false },
  { id: 11, leftPct: 87, sizePx: 2.5, opacity: 0.26, durationSec: 15, delaySec: -10, driftPx: -15, desktopOnly: false },
  { id: 12, leftPct: 93, sizePx: 3, opacity: 0.3, durationSec: 14.5, delaySec: -1, driftPx: 11, desktopOnly: false },
  { id: 13, leftPct: 97, sizePx: 2, opacity: 0.24, durationSec: 16.5, delaySec: -13, driftPx: -10, desktopOnly: false },

  // Extra Desktop/Tablet set (+14 flakes = 28 total on >= 640px viewports)
  { id: 14, leftPct: 8, sizePx: 2.5, opacity: 0.25, durationSec: 16, delaySec: -9, driftPx: -13, desktopOnly: true },
  { id: 15, leftPct: 16, sizePx: 3, opacity: 0.3, durationSec: 13.5, delaySec: -5, driftPx: 15, desktopOnly: true },
  { id: 16, leftPct: 23, sizePx: 2, opacity: 0.2, durationSec: 18.5, delaySec: -15, driftPx: -11, desktopOnly: true },
  { id: 17, leftPct: 30, sizePx: 3.5, opacity: 0.34, durationSec: 12.5, delaySec: -3, driftPx: 17, desktopOnly: true },
  { id: 18, leftPct: 38, sizePx: 2.5, opacity: 0.24, durationSec: 15, delaySec: -11, driftPx: -14, desktopOnly: true },
  { id: 19, leftPct: 46, sizePx: 3, opacity: 0.28, durationSec: 14, delaySec: -7, driftPx: 12, desktopOnly: true },
  { id: 20, leftPct: 54, sizePx: 2, opacity: 0.22, durationSec: 17, delaySec: -12, driftPx: -13, desktopOnly: true },
  { id: 21, leftPct: 61, sizePx: 3.5, opacity: 0.32, durationSec: 13, delaySec: -2, driftPx: 16, desktopOnly: true },
  { id: 22, leftPct: 69, sizePx: 2.5, opacity: 0.24, durationSec: 16.5, delaySec: -8, driftPx: -15, desktopOnly: true },
  { id: 23, leftPct: 76, sizePx: 3, opacity: 0.3, durationSec: 14, delaySec: -4, driftPx: 13, desktopOnly: true },
  { id: 24, leftPct: 83, sizePx: 2, opacity: 0.2, durationSec: 18, delaySec: -14, driftPx: -11, desktopOnly: true },
  { id: 25, leftPct: 90, sizePx: 3.5, opacity: 0.32, durationSec: 12.8, delaySec: -6, driftPx: 14, desktopOnly: true },
  { id: 26, leftPct: 3, sizePx: 2.5, opacity: 0.24, durationSec: 15.8, delaySec: -10, driftPx: 12, desktopOnly: true },
  { id: 27, leftPct: 48, sizePx: 2, opacity: 0.22, durationSec: 17.2, delaySec: -1, driftPx: -12, desktopOnly: true },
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
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {SNOWFLAKES.map((flake) => {
        const style: CSSProperties & { '--snow-drift': string } = {
          left: `${flake.leftPct}%`,
          width: `${flake.sizePx}px`,
          height: `${flake.sizePx}px`,
          opacity: flake.opacity,
          animationDuration: `${flake.durationSec}s`,
          animationDelay: `${flake.delaySec}s`,
          '--snow-drift': `${flake.driftPx}px`,
        };

        return (
          <span
            key={flake.id}
            className={`snowflake-particle absolute top-0 rounded-full bg-white ${
              flake.desktopOnly ? 'hidden sm:block' : 'block'
            }`}
            style={style}
          />
        );
      })}
    </div>
  );
}
