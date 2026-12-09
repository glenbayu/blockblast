const PENTATONIC_SCALE = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const stop = start + durationSec;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        stop,
      );
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(stop + 0.01);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public getMuted(): boolean {
    return this.muted;
  }

  public playPickup(): void {
    this.playTone(330, 0.065, 'triangle', 0.07, 0, 440);
  }

  public playPlace(): void {
    this.playTone(210, 0.08, 'triangle', 0.12, 0, 145);
    this.playTone(420, 0.045, 'sine', 0.05, 0.01, 320);
  }

  public playInvalid(): void {
    this.playTone(170, 0.09, 'sine', 0.07, 0, 125);
  }

  public playClear(
    linesCleared: number,
    combo: number,
    isAllClear: boolean,
  ): void {
    const baseIdx = Math.min(
      PENTATONIC_SCALE.length - 1,
      Math.max(0, combo - 1),
    );
    const rootFreq = PENTATONIC_SCALE[baseIdx];
    const notes = Math.min(4, Math.max(1, linesCleared) + 1);

    for (let i = 0; i < notes; i++) {
      const idx = Math.min(PENTATONIC_SCALE.length - 1, baseIdx + i);
      this.playTone(
        PENTATONIC_SCALE[idx],
        0.18,
        'triangle',
        0.11,
        i * 0.045,
      );
    }

    if (linesCleared >= 2 || isAllClear) {
      this.playTone(rootFreq * 1.5, 0.28, 'sine', 0.08, 0.08);
    }

    if (isAllClear) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, idx) => {
        this.playTone(f, 0.26, 'triangle', 0.1, 0.12 + idx * 0.06);
      });
    }
  }

  public playLevelClear(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.24, 'triangle', 0.11, idx * 0.075);
    });
  }

  public playGameOver(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.22, 'sine', 0.09, idx * 0.11, freq * 0.96);
    });
  }
}

export const soundEngine = new SoundEngine();
