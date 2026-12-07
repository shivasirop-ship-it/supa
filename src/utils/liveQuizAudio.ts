import { LiveQuizThemeId } from '../types';

export type LiveQuizAudioPulseTone =
  | 'beat'
  | 'tick'
  | 'correct'
  | 'sad'
  | 'buzzer'
  | 'cutscene'
  | 'spin'
  | 'gong';

export interface LiveQuizAudioPulseEvent {
  tone: LiveQuizAudioPulseTone;
  intensity: number; // 0..1
  at: number;
}

class LiveQuizAudioEngine {
  private ctx: AudioContext | null = null;
  private suspenseTimer: number | null = null;
  private lobbyTimer: number | null = null;
  private lobbyPreviewTimer: number | null = null;
  private siteAmbientTimer: number | null = null;
  private previewTimer: number | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customIntroEl: HTMLAudioElement | null = null;
  private customLobbyEl: HTMLAudioElement | null = null;
  private activeSoundboardEls = new Set<HTMLAudioElement>();
  private muted = false;
  private volume = 0.8;
  private pulseStep = 0;
  private lobbyStep = 0;
  private pulseListeners = new Set<(ev: LiveQuizAudioPulseEvent) => void>();

  public onPulse(cb: (ev: LiveQuizAudioPulseEvent) => void): () => void {
    this.pulseListeners.add(cb);
    return () => {
      this.pulseListeners.delete(cb);
    };
  }

  private emitPulse(tone: LiveQuizAudioPulseTone, intensity: number) {
    const ev: LiveQuizAudioPulseEvent = {
      tone,
      intensity: Math.max(0.1, Math.min(1, intensity)),
      at: Date.now(),
    };
    this.pulseListeners.forEach((cb) => {
      try {
        cb(ev);
      } catch {
        // ignore listener errors
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public warmUp() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopKbcSuspense();
      this.stopIntroAudio();
      this.stopLobbyAmbient();
      this.stopSoundboardClips();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.volume * 0.65;
    }
    if (this.customIntroEl) {
      this.customIntroEl.volume = this.volume * 0.72;
    }
    if (this.customLobbyEl) {
      this.customLobbyEl.volume = this.volume * 0.54;
    }
    this.activeSoundboardEls.forEach((el) => {
      el.volume = this.volume * 0.85;
    });
  }

  public startKbcSuspense(customUrl?: string) {
    this.stopKbcSuspense();
    if (this.muted) return;

    if (customUrl && customUrl.trim()) {
      try {
        const audio = new Audio(customUrl.trim());
        audio.loop = true;
        audio.volume = this.volume * 0.65;
        audio.play().catch(() => {
          this.startSynthesizedKbcBed();
        });
        this.customAudioEl = audio;
        this.emitPulse('beat', 0.55);
        this.suspenseTimer = window.setInterval(() => {
          if (!this.muted) this.emitPulse('beat', 0.55);
        }, 640);
        return;
      } catch {
        // Fallback to Web Audio synth
      }
    }
    this.startSynthesizedKbcBed();
  }

  private playKbcBeat(c: AudioContext, step: number) {
    const now = c.currentTime;
    const masterGain = c.createGain();
    masterGain.gain.value = Math.max(0.2, this.volume * 0.52);
    masterGain.connect(c.destination);

    this.emitPulse('beat', step % 2 === 0 ? 0.72 : 0.52);

    const beatOffsets = [0, 0.19];
    beatOffsets.forEach((offset, bIdx) => {
      const thump = c.createOscillator();
      const thumpGain = c.createGain();
      thump.type = 'triangle';
      const startFreq = bIdx === 0 ? 145 : 118;
      const endFreq = bIdx === 0 ? 88 : 74;
      thump.frequency.setValueAtTime(startFreq, now + offset);
      thump.frequency.exponentialRampToValueAtTime(endFreq, now + offset + 0.15);

      thumpGain.gain.setValueAtTime(0.001, now + offset);
      thumpGain.gain.linearRampToValueAtTime(
        bIdx === 0 ? 0.65 : 0.45,
        now + offset + 0.015
      );
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);

      thump.connect(thumpGain);
      thumpGain.connect(masterGain);
      thump.start(now + offset);
      thump.stop(now + offset + 0.19);
    });

    const ostinatoFreqs = [146.83, 155.56, 130.81, 138.59];
    const noteFreq = ostinatoFreqs[step % ostinatoFreqs.length];
    const stringOsc = c.createOscillator();
    const stringFilter = c.createBiquadFilter();
    const stringGain = c.createGain();
    stringOsc.type = 'sawtooth';
    stringOsc.frequency.setValueAtTime(noteFreq, now);
    stringFilter.type = 'lowpass';
    stringFilter.frequency.setValueAtTime(1150, now);
    stringFilter.frequency.exponentialRampToValueAtTime(520, now + 0.58);

    stringGain.gain.setValueAtTime(0.001, now);
    stringGain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    stringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    stringOsc.connect(stringFilter);
    stringFilter.connect(stringGain);
    stringGain.connect(masterGain);
    stringOsc.start(now);
    stringOsc.stop(now + 0.64);

    if (step % 2 === 0) {
      const shimmerOsc = c.createOscillator();
      const shimmerGain = c.createGain();
      shimmerOsc.type = 'sine';
      shimmerOsc.frequency.setValueAtTime(step % 4 === 0 ? 466.16 : 440, now);
      shimmerGain.gain.setValueAtTime(0.001, now);
      shimmerGain.gain.linearRampToValueAtTime(0.11, now + 0.2);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(masterGain);
      shimmerOsc.start(now);
      shimmerOsc.stop(now + 1.2);
    }

    const tickOsc = c.createOscillator();
    const tickGain = c.createGain();
    tickOsc.type = 'sine';
    tickOsc.frequency.setValueAtTime(step % 2 === 0 ? 1320 : 1046.5, now);
    tickGain.gain.setValueAtTime(0.001, now);
    tickGain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    tickOsc.connect(tickGain);
    tickGain.connect(masterGain);
    tickOsc.start(now);
    tickOsc.stop(now + 0.09);
  }

  private startSynthesizedKbcBed() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.pulseStep = 0;

    const fire = () => {
      if (this.muted) return;
      const c = this.ensureContext();
      if (!c) return;
      if (c.state === 'suspended') {
        void c.resume().then(() => {
          this.playKbcBeat(c, this.pulseStep);
          this.pulseStep += 1;
        });
      } else {
        this.playKbcBeat(c, this.pulseStep);
        this.pulseStep += 1;
      }
    };

    fire();
    this.suspenseTimer = window.setInterval(fire, 640);
  }

