import { ReactNode, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  Coffee,
  Compass,
  Crown,
  Edit3,
  Flame,
  Gem,
  Lock,
  Medal,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  Star,
  Sun,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  LiveQuizGamblingConfig,
  LiveQuizGamblingTier,
  LiveQuizQuestion,
  LiveQuizRoundType,
} from '../types';
import { MinecraftTierIcon } from './LiveQuizCutscenes';
import { liveQuizAudio, LiveQuizAudioPulseTone } from '../utils/liveQuizAudio';
import {
  LiveBuzzerQueueEntry,
  LiveQuizProjectorScoreDelta,
  LiveQuizProjectorTeam,
} from '../utils/liveQuizProjector';

export function TeamEmblemIcon({
  emblem,
  className = 'h-4 w-4',
}: {
  emblem?: string | null;
  className?: string;
}) {
  switch (emblem) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'swords':
      return <Swords className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'shield':
    default:
      return <Shield className={className} />;
  }
}

export function LiveTeamCrestBadge({
  name,
  colorHex,
  emblem,
  size = 'sm',
}: {
  name: string;
  colorHex?: string | null;
  emblem?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const accent = colorHex || '#d4af37';
  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5 rounded-md'
      : size === 'sm'
        ? 'h-7 w-7 rounded-lg'
        : size === 'md'
          ? 'h-10 w-10 rounded-xl'
          : 'h-14 w-14 rounded-2xl';
  const iconClass =
    size === 'xs'
      ? 'h-3 w-3'
      : size === 'sm'
        ? 'h-4 w-4'
        : size === 'md'
          ? 'h-5 w-5'
          : 'h-7 w-7';
  const monogram = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border font-display font-black shadow-sm ${sizeClass}`}
      style={{
        borderColor: `${accent}88`,
        background: `linear-gradient(145deg, ${accent}38 0%, rgba(10,12,22,0.88) 100%)`,
        color: accent,
        boxShadow: `0 0 16px ${accent}2b`,
      }}
      title={name}
    >
      {emblem ? (
        <TeamEmblemIcon emblem={emblem} className={iconClass} />
      ) : (
        <span className="text-[10px] leading-none">{monogram || 'T'}</span>
      )}
    </span>
  );
}

export function FinalFiveSecondEdgePulse({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <>
          {/* Design 4: Dramatic Stage Dimmer Vignette around center card */}
          <motion.div
            key="five-sec-dimmer"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none fixed inset-0 z-[15]"
            style={{
              background:
                'radial-gradient(ellipse 52% 48% at 50% 48%, rgba(0,0,0,0) 0%, rgba(2,2,8,0.42) 56%, rgba(0,0,0,0.82) 100%)',
            }}
          />

          {/* Overhead Theater Spotlight Cone illuminating active question */}
          <motion.div
            key="five-sec-spotlight"
            aria-hidden="true"
            initial={{ opacity: 0, scaleY: 0.85 }}
            animate={{ opacity: [0.35, 0.58, 0.35], scaleY: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none fixed inset-x-0 top-0 z-[9] mx-auto h-[82vh] w-[min(92vw,760px)] origin-top blur-2xl"
            style={{
              background:
                'conic-gradient(from 162deg at 50% -10%, rgba(248,230,160,0.22) 0deg, rgba(251,113,133,0.16) 18deg, rgba(248,230,160,0.22) 36deg, transparent 44deg)',
            }}
          />

          {/* Crimson Edge Warning Glow */}
          <motion.div
            key="five-sec-crimson"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none fixed inset-0 z-[16]"
            style={{
              boxShadow: 'inset 0 0 120px rgba(244, 63, 94, 0.62)',
            }}
          />
        </>
      )}
    </AnimatePresence>
  );
}

export function BroadcastCountdownRing({
  timerSec,
  timerMaxSec,
  timerRunning,
  accentHex = '#f8e6a0',
}: {
  timerSec: number;
  timerMaxSec: number;
  timerRunning: boolean;
  accentHex?: string;
}) {
  const safeMax = Math.max(1, timerMaxSec);
  const progress = Math.max(0, Math.min(1, timerSec / safeMax));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const urgent = timerSec <= 5 && timerSec > 0 && timerRunning;
  const ringColor = timerSec === 0 || urgent ? '#fb7185' : accentHex;

  return (
    <motion.div
      animate={urgent ? { scale: [1, 1.07, 1] } : { scale: 1 }}
      transition={
        urgent
          ? { duration: 0.75, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0.2 }
      }
      className="relative flex h-24 w-24 items-center justify-center rounded-full bg-black/55 backdrop-blur-md shadow-[0_0_28px_rgba(0,0,0,0.65)]"
    >
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="5"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease',
            filter: urgent ? 'drop-shadow(0 0 10px rgba(244,63,94,0.85))' : undefined,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-mono text-2xl font-extrabold tabular-nums leading-none ${
            urgent || timerSec === 0 ? 'text-rose-300' : 'text-[#f8f5ec]'
          }`}
        >
          {timerSec}
        </span>
        <span className="mt-0.5 font-mono text-[9px] tracking-widest text-neutral-400 uppercase">
          sec
        </span>
      </div>
    </motion.div>
  );
}

