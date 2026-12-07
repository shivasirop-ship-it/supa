import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Eye,
  Flame,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { DqrUser, ReflexMode, ReflexRecord } from '../types';
import { useClubTheme } from '../utils/clubTheme';

interface ReflexTrainerPanelProps {
  currentUserId: string;
  users?: DqrUser[];
  records: ReflexRecord[];
  onSaveRecord: (record: Omit<ReflexRecord, 'userId' | 'updatedAt' | 'sessionsCompleted'>) => void;
}

type TrainerPhase =
  | 'IDLE'
  | 'ARMED'
  | 'GO'
  | 'FALSE_START'
  | 'ROUND_RESULT'
  | 'SESSION_COMPLETE';

interface RoundSample {
  round: number;
  ms: number;
  correct: boolean;
  penaltyMs?: number;
}

interface TrueFalsePrompt {
  statement: string;
  answer: boolean;
  topic: string;
}

const TOTAL_ROUNDS = 5;

const TRUE_FALSE_BANK: TrueFalsePrompt[] = [
  { statement: 'Mercury is the hottest planet in our solar system.', answer: false, topic: 'Space' },
  { statement: 'Mount Everest lies on the border between Nepal and China.', answer: true, topic: 'Geography' },
  { statement: 'Sound travels faster in water than in air.', answer: true, topic: 'Physics' },
  { statement: 'The chemical symbol for Gold is Gd.', answer: false, topic: 'Chemistry' },
  { statement: 'A standard chess board contains 64 squares.', answer: true, topic: 'Games' },
  { statement: 'Canberra is the capital city of Australia.', answer: true, topic: 'Geography' },
  { statement: 'Human red blood cells contain a cell nucleus when mature.', answer: false, topic: 'Biology' },
  { statement: 'Light from the Sun takes roughly 8 minutes to reach Earth.', answer: true, topic: 'Astronomy' },
  { statement: 'Prime number 2 is the only even prime number.', answer: true, topic: 'Mathematics' },
  { statement: 'The Amazon River flows primarily from east to west.', answer: false, topic: 'Geography' },
  { statement: 'Nitrogen makes up roughly 78% of Earth’s atmosphere.', answer: true, topic: 'Science' },
  { statement: 'World War I ended in the year 1918.', answer: true, topic: 'History' },
  { statement: 'Bats are blind mammals that cannot see with their eyes.', answer: false, topic: 'Biology' },
  { statement: 'Water boils at 100°C at standard sea-level atmospheric pressure.', answer: true, topic: 'Physics' },
  { statement: 'The Pacific Ocean is smaller in surface area than Asia.', answer: false, topic: 'Geography' },
  { statement: 'An octagon has eight interior angles.', answer: true, topic: 'Mathematics' },
  { statement: 'Leonardo da Vinci painted "The Starry Night".', answer: false, topic: 'Art' },
  { statement: 'The human heart has four chambers.', answer: true, topic: 'Biology' },
  { statement: 'Diamond and graphite are both made of pure carbon.', answer: true, topic: 'Chemistry' },
  { statement: 'Zero degrees Kelvin equals 0 degrees Celsius.', answer: false, topic: 'Physics' },
  { statement: 'Tokyo was previously known as Edo.', answer: true, topic: 'History' },
  { statement: 'Square root of 169 equals 13.', answer: true, topic: 'Mathematics' },
  { statement: 'Venus rotates in the opposite direction to most other planets.', answer: true, topic: 'Space' },
  { statement: 'Vitamin C is primarily synthesized by sunlight on human skin.', answer: false, topic: 'Biology' },
];

function getSpeedTierLabel(
  ms: number,
  isLight = false
): { label: string; colorClass: string } {
  if (ms <= 190)
    return {
      label: 'Grandmaster Reflex',
      colorClass: isLight ? 'text-emerald-700' : 'text-emerald-400',
    };
  if (ms <= 245)
    return {
      label: 'Stage Buzzer Pro',
      colorClass: isLight ? 'text-sky-700' : 'text-sky-400',
    };
  if (ms <= 310)
    return {
      label: 'Sharp Contender',
      colorClass: isLight ? 'text-amber-700' : 'text-amber-300',
    };
  return {
    label: 'Warming Up',
    colorClass: isLight ? 'text-neutral-700' : 'text-neutral-300',
  };
}

function playBuzzerCueTone(kind: 'go' | 'false' | 'complete', ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    if (kind === 'go') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'false') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    } else {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.001, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.3);
      });
    }
  } catch {
    // Ignore audio context restriction errors
  }
}

