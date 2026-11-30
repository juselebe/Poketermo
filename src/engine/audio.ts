export type SfxKind =
  | 'step'
  | 'blip'
  | 'encounter'
  | 'correct'
  | 'wrong'
  | 'attack'
  | 'capture'
  | 'heal'
  | 'levelUp'
  | 'victory';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      const saved = localStorage.getItem('poketermo_muted');
      if (saved === '1') this.muted = true;
    } catch {
      // ignore storage access issues
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    try {
      localStorage.setItem('poketermo_muted', m ? '1' : '0');
    } catch {
      // ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.06,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(kind: SfxKind): void {
    if (this.muted) return;
    switch (kind) {
      case 'step':
        this.tone(180, 0.04, 'triangle', 0.025);
        break;
      case 'blip':
        this.tone(540, 0.055, 'square', 0.04);
        break;
      case 'encounter':
        this.tone(330, 0.08, 'square', 0.06, 0);
        this.tone(440, 0.08, 'square', 0.06, 0.08);
        this.tone(660, 0.14, 'square', 0.07, 0.16);
        break;
      case 'correct':
        this.tone(523.25, 0.09, 'triangle', 0.07, 0);
        this.tone(659.25, 0.09, 'triangle', 0.07, 0.09);
        this.tone(783.99, 0.16, 'triangle', 0.08, 0.18);
        break;
      case 'wrong':
        this.tone(240, 0.12, 'sawtooth', 0.05, 0);
        this.tone(175, 0.2, 'sawtooth', 0.05, 0.11);
        break;
      case 'attack':
        this.tone(310, 0.07, 'sawtooth', 0.07, 0);
        this.tone(140, 0.11, 'square', 0.06, 0.05);
        break;
      case 'capture':
        this.tone(440, 0.09, 'sine', 0.07, 0);
        this.tone(554.37, 0.09, 'sine', 0.07, 0.1);
        this.tone(659.25, 0.09, 'sine', 0.07, 0.2);
        this.tone(880, 0.22, 'triangle', 0.08, 0.3);
        break;
      case 'heal':
        this.tone(523.25, 0.1, 'sine', 0.06, 0);
        this.tone(659.25, 0.1, 'sine', 0.06, 0.11);
        this.tone(783.99, 0.1, 'sine', 0.06, 0.22);
        this.tone(1046.5, 0.22, 'sine', 0.07, 0.33);
        break;
      case 'levelUp':
        this.tone(587.33, 0.08, 'square', 0.05, 0);
        this.tone(739.99, 0.08, 'square', 0.05, 0.08);
        this.tone(880, 0.08, 'square', 0.05, 0.16);
        this.tone(1174.66, 0.22, 'square', 0.06, 0.24);
        break;
      case 'victory':
        this.tone(523.25, 0.1, 'triangle', 0.07, 0);
        this.tone(659.25, 0.1, 'triangle', 0.07, 0.11);
        this.tone(783.99, 0.1, 'triangle', 0.07, 0.22);
        this.tone(1046.5, 0.28, 'triangle', 0.08, 0.33);
        break;
    }
  }
}

export const audio = new AudioEngine();