export function AmbientSoundwaveBar({
  active = false,
  muted = false,
  accentHex = '#d4af37',
  feedbackTone = null,
}: {
  active?: boolean;
  muted?: boolean;
  accentHex?: string;
  feedbackTone?: 'correct' | 'sad' | 'buzzer' | null;
}) {
  const [impulse, setImpulse] = useState<{
    level: number;
    tone: LiveQuizAudioPulseTone;
  }>({ level: 0.25, tone: 'beat' });

  useEffect(() => {
    let decayTimer: number | null = null;
    const unsub = liveQuizAudio.onPulse((ev) => {
      setImpulse({ level: ev.intensity, tone: ev.tone });
      if (decayTimer) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => {
        setImpulse((prev) => ({ ...prev, level: active ? 0.32 : 0.12 }));
      }, 360);
    });
    return () => {
      unsub();
      if (decayTimer) window.clearTimeout(decayTimer);
    };
  }, [active]);

  const barCount = 28;
  const effectiveColor =
    feedbackTone === 'correct' || impulse.tone === 'correct'
      ? '#34d399'
      : feedbackTone === 'buzzer' ||
          impulse.tone === 'buzzer' ||
          impulse.tone === 'gong'
        ? '#f43f5e'
        : feedbackTone === 'sad' || impulse.tone === 'sad'
          ? '#fb7185'
          : accentHex;

  const baseAmp = muted ? 0.08 : active ? Math.max(0.32, impulse.level) : impulse.level * 0.65;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-1 left-1/2 z-[14] flex h-8 -translate-x-1/2 items-end gap-1 opacity-40"
    >
      {Array.from({ length: barCount }).map((_, idx) => {
        const distFromCenter = Math.abs(idx - (barCount - 1) / 2) / (barCount / 2);
        const envelope = 1 - distFromCenter * 0.65;
        const variance = 0.45 + ((idx * 37) % 10) / 16;
        const scaleY = Math.max(0.12, Math.min(1, baseAmp * envelope * variance));

        return (
          <motion.span
            key={idx}
            animate={{
              scaleY: muted ? 0.1 : [scaleY * 0.65, scaleY, scaleY * 0.72],
            }}
            transition={{
              duration: 0.42 + (idx % 5) * 0.08,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="h-7 w-1 origin-bottom rounded-full will-change-transform"
            style={{
              backgroundColor: effectiveColor,
              boxShadow: active && !muted ? `0 0 8px ${effectiveColor}80` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

export function StageTransitionCurtain({
  curtainKey,
  roundName,
  accentHex = '#d4af37',
}: {
  curtainKey: string | null;
  roundName?: string;
  accentHex?: string;
}) {
  return (
    <AnimatePresence>
      {curtainKey && (
        <motion.div
          key={curtainKey}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-[10008] overflow-hidden"
        >
          {/* Left Velvet & Metallic Gold Curtain */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: ['0%', '0%', '-105%'] }}
            transition={{
              duration: 1.05,
              times: [0, 0.38, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-y-0 left-0 w-1/2 border-r-4 border-[#f8e6a0] shadow-[20px_0_60px_rgba(0,0,0,0.85)]"
            style={{
              background:
                'repeating-linear-gradient(90deg, #1b060c 0px, #350b17 26px, #140409 52px)',
            }}
          />

          {/* Right Velvet & Metallic Gold Curtain */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: ['0%', '0%', '105%'] }}
            transition={{
              duration: 1.05,
              times: [0, 0.38, 1],
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-y-0 right-0 w-1/2 border-l-4 border-[#f8e6a0] shadow-[-20px_0_60px_rgba(0,0,0,0.85)]"
            style={{
              background:
                'repeating-linear-gradient(90deg, #140409 0px, #350b17 26px, #1b060c 52px)',
            }}
          />

          {/* Central Golden Stage Crest Flash */}
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: [0.8, 1.06, 1.25], opacity: [0, 1, 0] }}
            transition={{ duration: 0.95, times: [0, 0.4, 1], ease: 'easeOut' }}
            className="absolute inset-0 flex flex-col items-center justify-center text-center"
          >
            <div
              className="flex h-28 w-28 items-center justify-center rounded-full border-2 bg-black/80 backdrop-blur-md shadow-2xl"
              style={{
                borderColor: accentHex,
                boxShadow: `0 0 60px ${accentHex}70`,
              }}
            >
              <Sparkles className="h-11 w-11 text-[#f8e6a0]" />
            </div>
            {roundName && (
              <p className="mt-4 font-display text-3xl font-extrabold tracking-widest text-[#f8e6a0] uppercase">
                {roundName}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function HolographicTeamTurnHud({
  activeTeamName,
  nextTeamName,
  passDepth,
  direction,
  accentHex = '#d4af37',
  teamColorHex,
  teamEmblem,
  isHostControls = false,
  onToggleDirection,
  onAdvanceTurn,
}: {
  activeTeamName: string;
  nextTeamName?: string | null;
  passDepth: number;
  direction: 'cw' | 'ccw';
  accentHex?: string;
  teamColorHex?: string | null;
  teamEmblem?: string | null;
  isHostControls?: boolean;
  onToggleDirection?: () => void;
  onAdvanceTurn?: () => void;
}) {
  const resolvedAccent = teamColorHex || accentHex;
  const monogram = activeTeamName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-5 right-5 z-30 flex items-center gap-3.5 rounded-2xl border bg-[#0a0c14]/90 px-4 py-3 shadow-[0_14px_45px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      style={{
        borderColor: `${resolvedAccent}66`,
        boxShadow: `0 14px 45px rgba(0,0,0,0.75), 0 0 26px ${resolvedAccent}33`,
      }}
    >
      {/* Glowing Rotating Holographic Crest Badge */}
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
        <motion.div
          animate={{ rotate: direction === 'cw' ? 360 : -360 }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-2 border-dashed"
          style={{ borderColor: resolvedAccent }}
        />
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-black text-black shadow-inner"
          style={{
            background: `linear-gradient(135deg, #ffffffcc 0%, ${resolvedAccent} 100%)`,
          }}
        >
          {teamEmblem ? (
            <TeamEmblemIcon emblem={teamEmblem} className="h-4.5 w-4.5 text-[#080a12]" />
          ) : (
            monogram || 'T'
          )}
        </div>
      </div>

      {/* Team Info & Animated NEXT UP Pill */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase"
            style={{ color: resolvedAccent }}
          >
            {passDepth > 0 ? `Pass #${passDepth}` : 'Active Turn'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] font-bold text-neutral-300 uppercase">
            {direction === 'cw' ? (
              <RotateCw className="h-2.5 w-2.5 text-[#f8e6a0]" />
            ) : (
              <RotateCcw className="h-2.5 w-2.5 text-[#f8e6a0]" />
            )}
            <span>{direction === 'cw' ? 'CW' : 'CCW'}</span>
          </span>
        </div>

        <p className="mt-0.5 truncate font-display text-lg font-extrabold text-white max-w-[175px]">
          {activeTeamName}
        </p>

        {nextTeamName && nextTeamName !== activeTeamName && (
          <motion.p
            key={nextTeamName}
            initial={{ opacity: 0, x: 6 }}
            animate={{ opacity: 1, x: 0 }}
            className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-neutral-400"
          >
            <span className="text-neutral-500">NEXT UP:</span>
            <span className="truncate font-bold text-neutral-200 max-w-[115px]">
              {nextTeamName}
            </span>
          </motion.p>
        )}
      </div>

      {/* Host Turn Controls */}
      {isHostControls && (onToggleDirection || onAdvanceTurn) && (
        <div className="flex items-center gap-1.5 pl-1 border-l border-white/10">
          {onToggleDirection && (
            <button
              type="button"
              onClick={onToggleDirection}
              title="Toggle Clockwise / Anticlockwise"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#f8e6a0] hover:border-[#d4af37] cursor-pointer"
            >
              {direction === 'cw' ? (
                <RotateCw className="h-3.5 w-3.5" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {onAdvanceTurn && (
            <button
              type="button"
              onClick={onAdvanceTurn}
              title="Advance Team Turn"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-neutral-300 hover:border-[#d4af37] hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function FloatingCrystalBubble({
  label,
  index,
  status,
  isSpinHighlighted = false,
  accentHex = '#d4af37',
  onClick,
  disabled = false,
  sizeClass = 'h-16 w-16 text-xl',
}: {
  label: number | string;
  index: number;
  status?: 'correct' | 'unanswered' | 'ended';
  isSpinHighlighted?: boolean;
  accentHex?: string;
  onClick?: () => void;
  disabled?: boolean;
  sizeClass?: string;
}) {
  const isUsed = Boolean(status);
  const floatDelay = (index % 6) * 0.28;

  return (
    <motion.button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      animate={
        isSpinHighlighted
          ? { scale: 1.24, y: -6 }
          : isUsed
            ? { y: 0, scale: 1 }
            : { y: [0, -6, 0], scale: 1 }
      }
      transition={
        isSpinHighlighted
          ? { duration: 0.14 }
          : isUsed
            ? { duration: 0.25 }
            : {
                duration: 3.2 + (index % 4) * 0.45,
                delay: floatDelay,
                repeat: Infinity,
                ease: 'easeInOut',
              }
      }
      whileHover={!isUsed && onClick ? { scale: 1.13, y: -8 } : undefined}
      whileTap={!isUsed && onClick ? { scale: 0.92 } : undefined}
      className={`group relative flex ${sizeClass} items-center justify-center rounded-full font-mono font-extrabold tabular-nums transition-all select-none ${
        onClick && !disabled ? 'cursor-pointer' : 'cursor-default'
      } ${
        isSpinHighlighted
          ? 'border-2 border-[#f8e6a0] bg-amber-400/35 text-white ring-4 ring-[#f8e6a0]/65 shadow-[0_0_38px_rgba(248,230,160,0.85)]'
          : status === 'correct'
            ? 'border border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
            : isUsed
              ? 'border border-white/15 bg-white/[0.04] text-neutral-500'
              : 'border-2 text-[#f8f5ec] shadow-[0_12px_28px_rgba(0,0,0,0.55)]'
      }`}
      style={
        !isUsed && !isSpinHighlighted
          ? {
              borderColor: `${accentHex}cc`,
              background:
                'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.28) 0%, rgba(30,28,40,0.72) 48%, rgba(8,8,14,0.92) 100%)',
              boxShadow: `0 0 24px ${accentHex}44, inset 0 2px 8px rgba(255,255,255,0.28)`,
            }
          : undefined
      }
    >
      {/* Crystal specular rim */}
      {!isUsed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-2 h-2.5 w-4 rotate-[-24deg] rounded-full bg-white/45 blur-[0.5px]"
        />
      )}

      {/* Mini particle burst ring on completion */}
      {status === 'correct' && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.6, opacity: 0.9 }}
          animate={{ scale: 1.45, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
        />
      )}

      <span>{label}</span>

      {isUsed && (
        <span
          className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] shadow ${
            status === 'correct'
              ? 'bg-emerald-500 text-black'
              : 'bg-neutral-700 text-neutral-200'
          }`}
        >
          {status === 'correct' ? (
            <Check className="h-3 w-3 stroke-[3]" />
          ) : (
            <X className="h-3 w-3 stroke-[2.5]" />
          )}
        </span>
      )}
    </motion.button>
  );
}

export function QuestionStageSpotlightCard({
  cardKey,
  accentHex = '#d4af37',
  className = '',
  children,
}: {
  cardKey: string;
  accentHex?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative w-full max-w-5xl ${className}`}
      style={{ perspective: '1600px' }}
    >
      {/* Dual Sweeping Spotlights Lock-In */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, rotate: -18 }}
        animate={{ opacity: 0.35, rotate: -6 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-36 origin-top blur-2xl"
        style={{
          background: `linear-gradient(to bottom, ${accentHex}66, transparent)`,
        }}
      />
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, rotate: 18 }}
        animate={{ opacity: 0.35, rotate: 6 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-36 origin-top blur-2xl"
        style={{
          background: `linear-gradient(to bottom, ${accentHex}66, transparent)`,
        }}
      />

      {/* Design 1: True 3D Card Flip + Metallic Rim Gleam Sweep */}
      <motion.div
        key={cardKey}
        initial={{ opacity: 0, rotateY: -86, rotateX: 10, scale: 0.88 }}
        animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1 }}
        transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex w-full flex-col items-center overflow-x-clip rounded-3xl border border-white/15 bg-black/52 px-6 py-8 text-center shadow-[0_28px_90px_rgba(0,0,0,0.72)] backdrop-blur-xl sm:px-10 sm:py-10"
        style={{
          backfaceVisibility: 'hidden',
          boxShadow: `0 28px 90px rgba(0,0,0,0.72), 0 0 42px ${accentHex}1f, inset 0 1px 0 rgba(255,255,255,0.16)`,
        }}
      >
        {/* Metallic Shimmer Sweep across Card on Flip Reveal */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0.7 }}
          animate={{ x: '220%', opacity: 0 }}
          transition={{ duration: 0.95, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentHex}2a, rgba(255,255,255,0.22), transparent)`,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

/* Design 1: 3D Answer Flip & Wax Stamp Seal Reveal Card */
export function OfficialAnswerFlipCard({
  answer,
  accentHex = '#d4af37',
}: {
  answer: string;
  accentHex?: string;
}) {
  return (
    <div className="mt-6 w-full max-w-2xl" style={{ perspective: '1200px' }}>
      <motion.div
        initial={{ opacity: 0, rotateX: 88, scale: 0.92 }}
        animate={{ opacity: 1, rotateX: 0, scale: 1 }}
        transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-2xl border-2 border-[#d4af37]/65 bg-gradient-to-br from-[#171207]/90 via-black/80 to-[#0e1526]/90 px-8 py-5 shadow-[0_18px_50px_rgba(212,175,55,0.22)]"
        style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
      >
        {/* Foil Gleam Sweep */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-100%' }}
          animate={{ x: '220%' }}
          transition={{ duration: 0.9, delay: 0.15, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
          style={{
            background: `linear-gradient(90deg, transparent, ${accentHex}40, transparent)`,
          }}
        />
        <p className="font-mono text-[11px] font-bold tracking-[0.26em] text-[#d4af37] uppercase">
          Official Verified Answer
        </p>
        <p className="mt-1.5 font-display text-2xl font-extrabold text-[#f8e6a0] sm:text-3xl [text-wrap:balance]">
          {answer}
        </p>
      </motion.div>
    </div>
  );
}

/* Design 1: Metallic Scalloped MCQ Wax Stamp Option */
export function McqWaxStampOption({
  letter,
  label,
  state,
  interactive = false,
  disabled = false,
  onClick,
}: {
  letter: string;
  label: string;
  state: 'idle' | 'locked' | 'correct' | 'wrong' | 'eliminated';
  interactive?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const palette =
    state === 'correct'
      ? {
          wrap: 'border-emerald-400/90 bg-gradient-to-br from-emerald-950/90 via-emerald-900/55 to-black/80 text-emerald-50 shadow-[0_0_32px_rgba(16,185,129,0.4)]',
          waxFill: '#059669',
          waxRim: '#6ee7b7',
          waxInner: '#064e3b',
          textColor: '#ecfdf5',
        }
      : state === 'wrong'
        ? {
            wrap: 'border-rose-400/85 bg-gradient-to-br from-rose-950/90 via-rose-900/50 to-black/80 text-rose-100 shadow-[0_0_28px_rgba(244,63,94,0.32)]',
            waxFill: '#be123c',
            waxRim: '#fda4af',
            waxInner: '#4c0519',
            textColor: '#fff1f2',
          }
        : state === 'locked'
          ? {
              wrap: 'border-amber-300 bg-gradient-to-br from-amber-950/90 via-amber-800/45 to-black/80 text-amber-50 shadow-[0_0_34px_rgba(251,191,36,0.45)] scale-[1.02]',
              waxFill: '#d97706',
              waxRim: '#fde68a',
              waxInner: '#78350f',
              textColor: '#fffbeb',
            }
          : state === 'eliminated'
            ? {
                wrap: 'border-white/5 bg-black/25 text-neutral-600 line-through opacity-35',
                waxFill: '#27272a',
                waxRim: '#52525b',
                waxInner: '#18181b',
                textColor: '#71717a',
              }
            : {
                wrap: 'border-white/15 bg-gradient-to-br from-[#161927]/85 via-black/75 to-[#0b0d14]/90 text-white hover:border-[#f8e6a0]/75',
                waxFill: '#9a7416',
                waxRim: '#f8e6a0',
                waxInner: '#2e2206',
                textColor: '#f8e6a0',
              };

  const innerContent = (
    <>
      {/* Metallic Rim Shine Sweep on Locked / Correct */}
      {(state === 'locked' || state === 'correct') && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-110%' }}
          animate={{ x: '220%' }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      )}

      {/* Serrated Metallic Wax Stamp Seal Medallion */}
      <motion.span
        animate={
          state === 'correct' || state === 'wrong'
            ? { scale: [1.32, 0.96, 1], rotate: [12, -4, 0] }
            : state === 'locked'
              ? { scale: [1, 1.08, 1] }
              : { scale: 1 }
        }
        transition={{
          duration: state === 'locked' ? 0.9 : 0.42,
          repeat: state === 'locked' ? Infinity : 0,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <svg viewBox="0 0 48 48" className="h-11 w-11 drop-shadow-md">
          <defs>
            <radialGradient id={`wax-${letter}-${state}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={palette.waxRim} stopOpacity="0.95" />
              <stop offset="45%" stopColor={palette.waxFill} />
              <stop offset="100%" stopColor={palette.waxInner} />
            </radialGradient>
          </defs>
          {/* Scalloped 12-point Wax Seal Rim */}
          <path
            d="M24 2 L28.2 5.4 L33.5 4.4 L35.8 9.2 L41.1 10.6 L41 16 L45.1 19.6 L42.8 24 L45.1 28.4 L41 32 L41.1 37.4 L35.8 38.8 L33.5 43.6 L28.2 42.6 L24 46 L19.8 42.6 L14.5 43.6 L12.2 38.8 L6.9 37.4 L7 32 L2.9 28.4 L5.2 24 L2.9 19.6 L7 16 L6.9 10.6 L12.2 9.2 L14.5 4.4 L19.8 5.4 Z"
            fill={`url(#wax-${letter}-${state})`}
            stroke={palette.waxRim}
            strokeWidth="1.2"
          />
          <circle
            cx="24"
            cy="24"
            r="14"
            fill={palette.waxInner}
            fillOpacity="0.45"
            stroke={palette.waxRim}
            strokeOpacity="0.6"
            strokeWidth="1"
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center font-mono text-sm font-black"
          style={{ color: palette.textColor }}
        >
          {state === 'correct' ? (
            <Check className="h-4 w-4 stroke-[3]" />
          ) : state === 'wrong' ? (
            <X className="h-4 w-4 stroke-[3]" />
          ) : (
            letter
          )}
        </span>
      </motion.span>

      <div className="min-w-0 flex-1">
        <span className="block text-base font-semibold leading-snug">
          {label}
        </span>
        {state === 'locked' && (
          <span className="mt-0.5 block font-mono text-[10px] font-bold tracking-[0.2em] text-amber-300 uppercase">
            Wax Seal Locked In
          </span>
        )}
      </div>
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`relative flex items-center gap-3.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all cursor-pointer disabled:cursor-default ${palette.wrap}`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      className={`relative flex items-center gap-3.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all ${palette.wrap}`}
    >
      {innerContent}
    </div>
  );
}

export function resolveGamblingStakes(
  cfg: LiveQuizGamblingConfig | undefined,
  tier: LiveQuizGamblingTier
): { right: number; wrong: number } {
  const safe = cfg || {
    silverRight: 10,
    silverWrong: 5,
    goldRight: 20,
    goldWrong: 15,
    diamondRight: 35,
    diamondWrong: 25,
  };
  if (tier === 'silver') {
    return { right: safe.silverRight, wrong: safe.silverWrong };
  }
  if (tier === 'gold') {
    return { right: safe.goldRight, wrong: safe.goldWrong };
  }
  return { right: safe.diamondRight, wrong: safe.diamondWrong };
}

export function GamblingTierVaults({
  questions,
  gamblingConfig,
  usedMap,
  onSelectQuestion,
}: {
  questions: LiveQuizQuestion[];
  gamblingConfig?: LiveQuizGamblingConfig;
  usedMap: Record<string, 'correct' | 'unanswered' | 'ended'>;
  onSelectQuestion?: (q: LiveQuizQuestion, bubbleNumber: number) => void;
}) {
  const tiers: {
    id: LiveQuizGamblingTier;
    title: string;
    subtitle: string;
    borderClass: string;
    bgStyle: string;
    accentHex: string;
    titleColor: string;
  }[] = [
    {
      id: 'silver',
      title: 'Silver Iron Vault',
      subtitle: 'Easy Gamble · Low Risk',
      borderClass: 'border-slate-300/45',
      bgStyle:
        'linear-gradient(155deg, rgba(51,65,85,0.45) 0%, rgba(15,23,42,0.82) 100%)',
      accentHex: '#cbd5e1',
      titleColor: 'text-slate-100',
    },
    {
      id: 'gold',
      title: 'Gold Ingot Vault',
      subtitle: 'Medium Gamble · Balanced Stakes',
      borderClass: 'border-amber-300/55',
      bgStyle:
        'linear-gradient(155deg, rgba(120,76,12,0.48) 0%, rgba(28,19,8,0.85) 100%)',
      accentHex: '#facc15',
      titleColor: 'text-amber-200',
    },
    {
      id: 'diamond',
      title: 'Diamond High Roller',
      subtitle: 'Hardest Gamble · Massive Swing',
      borderClass: 'border-cyan-300/60',
      bgStyle:
        'linear-gradient(155deg, rgba(8,78,108,0.52) 0%, rgba(8,22,42,0.86) 100%)',
      accentHex: '#38bdf8',
      titleColor: 'text-cyan-200',
    },
  ];

  // Maintain stable 1..N global numbering or tier-local 1..N
  let runningBubble = 0;

  return (
    <div className="mt-8 grid w-full max-w-6xl gap-6 md:grid-cols-3">
      {tiers.map((tier, tIdx) => {
        const tierQs = questions.filter(
          (q) => (q.gamblingTier || 'silver') === tier.id
        );
        const remainingCount = tierQs.filter((q) => !usedMap[q.id]).length;
        const isVaultDepleted = tierQs.length > 0 && remainingCount === 0;
        const stakes = resolveGamblingStakes(gamblingConfig, tier.id);
        return (
          <motion.div
            key={tier.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: tIdx * 0.08 }}
            className={`relative overflow-hidden flex flex-col items-center rounded-3xl border ${tier.borderClass} p-6 text-center backdrop-blur-xl shadow-2xl`}
            style={{ background: tier.bgStyle }}
          >
            {/* Remaining / Total Vault Counter Pill */}
            <div className="mb-2 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[11px] font-bold">
              <span
                className={
                  isVaultDepleted ? 'text-rose-300' : 'text-emerald-300'
                }
              >
                {remainingCount}
              </span>
              <span className="text-neutral-500">/</span>
              <span className="text-neutral-300">{tierQs.length} Left</span>
            </div>

            <motion.div
              animate={isVaultDepleted ? { scale: 0.92, opacity: 0.45 } : { y: [0, -5, 0] }}
              transition={{ duration: 3.4 + tIdx * 0.4, repeat: isVaultDepleted ? 0 : Infinity, ease: 'easeInOut' }}
            >
              <MinecraftTierIcon tier={tier.id} size={64} />
            </motion.div>

            <h3 className={`mt-3 font-display text-2xl font-extrabold ${tier.titleColor}`}>
              {tier.title}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-neutral-300">
              {tier.subtitle}
            </p>

            <div className="mt-3 flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
              <span className="text-emerald-300">+{stakes.right} Right</span>
              <span className="text-neutral-500">·</span>
              <span className="text-rose-300">-{Math.abs(stakes.wrong)} Wrong</span>
            </div>

            {tierQs.length === 0 ? (
              <p className="mt-6 font-mono text-xs text-neutral-400">
                No questions assigned to {tier.id}.
              </p>
            ) : (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
                {tierQs.map((q, localIdx) => {
                  runningBubble += 1;
                  const bNum = runningBubble;
                  const status = usedMap[q.id];
                  return (
                    <FloatingCrystalBubble
                      key={q.id}
                      label={localIdx + 1}
                      index={bNum}
                      status={status}
                      accentHex={tier.accentHex}
                      sizeClass="h-14 w-14 text-lg"
                      onClick={
                        onSelectQuestion
                          ? () => onSelectQuestion(q, localIdx + 1)
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            )}

            {/* Upgrade 8: Metallic Vault Lock-Out Shutter Animation when Tier Exhausted */}
            {isVaultDepleted && (
              <motion.div
                initial={{ y: '-100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-[3px]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 10px, transparent 10px, transparent 20px)',
                }}
              >
                <motion.div
                  initial={{ scale: 1.5, rotate: -14 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.4, delay: 0.15 }}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-slate-400/60 bg-slate-900/95 text-slate-200 shadow-2xl"
                >
                  <Lock className="h-8 w-8 text-amber-300" />
                </motion.div>
                <span className="mt-3 rounded-lg border border-rose-400/50 bg-rose-950/85 px-4 py-1 font-mono text-xs font-black tracking-[0.22em] text-rose-200 uppercase shadow-lg">
                  Vault Depleted
                </span>
              </motion.div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

/* Design 5: Pyrotechnic Stage Spark Fountains & Searchlights for Grand Finale Pedestal */
function PyrotechnicFinaleEffects() {
  const sparkJets = [
    { left: '11%', delay: 0, color: '#facc15', height: 220 },
    { left: '15%', delay: 0.4, color: '#f97316', height: 170 },
    { left: '85%', delay: 0.2, color: '#f97316', height: 170 },
    { left: '89%', delay: 0.55, color: '#facc15', height: 220 },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden"
    >
      {/* Sweeping Championship Searchlights */}
      <motion.div
        animate={{ rotate: [-22, 16, -22] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-16 left-[18%] h-[95vh] w-52 origin-bottom bg-gradient-to-t from-amber-300/20 via-[#f8e6a0]/10 to-transparent blur-2xl"
      />
      <motion.div
        animate={{ rotate: [22, -16, 22] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-16 right-[18%] h-[95vh] w-52 origin-bottom bg-gradient-to-t from-sky-300/18 via-amber-300/10 to-transparent blur-2xl"
      />

      {/* Twin Vertical Golden Pyrotechnic Spark Fountains */}
      {sparkJets.map((jet, jIdx) => (
        <div
          key={jIdx}
          className="absolute bottom-0"
          style={{ left: jet.left }}
        >
          {/* Base Spark Nozzle Glow */}
          <motion.div
            animate={{ scale: [0.9, 1.25, 0.9], opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 0.7, delay: jet.delay, repeat: Infinity }}
            className="h-6 w-12 -translate-x-1/2 rounded-full blur-md"
            style={{ backgroundColor: jet.color }}
          />
          {/* Rising Spark Plumes */}
          {[0, 1, 2, 3, 4, 5].map((pIdx) => {
            const driftX = ((pIdx % 3) - 1) * 18 + (jIdx % 2 === 0 ? -6 : 6);
            return (
              <motion.span
                key={pIdx}
                initial={{ y: 0, x: 0, opacity: 0, scale: 0.7 }}
                animate={{
                  y: [-8, -jet.height - (pIdx % 3) * 45],
                  x: [0, driftX],
                  opacity: [0, 1, 0.85, 0],
                  scale: [0.7, 1.25, 0.35],
                }}
                transition={{
                  duration: 1.4 + (pIdx % 3) * 0.25,
                  delay: jet.delay + pIdx * 0.22,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
                className="absolute bottom-2 h-2 w-2 -translate-x-1/2 rounded-full will-change-transform"
                style={{
                  backgroundColor: pIdx % 2 === 0 ? '#fef08a' : jet.color,
                  boxShadow: `0 0 12px ${jet.color}`,
                }}
              />
            );
          })}
        </div>
      ))}

      {/* Subtle High-Altitude Firework Starburst Rings */}
      {[
        { left: '22%', top: '18%', color: '#facc15', delay: 0.2 },
        { left: '78%', top: '16%', color: '#38bdf8', delay: 1.4 },
      ].map((burst, bIdx) => (
        <motion.div
          key={bIdx}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 1.45, 1.85], opacity: [0, 0.55, 0] }}
          transition={{
            duration: 2.8,
            delay: burst.delay,
            repeat: Infinity,
            repeatDelay: 1.8,
            ease: 'easeOut',
          }}
          className="absolute h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed will-change-transform"
          style={{
            left: burst.left,
            top: burst.top,
            borderColor: burst.color,
            boxShadow: `0 0 36px ${burst.color}40`,
          }}
        />
      ))}
    </div>
  );
}

const SPOTLIGHT_GOLD_DUST = Array.from({ length: 14 }, (_, idx) => ({
  id: idx,
  leftPct: 14 + ((idx * 19) % 72),
  topPct: 8 + ((idx * 23) % 78),
  sizePx: idx % 3 === 0 ? 4 : idx % 2 === 0 ? 3 : 2,
  duration: 3.4 + (idx % 5) * 0.55,
  delay: (idx % 7) * 0.35,
  driftX: (idx % 2 === 0 ? 1 : -1) * (6 + (idx % 4) * 3),
}));

export function WinnerSpotlightOverlay({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="winner-stage-dimmer"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed inset-0 z-[4]"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(250,204,21,0.08) 0%, rgba(4,6,16,0.58) 46%, rgba(2,3,10,0.86) 100%)',
          }}
        />
      )}
    </AnimatePresence>
  );
}

export function WinnerColumnSpotlightBeam() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-10 -top-44 -bottom-6 z-0 overflow-visible"
    >
      {/* Overhead Volumetric Spotlight Cone */}
      <motion.div
        initial={{ opacity: 0, scaleY: 0.85 }}
        animate={{
          opacity: [0.68, 0.92, 0.68],
          rotate: [-1.8, 1.8, -1.8],
          scaleY: 1,
        }}
        transition={{
          opacity: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 6.5, repeat: Infinity, ease: 'easeInOut' },
          scaleY: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
        }}
        className="mx-auto h-full w-full origin-top blur-md will-change-transform"
        style={{
          clipPath: 'polygon(36% 0%, 64% 0%, 98% 100%, 2% 100%)',
          background:
            'linear-gradient(180deg, rgba(254,249,195,0.46) 0%, rgba(250,204,21,0.22) 45%, rgba(212,175,55,0.09) 82%, transparent 100%)',
        }}
      />

      {/* Focused Floor Illumination Pool beneath #1 Podium */}
      <motion.div
        animate={{ opacity: [0.55, 0.85, 0.55], scale: [0.96, 1.04, 0.96] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-x-4 bottom-0 h-16 rounded-full blur-xl will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(250,204,21,0.45) 0%, rgba(212,175,55,0.18) 55%, transparent 100%)',
        }}
      />

      {/* Floating Gold Dust Motes within the Spotlight Cone */}
      {SPOTLIGHT_GOLD_DUST.map((mote) => (
        <motion.span
          key={mote.id}
          initial={{ opacity: 0, y: 8, x: 0 }}
          animate={{
            opacity: [0, 0.85, 0.4, 0],
            y: [12, -38],
            x: [0, mote.driftX],
          }}
          transition={{
            duration: mote.duration,
            delay: mote.delay,
            repeat: Infinity,
            ease: 'easeOut',
          }}
          className="absolute rounded-full bg-amber-200 will-change-transform"
          style={{
            left: `${mote.leftPct}%`,
            top: `${mote.topPct}%`,
            width: `${mote.sizePx}px`,
            height: `${mote.sizePx}px`,
            boxShadow: '0 0 8px rgba(254,240,138,0.85)',
          }}
        />
      ))}
    </div>
  );
}

export function FastestFingerQueuePanel({
  buzzQueue,
  lockedOutTeamIds = [],
  teams = [],
  questionClosed = false,
  onSelectTeam,
}: {
  buzzQueue?: LiveBuzzerQueueEntry[];
  lockedOutTeamIds?: string[];
  teams?: { id: string; name: string; colorHex?: string; emblem?: string }[];
  questionClosed?: boolean;
  onSelectTeam?: (teamId: string) => void;
}) {
  const queue = buzzQueue || [];
  const queuedIds = new Set(queue.map((q) => q.teamId));
  const extraLockedTeams = lockedOutTeamIds
    .filter((id) => !queuedIds.has(id))
    .map((id) => ({
      id,
      name: teams.find((t) => t.id === id)?.name || 'Team',
    }));

  if (queue.length === 0 && extraLockedTeams.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="mt-5 w-full max-w-3xl rounded-2xl border border-[#d4af37]/30 bg-[#080b14]/88 p-4 text-left shadow-xl backdrop-blur-xl"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-300" />
          <span className="font-mono text-xs font-bold tracking-[0.18em] text-[#f8e6a0] uppercase">
            Fastest-Finger Order &amp; Lockouts
          </span>
        </div>
        <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
          {queue.length} {queue.length === 1 ? 'buzz' : 'buzzes'}
          {lockedOutTeamIds.length > 0
            ? ` · ${lockedOutTeamIds.length} locked`
            : ''}
        </span>
      </div>

      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((entry) => {
            const isActive = entry.status === 'active';
            const isWon = entry.status === 'won';
            const isWrong = entry.status === 'wrong';
            const isQueued = entry.status === 'queued';
            const canClickPromote = Boolean(
              onSelectTeam && !questionClosed && isQueued
            );

            const rowTone = isWon
              ? 'border-emerald-400/65 bg-emerald-500/18 text-emerald-100'
              : isActive
                ? 'border-amber-300/75 bg-amber-500/20 text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.18)]'
                : isWrong
                  ? 'border-rose-500/35 bg-rose-950/35 text-rose-300/80 opacity-75'
                  : 'border-white/12 bg-white/[0.04] text-neutral-100';

            const statusLabel = isWon
              ? 'WON'
              : isActive
                ? 'ACTIVE'
                : isWrong
                  ? 'LOCKED OUT'
                  : 'QUEUED';

            const inner = (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-black tabular-nums ${
                      isWon
                        ? 'bg-emerald-400 text-black'
                        : isActive
                          ? 'bg-amber-300 text-black'
                          : isWrong
                            ? 'bg-rose-500/25 text-rose-200'
                            : 'bg-white/10 text-neutral-200'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  {(() => {
                    const matchedTeam = teams.find((tm) => tm.id === entry.teamId);
                    return matchedTeam ? (
                      <LiveTeamCrestBadge
                        name={matchedTeam.name}
                        colorHex={matchedTeam.colorHex}
                        emblem={matchedTeam.emblem}
                        size="sm"
                      />
                    ) : null;
                  })()}
                  <div className="min-w-0">
                    <p
                      className={`truncate font-display text-base font-bold ${
                        isWrong ? 'line-through' : ''
                      }`}
                    >
                      {entry.teamName}
                    </p>
                    <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase text-neutral-300/80">
                      {isWon ? (
                        <Check className="h-3 w-3 text-emerald-300" />
                      ) : isActive ? (
                        <Zap className="h-3 w-3 text-amber-300" />
                      ) : isWrong ? (
                        <Lock className="h-3 w-3 text-rose-300" />
                      ) : (
                        <Clock className="h-3 w-3 text-sky-300" />
                      )}
                      <span>{statusLabel}</span>
                      {canClickPromote && (
                        <span className="text-sky-300">· Click to Call</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right font-mono tabular-nums">
                  <p className="text-xs font-extrabold text-white">
                    {entry.reactionMs} ms
                  </p>
                  <p
                    className={`text-[10px] font-bold ${
                      entry.rank === 1 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {entry.rank === 1 ? 'Fastest' : `+${entry.deltaMs} ms`}
                  </p>
                </div>
              </>
            );

            return canClickPromote ? (
              <button
                key={entry.teamId}
                type="button"
                onClick={() => onSelectTeam?.(entry.teamId)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors hover:border-sky-300/60 hover:bg-sky-500/15 cursor-pointer ${rowTone}`}
              >
                {inner}
              </button>
            ) : (
              <div
                key={entry.teamId}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${rowTone}`}
              >
                {inner}
              </div>
            );
          })}
        </div>
      )}

      {extraLockedTeams.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5 font-mono text-xs text-rose-300">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span className="font-bold uppercase">Locked Out:</span>
          <span>{extraLockedTeams.map((t) => t.name).join(' · ')}</span>
        </div>
      )}
    </motion.div>
  );
}

export function LuminousLeaderboardView({
  quizName,
  rounds,
  rankedTeams,
  finaleMode,
  winnerSpotlight,
  onToggleWinnerSpotlight,
  isHostControls = false,
  editScoreMode = false,
  onToggleEditScore,
  hasTie = false,
  onLaunchTieBreaker,
  onOpenReportModal,
  onOpenAuditLog,
  auditCount = 0,
  onBackToRounds,
  onExitStage,
  onClose,
  onChangeRoundScore,
  onChangeManualAdjust,
}: {
  quizName: string;
  rounds: { id: string; name: string }[];
  rankedTeams: LiveQuizProjectorTeam[];
  finaleMode: boolean;
  winnerSpotlight?: boolean;
  onToggleWinnerSpotlight?: () => void;
  isHostControls?: boolean;
  editScoreMode?: boolean;
  onToggleEditScore?: () => void;
  hasTie?: boolean;
  onLaunchTieBreaker?: () => void;
  onOpenReportModal?: () => void;
  onOpenAuditLog?: () => void;
  auditCount?: number;
  onBackToRounds?: () => void;
  onExitStage?: () => void;
  onClose?: () => void;
  onChangeRoundScore?: (teamId: string, roundId: string, val: number) => void;
  onChangeManualAdjust?: (teamId: string, val: number) => void;
}) {
  const leaderScore = Math.max(1, rankedTeams[0]?.total || 1);
  const isSpotlightActive =
    rankedTeams.length > 0 && (winnerSpotlight ?? finaleMode);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[10030] overflow-y-auto px-5 py-8 backdrop-blur-xl"
      style={{
        background: finaleMode
          ? 'linear-gradient(155deg, #06091a 0%, #1d1035 45%, #160c14 100%)'
          : 'linear-gradient(145deg, #090e26 0%, #1a113b 48%, #071b26 100%)',
      }}
    >
      {/* Design 5: Pyrotechnic Stage Fountains when Grand Finale Mode is Active */}
      {finaleMode && <PyrotechnicFinaleEffects />}

      {/* Feature #1: Dynamic Winner Spotlight Dimming Scrim */}
      <WinnerSpotlightOverlay active={isSpotlightActive} />

      {/* Animated Colorful Nebula Glows & Arena Spotlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <motion.div
          animate={{ scale: [1, 1.14, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full bg-indigo-500/25 blur-3xl"
        />
        <motion.div
          animate={{ scale: [1.08, 0.96, 1.08], opacity: [0.28, 0.48, 0.28] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-24 top-1/4 h-[480px] w-[480px] rounded-full bg-amber-400/20 blur-3xl"
        />
        <motion.div
          animate={{ y: [0, -26, 0], opacity: [0.22, 0.38, 0.22] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-0 left-1/3 h-[380px] w-[520px] rounded-full bg-emerald-400/15 blur-3xl"
        />
        <motion.div
          animate={{ rotate: [-10, 10, -10] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-20 left-1/2 h-[85vh] w-64 -translate-x-1/2 origin-top bg-gradient-to-b from-[#f8e6a0]/15 via-indigo-400/5 to-transparent blur-2xl"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Top Bar inside Leaderboard */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-300/20 bg-[#10142e]/80 px-6 py-5 backdrop-blur-md shadow-2xl">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-[0.25em] text-amber-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {finaleMode
                  ? 'Official Final Standings'
                  : 'Live Championship Standings'}
              </span>
            </p>
            <h2 className="mt-1 bg-gradient-to-r from-[#f8f5ec] via-[#f8e6a0] to-sky-300 bg-clip-text font-display text-3xl font-extrabold text-transparent sm:text-4xl">
              {finaleMode ? `${quizName} — Grand Finale` : 'Team Leaderboard'}
            </h2>
          </div>

          {isHostControls && (
            <div className="flex flex-wrap items-center gap-3">
              {rankedTeams.length > 0 && onToggleWinnerSpotlight && (
                <button
                  type="button"
                  onClick={onToggleWinnerSpotlight}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                    isSpotlightActive
                      ? 'border-amber-300 bg-amber-400/25 text-[#f8e6a0] shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                      : 'border-amber-300/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>{isSpotlightActive ? 'Spotlight On' : 'Spotlight #1'}</span>
                </button>
              )}

              {rankedTeams.length >= 2 && onLaunchTieBreaker && (
                <button
                  type="button"
                  onClick={onLaunchTieBreaker}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                    hasTie
                      ? 'border-rose-400 bg-rose-500/25 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.4)] animate-pulse'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{hasTie ? 'Tie Detected · Launch Tie-Breaker' : 'Tie-Breaker'}</span>
                </button>
              )}

              {onOpenAuditLog && (
                <button
                  type="button"
                  onClick={onOpenAuditLog}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/45 bg-indigo-500/20 px-4 py-2 text-xs font-extrabold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Replay &amp; Audit ({auditCount})</span>
                </button>
              )}

              {rankedTeams.length > 0 && onOpenReportModal && (
                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/20 px-4 py-2 text-xs font-extrabold text-sky-100 hover:bg-sky-500/30 cursor-pointer"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Report &amp; Certificates</span>
                </button>
              )}

              {onToggleEditScore && (
                <button
                  type="button"
                  onClick={onToggleEditScore}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                    editScoreMode
                      ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.28)]'
                      : 'border-amber-300/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{editScoreMode ? 'Done Editing' : 'Change Score'}</span>
                </button>
              )}

              {finaleMode ? (
                <>
                  {onBackToRounds && (
                    <button
                      type="button"
                      onClick={onBackToRounds}
                      className="rounded-xl border border-indigo-300/30 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/25 cursor-pointer"
                    >
                      Back to Rounds
                    </button>
                  )}
                  {onExitStage && (
                    <button
                      type="button"
                      onClick={onExitStage}
                      className="rounded-xl bg-gradient-to-r from-[#d4af37] via-[#f8e6a0] to-amber-300 px-5 py-2 text-xs font-extrabold text-black shadow-lg hover:brightness-105 cursor-pointer"
                    >
                      Close Presentation
                    </button>
                  )}
                </>
              ) : (
                onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>Close</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* Grand Finale: Vertical Spotlight Beams & Champion Walkout Banner */}
        {finaleMode && rankedTeams.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            className="relative mt-8 overflow-hidden rounded-3xl border border-amber-300/60 bg-gradient-to-r from-[#2c1a06]/90 via-[#3d2508]/85 to-[#2c1a06]/90 p-6 text-center shadow-[0_0_70px_rgba(251,191,36,0.28)] backdrop-blur-xl"
          >
            {/* Sweeping Spotlight Cones */}
            <motion.div
              aria-hidden="true"
              animate={{ rotate: [-6, 6, -6], opacity: [0.35, 0.65, 0.35] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-16 left-1/4 h-64 w-28 origin-top bg-gradient-to-b from-amber-200/35 to-transparent blur-xl"
            />
            <motion.div
              aria-hidden="true"
              animate={{ rotate: [6, -6, 6], opacity: [0.35, 0.65, 0.35] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-16 right-1/4 h-64 w-28 origin-top bg-gradient-to-b from-amber-200/35 to-transparent blur-xl"
            />
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [-4, 4, -4], scale: [1, 1.06, 1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/70 bg-amber-400/20 shadow-[0_0_30px_rgba(251,191,36,0.45)]"
                >
                  <Crown className="h-7 w-7 text-amber-300" />
                </motion.div>
                <LiveTeamCrestBadge
                  name={rankedTeams[0].name}
                  colorHex={rankedTeams[0].colorHex}
                  emblem={rankedTeams[0].emblem}
                  size="lg"
                />
              </div>
              <p className="mt-3 font-mono text-[11px] font-extrabold tracking-[0.3em] text-amber-200 uppercase">
                Grand Champion Walkout
              </p>
              <h3 className="mt-1 bg-gradient-to-r from-[#fff8dc] via-[#f8e6a0] to-amber-300 bg-clip-text font-display text-3xl font-black text-transparent sm:text-5xl">
                {rankedTeams[0].name}
              </h3>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 font-mono text-xs">
                <span className="rounded-xl border border-amber-300/50 bg-amber-400/20 px-3.5 py-1 font-extrabold text-[#f8e6a0] tabular-nums">
                  {rankedTeams[0].total} Total Points
                </span>
                {rankedTeams.length >= 2 && (
                  <span className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-1 font-bold text-emerald-200 tabular-nums">
                    {rankedTeams[0].total === rankedTeams[1].total
                      ? 'Co-Leading · Sudden-Death Eligible'
                      : `+${rankedTeams[0].total - rankedTeams[1].total} pts Victory Margin`}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Design 5: Architectural Stepped Pedestal Podium (Elevated during Grand Finale) */}
        {rankedTeams.length > 0 && (
          <div
            className={`grid items-end gap-5 sm:grid-cols-3 ${
              finaleMode ? 'mt-12 pt-4' : 'mt-8'
            }`}
          >
            {[
              rankedTeams[1] ? { team: rankedTeams[1], rank: 2 } : null,
              rankedTeams[0] ? { team: rankedTeams[0], rank: 1 } : null,
              rankedTeams[2] ? { team: rankedTeams[2], rank: 3 } : null,
            ].map((slot, idx) => {
              if (!slot) return <div key={idx} className="hidden sm:block" />;
              const isFirst = slot.rank === 1;
              const isSecond = slot.rank === 2;
              const pct = Math.max(
                12,
                Math.min(100, Math.round((slot.team.total / leaderScore) * 100))
              );
              const romanNumeral = isFirst ? 'I' : isSecond ? 'II' : 'III';

              return (
                <motion.div
                  key={slot.team.id}
                  layout
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.62,
                    delay: isFirst ? 0.1 : isSecond ? 0.24 : 0.38,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -5 }}
                  className={`relative flex flex-col transition-all duration-500 ${
                    isFirst
                      ? 'order-first z-20 sm:order-none'
                      : isSpotlightActive
                        ? 'z-10 opacity-35 brightness-75 scale-[0.97]'
                        : 'z-10'
                  }`}
                >
                  {isSpotlightActive && isFirst && (
                    <WinnerColumnSpotlightBeam />
                  )}

                  <div
                    className={`relative z-10 overflow-hidden flex flex-col items-center rounded-t-2xl ${
                      finaleMode ? 'rounded-b-none' : 'rounded-b-2xl'
                    } border p-6 text-center backdrop-blur-xl ${
                      isFirst
                        ? isSpotlightActive
                          ? 'border-amber-200 py-9 shadow-[0_0_95px_rgba(251,191,36,0.48)]'
                          : 'border-amber-300/85 py-9 shadow-[0_0_70px_rgba(251,191,36,0.34)]'
                        : isSecond
                          ? 'border-sky-300/45 py-7 shadow-[0_0_40px_rgba(56,189,248,0.18)]'
                          : 'border-rose-300/45 py-6 shadow-[0_0_34px_rgba(251,113,133,0.15)]'
                    }`}
                    style={{
                      background: isFirst
                        ? 'linear-gradient(160deg, rgba(120,76,12,0.62) 0%, rgba(28,22,58,0.88) 55%, rgba(15,23,42,0.95) 100%)'
                        : isSecond
                          ? 'linear-gradient(160deg, rgba(30,64,115,0.54) 0%, rgba(21,24,54,0.88) 100%)'
                          : 'linear-gradient(160deg, rgba(92,38,52,0.52) 0%, rgba(22,19,46,0.88) 100%)',
                    }}
                  >
                    {/* Animated Champion Aura Halo */}
                    {finaleMode && isFirst && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.95, 1.05, 0.95] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute -top-12 h-32 w-32 rounded-full bg-amber-300/25 blur-2xl"
                      />
                    )}

                    <div className="flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest uppercase">
                      {isFirst ? (
                        <Crown className="h-5 w-5 text-amber-300" />
                      ) : (
                        <Medal
                          className={`h-4 w-4 ${
                            isSecond ? 'text-sky-300' : 'text-rose-300'
                          }`}
                        />
                      )}
                      <span
                        className={
                          isFirst
                            ? 'text-amber-300'
                            : isSecond
                              ? 'text-sky-200'
                              : 'text-rose-200'
                        }
                      >
                        {slot.rank === 1
                          ? '1st Place · Champion'
                          : slot.rank === 2
                            ? '2nd Place · Silver'
                            : '3rd Place · Bronze'}
                      </span>
                    </div>

                    <h3 className="mt-3 flex items-center justify-center gap-2.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
                      <LiveTeamCrestBadge
                        name={slot.team.name}
                        colorHex={slot.team.colorHex}
                        emblem={slot.team.emblem}
                        size="md"
                      />
                      <span className="truncate">{slot.team.name}</span>
                    </h3>

                    <motion.p
                      key={slot.team.total}
                      initial={{ scale: 1.12 }}
                      animate={{ scale: 1 }}
                      className={`mt-2 font-mono text-5xl font-extrabold tabular-nums ${
                        isFirst
                          ? 'text-[#f8e6a0]'
                          : isSecond
                            ? 'text-sky-200'
                            : 'text-rose-200'
                      }`}
                    >
                      {slot.team.total}
                    </motion.p>
                    <span className="font-mono text-[11px] text-indigo-200/75 uppercase tracking-wider">
                      Total Points
                    </span>

                    <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: pct / 100 }}
                        transition={{
                          duration: 0.75,
                          delay: 0.25,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`h-full w-full origin-left rounded-full ${
                          isFirst
                            ? 'bg-gradient-to-r from-amber-400 via-[#f8e6a0] to-emerald-300'
                            : isSecond
                              ? 'bg-gradient-to-r from-sky-400 to-indigo-300'
                              : 'bg-gradient-to-r from-rose-400 to-amber-300'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Stepped Marble & Metallic Architectural Pedestal Plinth in Grand Finale */}
                  {finaleMode && (
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.55,
                        delay: isFirst ? 0.22 : isSecond ? 0.34 : 0.44,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`origin-bottom flex flex-col items-center justify-center rounded-b-2xl border border-t-0 ${
                        isFirst
                          ? 'h-24 border-amber-300/70 bg-gradient-to-b from-[#d4af37]/30 via-[#3b2908]/85 to-[#0b0e1a]/95 shadow-[0_20px_50px_rgba(212,175,55,0.28)]'
                          : isSecond
                            ? 'h-16 border-sky-300/40 bg-gradient-to-b from-sky-400/20 via-[#10203a]/85 to-[#0b0e1a]/95'
                            : 'h-12 border-rose-300/40 bg-gradient-to-b from-rose-400/20 via-[#2c121f]/85 to-[#0b0e1a]/95'
                      }`}
                    >
                      <span
                        className={`font-display text-2xl font-black tracking-[0.25em] ${
                          isFirst
                            ? 'text-[#f8e6a0]'
                            : isSecond
                              ? 'text-sky-200'
                              : 'text-rose-200'
                        }`}
                      >
                        {romanNumeral}
                      </span>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Full Round-by-Round Standings Table */}
        {rankedTeams.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-indigo-400/25 bg-[#10142e]/70 p-10 text-center text-indigo-200/80 backdrop-blur-md">
            No teams configured yet. Click any round to enter participating teams!
          </div>
        ) : (
          <div
            className={`mt-8 overflow-x-auto rounded-2xl border border-indigo-400/25 bg-[#101328]/80 shadow-2xl backdrop-blur-xl transition-opacity duration-500 ${
              isSpotlightActive ? 'relative z-10 opacity-45 hover:opacity-100' : 'relative z-10'
            }`}
          >
            <table className="w-full min-w-[660px] border-collapse text-left">
              <thead>
                <tr className="border-b border-indigo-300/20 bg-indigo-950/60 font-mono text-xs text-indigo-200 uppercase">
                  <th className="px-4 py-4">Rank</th>
                  <th className="px-4 py-4">Team &amp; Pace</th>
                  {rounds.map((r) => (
                    <th key={r.id} className="px-4 py-4 text-right">
                      {r.name}
                    </th>
                  ))}
                  <th className="px-4 py-4 text-right">Adj.</th>
                  <th className="px-4 py-4 text-right text-amber-300">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-300/10 text-sm">
                {rankedTeams.map((team, idx) => {
                  const barWidthPct = Math.max(
                    6,
                    Math.min(100, Math.round((team.total / leaderScore) * 100))
                  );
                  const rankBadgeStyle =
                    idx === 0
                      ? 'bg-amber-400/20 text-amber-300 border-amber-300/60'
                      : idx === 1
                        ? 'bg-sky-400/20 text-sky-200 border-sky-300/50'
                        : idx === 2
                          ? 'bg-rose-400/20 text-rose-200 border-rose-300/50'
                          : 'bg-indigo-400/10 text-indigo-200 border-indigo-300/20';
                  return (
                    <motion.tr
                      key={team.id}
                      layout
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="transition-colors hover:bg-indigo-400/10"
                    >
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-extrabold ${rankBadgeStyle}`}
                        >
                          #{idx + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <LiveTeamCrestBadge
                            name={team.name}
                            colorHex={team.colorHex}
                            emblem={team.emblem}
                            size="sm"
                          />
                          <div>
                            <p className="font-display text-lg font-bold text-white">
                              {team.name}
                            </p>
                            <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-white/10">
                              <motion.div
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: barWidthPct / 100 }}
                                transition={{
                                  duration: 0.6,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="h-full w-full origin-left rounded-full"
                                style={{
                                  background: team.colorHex
                                    ? `linear-gradient(90deg, ${team.colorHex} 0%, #f8e6a0 100%)`
                                    : idx === 0
                                      ? 'linear-gradient(90deg, #fbbf24 0%, #6ee7b7 100%)'
                                      : idx === 1
                                        ? 'linear-gradient(90deg, #38bdf8 0%, #a5b4fc 100%)'
                                        : 'linear-gradient(90deg, #818cf8 0%, #d8b4fe 100%)',
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      {rounds.map((r) => {
                        const rVal = team.roundScores[r.id] || 0;
                        return (
                          <td
                            key={r.id}
                            className="px-4 py-3.5 text-right font-mono tabular-nums text-indigo-100"
                          >
                            {isHostControls && editScoreMode && onChangeRoundScore ? (
                              <input
                                type="number"
                                value={rVal}
                                onChange={(e) =>
                                  onChangeRoundScore(
                                    team.id,
                                    r.id,
                                    Number(e.target.value) || 0
                                  )
                                }
                                className="w-20 rounded-lg border border-amber-300/50 bg-[#090d20] px-2 py-1 text-right text-xs text-white outline-none focus:border-amber-300"
                              />
                            ) : (
                              <span
                                className={
                                  rVal > 0
                                    ? 'font-semibold text-emerald-300'
                                    : rVal < 0
                                      ? 'font-semibold text-rose-300'
                                      : 'text-indigo-200/55'
                                }
                              >
                                {rVal}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-indigo-200">
                        {isHostControls && editScoreMode && onChangeManualAdjust ? (
                          <input
                            type="number"
                            value={team.manualAdjust}
                            onChange={(e) =>
                              onChangeManualAdjust(
                                team.id,
                                Number(e.target.value) || 0
                              )
                            }
                            className="w-20 rounded-lg border border-amber-300/50 bg-[#090d20] px-2 py-1 text-right text-xs text-white outline-none focus:border-amber-300"
                          />
                        ) : (
                          <span>
                            {team.manualAdjust > 0
                              ? `+${team.manualAdjust}`
                              : team.manualAdjust}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xl font-extrabold text-[#f8e6a0] tabular-nums">
                        {team.total}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function formatClockMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function IntermissionLobbyOverlay({
  quizName,
  quizSubtitle,
  quizEventCrestUrl,
  title,
  subtitle,
  remainingSec,
  totalSec,
  running,
  rankedTeams,
  isHostControls = false,
  musicEnabled = true,
  musicTitle,
  onChangeTitle,
  onChangeSubtitle,
  onToggleRun,
  onAddMinute,
  onSetPresetSec,
  onToggleMusic,
  onResumeShow,
}: {
  quizName: string;
  quizSubtitle?: string;
  quizEventCrestUrl?: string;
  title: string;
  subtitle: string;
  remainingSec: number;
  totalSec: number;
  running: boolean;
  rankedTeams: LiveQuizProjectorTeam[];
  isHostControls?: boolean;
  musicEnabled?: boolean;
  musicTitle?: string;
  onChangeTitle?: (val: string) => void;
  onChangeSubtitle?: (val: string) => void;
  onToggleRun?: () => void;
  onAddMinute?: () => void;
  onSetPresetSec?: (sec: number) => void;
  onToggleMusic?: () => void;
  onResumeShow?: () => void;
}) {
  const safeMax = Math.max(1, totalSec);
  const pct = Math.max(0, Math.min(1, remainingSec / safeMax));
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[10032] flex flex-col items-center justify-center overflow-y-auto px-6 py-8 text-center"
      style={{
        background:
          'radial-gradient(circle at 20% 20%, rgba(212,175,55,0.14) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(56,189,248,0.16) 0%, transparent 45%), linear-gradient(155deg, #070b18 0%, #10162d 52%, #07131e 100%)',
      }}
    >
      {/* Drifting ambient glows */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [0.22, 0.36, 0.22] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/20 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center">
        <div className="flex items-center gap-3">
          {quizEventCrestUrl && (
            <img
              src={quizEventCrestUrl}
              alt="Event Crest"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl border border-[#d4af37]/45 object-cover shadow-lg"
            />
          )}
          <div className="text-left">
            <p className="font-mono text-xs tracking-[0.26em] text-[#d4af37] uppercase">
              {quizName}
            </p>
            {quizSubtitle && (
              <p className="font-mono text-[11px] text-neutral-400">
                {quizSubtitle}
              </p>
            )}
          </div>
        </div>

        <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-1.5 font-mono text-xs font-bold tracking-[0.22em] text-[#f8e6a0] uppercase">
          <Coffee className="h-3.5 w-3.5" />
          <span>Intermission Lobby</span>
        </span>

        <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl [text-wrap:balance]">
          {title}
        </h2>
        <p className="mt-2 max-w-xl text-sm text-neutral-300 sm:text-base">
          {subtitle}
        </p>

        {/* Now Playing Break Music Indicator */}
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-bold text-emerald-200">
          <Music className="h-3.5 w-3.5 text-emerald-300" />
          <span>
            {musicEnabled
              ? `Now Playing: ${musicTitle || 'DQR Lounge Synth'}`
              : 'Lobby Music Muted'}
          </span>
          {musicEnabled && (
            <span className="inline-flex items-end gap-0.5 h-3">
              {[0.5, 1, 0.7].map((h, i) => (
                <motion.span
                  key={i}
                  animate={{ scaleY: [0.35, h, 0.45] }}
                  transition={{
                    duration: 0.7,
                    repeat: Infinity,
                    delay: i * 0.14,
                  }}
                  className="w-0.5 h-full origin-bottom rounded-full bg-emerald-300"
                />
              ))}
            </span>
          )}
        </div>

        {/* Big Broadcast Countdown Clock */}
        <div className="relative my-7 flex h-48 w-48 items-center justify-center rounded-full bg-black/50 shadow-[0_0_65px_rgba(212,175,55,0.2)] backdrop-blur-xl">
          <svg className="h-48 w-48 -rotate-90" viewBox="0 0 192 192">
            <circle
              cx="96"
              cy="96"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="7"
            />
            <circle
              cx="96"
              cy="96"
              r={radius}
              fill="none"
              stroke={remainingSec === 0 ? '#34d399' : '#f8e6a0'}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{
                transition: 'stroke-dashoffset 0.5s linear',
                filter: 'drop-shadow(0 0 12px rgba(248,230,160,0.5))',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-4xl font-extrabold tracking-tight text-[#f8e6a0] tabular-nums sm:text-5xl">
              {formatClockMmSs(remainingSec)}
            </span>
            <span className="mt-1 font-mono text-[10px] tracking-[0.25em] text-neutral-400 uppercase">
              {remainingSec === 0
                ? 'Ready to Resume'
                : running
                  ? 'Show Resumes In'
                  : 'Paused'}
            </span>
          </div>
        </div>

        {/* Live Top-3 Leaderboard Ticker */}
        {rankedTeams.length > 0 && (
          <div className="w-full max-w-3xl">
            <p className="mb-3 font-mono text-[11px] font-bold tracking-[0.24em] text-neutral-400 uppercase">
              Current Top Standings
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {rankedTeams.slice(0, 3).map((team, idx) => (
                <div
                  key={team.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left backdrop-blur-md ${
                    idx === 0
                      ? 'border-amber-300/60 bg-amber-500/15'
                      : idx === 1
                        ? 'border-sky-300/40 bg-sky-500/10'
                        : 'border-rose-300/40 bg-rose-500/10'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <LiveTeamCrestBadge
                      name={team.name}
                      colorHex={team.colorHex}
                      emblem={team.emblem}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-bold text-[#f8e6a0] uppercase">
                        #{idx + 1} Place
                      </p>
                      <p className="truncate font-display text-lg font-extrabold text-white">
                        {team.name}
                      </p>
                    </div>
                  </div>
                  <span className="ml-2 font-mono text-2xl font-extrabold text-[#f8e6a0] tabular-nums">
                    {team.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Host Lobby Controls (Hidden on Projector & Audience View) */}
        {isHostControls && (
          <div className="mt-7 w-full max-w-3xl rounded-2xl border border-white/15 bg-black/60 p-4 backdrop-blur-xl space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={title}
                onChange={(e) => onChangeTitle?.(e.target.value)}
                placeholder="Break Headline (e.g. Short Intermission)"
                className="rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#d4af37]"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => onChangeSubtitle?.(e.target.value)}
                placeholder="Banner Message (e.g. Refreshments & Live Standings)"
                className="rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs text-neutral-200 outline-none focus:border-[#d4af37]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {[180, 300, 600].map((presetSec) => (
                  <button
                    key={presetSec}
                    type="button"
                    onClick={() => onSetPresetSec?.(presetSec)}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] font-bold text-neutral-200 hover:border-[#d4af37] cursor-pointer"
                  >
                    {Math.round(presetSec / 60)}m
                  </button>
                ))}
                {onAddMinute && (
                  <button
                    type="button"
                    onClick={onAddMinute}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 font-mono text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>1m</span>
                  </button>
                )}
                {onToggleRun && (
                  <button
                    type="button"
                    onClick={onToggleRun}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    {running ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pause Clock</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Start Clock</span>
                      </>
                    )}
                  </button>
                )}
                {onToggleMusic && (
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      musicEnabled
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/15 bg-white/5 text-neutral-400'
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>{musicEnabled ? 'Lobby Music On' : 'Music Off'}</span>
                  </button>
                )}
              </div>

              {onResumeShow && (
                <button
                  type="button"
                  onClick={onResumeShow}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-5 py-2 text-xs font-extrabold text-black shadow-lg hover:brightness-105 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-black" />
                  <span>Resume Live Show</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function VisualRoundExampleCard({
  roundType,
  ownMarks = 10,
  passMarks = 5,
  wrongDeduction = 0,
}: {
  roundType?: LiveQuizRoundType;
  ownMarks?: number;
  passMarks?: number;
  wrongDeduction?: number;
}) {
  if (!roundType) return null;

  if (roundType === 'do-or-die') {
    return (
      <div className="mt-5 rounded-2xl border border-amber-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
          Visual Example · Do or Die Mechanics
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {['A', 'B ✓', 'C', 'D'].map((lbl, i) => (
            <div
              key={lbl}
              className={`rounded-xl border px-3 py-2 text-center font-mono font-bold ${
                i === 1
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-neutral-300'
              }`}
            >
              Option {lbl}
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] text-neutral-300">
          Direct team must lock an option (non-passable). Lifelines{' '}
          <span className="font-bold text-[#f8e6a0]">50:50</span> &amp;{' '}
          <span className="font-bold text-sky-300">+15s Extra Time</span> available once per game.
        </p>
      </div>
    );
  }

  if (roundType === 'gambling') {
    return (
      <div className="mt-5 rounded-2xl border border-amber-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
          Visual Example · Gambling Risk Vaults
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
          {[
            { name: 'Silver Vault', desc: 'Safe Risk', tone: 'border-slate-300/40 bg-slate-500/15 text-slate-200' },
            { name: 'Gold Vault', desc: 'High Stakes', tone: 'border-amber-300/50 bg-amber-500/15 text-amber-200' },
            { name: 'Diamond Vault', desc: 'All-In Multiplier', tone: 'border-sky-300/55 bg-sky-500/15 text-sky-200' },
          ].map((v) => (
            <div key={v.name} className={`rounded-xl border px-3 py-2 text-center ${v.tone}`}>
              <p className="font-display text-xs font-extrabold">{v.name}</p>
              <p className="font-mono text-[10px] opacity-80">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (roundType === 'hint-buzzer') {
    return (
      <div className="mt-5 rounded-2xl border border-amber-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
          Visual Example · Clue Point Decay Ladder
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-200">
            Clue #1 → 25 pts
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
          <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 font-bold text-amber-200">
            Clue #2 → 20 pts
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
          <span className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 font-bold text-sky-200">
            Clue #3 → 15 pts
          </span>
        </div>
      </div>
    );
  }

  if (roundType === 'buzzer') {
    return (
      <div className="mt-5 rounded-2xl border border-rose-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-rose-300 uppercase">
          Visual Example · Buzzer Speed &amp; Re-Buzz
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 font-bold text-rose-200">
            1. Slam Phone Buzzer
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
          <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 font-bold text-amber-200">
            2. Reaction Time Logged (ms)
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
          <span className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 font-bold text-sky-200">
            3. Wrong = Lockout &amp; Re-Open
          </span>
        </div>
      </div>
    );
  }

  if (roundType === 'rapid-fire') {
    return (
      <div className="mt-5 rounded-2xl border border-amber-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
          Visual Example · Rapid Fire 60s Loop
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-200">
            Right: +{ownMarks} pts
          </span>
          <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 font-bold text-amber-200">
            Skip: Returns at End of Queue
          </span>
          <span className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 font-bold text-rose-200">
            Wrong: {wrongDeduction > 0 ? `-${wrongDeduction}` : '0'} pts
          </span>
        </div>
      </div>
    );
  }

  if (roundType === 'group-question') {
    return (
      <div className="mt-5 rounded-2xl border border-emerald-400/30 bg-black/55 p-4">
        <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-emerald-300 uppercase">
          Visual Example · Simultaneous Group Prompt
        </p>
        <p className="mt-2 text-xs text-neutral-300">
          All teams compete on the same media/matching prompt simultaneously before submitting answers for <span className="font-bold text-emerald-200">+{ownMarks} pts</span>.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl border border-[#d4af37]/30 bg-black/55 p-4">
      <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#f8e6a0] uppercase">
        Visual Example · Passing Cascade Flow
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-xs">
        <span className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-200">
          Direct Team · 30s (+{ownMarks} pts)
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
        <span className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 font-bold text-amber-200">
          Pass 1 · 20s (+{passMarks} pts)
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
        <span className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 font-bold text-sky-200">
          Pass 2 · 15s (+{passMarks} pts)
        </span>
      </div>
    </div>
  );
}

export function LiveQuizRulesCard({
  roundName,
  roundType,
  roundTypeLabel,
  rulesText,
  ownMarks,
  passMarks,
  wrongDeduction,
  onClose,
  accentHex = '#d4af37',
}: {
  roundName: string;
  roundType?: LiveQuizRoundType;
  roundTypeLabel: string;
  rulesText?: string;
  ownMarks?: number;
  passMarks?: number;
  wrongDeduction?: number;
  onClose?: () => void;
  accentHex?: string;
}) {
  const defaultText =
    rulesText?.trim() ||
    'Follow standard DQR stage scoring and timer rules displayed by the host.';
  const points = defaultText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 14 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full max-w-2xl rounded-3xl border border-[#d4af37]/60 bg-[#0e1019]/95 p-6 sm:p-8 text-[#f5f2eb] shadow-[0_0_50px_rgba(212,175,55,0.28)] backdrop-blur-xl"
      style={{
        boxShadow: `0 0 50px ${accentHex}33, inset 0 0 25px ${accentHex}15`,
      }}
    >
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -inset-0.5 -z-10 rounded-[26px] bg-gradient-to-r from-[#d4af37] via-[#f8e6a0] to-[#d4af37] opacity-60 blur-sm"
      />

      <div className="flex items-start justify-between gap-4 border-b border-white/12 pb-4">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-[#f8e6a0] uppercase">
            {roundTypeLabel} · Official Guidelines
          </p>
          <h3 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white [text-wrap:balance]">
            {roundName} — Rules &amp; Scoring
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="rounded-xl border border-white/15 bg-white/5 p-2 text-neutral-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-5 space-y-3">
        <p className="font-mono text-[11px] tracking-widest text-[#d4af37] uppercase">
          Point-Wise Execution Protocol
        </p>
        <div className="space-y-2.5 max-h-[38vh] overflow-y-auto pr-1">
          {points.map((pt, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.25 }}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/50 p-3.5 text-sm leading-relaxed text-neutral-100 shadow-inner"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#d4af37]/45 bg-[#d4af37]/15 font-mono text-xs font-extrabold text-[#f8e6a0]">
                {idx + 1}
              </span>
              <span className="flex-1">{pt}</span>
            </motion.div>
          ))}
        </div>
      </div>

      <VisualRoundExampleCard
        roundType={roundType}
        ownMarks={ownMarks}
        passMarks={passMarks}
        wrongDeduction={wrongDeduction}
      />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {typeof ownMarks === 'number' && ownMarks > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-200 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Right: +{ownMarks} pts</span>
            </span>
          )}
          {typeof passMarks === 'number' && passMarks > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-bold text-amber-200 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>Pass: +{passMarks} pts</span>
            </span>
          )}
          {typeof wrongDeduction === 'number' && wrongDeduction > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 font-bold text-rose-200 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              <span>Wrong: -{Math.abs(wrongDeduction)} pts</span>
            </span>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-5 py-2.5 text-xs font-extrabold text-black shadow-lg hover:brightness-105 cursor-pointer"
          >
            Got It, Proceed
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function ScoreDeltaPopupBar({
  deltas,
}: {
  deltas?: LiveQuizProjectorScoreDelta[];
}) {
  const [now, setNow] = useState(() => Date.now());
  const visible = (deltas || []).filter((d) => now - d.at < 4000).slice(-3);

  useEffect(() => {
    const currentNow = Date.now();
    const active = (deltas || []).filter((d) => currentNow - d.at < 4000);
    if (active.length === 0) return;
    const earliestExpiry = Math.min(...active.map((d) => d.at + 4000));
    const waitMs = Math.max(50, earliestExpiry - currentNow + 20);
    const id = window.setTimeout(() => setNow(Date.now()), waitMs);
    return () => window.clearTimeout(id);
  }, [deltas, now]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[46] flex flex-col items-center gap-1.5 px-4"
    >
      <AnimatePresence>
        {visible.map((d) => {
          const isPositive = d.delta >= 0;
          return (
            <motion.div
              key={d.id}
              initial={{ opacity: 0, y: 18, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs font-extrabold shadow-2xl backdrop-blur-md tabular-nums ${
                isPositive
                  ? 'border-emerald-300/70 bg-emerald-950/90 text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.4)]'
                  : 'border-rose-400/70 bg-rose-950/90 text-rose-200 shadow-[0_0_25px_rgba(244,63,94,0.4)]'
              }`}
            >
              <span>{d.teamName}</span>
              <span
                className={isPositive ? 'text-emerald-300' : 'text-rose-300'}
              >
                {isPositive ? `+${d.delta}` : d.delta} pts
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function LiveQuizBroadcastHud({
  roundName,
  quizName,
  viewMode,
  rankedTeams,
  timerRunning,
  isTieBreaker = false,
  accentHex = '#d4af37',
}: {
  roundName?: string | null;
  quizName: string;
  viewMode: string;
  rankedTeams: LiveQuizProjectorTeam[];
  timerRunning: boolean;
  isTieBreaker?: boolean;
  accentHex?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  const podiumSlots = [
    rankedTeams[1] ? { team: rankedTeams[1], rank: 2 } : null,
    rankedTeams[0] ? { team: rankedTeams[0], rank: 1 } : null,
    rankedTeams[2] ? { team: rankedTeams[2], rank: 3 } : null,
  ].filter(Boolean) as { team: LiveQuizProjectorTeam; rank: 1 | 2 | 3 }[];

  return (
    <>
      {/* Ambient Stage Spotlight Border during live timer / tie-breaker */}
      <AnimatePresence>
        {(timerRunning || isTieBreaker) && (
          <motion.div
            key="hud-spotlight-border"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.72, 0.35] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none fixed inset-2 z-[12] rounded-3xl"
            style={{
              boxShadow: `inset 0 0 28px ${
                isTieBreaker ? '#f43f5e44' : `${accentHex}33`
              }, 0 0 20px ${isTieBreaker ? '#f43f5e22' : `${accentHex}22`}`,
              border: `1px solid ${isTieBreaker ? 'rgba(244,63,94,0.38)' : `${accentHex}38`}`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Feature #5: Picture-in-Picture Mini Podium Ticker pinned Bottom-Left (never centered) */}
      {rankedTeams.length > 0 && viewMode !== 'intermission' && viewMode !== 'leaderboard' && (
        <motion.div
          initial={{ opacity: 0, x: -16, y: 12 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto fixed bottom-4 left-4 z-[24] hidden sm:block"
        >
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand Mini Podium Leaderboard"
              className="flex items-center gap-2 rounded-2xl border border-[#d4af37]/35 bg-[#090b12]/88 px-3.5 py-2 font-mono text-[11px] font-bold text-[#f8e6a0] shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-xl hover:border-[#d4af37]/70 cursor-pointer"
            >
              <LiveTeamCrestBadge
                name={rankedTeams[0].name}
                colorHex={rankedTeams[0].colorHex}
                emblem={rankedTeams[0].emblem}
                size="xs"
              />
              <span>Podium · #1 {rankedTeams[0].name} ({rankedTeams[0].total})</span>
            </button>
          ) : (
            <div className="w-[290px] rounded-2xl border border-[#d4af37]/30 bg-[#090b12]/86 px-3.5 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.78)] backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 shrink-0 text-[#f8e6a0]" />
                  <span className="truncate font-mono text-[10px] font-extrabold tracking-[0.16em] text-[#f8e6a0] uppercase">
                    Top Podium
                  </span>
                  <span className="truncate font-mono text-[10px] text-neutral-400">
                    · {roundName || quizName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  title="Minimize Podium"
                  aria-label="Minimize Podium"
                  className="rounded-md p-0.5 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-3 items-end gap-1.5 text-center">
                {podiumSlots.map((slot) => {
                  const isFirst = slot.rank === 1;
                  const isSecond = slot.rank === 2;
                  return (
                    <motion.div
                      key={slot.team.id}
                      layout
                      className="flex flex-col items-center"
                    >
                      <LiveTeamCrestBadge
                        name={slot.team.name}
                        colorHex={slot.team.colorHex}
                        emblem={slot.team.emblem}
                        size="xs"
                      />
                      <span
                        className={`mt-1 font-mono text-[9px] font-extrabold uppercase ${
                          isFirst
                            ? 'text-amber-300'
                            : isSecond
                              ? 'text-sky-300'
                              : 'text-rose-300'
                        }`}
                      >
                        {isFirst ? '1st' : isSecond ? '2nd' : '3rd'}
                      </span>
                      <span className="mt-0.5 w-full truncate font-display text-[11px] font-bold text-white">
                        {slot.team.name}
                      </span>
                      <div
                        className={`mt-1 flex w-full items-center justify-center rounded-t-lg border border-b-0 font-mono text-xs font-extrabold tabular-nums ${
                          isFirst
                            ? 'h-8 border-amber-300/60 bg-gradient-to-b from-amber-400/30 to-amber-900/25 text-[#f8e6a0]'
                            : isSecond
                              ? 'h-6 border-sky-300/40 bg-gradient-to-b from-sky-400/22 to-sky-900/20 text-sky-200'
                              : 'h-5 border-rose-300/40 bg-gradient-to-b from-rose-400/22 to-rose-900/20 text-rose-200'
                        }`}
                        style={
                          slot.team.colorHex
                            ? { borderTopColor: slot.team.colorHex, borderTopWidth: '2px' }
                            : undefined
                        }
                      >
                        {slot.team.total}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </>
  );
}