export function ReflexTrainerPanel({
  currentUserId,
  users = [],
  records,
  onSaveRecord,
}: ReflexTrainerPanelProps) {
  const { theme } = useClubTheme();
  const [mode, setMode] = useState<ReflexMode>('visual');
  const [phase, setPhase] = useState<TrainerPhase>('IDLE');
  const [roundIdx, setRoundIdx] = useState<number>(1);
  const [samples, setSamples] = useState<RoundSample[]>([]);
  const [lastRound, setLastRound] = useState<RoundSample | null>(null);
  const [falseStarts, setFalseStarts] = useState<number>(0);
  const [leaderboardMode, setLeaderboardMode] = useState<ReflexMode>('visual');
  const [activePrompt, setActivePrompt] = useState<TrueFalsePrompt | null>(null);
  const [lastAnswerOutcome, setLastAnswerOutcome] = useState<string>('');

  const goTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const usedPromptIndicesRef = useRef<number[]>([]);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimer();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, [clearScheduledTimer]);

  const pickNextPrompt = useCallback((): TrueFalsePrompt => {
    if (usedPromptIndicesRef.current.length >= TRUE_FALSE_BANK.length) {
      usedPromptIndicesRef.current = [];
    }
    const available = TRUE_FALSE_BANK.map((_, i) => i).filter(
      (i) => !usedPromptIndicesRef.current.includes(i)
    );
    const chosen = available[Math.floor(Math.random() * available.length)] ?? 0;
    usedPromptIndicesRef.current.push(chosen);
    return TRUE_FALSE_BANK[chosen];
  }, []);

  const armRound = useCallback(
    (targetMode: ReflexMode) => {
      clearScheduledTimer();
      setPhase('ARMED');
      setLastAnswerOutcome('');

      const delayMs =
        targetMode === 'true-false'
          ? 900 + Math.random() * 900
          : 1500 + Math.random() * 2900;

      timerRef.current = window.setTimeout(() => {
        if (targetMode === 'true-false') {
          setActivePrompt(pickNextPrompt());
        } else if (targetMode === 'audio') {
          playBuzzerCueTone('go', audioCtxRef);
        }
        goTimeRef.current = performance.now();
        setPhase('GO');
      }, delayMs);
    },
    [clearScheduledTimer, pickNextPrompt]
  );

  const startSession = useCallback(
    (selectedMode: ReflexMode = mode) => {
      clearScheduledTimer();
      setSamples([]);
      setRoundIdx(1);
      setLastRound(null);
      setFalseStarts(0);
      setActivePrompt(null);
      setLastAnswerOutcome('');
      armRound(selectedMode);
    },
    [armRound, clearScheduledTimer, mode]
  );

  const handleModeSwitch = (nextMode: ReflexMode) => {
    clearScheduledTimer();
    setMode(nextMode);
    setLeaderboardMode(nextMode);
    setPhase('IDLE');
    setSamples([]);
    setRoundIdx(1);
    setLastRound(null);
    setFalseStarts(0);
    setActivePrompt(null);
    setLastAnswerOutcome('');
  };

  const finalizeSample = useCallback(
    (rawMs: number, correct: boolean, outcomeText = '') => {
      const clampedMs = Math.max(45, Math.round(rawMs));
      const penaltyMs = correct ? 0 : 350;
      const effectiveMs = clampedMs + penaltyMs;
      const entry: RoundSample = {
        round: roundIdx,
        ms: clampedMs,
        correct,
        penaltyMs,
      };

      const nextSamples = [...samples, entry];
      setSamples(nextSamples);
      setLastRound({ ...entry, ms: effectiveMs });
      setLastAnswerOutcome(outcomeText);

      if (roundIdx >= TOTAL_ROUNDS) {
        setPhase('SESSION_COMPLETE');
        playBuzzerCueTone('complete', audioCtxRef);

        const effectiveValues = nextSamples.map(
          (s) => s.ms + (s.penaltyMs || 0)
        );
        const bestMs = Math.min(...effectiveValues);
        const avgMs = Math.round(
          effectiveValues.reduce((sum, v) => sum + v, 0) / effectiveValues.length
        );
        const correctCount = nextSamples.filter((s) => s.correct).length;
        const accuracyPct = Math.round((correctCount / nextSamples.length) * 100);

        onSaveRecord({
          mode,
          bestMs,
          avgMs,
          accuracyPct,
        });
      } else {
        setPhase('ROUND_RESULT');
      }
    },
    [mode, onSaveRecord, roundIdx, samples]
  );

  const handleReactionPadTrigger = useCallback(() => {
    if (phase === 'IDLE' || phase === 'SESSION_COMPLETE') {
      startSession(mode);
      return;
    }
    if (phase === 'FALSE_START') {
      armRound(mode);
      return;
    }
    if (phase === 'ROUND_RESULT') {
      setRoundIdx((r) => r + 1);
      armRound(mode);
      return;
    }
    if (phase === 'ARMED') {
      clearScheduledTimer();
      setFalseStarts((c) => c + 1);
      playBuzzerCueTone('false', audioCtxRef);
      setPhase('FALSE_START');
      return;
    }
    if (phase === 'GO' && mode !== 'true-false') {
      const elapsed = performance.now() - goTimeRef.current;
      finalizeSample(elapsed, true);
    }
  }, [armRound, clearScheduledTimer, finalizeSample, mode, phase, startSession]);

  const handleTrueFalsePick = useCallback(
    (choice: boolean) => {
      if (phase !== 'GO' || mode !== 'true-false' || !activePrompt) return;
      const elapsed = performance.now() - goTimeRef.current;
      const isRight = choice === activePrompt.answer;
      if (!isRight) {
        playBuzzerCueTone('false', audioCtxRef);
      }
      finalizeSample(
        elapsed,
        isRight,
        isRight
          ? `Correct (${activePrompt.answer ? 'TRUE' : 'FALSE'})`
          : `Incorrect — statement was ${activePrompt.answer ? 'TRUE' : 'FALSE'} (+350ms penalty)`
      );
    },
    [activePrompt, finalizeSample, mode, phase]
  );

  // Keyboard bindings (Space/Enter for Visual/Audio, T/F or Arrows for True/False)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (mode === 'true-false' && phase === 'GO') {
        if (e.key === 't' || e.key === 'T' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleTrueFalsePick(true);
        } else if (e.key === 'f' || e.key === 'F' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleTrueFalsePick(false);
        }
        return;
      }

      if (e.code === 'Space' || e.key === 'Enter') {
        if (
          phase === 'IDLE' ||
          phase === 'ARMED' ||
          phase === 'GO' ||
          phase === 'FALSE_START' ||
          phase === 'ROUND_RESULT' ||
          phase === 'SESSION_COMPLETE'
        ) {
          e.preventDefault();
          handleReactionPadTrigger();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReactionPadTrigger, handleTrueFalsePick, mode, phase]);

  const myModeRecord = useMemo(
    () => records.find((r) => r.userId === currentUserId && r.mode === mode) || null,
    [records, currentUserId, mode]
  );

  const sessionStats = useMemo(() => {
    if (samples.length === 0) return null;
    const effective = samples.map((s) => s.ms + (s.penaltyMs || 0));
    const best = Math.min(...effective);
    const avg = Math.round(effective.reduce((a, b) => a + b, 0) / effective.length);
    const acc = Math.round(
      (samples.filter((s) => s.correct).length / samples.length) * 100
    );
    return { best, avg, acc };
  }, [samples]);

  const modeLeaderboard = useMemo(() => {
    return records
      .filter((r) => r.mode === leaderboardMode)
      .sort((a, b) => a.avgMs - b.avgMs || a.bestMs - b.bestMs);
  }, [records, leaderboardMode]);

  const userMap = useMemo(() => {
    const m = new Map<string, DqrUser>();
    users.forEach((u) => m.set(u.id, u));
    return m;
  }, [users]);

  const padColors = useMemo(() => {
    if (phase === 'GO') {
      return theme.id === 'apple'
        ? 'border-black bg-black text-white shadow-[0_20px_50px_rgba(0,0,0,0.22)]'
        : 'border-emerald-400 bg-emerald-500 text-[#04140d] shadow-[0_20px_60px_rgba(16,185,129,0.38)]';
    }
    if (phase === 'FALSE_START') {
      return 'border-rose-500 bg-rose-600 text-white';
    }
    if (phase === 'ARMED') {
      return theme.isLight
        ? 'border-amber-600/70 bg-amber-500/15 text-amber-800'
        : 'border-amber-400/70 bg-amber-500/15 text-amber-200';
    }
    return `${theme.cardClass} hover:border-current/40`;
  }, [phase, theme.cardClass, theme.id, theme.isLight]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header & Mode Switcher */}
      <div className={`flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end ${theme.sectionDividerClass}`}>
        <div>
          <p className={`font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
            Millisecond Stage Reflexes · 5-Round Drill
          </p>
          <h2 className={`mt-1.5 font-display text-2xl font-bold sm:text-3xl ${theme.headingClass}`}>
            Buzzer Reaction Speed Trainer
          </h2>
          <p className={`mt-1 text-xs leading-relaxed sm:text-sm ${theme.mutedTextClass}`}>
            Sharpen stage timing across Visual Flash, Audio Tone, and Rapid True/False drills. Spacebar or tap supported.
          </p>
        </div>

        <div className={`flex flex-wrap gap-1.5 ${theme.tabStripClass}`}>
          {(
            [
              { id: 'visual', label: 'Visual Flash', icon: Eye },
              { id: 'audio', label: 'Audio Tone', icon: Volume2 },
              { id: 'true-false', label: 'Rapid True/False', icon: Zap },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSwitch(item.id)}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-bold transition-all cursor-pointer sm:flex-initial ${
                  active
                    ? `${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                    : theme.tabInactiveTextClass
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Arena + Live Session Metrics */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Buzzer Pad (Span 8) */}
        <div className="space-y-4 lg:col-span-8">
          {/* HUD Strip */}
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 font-mono text-xs tabular-nums ${theme.panelAltClass}`}>
            <div className="flex items-center gap-3">
              <span>
                ROUND <strong className={theme.headingClass}>{Math.min(roundIdx, TOTAL_ROUNDS)}</strong>/{TOTAL_ROUNDS}
              </span>
              <span>·</span>
              <span>
                FALSE STARTS <strong className={falseStarts > 0 ? 'text-rose-400' : theme.headingClass}>{falseStarts}</strong>
              </span>
            </div>
            <div className="flex items-center gap-3">
              {myModeRecord && (
                <span>
                  PB: <strong className={theme.accentTextClass}>{myModeRecord.bestMs} ms</strong>{' '}
                  (Avg {myModeRecord.avgMs} ms)
                </span>
              )}
              {mode === 'audio' && phase === 'IDLE' && (
                <button
                  type="button"
                  onClick={() => playBuzzerCueTone('go', audioCtxRef)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${theme.secondaryCtaClass}`}
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Test Tone</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Reflex Stage */}
          {mode === 'true-false' && phase === 'GO' && activePrompt ? (
            <div className={`flex min-h-[250px] flex-col justify-between rounded-3xl border p-5 sm:min-h-[300px] sm:p-8 ${theme.panelClass}`}>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider">
                  <span className={theme.accentTextClass}>
                    {activePrompt.topic} · Round {roundIdx}/{TOTAL_ROUNDS}
                  </span>
                  <span className={`hidden sm:inline ${theme.mutedTextClass}`}>
                    Keys: [T] True · [F] False
                  </span>
                </div>
                <p className={`mt-4 font-display text-xl font-bold leading-snug sm:mt-5 sm:text-3xl ${theme.headingClass}`}>
                  “{activePrompt.statement}”
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4">
                <button
                  type="button"
                  onClick={() => handleTrueFalsePick(true)}
                  className={`flex min-h-[72px] touch-manipulation flex-col items-center justify-center rounded-2xl border-2 border-emerald-500/60 bg-emerald-500/15 px-4 py-4 font-mono text-lg font-extrabold transition-transform active:scale-95 hover:bg-emerald-500/25 cursor-pointer ${
                    theme.isLight ? 'text-emerald-800' : 'text-emerald-300'
                  }`}
                >
                  <span>TRUE</span>
                  <span className="mt-0.5 text-[10px] font-normal opacity-75">
                    <span className="sm:hidden">Tap</span>
                    <span className="hidden sm:inline">Press T / ←</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTrueFalsePick(false)}
                  className={`flex min-h-[72px] touch-manipulation flex-col items-center justify-center rounded-2xl border-2 border-rose-500/60 bg-rose-500/15 px-4 py-4 font-mono text-lg font-extrabold transition-transform active:scale-95 hover:bg-rose-500/25 cursor-pointer ${
                    theme.isLight ? 'text-rose-800' : 'text-rose-300'
                  }`}
                >
                  <span>FALSE</span>
                  <span className="mt-0.5 text-[10px] font-normal opacity-75">
                    <span className="sm:hidden">Tap</span>
                    <span className="hidden sm:inline">Press F / →</span>
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={handleReactionPadTrigger}
              className={`flex min-h-[245px] w-full touch-manipulation select-none flex-col items-center justify-center rounded-3xl border-2 p-6 text-center transition-colors cursor-pointer sm:min-h-[300px] sm:p-8 ${padColors}`}
            >
              {phase === 'IDLE' && (
                <>
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${theme.badgeClass}`}>
                    <Play className="h-6 w-6" />
                  </div>
                  <h3 className={`mt-4 font-display text-2xl font-bold ${theme.headingClass}`}>
                    {mode === 'visual'
                      ? 'Tap or Press Space to Begin'
                      : mode === 'audio'
                        ? 'Listen-First Audio Buzzer Drill'
                        : 'Rapid True/False 5-Round Drill'}
                  </h3>
                  <p className={`mt-2 max-w-md text-xs leading-relaxed sm:text-sm ${theme.mutedTextClass}`}>
                    {mode === 'visual'
                      ? 'Wait until the pad flashes bright green, then hit it as fast as humanly possible.'
                      : mode === 'audio'
                        ? 'Keep your finger ready — buzz the instant you hear the synthesized stage chime.'
                        : 'Judge 5 rapid trivia statements TRUE or FALSE as quickly and accurately as possible.'}
                  </p>
                </>
              )}

              {phase === 'ARMED' && (
                <>
                  <p className="font-mono text-xs font-bold tracking-[0.25em] uppercase">
                    Round {roundIdx} of {TOTAL_ROUNDS}
                  </p>
                  <h3 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
                    {mode === 'audio' ? 'Listen Closely…' : 'Wait for Signal…'}
                  </h3>
                  <p className="mt-2 font-mono text-xs opacity-80">
                    Do not buzz early
                  </p>
                </>
              )}

              {phase === 'GO' && (
                <>
                  <Zap className="h-12 w-12" />
                  <h3 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                    {mode === 'audio' ? 'TONE FIRED — BUZZ!' : 'BUZZ NOW!'}
                  </h3>
                  <p className="mt-2 font-mono text-xs font-bold uppercase tracking-widest">
                    Tap or hit Spacebar
                  </p>
                </>
              )}

              {phase === 'FALSE_START' && (
                <>
                  <XCircle className="h-10 w-10" />
                  <h3 className="mt-3 font-display text-3xl font-bold">
                    Too Soon! False Start
                  </h3>
                  <p className="mt-2 font-mono text-xs opacity-90">
                    Tap anywhere or press Space to retry Round {roundIdx}
                  </p>
                </>
              )}

              {phase === 'ROUND_RESULT' && lastRound && (
                <>
                  {lastRound.correct ? (
                    <CheckCircle2 className={`h-10 w-10 ${theme.accentTextClass}`} />
                  ) : (
                    <XCircle className="h-10 w-10 text-rose-400" />
                  )}
                  <p className={`mt-3 font-mono text-5xl font-extrabold tabular-nums ${theme.headingClass}`}>
                    {lastRound.ms} <span className="text-xl font-semibold">ms</span>
                  </p>
                  <p className={`mt-1.5 font-mono text-xs font-bold uppercase tracking-wider ${getSpeedTierLabel(lastRound.ms, theme.isLight).colorClass}`}>
                    {getSpeedTierLabel(lastRound.ms, theme.isLight).label}
                  </p>
                  {lastAnswerOutcome && (
                    <p className={`mt-2 text-xs ${theme.bodyTextClass}`}>
                      {lastAnswerOutcome}
                    </p>
                  )}
                  <p className={`mt-4 font-mono text-xs ${theme.mutedTextClass}`}>
                    Tap or press Space for Round {roundIdx + 1} / {TOTAL_ROUNDS}
                  </p>
                </>
              )}

              {phase === 'SESSION_COMPLETE' && sessionStats && (
                <>
                  <Trophy className={`h-10 w-10 ${theme.accentTextClass}`} />
                  <p className={`mt-2 font-mono text-xs font-bold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
                    5-Round Drill Complete
                  </p>
                  <div className="mt-3 flex flex-wrap items-baseline justify-center gap-6 font-mono tabular-nums">
                    <div>
                      <span className={`block text-[10px] uppercase ${theme.mutedTextClass}`}>
                        Set Avg
                      </span>
                      <span className={`text-4xl font-extrabold ${theme.headingClass}`}>
                        {sessionStats.avg} ms
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[10px] uppercase ${theme.mutedTextClass}`}>
                        Best Hit
                      </span>
                      <span className={`text-2xl font-bold ${theme.accentTextClass}`}>
                        {sessionStats.best} ms
                      </span>
                    </div>
                    {mode === 'true-false' && (
                      <div>
                        <span className={`block text-[10px] uppercase ${theme.mutedTextClass}`}>
                          Accuracy
                        </span>
                        <span className="text-2xl font-bold text-emerald-400">
                          {sessionStats.acc}%
                        </span>
                      </div>
                    )}
                  </div>
                  <p className={`mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-bold ${theme.accentTextClass}`}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Tap to Run Another 5-Round Set</span>
                  </p>
                </>
              )}
            </motion.button>
          )}

          {/* 5-Round Telemetry Bars */}
          <div className={`rounded-2xl border p-4 ${theme.panelAltClass}`}>
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className={`font-bold uppercase tracking-wider ${theme.mutedTextClass}`}>
                Current Set Splits
              </span>
              <span className={`tabular-nums ${theme.mutedTextClass}`}>
                {samples.length}/{TOTAL_ROUNDS} captured
              </span>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => {
                const s = samples[i];
                const totalMs = s ? s.ms + (s.penaltyMs || 0) : null;
                return (
                  <div
                    key={i}
                    className={`rounded-xl border px-2 py-2.5 text-center font-mono tabular-nums ${theme.panelClass}`}
                  >
                    <span className={`block text-[10px] ${theme.mutedTextClass}`}>
                      R{i + 1}
                    </span>
                    <span
                      className={`mt-0.5 block text-xs font-bold ${
                        totalMs === null
                          ? theme.mutedTextClass
                          : s && !s.correct
                            ? 'text-rose-400'
                            : theme.headingClass
                      }`}
                    >
                      {totalMs !== null ? `${totalMs}ms` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Club Reaction Speed Leaderboard (Span 4) */}
        <div className={`flex flex-col justify-between rounded-3xl border p-5 lg:col-span-4 ${theme.panelClass}`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.accentTextClass}`}>
                  Fastest Fingers
                </p>
                <h3 className={`mt-0.5 font-display text-xl font-bold ${theme.headingClass}`}>
                  Club Reflex Board
                </h3>
              </div>
              <Flame className={`h-5 w-5 ${theme.accentTextClass}`} />
            </div>

            {/* Leaderboard Mode Filter */}
            <div className={`mt-4 grid grid-cols-3 gap-1 p-1 font-mono text-[10px] font-bold ${theme.tabStripClass}`}>
              {(
                [
                  { id: 'visual', label: 'Visual' },
                  { id: 'audio', label: 'Audio' },
                  { id: 'true-false', label: 'T / F' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeaderboardMode(t.id)}
                  className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                    leaderboardMode === t.id
                      ? `${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                      : theme.tabInactiveTextClass
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {modeLeaderboard.length === 0 ? (
                <div className={`rounded-2xl border border-dashed p-6 text-center font-mono text-xs ${theme.sectionDividerClass} ${theme.mutedTextClass}`}>
                  No scores saved for {leaderboardMode} mode yet. Complete a 5-round set to claim #1!
                </div>
              ) : (
                modeLeaderboard.map((rec, idx) => {
                  const member = userMap.get(rec.userId);
                  const isMe = rec.userId === currentUserId;
                  return (
                    <div
                      key={`${rec.userId}-${rec.mode}`}
                      className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
                        isMe ? `${theme.badgeClass}` : theme.panelAltClass
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="font-mono text-xs font-extrabold tabular-nums w-5 text-center">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate text-xs font-bold ${theme.headingClass}`}>
                            {member?.fullName || 'DQR Member'}
                            {isMe ? ' (You)' : ''}
                          </p>
                          <p className={`font-mono text-[10px] tabular-nums ${theme.mutedTextClass}`}>
                            Best: {rec.bestMs}ms · {rec.sessionsCompleted} sets
                            {leaderboardMode === 'true-false' ? ` · ${rec.accuracyPct}%` : ''}
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 font-mono text-sm font-extrabold tabular-nums ${theme.accentTextClass}`}>
                        {rec.avgMs}ms
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <p className={`mt-5 border-t pt-3 font-mono text-[10px] leading-relaxed ${theme.sectionDividerClass} ${theme.mutedTextClass}`}>
            Ranked by fastest 5-round set average. Synced live across all DQR members.
          </p>
        </div>
      </div>
    </div>
  );
}
