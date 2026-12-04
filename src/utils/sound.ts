let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function playTone(type: 'match' | 'wrong' | 'win' | 'place'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playNote = (freq: number, start: number, duration: number, gainPeak = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    if (type === 'place') {
      playNote(523.25, now, 0.09, 0.05);
    } else if (type === 'match') {
      playNote(523.25, now, 0.14, 0.07);
      playNote(659.25, now + 0.07, 0.2, 0.08);
    } else if (type === 'wrong') {
      playNote(240, now, 0.12, 0.06);
      playNote(196, now + 0.09, 0.18, 0.06);
    } else if (type === 'win') {
      playNote(523.25, now, 0.14, 0.07);
      playNote(659.25, now + 0.08, 0.14, 0.07);
      playNote(783.99, now + 0.16, 0.16, 0.08);
      playNote(1046.5, now + 0.25, 0.34, 0.09);
    }
  } catch {
    // Ignore audio context errors on restricted environments
  }
}
