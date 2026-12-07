import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  Castle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { DqrUser, Territory } from '../types';
import {
  computeTerritoryDefenseStats,
  DethroneAlert,
  getFastestTerritoryRecord,
} from '../utils/territoryHelpers';
import { VictoryBurst } from './VictoryBurst';
import { TerritoryConstellationMap } from './TerritoryConstellationMap';
import { useClubTheme } from '../utils/clubTheme';

interface TerritoriesPageProps {
  currentUser: DqrUser;
  users: DqrUser[];
  territories: Territory[];
  dethroneAlerts?: DethroneAlert[];
  onDismissDethroneAlert?: (eventId: string) => void;
  onTimedSessionChange?: (active: boolean) => void;
  onSubmitAttempt: (
    territoryId: string,
    userId: string,
    score: number,
    completionSeconds?: number
  ) => {
    tookOver: boolean;
    message: string;
    submittedAtLabel?: string;
    completionSeconds?: number;
  };
}

type TerritorySiegeTone = 'gold' | 'ember' | 'frost';

interface TerritorySiegeBadge {
  label: string;
  tone: TerritorySiegeTone;
  ribbonClass: string;
  cardBorderClass: string;
  glowHex: string;
  pulse: boolean;
}

function getTerritorySiegeStatus(
  ter: Territory,
  defendedCount: number,
  isRecentlyDethroned = false
): TerritorySiegeBadge {
  const controlled = Boolean(ter.currentHolderName);
  if (!controlled) {
    return {
      label: 'OPEN FRONTIER',
      tone: 'frost',
      ribbonClass:
        'border-sky-400/45 bg-sky-500/12 text-sky-200',
      cardBorderClass:
        'border-sky-400/30 bg-gradient-to-b from-[#0d1624] to-[#080b12] shadow-[0_16px_40px_rgba(56,189,248,0.1)] hover:border-sky-300/70 hover:shadow-[0_22px_55px_rgba(56,189,248,0.2)]',
      glowHex: '#38bdf8',
      pulse: true,
    };
  }
  if (
    isRecentlyDethroned ||
    (defendedCount === 0 && (ter.history.length > 1 || ter.attemptedUserIds.length >= 2))
  ) {
    return {
      label:
        isRecentlyDethroned || (defendedCount === 0 && ter.history.length > 1)
          ? 'RECENTLY DETHRONED'
          : 'UNDER SIEGE',
      tone: 'ember',
      ribbonClass:
        'border-[#E63946]/65 bg-[#E63946]/18 text-[#FCA5A5]',
      cardBorderClass:
        'border-[#E63946]/65 bg-gradient-to-b from-[#231018] via-[#131726] to-[#0a0c14] shadow-[0_18px_50px_rgba(230,57,70,0.22)] hover:border-[#FCA5A5] hover:shadow-[0_24px_60px_rgba(230,57,70,0.32)]',
      glowHex: '#E63946',
      pulse: true,
    };
  }
  if (defendedCount >= 1) {
    return {
      label: defendedCount >= 3 ? 'UNDEFEATED CITADEL' : 'FRESHLY DEFENDED',
      tone: 'gold',
      ribbonClass:
        'border-[#d4af37]/65 bg-[#d4af37]/18 text-[#fde68a]',
      cardBorderClass:
        'border-[#d4af37]/60 bg-gradient-to-b from-[#1e180b] via-[#131726] to-[#0a0c14] shadow-[0_18px_48px_rgba(212,175,55,0.2)] hover:border-[#fde68a] hover:shadow-[0_24px_60px_rgba(212,175,55,0.3)]',
      glowHex: '#d4af37',
      pulse: true,
    };
  }
  return {
    label: 'IDLE GARRISON',
    tone: 'frost',
    ribbonClass:
      'border-cyan-400/45 bg-cyan-500/12 text-cyan-200',
    cardBorderClass:
      'border-cyan-400/35 bg-gradient-to-b from-[#101826] to-[#090c14] shadow-[0_18px_45px_rgba(34,211,238,0.12)] hover:border-cyan-300/75 hover:shadow-[0_24px_60px_rgba(34,211,238,0.22)]',
    glowHex: '#22d3ee',
    pulse: true,
  };
}