  public testKbcPreview(customUrl?: string) {
    this.startKbcSuspense(customUrl);
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    this.previewTimer = window.setTimeout(() => {
      this.stopKbcSuspense();
      this.previewTimer = null;
    }, 3200);
  }

  public stopKbcSuspense() {
    if (this.suspenseTimer !== null) {
      window.clearInterval(this.suspenseTimer);
      this.suspenseTimer = null;
    }
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.customAudioEl = null;
    }
  }

  public stopIntroAudio() {
    if (this.customIntroEl) {
      try {
        this.customIntroEl.pause();
        this.customIntroEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.customIntroEl = null;
    }
  }

  public playUrgentTick(secondsLeft: number) {
    const intensity =
      secondsLeft <= 1 ? 1.0 : secondsLeft <= 3 ? 0.88 : 0.72;
    this.emitPulse('tick', intensity);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sharp countdown tick
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const pitch = secondsLeft <= 2 ? 1760 : secondsLeft <= 3 ? 1560 : 1380;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.78, now + 0.09);
    gain.gain.setValueAtTime(this.volume * 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Feature Upgrade 7: Intensifying "Lub-Dub" Final-5s Heartbeat Thump
    if (secondsLeft <= 5) {
      const heartBoost = 0.26 + (6 - Math.max(1, secondsLeft)) * 0.09;
      [0, 0.17].forEach((offset, idx) => {
        const hb = ctx.createOscillator();
        const hbGain = ctx.createGain();
        hb.type = 'triangle';
        hb.frequency.setValueAtTime(idx === 0 ? 78 : 64, now + offset);
        hb.frequency.exponentialRampToValueAtTime(38, now + offset + 0.14);
        hbGain.gain.setValueAtTime(0.001, now + offset);
        hbGain.gain.linearRampToValueAtTime(
          this.volume * (idx === 0 ? heartBoost : heartBoost * 0.72),
          now + offset + 0.015
        );
        hbGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        hb.connect(hbGain);
        hbGain.connect(ctx.destination);
        hb.start(now + offset);
        hb.stop(now + offset + 0.18);
      });
    }
  }

  public playTimeUpGong() {
    this.emitPulse('gong', 1.0);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Resonant metallic broadcast gong harmonics
    const partials = [
      { freq: 110, type: 'triangle' as const, peak: 0.42, decay: 2.4 },
      { freq: 164.81, type: 'sine' as const, peak: 0.26, decay: 2.0 },
      { freq: 246.94, type: 'sawtooth' as const, peak: 0.1, decay: 1.35 },
      { freq: 392.0, type: 'sine' as const, peak: 0.12, decay: 1.1 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.freq, now);
      osc.frequency.exponentialRampToValueAtTime(p.freq * 0.985, now + p.decay);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + p.decay);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.volume * p.peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.decay);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.06);
    });
  }

  public startLobbyAmbient(customUrl?: string) {
    this.stopLobbyAmbient();
    if (this.muted) return;

    if (customUrl && customUrl.trim()) {
      try {
        const audio = new Audio(customUrl.trim());
        audio.loop = true;
        audio.volume = this.volume * 0.54;
        audio.play().catch(() => {
          this.startSynthesizedLobbyBed();
        });
        this.customLobbyEl = audio;
        this.emitPulse('beat', 0.34);
        this.lobbyTimer = window.setInterval(() => {
          if (!this.muted) this.emitPulse('beat', 0.34);
        }, 1200);
        return;
      } catch {
        // Fallback to synthesized lounge bed
      }
    }

    this.startSynthesizedLobbyBed();
  }

  private startSynthesizedLobbyBed() {
    if (this.muted) return;
    this.lobbyStep = 0;

    const playChord = () => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
      ];
      const chord = chords[this.lobbyStep % chords.length];
      this.lobbyStep += 1;
      this.emitPulse('beat', 0.28);

      const now = ctx.currentTime;
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now);
        gain.gain.setValueAtTime(0.001, now + i * 0.06);
        gain.gain.linearRampToValueAtTime(
          this.volume * 0.1,
          now + 0.45 + i * 0.06
        );
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + 2.4);
      });
    };

    playChord();
    this.lobbyTimer = window.setInterval(playChord, 2500);
  }

  public testLobbyPreview(customUrl?: string) {
    this.startLobbyAmbient(customUrl);
    if (this.lobbyPreviewTimer !== null) {
      window.clearTimeout(this.lobbyPreviewTimer);
    }
    this.lobbyPreviewTimer = window.setTimeout(() => {
      this.stopLobbyAmbient();
      this.lobbyPreviewTimer = null;
    }, 3500);
  }

  public stopLobbyAmbient() {
    if (this.lobbyTimer !== null) {
      window.clearInterval(this.lobbyTimer);
      this.lobbyTimer = null;
    }
    if (this.lobbyPreviewTimer !== null) {
      window.clearTimeout(this.lobbyPreviewTimer);
      this.lobbyPreviewTimer = null;
    }
    if (this.customLobbyEl) {
      try {
        this.customLobbyEl.pause();
        this.customLobbyEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.customLobbyEl = null;
    }
  }

  public startSiteAmbientPad(vol = 0.35) {
    this.stopSiteAmbientPad();
    const prevVol = this.volume;
    this.volume = Math.max(0.08, Math.min(1, vol));
    const ctx = this.ensureContext();
    if (!ctx) {
      this.volume = prevVol;
      return;
    }
    let step = 0;
    const playWarmNote = () => {
      const c = this.ensureContext();
      if (!c) return;
      const chords = [
        [220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 392.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 329.63, 392.0],
      ];
      const chord = chords[step % chords.length];
      step += 1;
      const now = c.currentTime;
      chord.forEach((f, idx) => {
        const osc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(
          Math.max(0.02, this.volume * 0.075),
          now + 0.65 + idx * 0.08
        );
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + 2.9);
      });
    };
    playWarmNote();
    this.siteAmbientTimer = window.setInterval(playWarmNote, 3000);
  }

  public stopSiteAmbientPad() {
    if (this.siteAmbientTimer !== null) {
      window.clearInterval(this.siteAmbientTimer);
      this.siteAmbientTimer = null;
    }
  }

  public playSpinTick(step = 0) {
    this.emitPulse('spin', 0.45);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = 660 + (step % 6) * 55;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.045);
    gain.gain.setValueAtTime(this.volume * 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playCorrectSfx() {
    this.emitPulse('correct', 0.98);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(this.volume * 0.3, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playSadnessSfx() {
    this.emitPulse('sad', 0.85);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const steps = [
      { f1: 311.13, f2: 293.66, start: 0, dur: 0.22 },
      { f1: 277.18, f2: 261.63, start: 0.22, dur: 0.22 },
      { f1: 246.94, f2: 196.0, start: 0.45, dur: 0.48 },
    ];
    steps.forEach((s) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now + s.start);
      osc.frequency.setValueAtTime(s.f1, now + s.start);
      osc.frequency.linearRampToValueAtTime(s.f2, now + s.start + s.dur);
      gain.gain.setValueAtTime(0.001, now + s.start);
      gain.gain.linearRampToValueAtTime(
        this.volume * 0.24,
        now + s.start + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(0.001, now + s.start + s.dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + s.start);
      osc.stop(now + s.start + s.dur + 0.04);
    });
  }

  public playBuzzerSfx() {
    this.emitPulse('buzzer', 1.0);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 440, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.28);
      gain.gain.setValueAtTime(this.volume * (idx === 0 ? 0.24 : 0.11), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  public playCutsceneSfx(customIntroUrl?: string, themeId?: LiveQuizThemeId) {
    this.emitPulse('cutscene', 0.92);
    this.stopIntroAudio();
    if (this.muted) return;

    if (customIntroUrl && customIntroUrl.trim()) {
      try {
        const audio = new Audio(customIntroUrl.trim());
        audio.volume = this.volume * 0.72;
        audio.play().catch(() => {
          this.playSynthCutsceneChord(themeId);
        });
        this.customIntroEl = audio;
        window.setTimeout(() => {
          if (this.customIntroEl === audio) {
            this.stopIntroAudio();
          }
        }, 4200);
        return;
      } catch {
        // fallback to synth stinger
      }
    }
    this.playSynthCutsceneChord(themeId);
  }

  private playSynthCutsceneChord(themeId?: LiveQuizThemeId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub-bass broadcast impact drop
    const impact = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impact.type = 'triangle';
    impact.frequency.setValueAtTime(104, now);
    impact.frequency.exponentialRampToValueAtTime(44, now + 0.42);
    impactGain.gain.setValueAtTime(0.001, now);
    impactGain.gain.linearRampToValueAtTime(this.volume * 0.36, now + 0.025);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    impact.connect(impactGain);
    impactGain.connect(ctx.destination);
    impact.start(now);
    impact.stop(now + 0.52);

    // 2. Filtered metallic shimmer sweep riser
    const sweepDur = 0.52;
    const bufLen = Math.floor(ctx.sampleRate * sweepDur);
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const channel = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(420, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(3400, now + sweepDur);
    sweepFilter.Q.setValueAtTime(2.2, now);
    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(this.volume * 0.14, now + 0.22);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + sweepDur);
    noiseSrc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    noiseSrc.start(now);

    // 3. Theme-calibrated ascending broadcast stinger chord
    const intenseThemes = new Set<LiveQuizThemeId>([
      'do-or-die',
      'war-33',
      'buzzer',
      'gambling',
      'power-48',
    ]);
    const stingerNotes =
      themeId && intenseThemes.has(themeId)
        ? [
            { f: 146.83, t: 0.04, d: 1.5, type: 'triangle' as const, v: 0.2 },
            { f: 220.0, t: 0.12, d: 1.4, type: 'sawtooth' as const, v: 0.08 },
            { f: 293.66, t: 0.22, d: 1.4, type: 'triangle' as const, v: 0.17 },
            { f: 440.0, t: 0.34, d: 1.65, type: 'sine' as const, v: 0.18 },
            { f: 523.25, t: 0.34, d: 1.65, type: 'sine' as const, v: 0.12 },
          ]
        : [
            { f: 196.0, t: 0.04, d: 1.45, type: 'triangle' as const, v: 0.2 },
            { f: 293.66, t: 0.12, d: 1.4, type: 'sine' as const, v: 0.16 },
            { f: 392.0, t: 0.22, d: 1.5, type: 'triangle' as const, v: 0.17 },
            { f: 587.33, t: 0.34, d: 1.7, type: 'sine' as const, v: 0.16 },
            { f: 783.99, t: 0.34, d: 1.7, type: 'sine' as const, v: 0.1 },
          ];

    stingerNotes.forEach((n) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, now + n.t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(n.type === 'sawtooth' ? 1400 : 4200, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(this.volume * n.v, now + n.t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    });
  }

  public playDrumrollSfx() {
    this.emitPulse('beat', 0.9);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const hits = 22;
    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    for (let i = 0; i < hits; i++) {
      const t = now + i * 0.082;
      const intensity = 0.08 + (i / hits) * 0.24;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100 + i * 35, t);
      filter.Q.setValueAtTime(1.4, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(this.volume * intensity, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
    }
    // Final timpani crash + cymbal swell
    const crashT = now + hits * 0.082;
    const timpOsc = ctx.createOscillator();
    const timpGain = ctx.createGain();
    timpOsc.type = 'triangle';
    timpOsc.frequency.setValueAtTime(130, crashT);
    timpOsc.frequency.exponentialRampToValueAtTime(62, crashT + 0.55);
    timpGain.gain.setValueAtTime(this.volume * 0.42, crashT);
    timpGain.gain.exponentialRampToValueAtTime(0.001, crashT + 0.6);
    timpOsc.connect(timpGain);
    timpGain.connect(ctx.destination);
    timpOsc.start(crashT);
    timpOsc.stop(crashT + 0.62);
  }

  public playTensionHeartbeatSfx() {
    this.emitPulse('beat', 0.95);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const beats = [0, 0.24, 0.92, 1.16];
    beats.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const base = idx % 2 === 0 ? 68 : 56;
      osc.frequency.setValueAtTime(base * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, t + 0.19);
      gain.gain.setValueAtTime(this.volume * (idx % 2 === 0 ? 0.52 : 0.36), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playGavelSlamSfx() {
    this.emitPulse('gong', 1.0);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.18].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 290 : 250, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.14);
      gain.gain.setValueAtTime(this.volume * (idx === 0 ? 0.45 : 0.35), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playApplauseSfx() {
    this.emitPulse('correct', 0.9);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 2.2;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Slightly modulated clap texture
      const env = Math.sin((i / ctx.sampleRate) * Math.PI * 19) * 0.35 + 0.65;
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.setValueAtTime(0.7, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.volume * 0.32, now + 0.25);
    gain.gain.setValueAtTime(this.volume * 0.28, now + 1.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  public playWrongBuzzSfx() {
    this.emitPulse('sad', 0.95);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [155, 112].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(this.volume * 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.47);
    });
  }

  public playVictoryFanfareSfx() {
    this.emitPulse('correct', 1.0);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.11, d: 0.14 },
      { f: 783.99, t: 0.22, d: 0.16 },
      { f: 1046.5, t: 0.36, d: 0.72 },
      { f: 783.99, t: 0.36, d: 0.72 },
      { f: 523.25, t: 0.36, d: 0.72 },
    ];
    seq.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(this.volume * 0.24, now + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    });
  }

  public playCustomSoundboardClip(url: string) {
    if (!url || !url.trim()) return;
    this.emitPulse('cutscene', 0.85);
    if (this.muted) return;
    try {
      const audio = new Audio(url.trim());
      audio.volume = this.volume * 0.85;
      this.activeSoundboardEls.add(audio);
      audio.onended = () => {
        this.activeSoundboardEls.delete(audio);
      };
      audio.play().catch(() => {
        this.activeSoundboardEls.delete(audio);
      });
    } catch {
      // ignore playback error
    }
  }

  public stopSoundboardClips() {
    this.activeSoundboardEls.forEach((el) => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // ignore
      }
    });
    this.activeSoundboardEls.clear();
  }

  public stopAll() {
    this.stopKbcSuspense();
    this.stopIntroAudio();
    this.stopLobbyAmbient();
    this.stopSoundboardClips();
  }
}

export const liveQuizAudio = new LiveQuizAudioEngine();
