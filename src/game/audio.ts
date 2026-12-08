class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const jitter = 1 + (Math.random() - 0.5) * 0.12;
    osc.type = type;
    osc.frequency.setValueAtTime(freq * jitter, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq * jitter), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(520, 680, 0.06, 'triangle', 0.07);
  }

  public playCoin(): void {
    this.tone(980, 1320, 0.11, 'sine', 0.08);
    this.tone(1320, 1760, 0.14, 'sine', 0.06, 0.05);
  }

  public playChop(): void {
    this.tone(170, 85, 0.08, 'triangle', 0.09);
  }

  public playBuild(): void {
    this.tone(140, 75, 0.14, 'square', 0.08);
    this.tone(360, 520, 0.12, 'triangle', 0.07, 0.06);
  }

  public playSword(): void {
    this.tone(620, 260, 0.09, 'sawtooth', 0.06);
  }

  public playBow(): void {
    this.tone(420, 190, 0.08, 'triangle', 0.06);
  }

  public playHeavyHit(): void {
    this.tone(125, 48, 0.18, 'sawtooth', 0.12);
    this.tone(240, 90, 0.14, 'triangle', 0.09);
  }

  public playRallyHorn(): void {
    this.tone(220, 330, 0.22, 'sawtooth', 0.1);
    this.tone(330, 440, 0.3, 'triangle', 0.1, 0.12);
  }

  public playWaveStart(): void {
    this.tone(196, 293, 0.25, 'sawtooth', 0.09);
    this.tone(293, 392, 0.28, 'triangle', 0.08, 0.15);
  }

  public playVictory(): void {
    const notes = [392, 494, 587, 784];
    notes.forEach((n, idx) => {
      this.tone(n, n, 0.26, 'triangle', 0.1, idx * 0.11);
    });
  }

  public playDefeat(): void {
    const notes = [311, 277, 233, 174];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.96, 0.28, 'sawtooth', 0.08, idx * 0.13);
    });
  }
}

export const soundEngine = new SoundEngine();
