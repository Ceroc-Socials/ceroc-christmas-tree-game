import type { CSSProperties } from 'react';

interface FairyLightSpec {
  id: number;
  leftPct: number;
  color: string;
  glow: string;
  durationSec: number;
  delaySec: number;
  mobileVisible: boolean;
}

const FAIRY_LIGHTS: FairyLightSpec[] = [
  { id: 0, leftPct: 3, color: '#FFD180', glow: 'rgba(255, 209, 128, 0.7)', durationSec: 3.1, delaySec: 0, mobileVisible: true },
  { id: 1, leftPct: 9, color: '#F87B03', glow: 'rgba(248, 123, 3, 0.7)', durationSec: 2.7, delaySec: -0.9, mobileVisible: false },
  { id: 2, leftPct: 15, color: '#FFFFFF', glow: 'rgba(255, 255, 255, 0.65)', durationSec: 3.5, delaySec: -1.6, mobileVisible: true },
  { id: 3, leftPct: 21, color: '#D6336C', glow: 'rgba(214, 51, 108, 0.75)', durationSec: 2.9, delaySec: -0.4, mobileVisible: false },
  { id: 4, leftPct: 28, color: '#FFD180', glow: 'rgba(255, 209, 128, 0.7)', durationSec: 3.3, delaySec: -2.1, mobileVisible: true },
  { id: 5, leftPct: 35, color: '#FFA956', glow: 'rgba(255, 169, 86, 0.7)', durationSec: 2.8, delaySec: -1.1, mobileVisible: false },
  { id: 6, leftPct: 42, color: '#D6336C', glow: 'rgba(214, 51, 108, 0.75)', durationSec: 3.2, delaySec: -0.7, mobileVisible: true },
  { id: 7, leftPct: 49, color: '#FFFFFF', glow: 'rgba(255, 255, 255, 0.65)', durationSec: 2.6, delaySec: -1.9, mobileVisible: false },
  { id: 8, leftPct: 56, color: '#FFD180', glow: 'rgba(255, 209, 128, 0.7)', durationSec: 3.4, delaySec: -0.3, mobileVisible: true },
  { id: 9, leftPct: 63, color: '#F87B03', glow: 'rgba(248, 123, 3, 0.7)', durationSec: 2.9, delaySec: -1.4, mobileVisible: false },
  { id: 10, leftPct: 70, color: '#D6336C', glow: 'rgba(214, 51, 108, 0.75)', durationSec: 3.1, delaySec: -2.3, mobileVisible: true },
  { id: 11, leftPct: 77, color: '#FFFFFF', glow: 'rgba(255, 255, 255, 0.65)', durationSec: 2.7, delaySec: -0.8, mobileVisible: false },
  { id: 12, leftPct: 84, color: '#FFD180', glow: 'rgba(255, 209, 128, 0.7)', durationSec: 3.5, delaySec: -1.7, mobileVisible: true },
  { id: 13, leftPct: 91, color: '#FFA956', glow: 'rgba(255, 169, 86, 0.7)', durationSec: 2.8, delaySec: -0.5, mobileVisible: false },
  { id: 14, leftPct: 97, color: '#D6336C', glow: 'rgba(214, 51, 108, 0.75)', durationSec: 3.2, delaySec: -1.2, mobileVisible: true },
];

export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      data-testid="ambient-bokeh"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        backgroundColor: '#09090C',
        backgroundImage: [
          'radial-gradient(640px circle at 12% 14%, rgba(248, 123, 3, 0.11), transparent 68%)',
          'radial-gradient(580px circle at 88% 18%, rgba(214, 51, 108, 0.095), transparent 68%)',
          'radial-gradient(520px circle at 52% 48%, rgba(255, 209, 128, 0.055), transparent 70%)',
          'radial-gradient(620px circle at 18% 84%, rgba(214, 51, 108, 0.085), transparent 70%)',
          'radial-gradient(640px circle at 86% 86%, rgba(248, 123, 3, 0.10), transparent 68%)',
        ].join(', '),
      }}
    />
  );
}

