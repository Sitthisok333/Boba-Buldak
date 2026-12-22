/**
 * Zero-dependency procedural Web Audio API sound engine for Boba & Buldak.
 * Features a soft pentatonic music-box loop + 15+ crisp synthesized SFX,
 * independent Music & SFX mute toggles, and safe unlock on first user gesture.
 */

const MUSIC_NOTES_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

const MUSIC_PATTERN = [
  0, 2, 3, 4, 3, 2, 1, 0,
  0, 3, 2, 4, 5, 4, 2, -1,
  1, 2, 4, 3, 2, 1, 0, 2,
  3, 4, 5, 3, 2, 0, -1, -1,
];

const BASS_PATTERN: Record<number, number> = {
  0: 261.63, // C4
  4: 293.66, // D4
  8: 220.0,  // A3
  12: 261.63,
  16: 196.0, // G3
  20: 220.0,
  24: 261.63,
  28: 196.0,
};

export class CafeAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private unlocked = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private pourActive = false;
  private pourSource: AudioBufferSourceNode | null = null;
  private pourFilter: BiquadFilterNode | null = null;
  private pourGain: GainNode | null = null;

  constructor(musicMuted = false, sfxMuted = false) {
    this.musicMuted = musicMuted;
    this.sfxMuted = sfxMuted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.startMusicLoop();
    }
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    if (muted) this.stopPour();
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!this.ctx || this.ctx.state !== 'running' || this.musicMuted) return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % MUSIC_PATTERN.length;
      const noteIdx = MUSIC_PATTERN[idx];

      if (noteIdx >= 0) {
        const freq = MUSIC_NOTES_HZ[noteIdx];
        this.playMusicBoxTone(freq, now, 0.036, 0.9);
      }
      const bassHz = BASS_PATTERN[idx];
      if (bassHz) {
        this.playSoftPad(bassHz, now, 0.022, 1.45);
      }
      this.musicStep = (this.musicStep + 1) % MUSIC_PATTERN.length;
    }, 460);
  }

  public destroy(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopPour();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private playMusicBoxTone(freq: number, start: number, peak: number, dur: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, start);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    harm.start(start);
    osc.stop(start + dur + 0.05);
    harm.stop(start + dur + 0.05);
  }

  private playSoftPad(freq: number, start: number, peak: number, dur: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  private readySfx(): AudioContext | null {
    if (this.sfxMuted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType = 'sine',
    peak = 0.14,
    delay = 0
  ): void {
    const ctx = this.readySfx();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + dur);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private playNoise(filterFreq: number, q: number, dur: number, peak: number, type: BiquadFilterType = 'bandpass', delay = 0): void {
    const ctx = this.readySfx();
    if (!ctx || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(q, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.05);
  }

  public bobaPop(): void {
    this.playTone(280, 620, 0.09, 'sine', 0.16);
    this.playTone(440, 780, 0.06, 'triangle', 0.08, 0.02);
  }

  public iceClink(): void {
    this.playTone(1850, 2240, 0.08, 'sine', 0.09);
    this.playTone(2650, 2320, 0.1, 'triangle', 0.07, 0.035);
  }

  public cupSeal(): void {
    this.playTone(420, 190, 0.08, 'triangle', 0.14);
    this.playTone(740, 1120, 0.11, 'sine', 0.11, 0.05);
  }

  public swirl(): void {
    this.playNoise(900, 1.4, 0.12, 0.07, 'bandpass');
    this.playTone(500, 660, 0.09, 'sine', 0.06);
  }

  public startPour(): void {
    if (this.pourActive) return;
    const ctx = this.readySfx();
    if (!ctx || !this.noiseBuffer) return;
    this.pourActive = true;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.04);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.pourSource = src;
    this.pourFilter = filter;
    this.pourGain = gain;
  }

  public updatePourPitch(level: number): void {
    if (!this.pourActive || !this.ctx || !this.pourFilter) return;
    const clamped = Math.max(0, Math.min(1, level));
    this.pourFilter.frequency.setTargetAtTime(920 + clamped * 1050, this.ctx.currentTime, 0.03);
  }

  public stopPour(): void {
    if (!this.pourActive) return;
    this.pourActive = false;
    if (this.pourGain && this.ctx) {
      try {
        this.pourGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.04);
      } catch {
        // ignore
      }
    }
    if (this.pourSource) {
      try {
        this.pourSource.stop((this.ctx?.currentTime ?? 0) + 0.05);
      } catch {
        // ignore
      }
      this.pourSource = null;
    }
    this.pourFilter = null;
    this.pourGain = null;
  }

  public boilStart(): void {
    this.playNoise(550, 0.9, 0.25, 0.06, 'lowpass');
    this.playTone(220, 340, 0.12, 'sine', 0.09);
  }

  public alDente(): void {
    this.playTone(659.25, 659.25, 0.14, 'sine', 0.12);
    this.playTone(880.0, 880.0, 0.18, 'sine', 0.13, 0.08);
  }

  public drain(): void {
    this.playNoise(1600, 1.2, 0.22, 0.08, 'highpass');
    this.playTone(520, 300, 0.14, 'triangle', 0.09, 0.03);
  }

  public sauceSizzle(spicyLevel = 1): void {
    const dur = spicyLevel >= 3 ? 0.36 : 0.24;
    this.playNoise(spicyLevel >= 3 ? 3200 : 2400, 1.0, dur, spicyLevel >= 3 ? 0.12 : 0.08, 'highpass');
    if (spicyLevel >= 3) {
      this.playTone(180, 390, 0.18, 'sawtooth', 0.05);
    }
  }

  public fryDrop(): void {
    this.playNoise(2600, 0.9, 0.28, 0.1, 'bandpass');
    this.playTone(300, 160, 0.09, 'triangle', 0.1);
  }

  public fryReady(): void {
    this.playTone(784, 784, 0.14, 'triangle', 0.12);
    this.playTone(1046.5, 1046.5, 0.2, 'triangle', 0.13, 0.09);
  }

  public arrivalBell(): void {
    this.playTone(1046.5, 1046.5, 0.32, 'sine', 0.09);
    this.playTone(1568, 1568, 0.28, 'sine', 0.07, 0.06);
  }

  public vipChime(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.28, 'sine', 0.11, i * 0.065);
    });
  }

  public coinChime(streak = 1): void {
    const lift = Math.min(8, Math.max(0, streak - 1)) * 32;
    this.playTone(880 + lift, 1175 + lift, 0.11, 'sine', 0.12);
    this.playTone(1318 + lift, 1568 + lift, 0.16, 'sine', 0.11, 0.055);
  }

  public fireIceChord(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.45, 'triangle', 0.1, i * 0.05);
    });
  }

  public burnBuzz(): void {
    this.playTone(155, 120, 0.24, 'sawtooth', 0.09);
    this.playTone(145, 110, 0.2, 'square', 0.05, 0.08);
  }

  public trashWhoosh(): void {
    this.playNoise(700, 0.8, 0.2, 0.09, 'bandpass');
    this.playTone(340, 140, 0.15, 'sine', 0.07);
  }

  public starFanfare(stars: number): void {
    const count = Math.max(1, Math.min(3, stars));
    const chord = [523.25, 659.25, 783.99, 1046.5];
    for (let s = 0; s < count; s++) {
      this.playTone(chord[s], chord[s], 0.35, 'triangle', 0.12, s * 0.16);
    }
    this.playTone(1046.5, 1046.5, 0.6, 'sine', 0.13, count * 0.16 + 0.04);
    this.playTone(1318.5, 1318.5, 0.55, 'sine', 0.09, count * 0.16 + 0.08);
  }

  public gachaCrank(): void {
    this.playTone(320, 480, 0.08, 'triangle', 0.1);
    this.playTone(420, 620, 0.08, 'triangle', 0.1, 0.12);
    this.playTone(540, 760, 0.1, 'triangle', 0.1, 0.24);
  }

  public gachaPop(): void {
    this.playTone(523.25, 1046.5, 0.16, 'sine', 0.14);
    this.playTone(783.99, 1568, 0.22, 'triangle', 0.12, 0.07);
  }

  public milestoneChime(): void {
    const notes = [659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.32, 'sine', 0.11, i * 0.075);
    });
  }

  public softWrong(): void {
    this.playTone(260, 210, 0.12, 'triangle', 0.09);
  }
}
