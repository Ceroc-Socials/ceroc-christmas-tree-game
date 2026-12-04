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

export function triggerHaptic(type: 'match' | 'wrong' | 'win' | 'place' | 'none'): void {
  if (type === 'none' || typeof navigator === 'undefined') return;
  try {
    if (typeof navigator.vibrate !== 'function') return;
    if (type === 'win') {
      navigator.vibrate([20, 40, 20]);
    } else if (type === 'match') {
      navigator.vibrate(15);
    } else if (type === 'place') {
      navigator.vibrate(10);
    } else if (type === 'wrong') {
      navigator.vibrate([20, 30, 20]);
    }
  } catch {
    // Ignore vibration errors on unsupported browsers
  }
}

export function playTone(
  type: 'match' | 'wrong' | 'win' | 'place' | 'none',
  enabled: boolean,
): void {
  if (!enabled || type === 'none') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const playNote = (
      freq: number,
      start: number,
      duration: number,
      gainPeak = 0.07,
      wave: OscillatorType = 'sine',
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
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
      // Soft percussive placement click
      playNote(440, now, 0.07, 0.045, 'triangle');
      playNote(660, now + 0.02, 0.06, 0.025, 'sine');
    } else if (type === 'match') {
      // Warm festive chime
      playNote(523.25, now, 0.16, 0.065, 'sine');
      playNote(659.25, now + 0.07, 0.22, 0.075, 'sine');
    } else if (type === 'wrong') {
      playNote(233.08, now, 0.12, 0.055, 'triangle');
      playNote(185.0, now + 0.09, 0.17, 0.055, 'triangle');
    } else if (type === 'win') {
      // Synthesised warm festive major-9th chord chime
      playNote(523.25, now, 0.42, 0.06, 'sine'); // C5
      playNote(659.25, now + 0.07, 0.4, 0.06, 'sine'); // E5
      playNote(783.99, now + 0.14, 0.42, 0.065, 'sine'); // G5
      playNote(987.77, now + 0.21, 0.45, 0.06, 'sine'); // B5
      playNote(1174.66, now + 0.28, 0.55, 0.07, 'sine'); // D6
    }
  } catch {
    // Ignore audio context errors on restricted environments
  }
}