export function HeaderFairyLights() {
  return (
    <div
      aria-hidden="true"
      data-testid="header-fairy-lights"
      className="pointer-events-none absolute top-0 inset-x-0 h-2.5 overflow-hidden select-none"
    >
      {FAIRY_LIGHTS.map((light) => {
        const style: CSSProperties = {
          left: `${light.leftPct}%`,
          backgroundColor: light.color,
          boxShadow: `0 0 8px ${light.glow}`,
          animationDuration: `${light.durationSec}s`,
          animationDelay: `${light.delaySec}s`,
        };
        return (
          <span
            key={light.id}
            className={`fairy-light-dot absolute top-1 w-1.5 h-1.5 rounded-full -translate-x-1/2 ${
              light.mobileVisible ? 'block' : 'hidden sm:block'
            }`}
            style={style}
          />
        );
      })}
    </div>
  );
}

interface SparkleSpec {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delayMs: number;
}

const CARD_SPARKLES: SparkleSpec[] = [
  { id: 0, x: -56, y: -42, size: 6, color: '#FFD180', delayMs: 0 },
  { id: 1, x: 58, y: -46, size: 5, color: '#D6336C', delayMs: 25 },
  { id: 2, x: -72, y: 12, size: 5, color: '#FFFFFF', delayMs: 40 },
  { id: 3, x: 74, y: 8, size: 6, color: '#F87B03', delayMs: 15 },
  { id: 4, x: -34, y: -68, size: 4, color: '#FFFFFF', delayMs: 55 },
  { id: 5, x: 36, y: -66, size: 5, color: '#FFD180', delayMs: 35 },
  { id: 6, x: -48, y: 54, size: 5, color: '#D6336C', delayMs: 45 },
  { id: 7, x: 48, y: 52, size: 6, color: '#FFD180', delayMs: 20 },
  { id: 8, x: 0, y: -76, size: 6, color: '#F87B03', delayMs: 10 },
  { id: 9, x: -64, y: -14, size: 4, color: '#FFA956', delayMs: 60 },
  { id: 10, x: 64, y: -18, size: 4, color: '#FFFFFF', delayMs: 50 },
  { id: 11, x: 4, y: 66, size: 5, color: '#D6336C', delayMs: 30 },
];

const FINALE_SPARKLES: SparkleSpec[] = [
  { id: 0, x: -120, y: -76, size: 7, color: '#FFD180', delayMs: 0 },
  { id: 1, x: -82, y: -102, size: 6, color: '#D6336C', delayMs: 40 },
  { id: 2, x: -34, y: -112, size: 7, color: '#FFFFFF', delayMs: 80 },
  { id: 3, x: 26, y: -114, size: 6, color: '#F87B03', delayMs: 30 },
  { id: 4, x: 84, y: -98, size: 7, color: '#FFD180', delayMs: 60 },
  { id: 5, x: 126, y: -72, size: 6, color: '#D6336C', delayMs: 90 },
  { id: 6, x: -138, y: -12, size: 6, color: '#F87B03', delayMs: 50 },
  { id: 7, x: 140, y: -16, size: 6, color: '#FFFFFF', delayMs: 70 },
  { id: 8, x: -112, y: 58, size: 5, color: '#FFFFFF', delayMs: 110 },
  { id: 9, x: 116, y: 56, size: 6, color: '#FFD180', delayMs: 100 },
  { id: 10, x: -58, y: -86, size: 5, color: '#FFA956', delayMs: 120 },
  { id: 11, x: 56, y: -88, size: 5, color: '#D6336C', delayMs: 20 },
];

export function SparkleBurst({ variant = 'card' }: { variant?: 'card' | 'finale' }) {
  const specs = variant === 'finale' ? FINALE_SPARKLES : CARD_SPARKLES;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20"
    >
      {specs.map((sp) => {
        const style: CSSProperties & { '--burst-x': string; '--burst-y': string } = {
          width: `${sp.size}px`,
          height: `${sp.size}px`,
          backgroundColor: sp.color,
          boxShadow: `0 0 8px ${sp.color}`,
          animationDelay: `${sp.delayMs}ms`,
          '--burst-x': `${sp.x}px`,
          '--burst-y': `${sp.y}px`,
        };
        return (
          <span
            key={sp.id}
            className="sparkle-burst-dot absolute rounded-full"
            style={style}
          />
        );
      })}
    </div>
  );
}
