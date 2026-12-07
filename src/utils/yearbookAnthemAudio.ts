export type YearbookAnthemPresetId =
  | 'imperial-gold'
  | 'crimson-sovereign'
  | 'emerald-lyceum'
  | 'sapphire-crown'
  | 'violet-ascension'
  | 'bronze-atelier';

export interface YearbookAnthemPreset {
  id: YearbookAnthemPresetId;
  name: string;
  chimeLabel: string;
  primaryHex: string;
  secondaryHex: string;
  inkHex: string;
  surfaceTint: string;
  auraGradient: string;
  notesHz: number[];
  stepSec: number;
  waveform: OscillatorType;
}

export const YEARBOOK_ANTHEM_PRESETS: Record<
  YearbookAnthemPresetId,
  YearbookAnthemPreset
> = {
  'imperial-gold': {
    id: 'imperial-gold',
    name: 'Imperial Gold',
    chimeLabel: 'Royal Gold Carillon',
    primaryHex: '#b8891f',
    secondaryHex: '#f5dc82',
    inkHex: '#6c4d09',
    surfaceTint: 'rgba(212, 175, 55, 0.11)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(212,175,55,0.28), rgba(245,220,130,0.12) 48%, transparent 76%)',
    notesHz: [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51],
    stepSec: 0.11,
    waveform: 'triangle',
  },
  'crimson-sovereign': {
    id: 'crimson-sovereign',
    name: 'Crimson Sovereign',
    chimeLabel: 'Sovereign Brass Herald',
    primaryHex: '#9f1d2c',
    secondaryHex: '#e63946',
    inkHex: '#7c1320',
    surfaceTint: 'rgba(159, 29, 44, 0.10)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(159,29,44,0.24), rgba(212,175,55,0.14) 50%, transparent 76%)',
    notesHz: [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66],
    stepSec: 0.12,
    waveform: 'triangle',
  },
  'emerald-lyceum': {
    id: 'emerald-lyceum',
    name: 'Emerald Lyceum',
    chimeLabel: 'Lyceum Harp Cascade',
    primaryHex: '#047857',
    secondaryHex: '#34d399',
    inkHex: '#065f46',
    surfaceTint: 'rgba(4, 120, 87, 0.10)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(16,185,129,0.22), rgba(212,175,55,0.12) 52%, transparent 76%)',
    notesHz: [349.23, 440.0, 523.25, 659.25, 783.99, 880.0],
    stepSec: 0.105,
    waveform: 'sine',
  },
  'sapphire-crown': {
    id: 'sapphire-crown',
    name: 'Sapphire Crown',
    chimeLabel: 'Sapphire Crystal Triad',
    primaryHex: '#1d4ed8',
    secondaryHex: '#60a5fa',
    inkHex: '#1e3a8a',
    surfaceTint: 'rgba(29, 78, 216, 0.09)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(37,99,235,0.22), rgba(96,165,250,0.12) 52%, transparent 76%)',
    notesHz: [329.63, 493.88, 659.25, 830.61, 987.77, 1318.51],
    stepSec: 0.115,
    waveform: 'sine',
  },
  'violet-ascension': {
    id: 'violet-ascension',
    name: 'Violet Ascension',
    chimeLabel: 'Celestial Chime Bell',
    primaryHex: '#6d28d9',
    secondaryHex: '#a78bfa',
    inkHex: '#5b21b6',
    surfaceTint: 'rgba(109, 40, 217, 0.09)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(124,58,237,0.22), rgba(212,175,55,0.11) 52%, transparent 76%)',
    notesHz: [440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51],
    stepSec: 0.11,
    waveform: 'sine',
  },
  'bronze-atelier': {
    id: 'bronze-atelier',
    name: 'Bronze Atelier',
    chimeLabel: 'Antique Bronze Resonance',
    primaryHex: '#92400e',
    secondaryHex: '#d97706',
    inkHex: '#78350f',
    surfaceTint: 'rgba(180, 83, 9, 0.10)',
    auraGradient:
      'radial-gradient(ellipse 75% 65% at 24% 38%, rgba(217,119,6,0.24), rgba(146,64,14,0.13) 50%, transparent 76%)',
    notesHz: [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66],
    stepSec: 0.12,
    waveform: 'triangle',
  },
};

export const YEARBOOK_ANTHEM_LIST: YearbookAnthemPreset[] = Object.values(
  YEARBOOK_ANTHEM_PRESETS
);

class YearbookAnthemAudioEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  public stopChime() {
    this.activeTimers.forEach((t) => window.clearTimeout(t));
    this.activeTimers = [];
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // already stopped
      }
    });
    this.activeNodes = [];
  }

  public playEntranceChime(
    presetId: YearbookAnthemPresetId,
    volume = 0.55
  ): boolean {
    this.stopChime();
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const preset =
      YEARBOOK_ANTHEM_PRESETS[presetId] ||
      YEARBOOK_ANTHEM_PRESETS['imperial-gold'];

    const now = ctx.currentTime + 0.02;
    const masterGain = ctx.createGain();
    const safeVol = Math.max(0.05, Math.min(0.85, volume));
    masterGain.gain.setValueAtTime(safeVol * 0.42, now);
    masterGain.connect(ctx.destination);
    this.activeNodes.push(masterGain);

    // Warm harmonic pad foundation (root + fifth)
    const rootHz = preset.notesHz[0] / 2;
    [rootHz, rootHz * 1.5].forEach((freq) => {
      const padOsc = ctx.createOscillator();
      const padGain = ctx.createGain();
      padOsc.type = 'sine';
      padOsc.frequency.setValueAtTime(freq, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.16, now + 0.14);
      padGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);

      padOsc.connect(padGain);
      padGain.connect(masterGain);
      padOsc.start(now);
      padOsc.stop(now + 1.9);
      this.activeNodes.push(padOsc, padGain);
    });

    // Bell-like ascending anthem arpeggio with gentle shimmer overtone
    preset.notesHz.forEach((freq, idx) => {
      const startAt = now + idx * preset.stepSec;
      const noteLen = idx === preset.notesHz.length - 1 ? 1.45 : 0.72;

      const osc = ctx.createOscillator();
      const harmonicOsc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const harmonicGain = ctx.createGain();

      osc.type = preset.waveform;
      osc.frequency.setValueAtTime(freq, startAt);

      harmonicOsc.type = 'sine';
      harmonicOsc.frequency.setValueAtTime(freq * 2, startAt);

      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.linearRampToValueAtTime(
        idx === preset.notesHz.length - 1 ? 0.34 : 0.24,
        startAt + 0.018
      );
      noteGain.gain.exponentialRampToValueAtTime(0.0008, startAt + noteLen);

      harmonicGain.gain.setValueAtTime(0.0001, startAt);
      harmonicGain.gain.linearRampToValueAtTime(0.08, startAt + 0.015);
      harmonicGain.gain.exponentialRampToValueAtTime(
        0.0008,
        startAt + noteLen * 0.65
      );

      osc.connect(noteGain);
      harmonicOsc.connect(harmonicGain);
      noteGain.connect(masterGain);
      harmonicGain.connect(masterGain);

      osc.start(startAt);
      osc.stop(startAt + noteLen + 0.05);
      harmonicOsc.start(startAt);
      harmonicOsc.stop(startAt + noteLen * 0.7 + 0.05);

      this.activeNodes.push(osc, harmonicOsc, noteGain, harmonicGain);
    });

    return true;
  }
}

export const yearbookAnthemAudio = new YearbookAnthemAudioEngine();