function TerritoryIcon({
  territory,
  siegeTone = 'frost',
  size = 'md',
}: {
  territory: Territory;
  siegeTone?: TerritorySiegeTone;
  size?: 'md' | 'lg';
}) {
  const boxClass = size === 'lg' ? 'h-16 w-16' : 'h-14 w-14';
  const innerClass = size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const strokeHex =
    siegeTone === 'gold'
      ? '#f5dc82'
      : siegeTone === 'ember'
        ? '#fb7185'
        : '#7dd3fc';
  const bgStyle =
    siegeTone === 'gold'
      ? 'border-[#d4af37]/60 bg-[#1c1507] text-[#fde68a]'
      : siegeTone === 'ember'
        ? 'border-[#E63946]/65 bg-[#220d15] text-[#FCA5A5]'
        : 'border-sky-400/50 bg-[#0d1726] text-sky-200';

  const Icon =
    territory.iconType === 'observatory'
      ? Sparkles
      : territory.iconType === 'sanctum'
        ? Crown
        : territory.iconType === 'spire'
          ? Flame
          : territory.iconType === 'vault'
            ? Shield
            : Castle;

  return (
    <div className={`relative flex shrink-0 items-center justify-center ${boxClass}`}>
      {/* Animated Perimeter Crest Sigil */}
      <motion.svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{
          duration: siegeTone === 'ember' ? 14 : siegeTone === 'gold' ? 20 : 28,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle
          cx="32"
          cy="32"
          r="29"
          fill="none"
          stroke={strokeHex}
          strokeOpacity="0.48"
          strokeWidth="1.25"
          strokeDasharray={
            siegeTone === 'ember'
              ? '5 4 2 4'
              : siegeTone === 'gold'
                ? '10 4'
                : '4 6'
          }
        />
        <polygon
          points="32,1 34.5,5 29.5,5"
          fill={strokeHex}
          fillOpacity="0.85"
        />
        <polygon
          points="32,63 34.5,59 29.5,59"
          fill={strokeHex}
          fillOpacity="0.85"
        />
      </motion.svg>

      {/* Live Siege Pulse Halo */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.07, 0.95], opacity: [0.22, 0.52, 0.22] }}
        transition={{
          duration: siegeTone === 'ember' ? 2.1 : 3.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ backgroundColor: strokeHex }}
        className="pointer-events-none absolute inset-1.5 rounded-full blur-md"
      />

      {territory.customIconUrl ? (
        <img
          src={territory.customIconUrl}
          alt={territory.name}
          referrerPolicy="no-referrer"
          style={{ borderColor: strokeHex }}
          className={`relative z-10 ${innerClass} rounded-xl border-2 object-cover shadow-md`}
        />
      ) : (
        <div
          className={`relative z-10 flex items-center justify-center rounded-2xl border shadow-md ${bgStyle} ${innerClass}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function TerritoriesPage({
  currentUser,
  users,
  territories,
  dethroneAlerts = [],
  onDismissDethroneAlert,
  onTimedSessionChange,
  onSubmitAttempt,
}: TerritoriesPageProps) {
  const { theme } = useClubTheme();
  const [subTab, setSubTab] = useState<'constellation' | 'arena' | 'leaderboard'>(
    'constellation'
  );
  const [inspectTerritory, setInspectTerritory] = useState<Territory | null>(
    null
  );

  // Active Quiz Session state
  const [activeQuizTerritory, setActiveQuizTerritory] =
    useState<Territory | null>(null);
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const answersRef = useRef<Record<number, number>>({});
  answersRef.current = answers;
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [resultBanner, setResultBanner] = useState<{
    territoryName: string;
    score: number;
    total: number;
    tookOver: boolean;
    message: string;
    submittedAtLabel?: string;
    completionSeconds?: number;
  } | null>(null);
  const [practiceReview, setPracticeReview] = useState<{
    territory: Territory;
    answers: Record<number, number>;
    score: number;
    total: number;
    completionSeconds: number;
  } | null>(null);
  const [captureBurstKey, setCaptureBurstKey] = useState(0);

  const finishAndSubmitQuiz = (
    ter: Territory,
    currentAnswers: Record<number, number>,
    practice = isPracticeMode
  ) => {
    const total = ter.questions.length;
    let score = 0;
    ter.questions.forEach((q, idx) => {
      if (currentAnswers[idx] === q.correctIndex) score += 1;
    });

    const totalDurationSec = Math.max(60, ter.durationMinutes * 60);
    const completionSeconds = Math.max(1, totalDurationSec - secondsLeft);

    if (practice) {
      setActiveQuizTerritory(null);
      setIsPracticeMode(false);
      setInspectTerritory(null);
      setPracticeReview({
        territory: ter,
        answers: { ...currentAnswers },
        score,
        total,
        completionSeconds,
      });
      return;
    }

    const outcome = onSubmitAttempt(
      ter.id,
      currentUser.id,
      score,
      completionSeconds
    );
    setActiveQuizTerritory(null);
    setIsPracticeMode(false);
    setInspectTerritory(null);
    if (outcome.tookOver) {
      setCaptureBurstKey((k) => k + 1);
    }
    setResultBanner({
      territoryName: ter.name,
      score,
      total,
      tookOver: outcome.tookOver,
      message: outcome.message,
      submittedAtLabel: outcome.submittedAtLabel,
      completionSeconds: outcome.completionSeconds ?? completionSeconds,
    });
  };

  // Countdown tick while inside quiz
  useEffect(() => {
    if (!activeQuizTerritory) return;
    if (secondsLeft <= 0) {
      finishAndSubmitQuiz(activeQuizTerritory, answersRef.current, isPracticeMode);
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [activeQuizTerritory, secondsLeft, isPracticeMode]);

  // Escape closes inspect or practice review modals (never active timed quiz)
  useEffect(() => {
    if (!practiceReview && !inspectTerritory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (practiceReview) {
        setPracticeReview(null);
      } else if (inspectTerritory) {
        setInspectTerritory(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [practiceReview, inspectTerritory]);

  useEffect(() => {
    onTimedSessionChange?.(Boolean(activeQuizTerritory && !isPracticeMode));
    return () => {
      onTimedSessionChange?.(false);
    };
  }, [activeQuizTerritory, isPracticeMode, onTimedSessionChange]);

  const startQuiz = (ter: Territory, practice = false) => {
    if (!ter.questions || ter.questions.length === 0) return;
    setInspectTerritory(null);
    setResultBanner(null);
    setPracticeReview(null);
    setIsPracticeMode(practice);
    setQuestionIndex(0);
    setAnswers({});
    answersRef.current = {};
    setSecondsLeft(Math.max(60, ter.durationMinutes * 60));
    setActiveQuizTerritory(ter);
  };

  // Power Leaderboard: 100 Power per held territory
  const powerLeaderboard = useMemo(() => {
    const counts = new Map<
      string,
      { userId: string; name: string; held: string[]; power: number }
    >();

    for (const u of users) {
      counts.set(u.id, {
        userId: u.id,
        name: u.fullName,
        held: [],
        power: 0,
      });
    }

    for (const ter of territories) {
      if (ter.currentHolderUserId) {
        const entry = counts.get(ter.currentHolderUserId);
        if (entry) {
          entry.held.push(ter.name);
          entry.power += 100;
        } else {
          counts.set(ter.currentHolderUserId, {
            userId: ter.currentHolderUserId,
            name: ter.currentHolderName || 'Unknown',
            held: [ter.name],
            power: 100,
          });
        }
      }
    }

    return Array.from(counts.values()).sort((a, b) => b.power - a.power);
  }, [users, territories]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pageShellClass = theme.pageShellClass;

  const headerBannerClass = `${theme.pageBannerClass} ${
    theme.id === 'chesscom' ? 'dqr-chess-board-subtle' : ''
  }`;

  return (
    <div className={pageShellClass}>
      {/* Header */}
      <div className={headerBannerClass}>
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className={`font-mono text-xs tracking-[0.22em] uppercase ${theme.accentTextClass}`}>
                King of the Hill · 100 Power Per Territory
              </p>
              <h1 className={`mt-2 font-display text-3xl font-bold sm:text-5xl ${theme.headingClass}`}>
                The Territories
              </h1>
              <p className={`mt-2 max-w-2xl text-sm ${theme.bodyTextClass}`}>
                Challenge 10-question gauntlets to seize control. Only a
                strictly higher score dethrones the reigning holder.
              </p>
            </div>

            <div className={`inline-flex flex-wrap gap-1 ${theme.tabStripClass}`}>
              {(
                [
                  { id: 'constellation', label: 'Constellation Map' },
                  { id: 'arena', label: `Citadel Grid (${territories.length})` },
                  { id: 'leaderboard', label: 'Power Leaderboard' },
                ] as const
              ).map((tab) => {
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubTab(tab.id)}
                    className={`relative rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm whitespace-nowrap ${
                      active ? theme.tabActiveTextClass : theme.tabInactiveTextClass
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="territories-subtab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-xl ${theme.tabPillActiveClass}`}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        {/* Quiz Outcome Banner */}
        <AnimatePresence>
          {resultBanner && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`relative mb-8 flex flex-col justify-between gap-4 overflow-visible rounded-2xl border p-5 sm:flex-row sm:items-center ${
                resultBanner.tookOver
                  ? 'border-[#d4af37] bg-gradient-to-r from-[#241b08] to-[#111827] shadow-[0_14px_40px_rgba(212,175,55,0.2)]'
                  : 'border-white/20 bg-[#111827]'
              }`}
            >
              {resultBanner.tookOver && (
                <VictoryBurst triggerKey={captureBurstKey} tone="ember" />
              )}
              <div className="relative z-10">
                <p className="font-mono text-xs font-bold text-[#f5dc82] uppercase">
                  {resultBanner.tookOver
                    ? 'Territory Captured!'
                    : 'Attempt Recorded'}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  {resultBanner.territoryName} — Scored {resultBanner.score}/
                  {resultBanner.total}
                </h3>
                <p className="mt-1 text-xs text-neutral-300">
                  {resultBanner.message}
                </p>
                {(resultBanner.submittedAtLabel ||
                  resultBanner.completionSeconds !== undefined) && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#f5dc82]">
                    {resultBanner.submittedAtLabel
                      ? `Submitted: ${resultBanner.submittedAtLabel}`
                      : ''}
                    {resultBanner.submittedAtLabel &&
                    resultBanner.completionSeconds !== undefined
                      ? ' · '
                      : ''}
                    {resultBanner.completionSeconds !== undefined
                      ? `Time Taken: ${formatTime(resultBanner.completionSeconds)}`
                      : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setResultBanner(null)}
                className="relative z-10 self-start rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 hover:bg-white/10 cursor-pointer"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dethrone Alerts */}
        <AnimatePresence>
          {dethroneAlerts.length > 0 && (
            <div className="mb-7 space-y-3">
              {dethroneAlerts.map((alert) => {
                const matchedTer = territories.find(
                  (t) => t.id === alert.territoryId
                );
                return (
                  <motion.div
                    key={alert.eventId}
                    initial={{ opacity: 0, y: -10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-500/45 bg-gradient-to-r from-[#2c0b16] via-[#1c0f19] to-[#111524] p-4 shadow-[0_12px_36px_rgba(244,63,94,0.16)] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/15 text-rose-300">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] font-bold tracking-wider text-rose-300 uppercase">
                          Territory Dethroned · {alert.territoryCode}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-white">
                          <span className="text-[#fde68a]">
                            {alert.dethronedBy}
                          </span>{' '}
                          captured {alert.territoryName} with{' '}
                          <span className="font-mono text-rose-200">
                            {alert.newScore}/{alert.totalQuestions}
                          </span>{' '}
                          ({alert.dateLabel}).
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {matchedTer && (
                        <button
                          type="button"
                          onClick={() => setInspectTerritory(matchedTer)}
                          className="rounded-xl bg-gradient-to-r from-[#c79a26] to-[#f0cb65] px-3.5 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                        >
                          Inspect
                        </button>
                      )}
                      {onDismissDethroneAlert && (
                        <button
                          type="button"
                          onClick={() => onDismissDethroneAlert(alert.eventId)}
                          className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/75 hover:bg-white/10 cursor-pointer"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>

        {/* ================= CONSTELLATION MAP VIEW ================= */}
        {subTab === 'constellation' && (
          <TerritoryConstellationMap
            territories={territories}
            currentUser={currentUser}
            dethroneAlerts={dethroneAlerts}
            onInspectTerritory={(t) => setInspectTerritory(t)}
            onStartQuiz={(t, practice) => startQuiz(t, Boolean(practice))}
          />
        )}

        {/* ================= TERRITORIES GRID ================= */}
        {subTab === 'arena' && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {territories.map((ter, idx) => {
              const controlled = Boolean(ter.currentHolderName);
              const attempted = ter.attemptedUserIds.includes(currentUser.id);
              const isHolder = ter.currentHolderUserId === currentUser.id;
              const fastest = getFastestTerritoryRecord(ter);
              const defense = computeTerritoryDefenseStats(ter);
              const hasActiveDethrone = dethroneAlerts.some(
                (a) => a.territoryId === ter.id
              );
              const siege = getTerritorySiegeStatus(
                ter,
                defense.defendedCount,
                hasActiveDethrone
              );
              const SiegeBadgeIcon =
                siege.tone === 'gold'
                  ? Shield
                  : siege.tone === 'ember'
                    ? Flame
                    : Compass;

              return (
                <motion.div
                  key={ter.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.05, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -6, scale: 1.01 }}
                  onClick={() => setInspectTerritory(ter)}
                  className={`sheen-hover group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border p-6 transition-all ${siege.cardBorderClass}`}
                >
                  {/* Animated Top Perimeter Siege Glow Bar */}
                  <motion.span
                    aria-hidden="true"
                    animate={{ opacity: [0.35, 0.85, 0.35] }}
                    transition={{
                      duration: siege.tone === 'ember' ? 2 : 3.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{
                      background: `linear-gradient(90deg, transparent, ${siege.glowHex}, transparent)`,
                    }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${siege.ribbonClass}`}
                          >
                            <SiegeBadgeIcon className="h-3 w-3 shrink-0" />
                            <span>{siege.label}</span>
                          </span>
                        </div>
                        <p className="font-mono text-xs text-neutral-400">
                          {ter.code} · {controlled ? 'CONTROLLED' : 'UNCLAIMED'}
                        </p>
                      </div>
                      <TerritoryIcon
                        territory={ter}
                        siegeTone={siege.tone}
                      />
                    </div>

                    <h2 className="mt-4 font-display text-2xl font-bold text-white group-hover:text-[#f8e6a0]">
                      {ter.name}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-400">
                      {ter.description}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/35 p-3.5 text-xs">
                      <div>
                        <span className="text-[11px] text-neutral-400">
                          Current Holder
                        </span>
                        <p className="mt-0.5 truncate font-semibold text-white">
                          {ter.currentHolderName || 'Unclaimed'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[11px] text-neutral-400">
                          Highest Score
                        </span>
                        <p className="mt-0.5 font-mono font-bold text-[#fde68a]">
                          {ter.highestScore}/{ter.questions.length}
                        </p>
                      </div>
                      <div className="col-span-2 border-t border-white/10 pt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-neutral-400">
                          Won: {ter.wonOn || '—'}
                        </span>
                        <span className="font-mono text-neutral-300">
                          {ter.history[0]?.completionSeconds !== undefined
                            ? `In ${formatTime(ter.history[0].completionSeconds)}`
                            : `${ter.durationMinutes} min`}
                        </span>
                      </div>
                      {controlled && (defense.defendedCount > 0 || defense.reignDays) && (
                        <div className="col-span-2 border-t border-white/10 pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/12 px-2 py-0.5 font-mono font-bold text-emerald-200">
                            <Shield className="h-3 w-3" />
                            Defended ×{defense.defendedCount}
                          </span>
                          {defense.reignDays && (
                            <span className="font-mono text-neutral-300">
                              Reign: Day {defense.reignDays}
                            </span>
                          )}
                        </div>
                      )}
                      {fastest && (
                        <div className="col-span-2 border-t border-white/10 pt-2 flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                            <Zap className="h-3 w-3" />
                            Speed Record: {formatTime(fastest.completionSeconds)}
                          </span>
                          <span className="truncate text-neutral-300">
                            {fastest.holderName}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    {isHolder ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 py-2.5 text-xs font-bold text-[#fde68a]">
                        <Shield className="h-4 w-4" />
                        <span>You Hold This Territory</span>
                      </div>
                    ) : attempted ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-neutral-400">
                        <Lock className="h-3.5 w-3.5" />
                        <span>Attempt Used (Cooldown Active)</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c79a26] to-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] group-hover:from-[#d4af37] group-hover:to-[#fde047]">
                        <Swords className="h-4 w-4" />
                        <span>Challenge Territory</span>
                      </div>
                    )}

                    {(isHolder || attempted) && ter.questions.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startQuiz(ter, true);
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 py-2 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/25 cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Practice & Review (Unranked)</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* ================= POWER LEADERBOARD ================= */}
        {subTab === 'leaderboard' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-3xl border p-6 sm:p-8 ${theme.cardClass}`}
          >
            <div className={`flex items-center justify-between border-b pb-5 ${theme.sectionDividerClass}`}>
              <div>
                <p className={`font-mono text-xs uppercase ${theme.accentTextClass}`}>
                  Territorial Domination Rankings
                </p>
                <h2 className={`mt-1 font-display text-2xl font-bold ${theme.headingClass}`}>
                  Power Leaderboard (100 Power / Territory)
                </h2>
              </div>
              <Trophy className={`h-7 w-7 ${theme.accentTextClass}`} />
            </div>

            <div className="mt-6 space-y-3">
              {powerLeaderboard.map((entry, idx) => (
                <div
                  key={entry.userId}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${theme.cardAltClass}`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className={`font-mono text-sm font-bold ${theme.accentTextClass}`}>
                      #{idx + 1}
                    </span>
                    <div>
                      <p className={`font-display text-base font-bold ${theme.headingClass}`}>
                        {entry.name}
                      </p>
                      <p className={`text-xs ${theme.mutedTextClass}`}>
                        {entry.held.length > 0
                          ? `Controls: ${entry.held.join(', ')}`
                          : 'No territories controlled'}
                      </p>
                    </div>
                  </div>
                  <div className={`font-mono text-lg font-bold tabular-nums ${theme.accentTextClass}`}>
                    {entry.power} Power
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* ================= TERRITORY DETAIL & HISTORY MODAL ================= */}
      <AnimatePresence>
        {inspectTerritory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectTerritory(null)}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#d4af37]/45 bg-[#0e121e] p-4 text-white shadow-2xl sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                {(() => {
                  const modalDef = computeTerritoryDefenseStats(inspectTerritory);
                  const modalDethrone = dethroneAlerts.some(
                    (a) => a.territoryId === inspectTerritory.id
                  );
                  const modalSiege = getTerritorySiegeStatus(
                    inspectTerritory,
                    modalDef.defendedCount,
                    modalDethrone
                  );
                  const ModalSiegeIcon =
                    modalSiege.tone === 'gold'
                      ? Shield
                      : modalSiege.tone === 'ember'
                        ? Flame
                        : Compass;
                  return (
                    <div className="flex items-center gap-4">
                      <TerritoryIcon
                        territory={inspectTerritory}
                        siegeTone={modalSiege.tone}
                        size="lg"
                      />
                      <div>
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${modalSiege.ribbonClass}`}
                          >
                            <ModalSiegeIcon className="h-3 w-3 shrink-0" />
                            <span>{modalSiege.label}</span>
                          </span>
                          <span className="font-mono text-xs text-[#f5dc82]">
                            {inspectTerritory.code}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-2xl font-bold">
                          {inspectTerritory.name}
                        </h3>
                      </div>
                    </div>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setInspectTerritory(null)}
                  className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-4 text-sm text-neutral-300">
                {inspectTerritory.description}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-center sm:grid-cols-4">
                <div>
                  <p className="text-[11px] text-neutral-400">Current Holder</p>
                  <p className="mt-1 font-semibold text-white">
                    {inspectTerritory.currentHolderName || 'None'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-400">Highest Score</p>
                  <p className="mt-1 font-mono font-bold text-[#fde68a]">
                    {inspectTerritory.highestScore}/
                    {inspectTerritory.questions.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-400">Submission Time</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-[#f8e6a0]">
                    {inspectTerritory.wonOn || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-400">
                    {inspectTerritory.history[0]?.completionSeconds !== undefined
                      ? 'Time Taken'
                      : 'Quiz Timer'}
                  </p>
                  <p className="mt-1 font-mono font-semibold text-white">
                    {inspectTerritory.history[0]?.completionSeconds !== undefined
                      ? formatTime(inspectTerritory.history[0].completionSeconds)
                      : `${inspectTerritory.durationMinutes} min`}
                  </p>
                </div>
              </div>

              {(() => {
                const fastest = getFastestTerritoryRecord(inspectTerritory);
                const defense = computeTerritoryDefenseStats(inspectTerritory);
                return (
                  <div className="mt-3 space-y-2">
                    {inspectTerritory.currentHolderName && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-200">
                          <Shield className="h-4 w-4 text-emerald-300" />
                          Defenses Held: {defense.defendedCount} challenger
                          {defense.defendedCount === 1 ? '' : 's'} repelled
                        </span>
                        {defense.reignDays && (
                          <span className="font-mono text-emerald-100">
                            Active Reign: Day {defense.reignDays}
                          </span>
                        )}
                      </div>
                    )}
                    {fastest && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-cyan-200">
                          <Zap className="h-4 w-4 text-cyan-300" />
                          Fastest Speed Record: {formatTime(fastest.completionSeconds)}
                        </span>
                        <span className="text-neutral-200">
                          Set by{' '}
                          <strong className="text-white">{fastest.holderName}</strong> (
                          {fastest.score}/{fastest.totalQuestions} · {fastest.dateLabel})
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Latest 10 Ownership History */}
              <div className="mt-6">
                <h4 className="font-mono text-xs font-bold tracking-wider text-[#d4af37] uppercase">
                  Ownership History (Latest 10)
                </h4>
                {inspectTerritory.history.length === 0 ? (
                  <p className="mt-2 text-xs text-neutral-400">
                    No challengers have captured this territory yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {inspectTerritory.history.slice(0, 10).map((h) => (
                      <div
                        key={h.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#151a2b] px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-white">
                            {h.holderName}
                          </span>
                          <span className="ml-2 text-neutral-400">
                            · {h.dateLabel}
                          </span>
                          {h.completionSeconds !== undefined && (
                            <span className="ml-2 font-mono text-[11px] text-[#f5dc82]">
                              ({formatTime(h.completionSeconds)})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <span className="text-[#fde68a]">
                            {h.score}/{h.totalQuestions}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              h.result === 'Current'
                                ? 'bg-[#d4af37]/25 text-[#fde68a]'
                                : 'bg-white/10 text-neutral-400'
                            }`}
                          >
                            {h.result}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
                {inspectTerritory.currentHolderUserId === currentUser.id ? (
                  <>
                    <span className="rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-4 py-2.5 text-xs font-bold text-[#fde68a]">
                      You currently hold this territory
                    </span>
                    {inspectTerritory.questions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => startQuiz(inspectTerritory, true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-5 py-2.5 text-xs font-bold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Practice & Review (Unranked)</span>
                      </button>
                    )}
                  </>
                ) : inspectTerritory.attemptedUserIds.includes(
                    currentUser.id
                  ) ? (
                  <>
                    <span className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs text-neutral-400">
                      Attempt already used (ask Admin to reset cooldown)
                    </span>
                    {inspectTerritory.questions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => startQuiz(inspectTerritory, true)}
                        className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-5 py-2.5 text-xs font-bold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Practice & Review (Unranked)</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={inspectTerritory.questions.length === 0}
                    onClick={() => startQuiz(inspectTerritory, false)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#c79a26] to-[#f0cb65] px-6 py-3 text-xs font-bold text-[#08080a] shadow-lg disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Swords className="h-4 w-4" />
                    <span>
                      {inspectTerritory.questions.length === 0
                        ? 'No Questions Loaded Yet'
                        : `Enter ${inspectTerritory.questions.length}-Question Quiz`}
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= ACTIVE TIMED 10-QUESTION QUIZ RUNNER ================= */}
      <AnimatePresence>
        {activeQuizTerritory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05070c]/95 p-4 backdrop-blur-md"
          >
            <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#d4af37]/50 bg-[#0d111c] p-4 text-white shadow-2xl sm:p-8">
              {/* Top Quiz Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs text-[#d4af37]">
                      {activeQuizTerritory.code} · {activeQuizTerritory.name}
                    </p>
                    {isPracticeMode && (
                      <span className="rounded-md border border-indigo-400/50 bg-indigo-500/20 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-indigo-200 uppercase">
                        PRACTICE MODE · UNRANKED
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-neutral-400">
                    Question {questionIndex + 1} of{' '}
                    {activeQuizTerritory.questions.length} ·{' '}
                    {isPracticeMode
                      ? 'Official holder, score & cooldown will not change'
                      : `Score to Beat: ${activeQuizTerritory.highestScore}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 font-mono text-sm font-bold text-amber-300">
                    <Clock className="h-4 w-4" />
                    <span>{formatTime(secondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      finishAndSubmitQuiz(
                        activeQuizTerritory,
                        answers,
                        isPracticeMode
                      )
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      isPracticeMode
                        ? 'border-indigo-400/45 bg-indigo-500/20 text-indigo-100 hover:bg-indigo-500/30'
                        : 'border-red-400/40 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                    }`}
                  >
                    {isPracticeMode ? 'Finish & Review' : 'Exit (Auto-Submit)'}
                  </button>
                </div>
              </div>

              {/* Progress Dots */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {activeQuizTerritory.questions.map((q, idx) => {
                  const answered = answers[idx] !== undefined;
                  const active = idx === questionIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setQuestionIndex(idx)}
                      className={`h-2.5 flex-1 rounded-full transition-all cursor-pointer ${
                        active
                          ? 'bg-[#fde047]'
                          : answered
                            ? 'bg-[#d4af37]/60'
                            : 'bg-white/15'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Current Question */}
              {(() => {
                const q = activeQuizTerritory.questions[questionIndex];
                if (!q) return null;
                return (
                  <div className="mt-6">
                    <h3 className="font-display text-xl font-bold leading-snug text-white sm:text-2xl">
                      {q.question}
                    </h3>

                    <div className="mt-5 space-y-3">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[questionIndex] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({
                                ...prev,
                                [questionIndex]: optIdx,
                              }))
                            }
                            className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition-all cursor-pointer ${
                              selected
                                ? 'border-[#fde047] bg-[#d4af37]/20 text-white shadow-md'
                                : 'border-white/15 bg-[#13192b] text-neutral-200 hover:border-white/35'
                            }`}
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/20 font-mono text-xs font-bold">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Prev / Next / Submit Controls */}
              <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-5">
                <button
                  type="button"
                  disabled={questionIndex === 0}
                  onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>

                {questionIndex < activeQuizTerritory.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setQuestionIndex((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4af37] px-5 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      finishAndSubmitQuiz(
                        activeQuizTerritory,
                        answers,
                        isPracticeMode
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold shadow-lg cursor-pointer ${
                      isPracticeMode
                        ? 'bg-gradient-to-r from-indigo-400 to-violet-300 text-[#08080a]'
                        : 'bg-gradient-to-r from-[#d4af37] to-[#fde047] text-[#08080a]'
                    }`}
                  >
                    <span>
                      {isPracticeMode
                        ? 'Finish & View Answer Breakdown'
                        : 'Submit Attempt'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= PRACTICE ANSWER REVIEW MODAL ================= */}
      <AnimatePresence>
        {practiceReview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPracticeReview(null)}
            className="fixed inset-0 z-[105] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-indigo-400/45 bg-[#0c101d] p-4 text-white shadow-2xl sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="font-mono text-xs font-bold tracking-widest text-indigo-300 uppercase">
                    Unranked Practice · Answer Breakdown
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    {practiceReview.territory.name} — {practiceReview.score}/
                    {practiceReview.total}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-neutral-300">
                    Accuracy:{' '}
                    {Math.round(
                      (practiceReview.score /
                        Math.max(1, practiceReview.total)) *
                        100
                    )}
                    % · Time Taken: {formatTime(practiceReview.completionSeconds)}{' '}
                    · Unranked (official records unchanged)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPracticeReview(null)}
                  className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {practiceReview.territory.questions.map((q, idx) => {
                  const chosen = practiceReview.answers[idx];
                  const isCorrect = chosen === q.correctIndex;
                  const chosenLabel =
                    chosen !== undefined ? q.options[chosen] : 'No answer selected';
                  const correctLabel = q.options[q.correctIndex];

                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-4 ${
                        isCorrect
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : 'border-rose-500/35 bg-rose-500/10'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-sm font-bold text-white sm:text-base">
                            {idx + 1}. {q.question}
                          </p>
                          <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                            <p
                              className={
                                isCorrect
                                  ? 'text-emerald-200'
                                  : 'text-rose-200'
                              }
                            >
                              Your Answer:{' '}
                              <span className="font-semibold">
                                {chosenLabel}
                              </span>
                            </p>
                            {!isCorrect && (
                              <p className="text-emerald-300">
                                Correct Answer:{' '}
                                <span className="font-semibold">
                                  {correctLabel}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => startQuiz(practiceReview.territory, true)}
                  className="rounded-xl border border-indigo-400/45 bg-indigo-500/20 px-4 py-2.5 text-xs font-bold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
                >
                  Practice Again
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeReview(null)}
                  className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#08080a] cursor-pointer"
                >
                  Close Review
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
