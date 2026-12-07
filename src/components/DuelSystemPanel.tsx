import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Flag,
  Flame,
  Lock,
  RotateCcw,
  Send,
  ShieldAlert,
  Swords,
  Timer,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  DqrUser,
  DuelConfig,
  DuelMatch,
  DuelParticipantProgress,
  DuelQuestion,
  RankDef,
} from '../types';
import {
  computeAllDuelElos,
  computeExpectedWinProb,
  computeHeadToHeadStats,
  DUEL_ELO_TIERS,
  DUEL_REQUIRED_XP,
  DuelEloMatchDelta,
  formatDuelDuration,
  getDuelKFactor,
  getTopicReadiness,
  STARTING_DUEL_ELO,
} from '../utils/duelHelpers';
import { resolveRank } from '../utils/rivalHelpers';
import { getAvatarFrameMeta, getProfileAccentMeta } from '../data/presets';

interface DuelSystemPanelProps {
  currentUser: DqrUser;
  users: DqrUser[];
  ranks: RankDef[];
  duelConfig: DuelConfig;
  duelQuestions: DuelQuestion[];
  duelMatches: DuelMatch[];
  onSendDuelRequest: (opponentId: string, topic: string) => string | null;
  onRespondDuelRequest: (matchId: string, accept: boolean) => void;
  onCancelDuelRequest: (matchId: string) => void;
  onUpdateDuelProgress: (
    matchId: string,
    userId: string,
    progress: DuelParticipantProgress
  ) => void;
  onFlagDuelQuestion: (questionId: string, reason: string) => void;
  onToggleOpenForDuel?: (open: boolean, note?: string) => void;
  onTimedSessionChange?: (active: boolean) => void;
}

type DuelSubSubTab = 'arena' | 'head-to-head' | 'elo-ladder';

const DUEL_EASE = [0.22, 1, 0.36, 1] as const;

function QuestionProgressDots({
  questionIds,
  currentIndex,
  answeredMap,
  submitted,
  accent,
}: {
  questionIds: string[];
  currentIndex: number;
  answeredMap: Record<string, number>;
  submitted: boolean;
  accent: 'crimson' | 'silver';
}) {
  const doneBg =
    accent === 'crimson'
      ? 'border-[#E63946]/55 bg-[#E63946]/25 text-[#FCA5A5]'
      : 'border-[#D4D4D8]/45 bg-[#D4D4D8]/15 text-white';
  const activeBg =
    accent === 'crimson'
      ? 'border-[#FCA5A5] bg-[#E63946] text-white shadow-[0_0_12px_rgba(230,57,70,0.45)]'
      : 'border-white bg-[#D4D4D8] text-[#100B10]';

  return (
    <div
      className="mt-2.5 grid gap-1"
      style={{
        gridTemplateColumns: `repeat(${Math.max(1, questionIds.length)}, minmax(0, 1fr))`,
      }}
    >
      {questionIds.map((qid, idx) => {
        const isDone =
          submitted ||
          idx < currentIndex ||
          (answeredMap && answeredMap[qid] !== undefined);
        const isCurrent = !submitted && !isDone && idx === currentIndex;
        return (
          <div
            key={qid || idx}
            title={`Q${idx + 1}: ${
              isDone ? 'Answered' : isCurrent ? 'In Progress' : 'Upcoming'
            }`}
            className={`flex h-5 items-center justify-center rounded border font-mono text-[10px] font-bold tabular-nums transition-all duration-200 ${
              isCurrent
                ? activeBg
                : isDone
                  ? doneBg
                  : 'border-white/10 bg-[#100B10] text-[#D4D4D8]/45'
            }`}
          >
            {idx + 1}
          </div>
        );
      })}
    </div>
  );
}

function DuelEloProgressionChart({
  userAName,
  userBName,
  historyA,
  historyB,
}: {
  userAName: string;
  userBName: string;
  historyA: DuelEloMatchDelta[];
  historyB: DuelEloMatchDelta[];
}) {
  const seriesA = useMemo(
    () => [STARTING_DUEL_ELO, ...historyA.map((h) => h.postElo)],
    [historyA]
  );
  const seriesB = useMemo(
    () => [STARTING_DUEL_ELO, ...historyB.map((h) => h.postElo)],
    [historyB]
  );

  const maxSteps = Math.max(seriesA.length, seriesB.length);
  if (maxSteps <= 1) {
    return (
      <div className="rounded-2xl border border-dashed border-[#FCA5A5]/20 bg-[#21131C] p-8 text-center">
        <TrendingUp className="mx-auto h-7 w-7 text-[#FCA5A5]/70" />
        <p className="mt-2 font-display text-sm font-semibold text-white">
          Elo Trajectory Chart Unlocks After First Completed 1v1 Duel
        </p>
        <p className="mt-1 text-xs text-[#D4D4D8]/80">
          Both duelists currently sit at the {STARTING_DUEL_ELO} starting Elo
          baseline.
        </p>
      </div>
    );
  }

  const allValues = [...seriesA, ...seriesB, STARTING_DUEL_ELO];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const minVal = Math.floor((rawMin - 40) / 25) * 25;
  const maxVal = Math.ceil((rawMax + 40) / 25) * 25;
  const span = Math.max(50, maxVal - minVal);

  const W = 720;
  const H = 210;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (idx: number, total: number) =>
    total <= 1 ? padL : padL + (idx / (maxSteps - 1)) * plotW;
  const toY = (val: number) => padT + ((maxVal - val) / span) * plotH;

  const pointsFor = (arr: number[]) =>
    arr
      .map((v, idx) => `${toX(idx, arr.length).toFixed(1)},${toY(v).toFixed(1)}`)
      .join(' ');

  const gridLevels = [
    maxVal,
    Math.round((maxVal + minVal) / 2),
    minVal,
  ];
  const baseLineY = toY(STARTING_DUEL_ELO);

  return (
    <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-white">
            1v1 Overall Elo Progression Trajectory
          </h3>
          <p className="text-xs text-[#D4D4D8]/75">
            Chronological rating path from {STARTING_DUEL_ELO} baseline across
            completed 1v1 duels
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#FCA5A5]">
            <span className="h-2 w-4 rounded-sm bg-[#E63946]" />
            {userAName}: {seriesA[seriesA.length - 1]}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#D4D4D8]">
            <span className="h-2 w-4 rounded-sm bg-[#D4D4D8]" />
            {userBName}: {seriesB[seriesB.length - 1]}
          </span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-52 w-full min-w-[340px] sm:min-w-[460px]"
          role="img"
          aria-label="1v1 Elo progression chart"
        >
          {gridLevels.map((lvl, idx) => {
            const y = toY(lvl);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="rgba(252,165,165,0.1)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#D4D4D8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {baseLineY >= padT && baseLineY <= H - padB && (
            <line
              x1={padL}
              y1={baseLineY}
              x2={W - padR}
              y2={baseLineY}
              stroke="rgba(212,212,216,0.28)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          )}

          {seriesA.length > 1 && (
            <polyline
              fill="none"
              stroke="#E63946"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={pointsFor(seriesA)}
            />
          )}
          {seriesB.length > 1 && (
            <polyline
              fill="none"
              stroke="#D4D4D8"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={pointsFor(seriesB)}
            />
          )}

          {seriesA.map((val, idx) => (
            <circle
              key={`a-${idx}`}
              cx={toX(idx, seriesA.length)}
              cy={toY(val)}
              r={idx === seriesA.length - 1 ? 4.5 : 3}
              fill="#E63946"
              stroke="#100B10"
              strokeWidth="1.5"
            >
              <title>{`${userAName} · Match #${idx}: ${val} Elo`}</title>
            </circle>
          ))}

          {seriesB.map((val, idx) => (
            <circle
              key={`b-${idx}`}
              cx={toX(idx, seriesB.length)}
              cy={toY(val)}
              r={idx === seriesB.length - 1 ? 4.5 : 3}
              fill="#D4D4D8"
              stroke="#100B10"
              strokeWidth="1.5"
            >
              <title>{`${userBName} · Match #${idx}: ${val} Elo`}</title>
            </circle>
          ))}

          <text
            x={padL}
            y={H - 8}
            fill="#D4D4D8"
            fontSize="10"
            fontFamily="monospace"
          >
            Start ({STARTING_DUEL_ELO})
          </text>
          <text
            x={W - padR}
            y={H - 8}
            textAnchor="end"
            fill="#D4D4D8"
            fontSize="10"
            fontFamily="monospace"
          >
            Duel #{maxSteps - 1}
          </text>
        </svg>
      </div>
    </div>
  );
}

function DuelAvatar({
  user,
  accent,
  size = 'md',
}: {
  user: DqrUser;
  accent: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'lg'
      ? 'h-16 w-16 text-lg'
      : size === 'sm'
        ? 'h-9 w-9 text-xs'
        : 'h-12 w-12 text-sm';

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (user.photoUrl) {
    const accentMeta = user.profileAccent
      ? getProfileAccentMeta(user.profileAccent)
      : null;
    return (
      <img
        src={user.photoUrl}
        alt={user.fullName}
        referrerPolicy="no-referrer"
        style={{
          borderColor: accentMeta ? accentMeta.primaryHex : `${accent}88`,
        }}
        className={`${dims} shrink-0 rounded-xl border object-cover bg-[#100B10]`}
      />
    );
  }

  return (
    <div
      style={{
        borderColor: user.profileAccent
          ? getProfileAccentMeta(user.profileAccent).primaryHex
          : `${accent}66`,
        color: accent,
      }}
      className={`${dims} flex shrink-0 items-center justify-center rounded-xl border bg-[#100B10] font-mono font-bold`}
    >
      {initials || user.username.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function DuelSystemPanel({
  currentUser,
  users,
  ranks,
  duelConfig,
  duelQuestions,
  duelMatches,
  onSendDuelRequest,
  onRespondDuelRequest,
  onCancelDuelRequest,
  onUpdateDuelProgress,
  onFlagDuelQuestion,
  onToggleOpenForDuel,
  onTimedSessionChange,
}: DuelSystemPanelProps) {
  const [subSubTab, setSubSubTab] = useState<DuelSubSubTab>('arena');
  const [now, setNow] = useState(() => Date.now());
  const [duelNoteDraft, setDuelNoteDraft] = useState(
    currentUser.duelStatusNote || ''
  );
  useEffect(() => {
    setDuelNoteDraft(currentUser.duelStatusNote || '');
  }, [currentUser.id, currentUser.duelStatusNote]);

  // Challenge builder state
  const playableTopics = useMemo(() => {
    const set = new Set<string>(duelConfig.topics);
    for (const q of duelQuestions) {
      if (q.status === 'approved' && q.isActive) set.add(q.topic);
    }
    return Array.from(set).map((t) => getTopicReadiness(duelQuestions, t));
  }, [duelConfig.topics, duelQuestions]);

  const [selectedTopic, setSelectedTopic] = useState<string>(
    () =>
      playableTopics.find((t) => t.playable)?.topic ||
      playableTopics[0]?.topic ||
      'Mathematics'
  );
  const [selectedOpponentId, setSelectedOpponentId] = useState<string>(
    () => users.find((u) => u.id !== currentUser.id)?.id || ''
  );
  const [formFeedback, setFormFeedback] = useState<string | null>(null);
  const [rematchFeedback, setRematchFeedback] = useState<string | null>(null);
  const [ladderTopicFilter, setLadderTopicFilter] = useState<string>('overall');
  const [showEloMathIds, setShowEloMathIds] = useState<Record<string, boolean>>(
    {}
  );

  // Selected review match
  const [reviewMatchId, setReviewMatchId] = useState<string | null>(null);
  const [flaggedIdsLocal, setFlaggedIdsLocal] = useState<string[]>([]);

  const [h2hPlayerA, setH2hPlayerA] = useState<string>(currentUser.id);
  const [h2hPlayerB, setH2hPlayerB] = useState<string>(
    () => users.find((u) => u.id !== currentUser.id)?.id || currentUser.id
  );
  const [h2hTopic, setH2hTopic] = useState<string>('all');

  useEffect(() => {
    const firstOpponent = users.find((u) => u.id !== currentUser.id)?.id || '';
    if (
      !selectedOpponentId ||
      selectedOpponentId === currentUser.id ||
      !users.some((u) => u.id === selectedOpponentId)
    ) {
      if (selectedOpponentId !== firstOpponent) {
        setSelectedOpponentId(firstOpponent);
      }
    }
    if (!users.some((u) => u.id === h2hPlayerA)) {
      setH2hPlayerA(currentUser.id);
    }
    if (
      !users.some((u) => u.id === h2hPlayerB) ||
      (h2hPlayerB === h2hPlayerA && firstOpponent)
    ) {
      setH2hPlayerB(firstOpponent || currentUser.id);
    }
  }, [users, currentUser.id, selectedOpponentId, h2hPlayerA, h2hPlayerB]);

  const eloLedger = useMemo(
    () => computeAllDuelElos(duelMatches, users),
    [duelMatches, users]
  );
  const myEloProfile = eloLedger.profiles[currentUser.id];

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const minRequiredXp = duelConfig.wagerXp || DUEL_REQUIRED_XP;
  const userHasEnoughXp = currentUser.xp >= minRequiredXp;

  // Match lookups for currentUser
  const incomingPending = useMemo(
    () =>
      duelMatches.filter(
        (m) =>
          m.status === 'pending' &&
          m.opponentId === currentUser.id &&
          m.expiresAt > now
      ),
    [duelMatches, currentUser.id, now]
  );

  const outgoingPending = useMemo(
    () =>
      duelMatches.filter(
        (m) =>
          m.status === 'pending' &&
          m.challengerId === currentUser.id &&
          m.expiresAt > now
      ),
    [duelMatches, currentUser.id, now]
  );

  const activeMatch = useMemo(
    () =>
      duelMatches.find(
        (m) =>
          m.status === 'active' &&
          (m.challengerId === currentUser.id || m.opponentId === currentUser.id)
      ) || null,
    [duelMatches, currentUser.id]
  );

  const recentMatches = useMemo(
    () =>
      duelMatches
        .filter(
          (m) =>
            m.status === 'completed' &&
            (m.challengerId === currentUser.id ||
              m.opponentId === currentUser.id)
        )
        .sort(
          (a, b) => (b.settledAt || b.createdAt) - (a.settledAt || a.createdAt)
        ),
    [duelMatches, currentUser.id]
  );

  const reviewMatch = useMemo(() => {
    if (reviewMatchId) {
      return duelMatches.find((m) => m.id === reviewMatchId) || null;
    }
    return recentMatches[0] || null;
  }, [duelMatches, reviewMatchId, recentMatches]);

  // =================== LIVE BATTLE STATE & ANTI-CHEAT ===================
  const activeQuestions = useMemo(() => {
    if (!activeMatch) return [];
    const qMap = new Map(duelQuestions.map((q) => [q.id, q]));
    return activeMatch.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is DuelQuestion => Boolean(q));
  }, [activeMatch, duelQuestions]);

  const myActiveProgress = useMemo(() => {
    if (!activeMatch) return null;
    return activeMatch.challengerId === currentUser.id
      ? activeMatch.challengerProgress
      : activeMatch.opponentProgress;
  }, [activeMatch, currentUser.id]);

  const oppActiveProgress = useMemo(() => {
    if (!activeMatch) return null;
    return activeMatch.challengerId === currentUser.id
      ? activeMatch.opponentProgress
      : activeMatch.challengerProgress;
  }, [activeMatch, currentUser.id]);

  const oppActiveUser = useMemo(() => {
    if (!activeMatch) return null;
    const oppId =
      activeMatch.challengerId === currentUser.id
        ? activeMatch.opponentId
        : activeMatch.challengerId;
    return users.find((u) => u.id === oppId) || null;
  }, [activeMatch, currentUser.id, users]);

  // Local instant state during battle so advancing from Q1->Q2 is immediate (0ms)
  const [localIndex, setLocalIndex] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<Record<string, number>>({});
  const [localTimesMs, setLocalTimesMs] = useState<Record<string, number>>({});
  const questionStartRef = useRef<number>(Date.now());
  const battleEnteredAtRef = useRef<number>(Date.now());
  const clockOffsetMsRef = useRef<number>(0);
  const activeBattleMatchIdRef = useRef<string | null>(null);
  const submittedRef = useRef<boolean>(false);
  const shownVersusBannerIdsRef = useRef<Set<string>>(new Set());
  const [versusBannerMatchId, setVersusBannerMatchId] = useState<string | null>(
    null
  );

  // Show ~2.4s cinematic Versus splash once per newly entered live 1v1 duel
  useEffect(() => {
    if (
      activeMatch &&
      myActiveProgress &&
      !myActiveProgress.submitted &&
      !shownVersusBannerIdsRef.current.has(activeMatch.id)
    ) {
      shownVersusBannerIdsRef.current.add(activeMatch.id);
      setVersusBannerMatchId(activeMatch.id);
      const timer = window.setTimeout(() => {
        setVersusBannerMatchId((curr) =>
          curr === activeMatch.id ? null : curr
        );
      }, 2400);
      return () => window.clearTimeout(timer);
    }
    if (!activeMatch) {
      setVersusBannerMatchId(null);
    }
    return undefined;
  }, [activeMatch, myActiveProgress]);

  // Sync local battle state cleanly when a new active match starts
  useEffect(() => {
    if (!activeMatch) {
      activeBattleMatchIdRef.current = null;
      submittedRef.current = false;
      clockOffsetMsRef.current = 0;
      return;
    }
    if (activeBattleMatchIdRef.current !== activeMatch.id) {
      activeBattleMatchIdRef.current = activeMatch.id;
      const nowClient = Date.now();
      battleEnteredAtRef.current = nowClient;
      questionStartRef.current = nowClient;
      const p =
        activeMatch.challengerId === currentUser.id
          ? activeMatch.challengerProgress
          : activeMatch.opponentProgress;
      setLocalIndex(p.currentIndex);
      setLocalAnswers(p.answers || {});
      setLocalTimesMs(p.questionTimesMs || {});
      submittedRef.current = p.submitted;

      // Guard against device clock skew when challenger & acceptor have different system clocks
      if (activeMatch.startedAt) {
        const rawDiff = nowClient - activeMatch.startedAt;
        clockOffsetMsRef.current =
          Math.abs(rawDiff) > 5000 ? rawDiff : 0;
      } else {
        clockOffsetMsRef.current = 0;
      }
    } else if (myActiveProgress?.submitted) {
      submittedRef.current = true;
    }
  }, [activeMatch, currentUser.id, myActiveProgress?.submitted]);

  const localAnswersRef = useRef(localAnswers);
  localAnswersRef.current = localAnswers;
  const localTimesRef = useRef(localTimesMs);
  localTimesRef.current = localTimesMs;
  const localIndexRef = useRef(localIndex);
  localIndexRef.current = localIndex;

  const finalizeMyDuel = useCallback(
    (
      reason: 'completed' | 'timeout' | 'tab-switch' | 'window-blur' | 'exit',
      overrideAnswers?: Record<string, number>,
      overrideTimes?: Record<string, number>
    ) => {
      if (!activeMatch || submittedRef.current) return;
      submittedRef.current = true;

      const answersToScore = overrideAnswers || localAnswersRef.current;
      const timesToScore = overrideTimes || localTimesRef.current;

      let correctCount = 0;
      for (const q of activeQuestions) {
        if (answersToScore[q.id] === q.correctIndex) {
          correctCount += 1;
        }
      }

      const startedAt =
        (activeMatch.startedAt || battleEnteredAtRef.current) +
        clockOffsetMsRef.current;
      const finishedAt = Date.now();
      const totalTimeMs = Math.max(500, finishedAt - startedAt);

      onUpdateDuelProgress(activeMatch.id, currentUser.id, {
        userId: currentUser.id,
        currentIndex: activeQuestions.length,
        answers: answersToScore,
        questionTimesMs: timesToScore,
        correctCount,
        totalTimeMs,
        submitted: true,
        submittedAt: finishedAt,
        autoSubmittedReason: reason,
      });
    },
    [activeMatch, activeQuestions, currentUser.id, onUpdateDuelProgress]
  );

  // Per-question and shared-match clock timers
  const totalMatchMs =
    activeQuestions.length *
    (activeMatch?.secondsPerQuestion || duelConfig.secondsPerQuestion || 15) *
    1000;
  const effectiveStartedAt = activeMatch?.startedAt
    ? activeMatch.startedAt + clockOffsetMsRef.current
    : battleEnteredAtRef.current;
  const matchElapsedMs = activeMatch
    ? Math.max(0, now - effectiveStartedAt)
    : 0;
  const matchRemainingMs =
    activeQuestions.length > 0 ? Math.max(0, totalMatchMs - matchElapsedMs) : 0;

  const isBattleRunning =
    Boolean(activeMatch) &&
    Boolean(myActiveProgress && !myActiveProgress.submitted);

  const isBattleRunningRef = useRef(isBattleRunning);
  isBattleRunningRef.current = isBattleRunning;
  const finalizeMyDuelRef = useRef(finalizeMyDuel);
  finalizeMyDuelRef.current = finalizeMyDuel;

  useEffect(() => {
    onTimedSessionChange?.(isBattleRunning);
    return () => {
      onTimedSessionChange?.(false);
    };
  }, [isBattleRunning, onTimedSessionChange]);

  // Auto-submit when global shared clock expires
  useEffect(() => {
    if (
      !isBattleRunning ||
      !activeMatch?.startedAt ||
      activeQuestions.length === 0 ||
      activeBattleMatchIdRef.current !== activeMatch.id
    ) {
      return;
    }
    if (
      matchRemainingMs <= 0 &&
      Date.now() - battleEnteredAtRef.current >= 1000
    ) {
      finalizeMyDuelRef.current('timeout');
    }
  }, [
    isBattleRunning,
    activeMatch?.id,
    activeMatch?.startedAt,
    activeQuestions.length,
    matchRemainingMs,
  ]);

  // Auto-advance question if player exceeds secondsPerQuestion on a single question
  useEffect(() => {
    if (
      !isBattleRunning ||
      !activeMatch ||
      activeQuestions.length === 0 ||
      activeBattleMatchIdRef.current !== activeMatch.id
    ) {
      return;
    }
    const secPerQ = activeMatch.secondsPerQuestion || 15;
    const elapsedOnQ = now - questionStartRef.current;
    if (elapsedOnQ >= secPerQ * 1000) {
      const currentQ = activeQuestions[localIndex];
      if (!currentQ) return;
      const nextTimes = {
        ...localTimesRef.current,
        [currentQ.id]: secPerQ * 1000,
      };
      setLocalTimesMs(nextTimes);
      if (localIndex + 1 >= activeQuestions.length) {
        finalizeMyDuelRef.current(
          'completed',
          localAnswersRef.current,
          nextTimes
        );
      } else {
        const nextIdx = localIndex + 1;
        questionStartRef.current = Date.now();
        setLocalIndex(nextIdx);
        onUpdateDuelProgress(activeMatch.id, currentUser.id, {
          userId: currentUser.id,
          currentIndex: nextIdx,
          answers: localAnswersRef.current,
          questionTimesMs: nextTimes,
          correctCount: 0,
          totalTimeMs: 0,
          submitted: false,
          submittedAt: null,
        });
      }
    }
  }, [
    isBattleRunning,
    activeMatch,
    now,
    localIndex,
    activeQuestions,
    currentUser.id,
    onUpdateDuelProgress,
  ]);

  // ANTI-CHEAT: Immediate Auto-Submit on Tab Switch, Window Blur, or Page Unload
  // (Depends ONLY on isBattleRunning so parent re-renders never trigger cleanup!)
  useEffect(() => {
    if (!isBattleRunning) return;

    const handleVisibility = () => {
      if (document.hidden && !submittedRef.current) {
        finalizeMyDuelRef.current('tab-switch');
      }
    };
    const handleBlur = () => {
      if (
        !submittedRef.current &&
        Date.now() - battleEnteredAtRef.current >= 800
      ) {
        finalizeMyDuelRef.current('window-blur');
      }
    };
    const handleBeforeUnload = () => {
      if (!submittedRef.current) {
        finalizeMyDuelRef.current('exit');
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isBattleRunning]);

  // Auto-submit ONLY if the player navigates away / unmounts mid-battle
  useEffect(() => {
    return () => {
      if (isBattleRunningRef.current && !submittedRef.current) {
        finalizeMyDuelRef.current('exit');
      }
    };
  }, []);

  const handleSelectOption = (optionIndex: number) => {
    if (!activeMatch || !isBattleRunning || submittedRef.current) return;
    const currentQ = activeQuestions[localIndex];
    if (!currentQ) return;

    const qTimeMs = Math.max(200, Date.now() - questionStartRef.current);
    const nextAnswers = {
      ...localAnswers,
      [currentQ.id]: optionIndex,
    };
    const nextTimes = {
      ...localTimesMs,
      [currentQ.id]: qTimeMs,
    };

    setLocalAnswers(nextAnswers);
    setLocalTimesMs(nextTimes);

    if (localIndex + 1 >= activeQuestions.length) {
      finalizeMyDuel('completed', nextAnswers, nextTimes);
    } else {
      const nextIdx = localIndex + 1;
      questionStartRef.current = Date.now();
      setLocalIndex(nextIdx);
      onUpdateDuelProgress(activeMatch.id, currentUser.id, {
        userId: currentUser.id,
        currentIndex: nextIdx,
        answers: nextAnswers,
        questionTimesMs: nextTimes,
        correctCount: 0,
        totalTimeMs: 0,
        submitted: false,
        submittedAt: null,
      });
    }
  };

  // Head-to-Head Summary
  const h2hSummary = useMemo(
    () =>
      computeHeadToHeadStats(duelMatches, h2hPlayerA, h2hPlayerB, h2hTopic),
    [duelMatches, h2hPlayerA, h2hPlayerB, h2hTopic]
  );

  const h2hUserA = users.find((u) => u.id === h2hPlayerA) || currentUser;
  const h2hUserB =
    users.find((u) => u.id === h2hPlayerB) ||
    users.find((u) => u.id !== h2hPlayerA) ||
    currentUser;

  const opponentsList = useMemo(
    () =>
      users
        .filter((u) => u.id !== currentUser.id)
        .sort((a, b) => {
          const aOpen = a.openForDuel ? 1 : 0;
          const bOpen = b.openForDuel ? 1 : 0;
          if (aOpen !== bOpen) return bOpen - aOpen;
          const aOn = a.isOnline ? 1 : 0;
          const bOn = b.isOnline ? 1 : 0;
          if (aOn !== bOn) return bOn - aOn;
          return a.fullName.localeCompare(b.fullName);
        }),
    [users, currentUser.id]
  );
  const openChallengersCount = opponentsList.filter((u) => u.openForDuel).length;
  const selectedTopicReadiness = playableTopics.find(
    (t) => t.topic === selectedTopic
  );

  // =================== FULL-FOCUS LIVE DUEL ARENA VIEW ===================
  if (activeMatch && myActiveProgress && !myActiveProgress.submitted) {
    const currentQ = activeQuestions[localIndex] || activeQuestions[0];
    const secPerQ = activeMatch.secondsPerQuestion || 15;
    const qElapsedSec =
      activeBattleMatchIdRef.current === activeMatch.id
        ? Math.max(0, (now - questionStartRef.current) / 1000)
        : 0;
    const qRemSec = Math.max(0, secPerQ - qElapsedSec);
    const qPct = Math.min(100, Math.max(0, (qRemSec / secPerQ) * 100));

    const showVersusOverlay =
      versusBannerMatchId === activeMatch.id && Boolean(oppActiveUser);
    const myRankMeta = resolveRank(ranks, currentUser.rankId);
    const oppRankMeta = oppActiveUser
      ? resolveRank(ranks, oppActiveUser.rankId)
      : null;
    const myFrameMeta = getAvatarFrameMeta(currentUser.equippedFrameId);
    const oppFrameMeta = getAvatarFrameMeta(oppActiveUser?.equippedFrameId);
    const oppEloProfile = oppActiveUser
      ? eloLedger.profiles[oppActiveUser.id]
      : null;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: DUEL_EASE }}
        onCopy={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="relative select-none space-y-6 rounded-2xl border border-[#E63946]/35 bg-gradient-to-b from-[#21131C] via-[#170D14] to-[#100B10] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.65)] sm:p-8"
      >
        <AnimatePresence>
          {showVersusOverlay && oppActiveUser && (
            <motion.div
              key={`versus-${activeMatch.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[95] flex items-center justify-center bg-[#080509]/92 p-4 backdrop-blur-md"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.35, ease: DUEL_EASE }}
                className="relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E63946]/55 bg-gradient-to-br from-[#21131C] via-[#100B10] to-[#1d0f18] p-4 shadow-[0_32px_90px_rgba(230,57,70,0.32)] sm:p-8"
              >
                <div className="text-center">
                  <p className="font-mono text-[11px] font-bold tracking-[0.26em] text-[#FCA5A5] uppercase">
                    1v1 Duel Clash · {activeMatch.topic}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#D4D4D8]/80">
                    {activeMatch.wagerXp} XP Stake · {activeQuestions.length} Questions
                  </p>
                </div>

                <div className="mt-7 grid items-center gap-6 sm:grid-cols-7">
                  {/* Challenger (You) */}
                  <motion.div
                    initial={{ x: -28, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.4, ease: DUEL_EASE }}
                    className="flex flex-col items-center rounded-2xl border border-[#E63946]/35 bg-[#100B10]/85 p-5 text-center sm:col-span-3"
                  >
                    <div
                      className="rounded-2xl p-[3px]"
                      style={{
                        background:
                          myFrameMeta?.borderGradient ||
                          'linear-gradient(135deg,#E63946,#FCA5A5)',
                        boxShadow: myFrameMeta?.glowCss,
                      }}
                    >
                      <DuelAvatar
                        user={currentUser}
                        size="lg"
                        accent="#E63946"
                      />
                    </div>
                    <p className="mt-3 font-display text-lg font-bold text-white">
                      {currentUser.fullName}
                    </p>
                    <p className="font-mono text-[11px] text-[#FCA5A5]">
                      {myRankMeta
                        ? `${myRankMeta.emblem} ${myRankMeta.name}`
                        : currentUser.rankId}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3 font-mono text-[11px] text-[#D4D4D8]">
                      <span>
                        ELO:{' '}
                        <strong className="text-white">
                          {myEloProfile?.overallElo ?? STARTING_DUEL_ELO}
                        </strong>
                      </span>
                      <span>
                        Peak:{' '}
                        <strong className="text-[#fde68a]">
                          {myEloProfile?.peakElo ?? STARTING_DUEL_ELO}
                        </strong>
                      </span>
                    </div>
                  </motion.div>

                  {/* Center VS */}
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.12, type: 'spring', stiffness: 300, damping: 20 }}
                    className="flex flex-col items-center justify-center sm:col-span-1"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FCA5A5]/50 bg-gradient-to-br from-[#E63946] to-[#881337] font-display text-xl font-black text-white shadow-[0_0_32px_rgba(230,57,70,0.55)]">
                      VS
                    </div>
                  </motion.div>

                  {/* Opponent */}
                  <motion.div
                    initial={{ x: 28, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.4, ease: DUEL_EASE }}
                    className="flex flex-col items-center rounded-2xl border border-[#D4D4D8]/25 bg-[#100B10]/85 p-5 text-center sm:col-span-3"
                  >
                    <div
                      className="rounded-2xl p-[3px]"
                      style={{
                        background:
                          oppFrameMeta?.borderGradient ||
                          'linear-gradient(135deg,#D4D4D8,#71717A)',
                        boxShadow: oppFrameMeta?.glowCss,
                      }}
                    >
                      <DuelAvatar
                        user={oppActiveUser}
                        size="lg"
                        accent="#D4D4D8"
                      />
                    </div>
                    <p className="mt-3 font-display text-lg font-bold text-white">
                      {oppActiveUser.fullName}
                    </p>
                    <p className="font-mono text-[11px] text-[#D4D4D8]">
                      {oppRankMeta
                        ? `${oppRankMeta.emblem} ${oppRankMeta.name}`
                        : oppActiveUser.rankId}
                    </p>
                    <div className="mt-2.5 flex items-center gap-3 font-mono text-[11px] text-[#D4D4D8]">
                      <span>
                        ELO:{' '}
                        <strong className="text-white">
                          {oppEloProfile?.overallElo ?? STARTING_DUEL_ELO}
                        </strong>
                      </span>
                      <span>
                        Peak:{' '}
                        <strong className="text-[#fde68a]">
                          {oppEloProfile?.peakElo ?? STARTING_DUEL_ELO}
                        </strong>
                      </span>
                    </div>
                  </motion.div>
                </div>

                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVersusBannerMatchId(null)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#FCA5A5]/45 bg-[#E63946] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
                  >
                    <Swords className="h-4 w-4" />
                    <span>Enter Battle &rarr;</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Battle HUD */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FCA5A5]/15 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#FCA5A5]">
              Live 1v1 Duel · {activeMatch.topic} · {activeMatch.wagerXp} XP Stake
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              Question {Math.min(localIndex + 1, activeQuestions.length)} of{' '}
              {activeQuestions.length}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-4 py-2 text-right">
              <p className="font-mono text-[10px] text-[#D4D4D8]/70 uppercase">
                Match Clock
              </p>
              <p className="font-mono text-base font-bold text-[#FCA5A5] tabular-nums">
                {Math.ceil(matchRemainingMs / 1000)}s left
              </p>
            </div>

            <button
              type="button"
              onClick={() => finalizeMyDuel('exit')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E63946]/45 bg-[#E63946]/15 px-3.5 py-2.5 text-xs font-semibold text-[#FCA5A5] transition-colors hover:bg-[#E63946] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Exit &amp; Submit</span>
            </button>
          </div>
        </div>

        {/* Live Rival Progress Telemetry */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E63946]/30 bg-[#170D14] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                You ({currentUser.fullName})
              </span>
              <span className="font-mono font-bold text-[#FCA5A5] tabular-nums">
                Q {Math.min(localIndex + 1, activeQuestions.length)} /{' '}
                {activeQuestions.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#100B10]">
              <div
                className="h-full bg-gradient-to-r from-[#E63946] to-[#FCA5A5] transition-[width] duration-200"
                style={{
                  width: `${
                    ((localIndex + 1) / Math.max(1, activeQuestions.length)) *
                    100
                  }%`,
                }}
              />
            </div>
            <QuestionProgressDots
              questionIds={activeMatch.questionIds}
              currentIndex={localIndex}
              answeredMap={localAnswers}
              submitted={false}
              accent="crimson"
            />
          </div>

          <div className="rounded-2xl border border-[#D4D4D8]/15 bg-[#170D14] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                {oppActiveUser?.fullName || 'Opponent'}
              </span>
              <span className="font-mono font-bold text-[#D4D4D8] tabular-nums">
                {oppActiveProgress?.submitted
                  ? `Submitted (${formatDuelDuration(
                      oppActiveProgress.totalTimeMs
                    )})`
                  : `Q ${Math.min(
                      (oppActiveProgress?.currentIndex || 0) + 1,
                      activeQuestions.length
                    )} / ${activeQuestions.length}`}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#100B10]">
              <div
                className="h-full bg-[#D4D4D8] transition-[width] duration-300"
                style={{
                  width: `${
                    oppActiveProgress?.submitted
                      ? 100
                      : (((oppActiveProgress?.currentIndex || 0) + 1) /
                          Math.max(1, activeQuestions.length)) *
                        100
                  }%`,
                }}
              />
            </div>
            <QuestionProgressDots
              questionIds={activeMatch.questionIds}
              currentIndex={oppActiveProgress?.currentIndex || 0}
              answeredMap={oppActiveProgress?.answers || {}}
              submitted={Boolean(oppActiveProgress?.submitted)}
              accent="silver"
            />
          </div>
        </div>

        {/* Question Card with Smooth Transition */}
        {currentQ && (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQ.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: DUEL_EASE }}
              className="rounded-2xl border border-[#FCA5A5]/15 bg-[#100B10] p-6 sm:p-7"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#D4D4D8]/80 capitalize">
                  {currentQ.topic} · {currentQ.difficulty} difficulty
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                    qRemSec <= 4 ? 'text-[#E63946]' : 'text-[#FCA5A5]'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {Math.ceil(qRemSec)}s
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#21131C]">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    qRemSec <= 4
                      ? 'bg-[#E63946]'
                      : 'bg-gradient-to-r from-[#E63946] to-[#FCA5A5]'
                  }`}
                  style={{ width: `${qPct}%` }}
                />
              </div>

              <h4 className="mt-6 font-display text-xl leading-relaxed font-bold text-white sm:text-2xl">
                {currentQ.question}
              </h4>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {currentQ.options.map((opt, idx) => (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handleSelectOption(idx)}
                    className="group flex items-center gap-3.5 rounded-xl border border-[#FCA5A5]/15 bg-[#21131C] px-4 py-4 text-left text-sm font-medium text-white transition-colors hover:border-[#E63946] hover:bg-[#2c1724] cursor-pointer"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#FCA5A5]/25 bg-[#100B10] font-mono text-xs font-bold text-[#FCA5A5] transition-colors group-hover:border-[#E63946] group-hover:bg-[#E63946] group-hover:text-white">
                      {['A', 'B', 'C', 'D'][idx]}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        <div className="flex items-center gap-2.5 rounded-xl border border-[#FCA5A5]/20 bg-[#21131C] px-4 py-2.5 text-xs text-[#FCA5A5]">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#E63946]" />
          <span>
            Anti-Cheat Active: Switching browser tabs, minimizing, or exiting
            this screen will immediately auto-submit your current answers.
          </span>
        </div>
      </motion.div>
    );
  }

  // =================== WAITING FOR OPPONENT FINISH ===================
  if (activeMatch && myActiveProgress?.submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: DUEL_EASE }}
        className="rounded-2xl border border-[#FCA5A5]/20 bg-gradient-to-b from-[#21131C] to-[#100B10] p-8 text-center"
      >
        <Clock className="mx-auto h-10 w-10 text-[#FCA5A5]" />
        <p className="mt-3 text-xs font-semibold text-[#FCA5A5]">
          Answers Locked · Waiting for Opponent
        </p>
        <h3 className="mt-2 font-display text-2xl font-bold text-white">
          You finished {activeMatch.topic} in{' '}
          {formatDuelDuration(myActiveProgress.totalTimeMs)}
        </h3>
        <p className="mt-2 text-sm text-[#D4D4D8]">
          Your score:{' '}
          <span className="font-mono font-bold text-white tabular-nums">
            {myActiveProgress.correctCount}/{activeMatch.questionIds.length}
          </span>
          .{' '}
          {myActiveProgress.autoSubmittedReason &&
            myActiveProgress.autoSubmittedReason !== 'completed' && (
              <span className="text-[#FCA5A5]">
                (Auto-submitted: {myActiveProgress.autoSubmittedReason})
              </span>
            )}
        </p>

        <div className="mx-auto mt-6 max-w-xl space-y-3 rounded-2xl border border-[#FCA5A5]/15 bg-[#100B10] p-5 text-left">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#FCA5A5]">
                You ({currentUser.fullName})
              </span>
              <span className="font-mono font-bold text-[#FCA5A5] tabular-nums">
                Locked ({activeMatch.questionIds.length}/
                {activeMatch.questionIds.length})
              </span>
            </div>
            <QuestionProgressDots
              questionIds={activeMatch.questionIds}
              currentIndex={activeMatch.questionIds.length}
              answeredMap={myActiveProgress.answers || {}}
              submitted={true}
              accent="crimson"
            />
          </div>

          <div className="border-t border-[#FCA5A5]/12 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#D4D4D8]">
                {oppActiveUser?.fullName || 'Opponent'} live progress
              </span>
              <span className="font-mono font-bold text-[#D4D4D8] tabular-nums">
                Q{' '}
                {Math.min(
                  (oppActiveProgress?.currentIndex || 0) + 1,
                  activeMatch.questionIds.length
                )}{' '}
                / {activeMatch.questionIds.length}
              </span>
            </div>
            <QuestionProgressDots
              questionIds={activeMatch.questionIds}
              currentIndex={oppActiveProgress?.currentIndex || 0}
              answeredMap={oppActiveProgress?.answers || {}}
              submitted={Boolean(oppActiveProgress?.submitted)}
              accent="silver"
            />
          </div>

          <p className="pt-1 text-center text-[11px] text-[#D4D4D8]/70">
            Result, {activeMatch.wagerXp} XP transfer, and Elo rating updates
            settle the moment both players finish or the shared clock (
            {Math.ceil(matchRemainingMs / 1000)}s) ends.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub-Sub-Tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-5">
        <div>
          <p className="text-xs font-semibold text-[#FCA5A5]">
            1v1 Competitive Arena
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Topic Duels, Head-to-Head &amp; Elo Ladder
          </h2>
          <p className="mt-1 font-mono text-xs text-[#D4D4D8] tabular-nums">
            Your 1v1 Elo:{' '}
            <span className="font-bold text-[#FCA5A5]">
              {myEloProfile?.overallElo ?? STARTING_DUEL_ELO}
            </span>{' '}
            ({myEloProfile?.tier.name}
            {myEloProfile?.provisional ? ' · Provisional' : ''}) ·{' '}
            {myEloProfile?.kLabel.split(' ')[0]} ·{' '}
            {myEloProfile?.currentStreakCount
              ? `Streak ${myEloProfile.currentStreakCount}${myEloProfile.currentStreakType}`
              : 'No Streak'}{' '}
            · Stake {minRequiredXp} XP
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#FCA5A5]/15 bg-[#100B10] p-1">
          {(
            [
              { id: 'arena', label: 'Duel Arena', Icon: Swords },
              { id: 'head-to-head', label: 'Head-to-Head', Icon: BarChart3 },
              { id: 'elo-ladder', label: 'Elo Ladder & Math', Icon: Award },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = subSubTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubSubTab(id)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-white' : 'text-[#D4D4D8]/80 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="duel-subtab-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#E63946] shadow-[0_4px_14px_rgba(230,57,70,0.35)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
      {/* ================= DUEL ARENA SUB-SUB-TAB ================= */}
      {subSubTab === 'arena' && (
        <motion.div
          key="duel-arena"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: DUEL_EASE }}
          className="space-y-6"
        >
          {/* Open for 1v1 Live Status Bar */}
          {onToggleOpenForDuel && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FCA5A5]/20 bg-[#21131C] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    currentUser.openForDuel
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#FCA5A5]/20 bg-[#100B10] text-[#FCA5A5]'
                  }`}
                >
                  <Zap className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">
                    {currentUser.openForDuel
                      ? 'You are marked OPEN for 1v1 Duels'
                      : 'Let members know you are free for a 1v1 Duel'}
                  </p>
                  <p className="font-mono text-[11px] text-[#D4D4D8]/80 tabular-nums">
                    {openChallengersCount}{' '}
                    {openChallengersCount === 1 ? 'opponent is' : 'opponents are'}{' '}
                    currently open for duels
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={36}
                  value={duelNoteDraft}
                  onChange={(e) => setDuelNoteDraft(e.target.value)}
                  onBlur={() => {
                    if (
                      duelNoteDraft.trim() !==
                      (currentUser.duelStatusNote || '')
                    ) {
                      onToggleOpenForDuel(
                        Boolean(currentUser.openForDuel),
                        duelNoteDraft.trim()
                      );
                    }
                  }}
                  placeholder="Status note (e.g. Ready for History)"
                  className="w-52 rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-1.5 text-xs text-white placeholder-[#D4D4D8]/45 focus:border-[#E63946] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onToggleOpenForDuel(
                      !currentUser.openForDuel,
                      duelNoteDraft.trim()
                    )
                  }
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    currentUser.openForDuel
                      ? 'bg-emerald-400 text-[#05150e] hover:bg-emerald-300'
                      : 'bg-[#E63946] text-white hover:bg-[#f04956]'
                  }`}
                >
                  {currentUser.openForDuel ? 'Open for 1v1 ✓' : 'Go Open ⚡'}
                </button>
              </div>
            </div>
          )}

          {/* 1,000 XP Eligibility Warning */}
          {!userHasEnoughXp && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#E63946]/45 bg-[#21131C] p-4 text-sm text-[#FCA5A5]">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#E63946]" />
              <div>
                <p className="font-semibold text-white">
                  You cannot enter a 1v1 Duel yet
                </p>
                <p className="mt-0.5 text-xs text-[#D4D4D8]">
                  A minimum of{' '}
                  <span className="font-mono font-bold text-[#FCA5A5]">
                    {minRequiredXp.toLocaleString()} XP
                  </span>{' '}
                  is required to duel (you currently have{' '}
                  <span className="font-mono font-bold text-white">
                    {currentUser.xp.toLocaleString()} XP
                  </span>
                  ). Earn more XP from Challenges, Quests, or Territories first.
                </p>
              </div>
            </div>
          )}

          {/* Incoming 1-Minute Challenge Requests */}
          {incomingPending.map((req) => {
            const challenger = users.find((u) => u.id === req.challengerId);
            const secsLeft = Math.max(
              0,
              Math.ceil((req.expiresAt - now) / 1000)
            );
            const pct = Math.min(100, (secsLeft / 60) * 100);
            if (!challenger) return null;

            return (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-[#E63946]/55 bg-gradient-to-r from-[#2A1420] via-[#21131C] to-[#1A0E16] p-5 shadow-[0_14px_40px_rgba(230,57,70,0.18)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <DuelAvatar user={challenger} accent="#FCA5A5" />
                    <div>
                      <p className="font-mono text-[11px] font-bold text-[#FCA5A5]">
                        Incoming 1v1 Challenge · {secsLeft}s to Accept
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                        {challenger.fullName} challenges you in {req.topic}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-[#D4D4D8]/80 tabular-nums">
                        {Math.min(
                          10,
                          getTopicReadiness(duelQuestions, req.topic)
                            .totalApproved || 10
                        )}{' '}
                        Questions (3E/4M/3H) · {req.secondsPerQuestion}s/Q ·{' '}
                        {req.wagerXp} XP to Winner
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!userHasEnoughXp}
                      onClick={() => onRespondDuelRequest(req.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#E63946] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(230,57,70,0.3)] hover:bg-[#f04956] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>Accept &amp; Start</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondDuelRequest(req.id, false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5]/25 bg-[#100B10] px-3.5 py-2.5 text-xs font-semibold text-[#D4D4D8] hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#100B10]">
                  <div
                    className="h-full bg-gradient-to-r from-[#E63946] to-[#FCA5A5] transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </motion.div>
            );
          })}

          {/* Outgoing Pending Challenge Requests */}
          {outgoingPending.map((req) => {
            const opponent = users.find((u) => u.id === req.opponentId);
            const secsLeft = Math.max(
              0,
              Math.ceil((req.expiresAt - now) / 1000)
            );
            const pct = Math.min(100, (secsLeft / 60) * 100);
            if (!opponent) return null;

            return (
              <div
                key={req.id}
                className="rounded-2xl border border-[#FCA5A5]/25 bg-[#21131C] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] font-bold text-[#FCA5A5] tabular-nums">
                      Awaiting Opponent · Expires in {secsLeft}s
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                      Challenged {opponent.fullName} · {req.topic}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#D4D4D8]/80">
                      Match starts the instant {opponent.fullName} accepts
                      within 1 minute.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCancelDuelRequest(req.id)}
                    className="rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3.5 py-2 text-xs font-semibold text-[#D4D4D8] hover:text-white cursor-pointer"
                  >
                    Cancel Request
                  </button>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#100B10]">
                  <div
                    className="h-full bg-[#E63946] transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {/* Challenge Setup Grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Topic + Opponent Selection */}
            <div className="space-y-6 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6 lg:col-span-7">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  1. Choose Duel Topic
                </h3>
                <p className="mt-0.5 text-xs text-[#D4D4D8]/80">
                  Questions are pulled exclusively from your chosen topic (3
                  Easy · 4 Medium · 3 Hard).
                </p>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {playableTopics.map((t) => {
                    const active = selectedTopic === t.topic;
                    return (
                      <motion.button
                        key={t.topic}
                        type="button"
                        disabled={!t.playable}
                        whileTap={t.playable ? { scale: 0.985 } : undefined}
                        onClick={() => setSelectedTopic(t.topic)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#E63946] bg-[#E63946]/15 text-white'
                            : 'border-[#FCA5A5]/12 bg-[#160C13] text-[#D4D4D8] hover:border-[#FCA5A5]/35 hover:text-white'
                        } ${!t.playable ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">
                            {t.topic}
                          </p>
                          <p className="font-mono text-[10px] text-[#D4D4D8]/70 tabular-nums">
                            {t.totalApproved} Qs ({t.easy}E/{t.medium}M/{t.hard}
                            H)
                          </p>
                        </div>
                        {active && (
                          <Check className="h-4 w-4 shrink-0 text-[#FCA5A5]" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#FCA5A5]/12 pt-5">
                <h3 className="font-display text-lg font-bold text-white">
                  2. Select Opponent
                </h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {opponentsList.map((opp) => {
                    const oppRank = resolveRank(ranks, opp.rankId);
                    const oppEligible = opp.xp >= minRequiredXp;
                    const active = selectedOpponentId === opp.id;
                    const oppEloProf = eloLedger.profiles[opp.id];
                    const oppElo = oppEloProf?.overallElo ?? STARTING_DUEL_ELO;
                    const oppTopicElo =
                      oppEloProf?.topicElos[selectedTopic]?.elo ??
                      STARTING_DUEL_ELO;
                    const myWinPct = Math.round(
                      computeExpectedWinProb(
                        myEloProfile?.overallElo ?? STARTING_DUEL_ELO,
                        oppElo
                      ) * 100
                    );
                    return (
                      <motion.button
                        key={opp.id}
                        type="button"
                        disabled={!oppEligible}
                        whileTap={oppEligible ? { scale: 0.985 } : undefined}
                        onClick={() => setSelectedOpponentId(opp.id)}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-[#E63946] bg-[#E63946]/15'
                            : opp.openForDuel
                              ? 'border-emerald-400/40 bg-emerald-500/[0.06] hover:border-emerald-400/75'
                              : 'border-[#FCA5A5]/12 bg-[#160C13] hover:border-[#FCA5A5]/35'
                        } ${!oppEligible ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <DuelAvatar
                            user={opp}
                            accent={oppRank?.color || '#FCA5A5'}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs font-bold text-white">
                                {opp.fullName}
                              </p>
                              {opp.openForDuel && (
                                <span className="font-mono text-[10px] font-bold text-emerald-300">
                                  ⚡ Open
                                </span>
                              )}
                              {oppEloProf?.currentStreakType === 'W' &&
                                oppEloProf.currentStreakCount >= 2 && (
                                  <span className="font-mono text-[10px] font-bold text-[#FCA5A5] tabular-nums">
                                    {oppEloProf.currentStreakCount}W
                                  </span>
                                )}
                            </div>
                            <p className="truncate font-mono text-[10px] text-[#D4D4D8]/75 tabular-nums">
                              Elo {oppElo} · {selectedTopic} {oppTopicElo} ·{' '}
                              {oppEloProf?.tier.name.split(' ')[0]}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#D4D4D8]/65 tabular-nums">
                              {opp.openForDuel && opp.duelStatusNote
                                ? `“${opp.duelStatusNote}” · `
                                : ''}
                              {opp.xp.toLocaleString()} XP · Win Odds{' '}
                              <span className="text-[#FCA5A5]">{myWinPct}%</span>
                            </p>
                          </div>
                        </div>
                        {!oppEligible && (
                          <span className="shrink-0 font-mono text-[10px] text-[#E63946]">
                            &lt;1K XP
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Duel Summary & Pre-Match Elo Stakes */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#FCA5A5]/20 bg-gradient-to-b from-[#251520] to-[#170D14] p-6 lg:col-span-5">
              <div>
                <p className="text-xs font-semibold text-[#FCA5A5]">
                  Match Specification &amp; Elo Stakes
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedTopic} Duel
                </h3>

                <div className="mt-5 space-y-2.5 border-t border-[#FCA5A5]/15 pt-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#D4D4D8]/80">Question Set</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {Math.min(10, selectedTopicReadiness?.totalApproved || 10)}{' '}
                      Questions (3E · 4M · 3H)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#D4D4D8]/80">Per-Question Timer</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      {duelConfig.secondsPerQuestion} seconds
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#D4D4D8]/80">Accept Window</span>
                    <span className="font-mono font-semibold text-[#FCA5A5]">
                      60 seconds
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#D4D4D8]/80">Winner Reward</span>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      +{minRequiredXp.toLocaleString()} XP from Loser
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#D4D4D8]/80">Tie Rule</span>
                    <span className="font-mono text-[#D4D4D8]">
                      Faster wins · Exact tie = Draw
                    </span>
                  </div>

                  {(() => {
                    const opp = users.find((u) => u.id === selectedOpponentId);
                    const oppProf = opp ? eloLedger.profiles[opp.id] : null;
                    if (!opp || !oppProf || !myEloProfile) return null;
                    const exp = computeExpectedWinProb(
                      myEloProfile.overallElo,
                      oppProf.overallElo
                    );
                    const k = myEloProfile.kFactor;
                    const winDelta = Math.round(k * (1 - exp));
                    const drawDelta = Math.round(k * (0.5 - exp));
                    const lossDelta = Math.round(k * (0 - exp));
                    const myTopicElo =
                      myEloProfile.topicElos[selectedTopic]?.elo ??
                      STARTING_DUEL_ELO;
                    const oppTopicElo =
                      oppProf.topicElos[selectedTopic]?.elo ??
                      STARTING_DUEL_ELO;
                    return (
                      <div className="mt-3 space-y-2 rounded-xl border border-[#FCA5A5]/15 bg-[#100B10] p-3.5">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#D4D4D8]/80">
                            Expected Win Odds (K={k})
                          </span>
                          <span className="font-bold text-[#FCA5A5] tabular-nums">
                            {Math.round(exp * 100)}% vs{' '}
                            {Math.round((1 - exp) * 100)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#D4D4D8]/80">
                            Projected Overall Elo
                          </span>
                          <span className="tabular-nums">
                            <span className="text-emerald-300">
                              +{winDelta} W
                            </span>{' '}
                            ·{' '}
                            <span className="text-[#D4D4D8]">
                              {drawDelta >= 0 ? `+${drawDelta}` : drawDelta} D
                            </span>{' '}
                            ·{' '}
                            <span className="text-[#E63946]">{lossDelta} L</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#D4D4D8]/80">
                            {selectedTopic} Elo
                          </span>
                          <span className="text-white tabular-nums">
                            You {myTopicElo} vs {oppTopicElo}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {formFeedback && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#E63946]/45 bg-[#E63946]/12 px-3 py-2 text-xs text-[#FCA5A5]">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#E63946]" />
                    <span>{formFeedback}</span>
                  </div>
                )}

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  disabled={
                    !userHasEnoughXp ||
                    !selectedOpponentId ||
                    !selectedTopicReadiness?.playable ||
                    outgoingPending.length > 0
                  }
                  onClick={() => {
                    const err = onSendDuelRequest(
                      selectedOpponentId,
                      selectedTopic
                    );
                    setFormFeedback(err);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E63946] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_28px_rgba(230,57,70,0.32)] transition-colors hover:bg-[#f04956] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Send 1v1 Request (1-Min Window)</span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Latest Match Result + Instant Rematch + Elo Delta + Question Review */}
          {reviewMatch && (
            <div className="space-y-4 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FCA5A5]/12 pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#FCA5A5]">
                    Match Report · {reviewMatch.topic}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-white">
                    {reviewMatch.winnerId === 'draw'
                      ? 'Exact Draw — 0 XP Transferred'
                      : reviewMatch.winnerId === currentUser.id
                        ? `Victory! +${reviewMatch.xpTransferred} XP Claimed`
                        : `Defeat — ${reviewMatch.xpTransferred} XP Lost`}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const otherId =
                      reviewMatch.challengerId === currentUser.id
                        ? reviewMatch.opponentId
                        : reviewMatch.challengerId;
                    const otherUser = users.find((u) => u.id === otherId);
                    const canRematch =
                      Boolean(otherUser) &&
                      !activeMatch &&
                      outgoingPending.length === 0 &&
                      userHasEnoughXp &&
                      (otherUser?.xp || 0) >= minRequiredXp;
                    return (
                      <button
                        type="button"
                        disabled={!canRematch}
                        onClick={() => {
                          if (!otherUser) return;
                          const err = onSendDuelRequest(
                            otherUser.id,
                            reviewMatch.topic
                          );
                          setRematchFeedback(
                            err ||
                              `Instant rematch request sent to ${otherUser.fullName} for ${reviewMatch.topic}!`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E63946] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(230,57,70,0.28)] transition-colors hover:bg-[#f04956] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Instant Rematch ({reviewMatch.topic})</span>
                      </button>
                    );
                  })()}

                  {recentMatches.length > 1 && (
                    <select
                      value={reviewMatch.id}
                      onChange={(e) => {
                        setReviewMatchId(e.target.value);
                        setRematchFeedback(null);
                      }}
                      className="rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-1.5 text-xs text-white focus:border-[#E63946] focus:outline-none"
                    >
                      {recentMatches.slice(0, 12).map((m) => {
                        const c = users.find((u) => u.id === m.challengerId);
                        const o = users.find((u) => u.id === m.opponentId);
                        return (
                          <option key={m.id} value={m.id}>
                            {m.topic} · {c?.username} vs {o?.username}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              </div>

              {rematchFeedback && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FCA5A5]/30 bg-[#100B10] px-3.5 py-2 text-xs text-[#FCA5A5]">
                  <span>{rematchFeedback}</span>
                  <button
                    type="button"
                    onClick={() => setRematchFeedback(null)}
                    className="text-[#D4D4D8] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {(() => {
                const pA = users.find((u) => u.id === reviewMatch.challengerId);
                const pB = users.find((u) => u.id === reviewMatch.opponentId);
                const deltaPair = eloLedger.matchDeltas[reviewMatch.id];
                return (
                  <div className="space-y-3">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        {
                          user: pA,
                          prog: reviewMatch.challengerProgress,
                          eloInfo: deltaPair?.challenger,
                        },
                        {
                          user: pB,
                          prog: reviewMatch.opponentProgress,
                          eloInfo: deltaPair?.opponent,
                        },
                      ].map(({ user, prog, eloInfo }, idx) => {
                        if (!user) return null;
                        const won = reviewMatch.winnerId === user.id;
                        return (
                          <div
                            key={user.id + idx}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
                              won
                                ? 'border-emerald-400/40 bg-emerald-500/10'
                                : 'border-[#FCA5A5]/12 bg-[#100B10]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <DuelAvatar
                                user={user}
                                accent={won ? '#34d399' : '#FCA5A5'}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate text-sm font-bold text-white">
                                    {user.fullName}
                                  </span>
                                  {won && (
                                    <Crown className="h-3.5 w-3.5 shrink-0 text-[#FCA5A5]" />
                                  )}
                                </div>
                                <p className="font-mono text-[11px] text-[#D4D4D8]/80 tabular-nums">
                                  Time: {formatDuelDuration(prog.totalTimeMs)}
                                  {prog.autoSubmittedReason &&
                                    prog.autoSubmittedReason !== 'completed' &&
                                    ` · ${prog.autoSubmittedReason}`}
                                </p>
                                {eloInfo && (
                                  <p className="mt-1 font-mono text-[11px] text-[#D4D4D8] tabular-nums">
                                    Overall {eloInfo.preElo} →{' '}
                                    <span className="font-bold text-white">
                                      {eloInfo.postElo}
                                    </span>{' '}
                                    <span
                                      className={
                                        eloInfo.delta >= 0
                                          ? 'text-emerald-300'
                                          : 'text-[#E63946]'
                                      }
                                    >
                                      ({eloInfo.delta >= 0 ? `+${eloInfo.delta}` : eloInfo.delta})
                                    </span>
                                    {' · '}
                                    {reviewMatch.topic} {eloInfo.topicPostElo}{' '}
                                    <span
                                      className={
                                        eloInfo.topicDelta >= 0
                                          ? 'text-emerald-300'
                                          : 'text-[#E63946]'
                                      }
                                    >
                                      (
                                      {eloInfo.topicDelta >= 0
                                        ? `+${eloInfo.topicDelta}`
                                        : eloInfo.topicDelta}
                                      )
                                    </span>
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="font-mono text-xl font-bold text-white tabular-nums">
                                {prog.correctCount}/{reviewMatch.questionIds.length}
                              </p>
                              <p className="font-mono text-[10px] text-[#D4D4D8]/70 uppercase">
                                Marks
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {deltaPair && (
                      <div className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] px-4 py-3 font-mono text-[11px] text-[#D4D4D8]/85 tabular-nums">
                        <span className="font-bold text-[#FCA5A5]">
                          Elo Formula:
                        </span>{' '}
                        {pA?.username} (Exp {(deltaPair.challenger.expectedScore * 100).toFixed(1)}% ·
                        S={deltaPair.challenger.actualScore} · K={deltaPair.challenger.kFactor} →{' '}
                        {deltaPair.challenger.delta >= 0
                          ? `+${deltaPair.challenger.delta}`
                          : deltaPair.challenger.delta}
                        ) · {pB?.username} (Exp {(deltaPair.opponent.expectedScore * 100).toFixed(1)}% ·
                        S={deltaPair.opponent.actualScore} · K={deltaPair.opponent.kFactor} →{' '}
                        {deltaPair.opponent.delta >= 0
                          ? `+${deltaPair.opponent.delta}`
                          : deltaPair.opponent.delta}
                        )
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Question-by-Question Review with Flag Button */}
              <div className="space-y-2 pt-2">
                <p className="font-mono text-[11px] font-bold text-[#D4D4D8]/80 uppercase">
                  Question Breakdown (Report errors to Admin if needed)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {reviewMatch.questionIds.map((qid, i) => {
                    const q = duelQuestions.find((item) => item.id === qid);
                    if (!q) return null;
                    const myProg =
                      reviewMatch.challengerId === currentUser.id
                        ? reviewMatch.challengerProgress
                        : reviewMatch.opponentProgress;
                    const myChoice = myProg.answers[qid];
                    const isRight = myChoice === q.correctIndex;
                    const alreadyFlagged =
                      flaggedIdsLocal.includes(qid) ||
                      q.flaggedByUserIds?.includes(currentUser.id);

                    return (
                      <div
                        key={qid}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono text-[10px] font-bold ${
                                isRight ? 'text-emerald-300' : 'text-[#E63946]'
                              }`}
                            >
                              Q{i + 1} · {isRight ? 'CORRECT' : 'INCORRECT'}
                            </span>
                            <button
                              type="button"
                              disabled={alreadyFlagged}
                              onClick={() => {
                                onFlagDuelQuestion(
                                  qid,
                                  `Flagged by @${currentUser.username} after ${reviewMatch.topic} duel`
                                );
                                setFlaggedIdsLocal((p) => [...p, qid]);
                              }}
                              className={`inline-flex items-center gap-1 font-mono text-[10px] ${
                                alreadyFlagged
                                  ? 'text-[#FCA5A5]/70'
                                  : 'text-[#D4D4D8]/70 hover:text-[#FCA5A5] cursor-pointer'
                              }`}
                            >
                              <Flag className="h-3 w-3" />
                              <span>
                                {alreadyFlagged ? 'Flagged' : 'Flag Question'}
                              </span>
                            </button>
                          </div>
                          <p className="mt-1 font-medium text-white">
                            {q.question}
                          </p>
                        </div>
                        <p className="font-mono text-[11px] text-emerald-300">
                          Ans: {q.options[q.correctIndex]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* ================= HEAD-TO-HEAD SUB-SUB-TAB ================= */}
      {subSubTab === 'head-to-head' && (() => {
        const profA = eloLedger.profiles[h2hUserA.id];
        const profB = eloLedger.profiles[h2hUserB.id];
        const overallEloA = profA?.overallElo ?? STARTING_DUEL_ELO;
        const overallEloB = profB?.overallElo ?? STARTING_DUEL_ELO;
        const winProbA = Math.round(
          computeExpectedWinProb(overallEloA, overallEloB) * 100
        );
        const winProbB = 100 - winProbA;
        const topicEloA =
          h2hTopic !== 'all'
            ? profA?.topicElos[h2hTopic]?.elo ?? STARTING_DUEL_ELO
            : null;
        const topicEloB =
          h2hTopic !== 'all'
            ? profB?.topicElos[h2hTopic]?.elo ?? STARTING_DUEL_ELO
            : null;
        const topicProbA =
          topicEloA !== null && topicEloB !== null
            ? Math.round(computeExpectedWinProb(topicEloA, topicEloB) * 100)
            : null;

        return (
          <motion.div
            key="duel-h2h"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: DUEL_EASE }}
            className="space-y-6"
          >
            {/* Player & Topic Selector */}
            <div className="grid gap-4 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold text-[#FCA5A5] uppercase">
                  Player A
                </label>
                <select
                  value={h2hPlayerA}
                  onChange={(e) => {
                    const nextA = e.target.value;
                    setH2hPlayerA(nextA);
                    if (nextA === h2hPlayerB) {
                      const alt = users.find((u) => u.id !== nextA)?.id || '';
                      if (alt) setH2hPlayerB(alt);
                    }
                  }}
                  className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-2.5 text-xs font-semibold text-white focus:border-[#E63946] focus:outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} (@{u.username}) · Elo{' '}
                      {eloLedger.profiles[u.id]?.overallElo ?? STARTING_DUEL_ELO}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold text-[#D4D4D8] uppercase">
                  Player B
                </label>
                <select
                  value={h2hPlayerB}
                  onChange={(e) => setH2hPlayerB(e.target.value)}
                  className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-2.5 text-xs font-semibold text-white focus:border-[#E63946] focus:outline-none"
                >
                  {users
                    .filter((u) => u.id !== h2hPlayerA)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} (@{u.username}) · Elo{' '}
                        {eloLedger.profiles[u.id]?.overallElo ??
                          STARTING_DUEL_ELO}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold text-[#D4D4D8]/75 uppercase">
                  Filter Topic
                </label>
                <select
                  value={h2hTopic}
                  onChange={(e) => setH2hTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-2.5 text-xs font-semibold text-white focus:border-[#E63946] focus:outline-none"
                >
                  <option value="all">All 1v1 Topics</option>
                  {playableTopics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Face-Off Scoreboard + Detailed Elo Metrics */}
            <div className="space-y-5 rounded-2xl border border-[#E63946]/35 bg-gradient-to-b from-[#2A1420] via-[#21131C] to-[#160C13] p-6">
              <div className="grid items-center gap-6 md:grid-cols-3">
                {/* Player A */}
                <div className="flex items-center gap-3.5">
                  <DuelAvatar user={h2hUserA} accent="#E63946" size="lg" />
                  <div>
                    <p className="font-display text-lg font-bold text-white">
                      {h2hUserA.fullName}
                    </p>
                    <p className="font-mono text-xs text-[#FCA5A5] tabular-nums">
                      {h2hSummary.playerAWins}W · {h2hSummary.playerBWins}L ·{' '}
                      {h2hSummary.draws}D ·{' '}
                      <span className="font-bold">{overallEloA} Elo</span>
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-white tabular-nums">
                      {h2hSummary.playerAWinRate}% H2H Win Rate
                    </p>
                  </div>
                </div>

                {/* Center Total Duels + Win Probability Predictor */}
                <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#100B10] p-4 text-center">
                  <p className="font-mono text-[10px] tracking-widest text-[#D4D4D8]/80 uppercase">
                    Total Head-to-Head Duels
                  </p>
                  <p className="mt-1 font-mono text-3xl font-extrabold text-white tabular-nums">
                    {h2hSummary.totalDuels}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#D4D4D8]/75">
                    {h2hTopic === 'all' ? 'All Topics' : h2hTopic} ·{' '}
                    {h2hSummary.draws} Exact Draws
                  </p>
                  <div className="mt-3 border-t border-[#FCA5A5]/12 pt-2.5">
                    <div className="flex justify-between font-mono text-[10px] tabular-nums">
                      <span className="text-[#FCA5A5]">
                        Elo Win Odds {winProbA}%
                      </span>
                      <span className="text-[#D4D4D8]">{winProbB}%</span>
                    </div>
                    <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="bg-[#E63946] transition-all duration-500"
                        style={{ width: `${winProbA}%` }}
                      />
                      <div
                        className="bg-[#D4D4D8] transition-all duration-500"
                        style={{ width: `${winProbB}%` }}
                      />
                    </div>
                    {topicProbA !== null && (
                      <p className="mt-1 font-mono text-[10px] text-[#D4D4D8]/75 tabular-nums">
                        {h2hTopic} Elo Odds: {topicProbA}% vs {100 - topicProbA}%
                      </p>
                    )}
                  </div>
                </div>

                {/* Player B */}
                <div className="flex items-center justify-end gap-3.5 text-right">
                  <div>
                    <p className="font-display text-lg font-bold text-white">
                      {h2hUserB.fullName}
                    </p>
                    <p className="font-mono text-xs text-[#D4D4D8] tabular-nums">
                      {h2hSummary.playerBWins}W · {h2hSummary.playerAWins}L ·{' '}
                      {h2hSummary.draws}D ·{' '}
                      <span className="font-bold">{overallEloB} Elo</span>
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-white tabular-nums">
                      {h2hSummary.playerBWinRate}% H2H Win Rate
                    </p>
                  </div>
                  <DuelAvatar user={h2hUserB} accent="#D4D4D8" size="lg" />
                </div>
              </div>

              {/* Expanded Elo Telemetry Comparison Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    label: 'Player A',
                    user: h2hUserA,
                    prof: profA,
                    topicElo: topicEloA,
                    accentText: 'text-[#FCA5A5]',
                    borderCls: 'border-[#E63946]/35',
                  },
                  {
                    label: 'Player B',
                    user: h2hUserB,
                    prof: profB,
                    topicElo: topicEloB,
                    accentText: 'text-[#D4D4D8]',
                    borderCls: 'border-[#D4D4D8]/25',
                  },
                ].map(({ label, user, prof, topicElo, accentText, borderCls }) => {
                  if (!prof) return null;
                  return (
                    <div
                      key={user.id + label}
                      className={`rounded-xl border ${borderCls} bg-[#100B10] p-4`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FCA5A5]/12 pb-2.5">
                        <div>
                          <span className="font-mono text-[10px] text-[#D4D4D8]/75 uppercase">
                            {label} · {prof.tier.name}
                            {prof.provisional ? ' (Provisional <5)' : ''}
                          </span>
                          <p className={`font-display text-base font-bold ${accentText}`}>
                            {user.fullName}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <span className="text-xl font-extrabold text-white">
                            {prof.overallElo}
                          </span>
                          <p className="text-[10px] text-[#D4D4D8]/75">
                            {prof.kLabel}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
                        <div>
                          <span className="text-[#D4D4D8]/75">Peak / Low</span>
                          <p className="font-bold text-white">
                            {prof.peakElo} / {prof.lowestElo}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#D4D4D8]/75">Perf (TPR)</span>
                          <p className="font-bold text-emerald-300">
                            {prof.performanceRating}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#D4D4D8]/75">
                            {topicElo !== null ? `${h2hTopic} Elo` : 'Net Δ'}
                          </span>
                          <p className="font-bold text-white">
                            {topicElo !== null
                              ? topicElo
                              : prof.netChange >= 0
                                ? `+${prof.netChange}`
                                : prof.netChange}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#D4D4D8]/75">Cur Streak</span>
                          <p className="font-bold text-white">
                            {prof.currentStreakCount > 0
                              ? `${prof.currentStreakCount}${prof.currentStreakType}`
                              : '—'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#D4D4D8]/75">Best Streak</span>
                          <p className="font-bold text-[#FCA5A5]">
                            {prof.bestWinStreak}W
                          </p>
                        </div>
                        <div>
                          <span className="text-[#D4D4D8]/75">Top Topic Streak</span>
                          <p className="truncate font-bold text-white">
                            {prof.bestTopicStreak
                              ? `${prof.bestTopicStreak.count}W ${prof.bestTopicStreak.topic}`
                              : '—'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Win Rate Proportion Bar */}
              {h2hSummary.totalDuels > 0 && (
                <div>
                  <div className="flex justify-between font-mono text-[11px] text-[#D4D4D8]/80 tabular-nums">
                    <span>
                      Avg Score: {h2hSummary.playerAAvgMarks}/10 · Avg Time:{' '}
                      {h2hSummary.playerAAvgTimeSec}s
                    </span>
                    <span>
                      Avg Score: {h2hSummary.playerBAvgMarks}/10 · Avg Time:{' '}
                      {h2hSummary.playerBAvgTimeSec}s
                    </span>
                  </div>
                  <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="bg-[#E63946] transition-all duration-500"
                      style={{ width: `${h2hSummary.playerAWinRate}%` }}
                    />
                    <div
                      className="bg-[#52434C]"
                      style={{
                        width: `${Math.max(
                          0,
                          100 -
                            h2hSummary.playerAWinRate -
                            h2hSummary.playerBWinRate
                        )}%`,
                      }}
                    />
                    <div
                      className="bg-[#D4D4D8] transition-all duration-500"
                      style={{ width: `${h2hSummary.playerBWinRate}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Dual-Line Overall Elo Trajectory Chart */}
            <DuelEloProgressionChart
              userAName={h2hUserA.fullName}
              userBName={h2hUserB.fullName}
              historyA={profA?.history || []}
              historyB={profB?.history || []}
            />

            {/* Topic-Wise Breakdown (with Topic Elo & Streaks) */}
            {h2hSummary.topicBreakdown.length > 0 ? (
              <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6">
                <h3 className="font-display text-lg font-bold text-white">
                  Topic-Wise Head-to-Head Record &amp; Topic Elo
                </h3>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#FCA5A5]/15 font-mono text-[11px] text-[#D4D4D8]/80 uppercase">
                        <th className="py-2.5 pr-4">Topic</th>
                        <th className="py-2.5 px-3 text-right">Duels</th>
                        <th className="py-2.5 px-3 text-right">
                          {h2hUserA.fullName} W (Elo / Streak)
                        </th>
                        <th className="py-2.5 px-3 text-right">
                          {h2hUserB.fullName} W (Elo / Streak)
                        </th>
                        <th className="py-2.5 px-3 text-right">Draws</th>
                        <th className="py-2.5 pl-3 text-right">Win Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {h2hSummary.topicBreakdown.map((row) => {
                        const aTopic = profA?.topicElos[row.topic];
                        const bTopic = profB?.topicElos[row.topic];
                        return (
                          <tr key={row.topic} className="hover:bg-[#100B10]/60">
                            <td className="py-3 pr-4 font-sans font-semibold text-white">
                              {row.topic}
                            </td>
                            <td className="py-3 px-3 text-right text-[#D4D4D8]">
                              {row.totalDuels}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <span className="font-bold text-[#FCA5A5]">
                                {row.playerAWins}W
                              </span>{' '}
                              <span className="text-[11px] text-[#D4D4D8]/70">
                                ({aTopic?.elo ?? STARTING_DUEL_ELO} ·{' '}
                                {aTopic?.currentWinStreak || 0}W streak)
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <span className="font-bold text-[#D4D4D8]">
                                {row.playerBWins}W
                              </span>{' '}
                              <span className="text-[11px] text-[#D4D4D8]/70">
                                ({bTopic?.elo ?? STARTING_DUEL_ELO} ·{' '}
                                {bTopic?.currentWinStreak || 0}W streak)
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right text-[#D4D4D8]/75">
                              {row.draws}
                            </td>
                            <td className="py-3 pl-3 text-right text-white">
                              {row.playerAWinRate}% / {row.playerBWinRate}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#FCA5A5]/20 bg-[#160C13] p-12 text-center">
                <Trophy className="mx-auto h-9 w-9 text-[#FCA5A5]/60" />
                <p className="mt-3 font-display text-lg font-semibold text-white">
                  No completed 1v1 duels between {h2hUserA.fullName} and{' '}
                  {h2hUserB.fullName}
                  {h2hTopic !== 'all' ? ` in ${h2hTopic}` : ''}
                </p>
                <p className="mt-1 text-xs text-[#D4D4D8]/80">
                  Head-to-Head tracks strictly 1v1 battles (independent of Hall
                  of Fame). Challenge each other in the Duel Arena to start this
                  record!
                </p>
              </div>
            )}

            {/* Match Log with Per-Match Elo Math */}
            {h2hSummary.matches.length > 0 && (
              <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6">
                <h3 className="font-display text-base font-bold text-white">
                  Head-to-Head Match Log &amp; Per-Match Elo Breakdown
                </h3>
                <div className="mt-3 space-y-2.5">
                  {h2hSummary.matches.map((m) => {
                    const progA =
                      m.challengerId === h2hPlayerA
                        ? m.challengerProgress
                        : m.opponentProgress;
                    const progB =
                      m.challengerId === h2hPlayerB
                        ? m.challengerProgress
                        : m.opponentProgress;
                    const deltas = eloLedger.matchDeltas[m.id];
                    const deltaA =
                      deltas &&
                      (m.challengerId === h2hPlayerA
                        ? deltas.challenger
                        : deltas.opponent);
                    const deltaB =
                      deltas &&
                      (m.challengerId === h2hPlayerB
                        ? deltas.challenger
                        : deltas.opponent);
                    const winnerName =
                      m.winnerId === 'draw'
                        ? 'Draw (0 XP)'
                        : users.find((u) => u.id === m.winnerId)?.fullName +
                          ` (+${m.xpTransferred} XP)`;
                    const mathOpen = Boolean(showEloMathIds[m.id]);

                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] px-4 py-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-white">
                              {m.topic}
                            </span>
                            <span className="mx-2 text-[#D4D4D8]/50">·</span>
                            <span className="font-mono text-[#D4D4D8]/75">
                              {new Date(
                                m.settledAt || m.createdAt
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                            <span className="text-[#FCA5A5]">
                              {progA.correctCount}/{m.questionIds.length || 10}{' '}
                              ({formatDuelDuration(progA.totalTimeMs)})
                              {deltaA && (
                                <span
                                  className={`ml-1.5 ${
                                    deltaA.delta >= 0
                                      ? 'text-emerald-300'
                                      : 'text-[#E63946]'
                                  }`}
                                >
                                  {deltaA.delta >= 0
                                    ? `+${deltaA.delta}`
                                    : deltaA.delta}{' '}
                                  Elo
                                </span>
                              )}
                            </span>
                            <span className="text-[#D4D4D8]/50">vs</span>
                            <span className="text-[#D4D4D8]">
                              {progB.correctCount}/{m.questionIds.length || 10}{' '}
                              ({formatDuelDuration(progB.totalTimeMs)})
                              {deltaB && (
                                <span
                                  className={`ml-1.5 ${
                                    deltaB.delta >= 0
                                      ? 'text-emerald-300'
                                      : 'text-[#E63946]'
                                  }`}
                                >
                                  {deltaB.delta >= 0
                                    ? `+${deltaB.delta}`
                                    : deltaB.delta}{' '}
                                  Elo
                                </span>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                              <Zap className="h-3 w-3" />
                              {winnerName}
                            </span>
                            {deltaA && deltaB && (
                              <button
                                type="button"
                                onClick={() =>
                                  setShowEloMathIds((prev) => ({
                                    ...prev,
                                    [m.id]: !prev[m.id],
                                  }))
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-[#FCA5A5]/20 px-2 py-0.5 text-[10px] text-[#D4D4D8] hover:text-white cursor-pointer"
                              >
                                <span>{mathOpen ? 'Hide Math' : 'Elo Math'}</span>
                                {mathOpen ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {mathOpen && deltaA && deltaB && (
                          <div className="mt-2.5 grid gap-2 border-t border-[#FCA5A5]/12 pt-2.5 font-mono text-[11px] text-[#D4D4D8]/85 sm:grid-cols-2 tabular-nums">
                            <div>
                              <span className="text-[#FCA5A5]">
                                {h2hUserA.fullName}:
                              </span>{' '}
                              Pre {deltaA.preElo} · Exp{' '}
                              {(deltaA.expectedScore * 100).toFixed(1)}% · Actual{' '}
                              {deltaA.actualScore} · K={deltaA.kFactor} →{' '}
                              <span className="text-white">
                                {deltaA.delta >= 0
                                  ? `+${deltaA.delta}`
                                  : deltaA.delta}{' '}
                                = {deltaA.postElo}
                              </span>{' '}
                              ({m.topic} {deltaA.topicPreElo} →{' '}
                              {deltaA.topicPostElo})
                            </div>
                            <div>
                              <span className="text-[#D4D4D8]">
                                {h2hUserB.fullName}:
                              </span>{' '}
                              Pre {deltaB.preElo} · Exp{' '}
                              {(deltaB.expectedScore * 100).toFixed(1)}% · Actual{' '}
                              {deltaB.actualScore} · K={deltaB.kFactor} →{' '}
                              <span className="text-white">
                                {deltaB.delta >= 0
                                  ? `+${deltaB.delta}`
                                  : deltaB.delta}{' '}
                                = {deltaB.postElo}
                              </span>{' '}
                              ({m.topic} {deltaB.topicPreElo} →{' '}
                              {deltaB.topicPostElo})
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        );
      })()}

      {/* ================= ELO LADDER & MATH SUB-SUB-TAB ================= */}
      {subSubTab === 'elo-ladder' && myEloProfile && (
        <motion.div
          key="duel-ladder"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: DUEL_EASE }}
          className="space-y-6"
        >
          {/* Your Elo Profile & Next Tier Progress */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-[#E63946]/35 bg-gradient-to-b from-[#2A1420] via-[#21131C] to-[#160C13] p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#FCA5A5] uppercase">
                    Your 1v1 Elo Standing
                  </p>
                  <h3
                    className={`mt-1 font-display text-2xl font-bold ${myEloProfile.tier.textClass}`}
                  >
                    {myEloProfile.tier.name}
                  </h3>
                  <p className="font-mono text-xs text-[#D4D4D8]/85">
                    {myEloProfile.provisional
                      ? `Provisional (${myEloProfile.duelsPlayed}/5 calibration duels)`
                      : 'Established 1v1 Rating'}{' '}
                    · {myEloProfile.kLabel}
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-3xl font-extrabold text-white">
                    {myEloProfile.overallElo}
                  </p>
                  <p
                    className={`text-xs font-bold ${
                      myEloProfile.netChange >= 0
                        ? 'text-emerald-300'
                        : 'text-[#E63946]'
                    }`}
                  >
                    {myEloProfile.netChange >= 0
                      ? `+${myEloProfile.netChange}`
                      : myEloProfile.netChange}{' '}
                    vs 1200
                  </p>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] text-[#D4D4D8]/80 tabular-nums">
                  <span>{myEloProfile.tier.minElo} Elo</span>
                  <span>
                    {myEloProfile.tier.nextTierName
                      ? `${Math.max(
                          0,
                          (myEloProfile.tier.nextTierMinElo || 0) -
                            myEloProfile.overallElo
                        )} Elo to ${myEloProfile.tier.nextTierName}`
                      : 'Highest Tier Reached'}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full transition-[width] duration-300"
                    style={{
                      width: `${myEloProfile.tier.progressPct}%`,
                      backgroundColor: myEloProfile.tier.accentHex,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#FCA5A5]/15 pt-4 font-mono text-xs tabular-nums sm:grid-cols-3">
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Peak / Lowest
                  </span>
                  <p className="mt-0.5 font-bold text-white">
                    {myEloProfile.peakElo} / {myEloProfile.lowestElo}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Perf (TPR)
                  </span>
                  <p className="mt-0.5 font-bold text-emerald-300">
                    {myEloProfile.performanceRating}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Record
                  </span>
                  <p className="mt-0.5 font-bold text-white">
                    {myEloProfile.wins}W-{myEloProfile.losses}L-
                    {myEloProfile.draws}D
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Current Streak
                  </span>
                  <p className="mt-0.5 font-bold text-[#FCA5A5]">
                    {myEloProfile.currentStreakCount > 0
                      ? `${myEloProfile.currentStreakCount}${myEloProfile.currentStreakType}`
                      : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Best Win Streak
                  </span>
                  <p className="mt-0.5 font-bold text-[#FCA5A5]">
                    {myEloProfile.bestWinStreak}W
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[#D4D4D8]/75 uppercase">
                    Top Topic Streak
                  </span>
                  <p className="mt-0.5 truncate font-bold text-white">
                    {myEloProfile.bestTopicStreak
                      ? `${myEloProfile.bestTopicStreak.count}W ${myEloProfile.bestTopicStreak.topic}`
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Your Per-Topic Elo Matrix */}
            <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Your Topic-Specific 1v1 Elo &amp; Streaks
                  </h3>
                  <p className="text-xs text-[#D4D4D8]/80">
                    Every duel updates both your Overall Elo and your dedicated
                    Topic Elo independently.
                  </p>
                </div>
                <Flame className="h-5 w-5 text-[#E63946]" />
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {playableTopics.map((t) => {
                  const ts = myEloProfile.topicElos[t.topic];
                  const tElo = ts?.elo ?? STARTING_DUEL_ELO;
                  const diff = tElo - STARTING_DUEL_ELO;
                  const tK = getDuelKFactor(tElo, ts?.duels || 0).k;
                  return (
                    <div
                      key={t.topic}
                      className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-white">
                          {t.topic}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#FCA5A5] tabular-nums">
                          {tElo}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#D4D4D8]/80 tabular-nums">
                        <span>
                          {ts
                            ? `${ts.wins}W-${ts.losses}L-${ts.draws}D`
                            : '0 duels'}
                        </span>
                        <span
                          className={
                            diff >= 0 ? 'text-emerald-300' : 'text-[#E63946]'
                          }
                        >
                          {diff >= 0 ? `+${diff}` : diff} · K={tK}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#D4D4D8]/65 tabular-nums">
                        <span>Peak {ts?.peakElo ?? STARTING_DUEL_ELO}</span>
                        <span>
                          Streak {ts?.currentWinStreak || 0}W (Best{' '}
                          {ts?.bestWinStreak || 0}W)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 1v1 Elo Standings Leaderboard */}
          <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  1v1 Competitive Elo Leaderboard
                </h3>
                <p className="text-xs text-[#D4D4D8]/80">
                  Strictly calculated from 1v1 Duels — completely separate from
                  Hall of Fame XP rankings.
                </p>
              </div>
              <select
                value={ladderTopicFilter}
                onChange={(e) => setLadderTopicFilter(e.target.value)}
                className="rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-2 font-mono text-xs text-white focus:border-[#E63946] focus:outline-none"
              >
                <option value="overall">Overall 1v1 Elo</option>
                {playableTopics.map((t) => (
                  <option key={t.topic} value={t.topic}>
                    Topic: {t.topic} Elo
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#FCA5A5]/15 font-mono text-[11px] text-[#D4D4D8]/80 uppercase">
                    <th className="py-2.5 pr-3">Rank</th>
                    <th className="py-2.5 px-3">Duelist</th>
                    <th className="py-2.5 px-3">Tier</th>
                    <th className="py-2.5 px-3 text-right">
                      {ladderTopicFilter === 'overall'
                        ? 'Overall Elo'
                        : `${ladderTopicFilter} Elo`}
                    </th>
                    <th className="py-2.5 px-3 text-right">Peak</th>
                    <th className="py-2.5 px-3 text-right">TPR</th>
                    <th className="py-2.5 px-3 text-right">W-L-D</th>
                    <th className="py-2.5 px-3 text-right">Streak</th>
                    <th className="py-2.5 pl-3 text-right">K-Factor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {[...eloLedger.leaderboard]
                    .sort((a, b) => {
                      if (ladderTopicFilter === 'overall') {
                        if (b.overallElo !== a.overallElo) {
                          return b.overallElo - a.overallElo;
                        }
                        return b.wins - a.wins;
                      }
                      const ea =
                        a.topicElos[ladderTopicFilter]?.elo ?? STARTING_DUEL_ELO;
                      const eb =
                        b.topicElos[ladderTopicFilter]?.elo ?? STARTING_DUEL_ELO;
                      if (eb !== ea) return eb - ea;
                      return (
                        (b.topicElos[ladderTopicFilter]?.wins || 0) -
                        (a.topicElos[ladderTopicFilter]?.wins || 0)
                      );
                    })
                    .map((prof, idx) => {
                      const u = users.find((item) => item.id === prof.userId);
                      if (!u) return null;
                      const tStats =
                        ladderTopicFilter === 'overall'
                          ? null
                          : prof.topicElos[ladderTopicFilter];
                      const displayElo = tStats
                        ? tStats.elo
                        : ladderTopicFilter === 'overall'
                          ? prof.overallElo
                          : STARTING_DUEL_ELO;
                      const displayPeak = tStats
                        ? tStats.peakElo
                        : ladderTopicFilter === 'overall'
                          ? prof.peakElo
                          : STARTING_DUEL_ELO;
                      const isMe = u.id === currentUser.id;
                      return (
                        <tr
                          key={u.id}
                          className={
                            isMe ? 'bg-[#E63946]/15' : 'hover:bg-[#100B10]/55'
                          }
                        >
                          <td className="py-3 pr-3 font-bold text-[#D4D4D8]">
                            #{idx + 1}
                          </td>
                          <td className="py-3 px-3 font-sans">
                            <span className="font-bold text-white">
                              {u.fullName}
                            </span>
                            {isMe && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#FCA5A5]">
                                (You)
                              </span>
                            )}
                          </td>
                          <td
                            className={`py-3 px-3 font-sans font-semibold ${prof.tier.textClass}`}
                          >
                            {prof.tier.name}
                          </td>
                          <td className="py-3 px-3 text-right font-extrabold text-white">
                            {displayElo}
                            {prof.provisional &&
                              ladderTopicFilter === 'overall' && (
                                <span className="ml-1 text-[10px] font-normal text-[#D4D4D8]/70">
                                  *
                                </span>
                              )}
                          </td>
                          <td className="py-3 px-3 text-right text-[#D4D4D8]">
                            {displayPeak}
                          </td>
                          <td className="py-3 px-3 text-right text-emerald-300">
                            {prof.performanceRating}
                          </td>
                          <td className="py-3 px-3 text-right text-[#D4D4D8]">
                            {tStats
                              ? `${tStats.wins}-${tStats.losses}-${tStats.draws}`
                              : ladderTopicFilter === 'overall'
                                ? `${prof.wins}-${prof.losses}-${prof.draws}`
                                : '0-0-0'}
                          </td>
                          <td className="py-3 px-3 text-right text-[#FCA5A5]">
                            {tStats
                              ? `${tStats.currentWinStreak}W`
                              : prof.currentStreakCount > 0
                                ? `${prof.currentStreakCount}${prof.currentStreakType}`
                                : '—'}
                          </td>
                          <td className="py-3 pl-3 text-right text-[#D4D4D8]/75">
                            K=
                            {tStats
                              ? getDuelKFactor(tStats.elo, tStats.duels).k
                              : prof.kFactor}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Elo Formula, K-Factor Rules & 7-Tier Reference Guide */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6 lg:col-span-6">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#FCA5A5]" />
                <h3 className="font-display text-base font-bold text-white">
                  Elo Math &amp; Dynamic K-Factor Brackets
                </h3>
              </div>
              <div className="space-y-2 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-4 font-mono text-xs text-[#D4D4D8]">
                <p>
                  <span className="text-[#FCA5A5]">Expected Win Prob:</span> E =
                  1 / (1 + 10^((R_opp − R_you) / 400))
                </p>
                <p>
                  <span className="text-emerald-300">Rating Update:</span> R&apos;
                  = R + K × (S − E), where S ∈ &#123;1 Win, 0.5 Draw, 0 Loss&#125;
                </p>
                <p>
                  <span className="text-[#D4D4D8]">Perf Rating (TPR):</span>{' '}
                  Avg(Opp Elo) + 400 × (Wins − Losses) / Duels
                </p>
              </div>
              <div className="grid gap-2 font-mono text-xs sm:grid-cols-2">
                {[
                  {
                    k: 'K = 40',
                    desc: 'Provisional (<5 duels) — fast calibration',
                  },
                  {
                    k: 'K = 32',
                    desc: 'Standard (<1600 Elo) — normal swings',
                  },
                  {
                    k: 'K = 24',
                    desc: 'Master (1600–1999 Elo) — stabilized rating',
                  },
                  {
                    k: 'K = 16',
                    desc: 'Sovereign (2000+ Elo) — elite precision',
                  },
                ].map((item) => (
                  <div
                    key={item.k}
                    className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] px-3 py-2.5"
                  >
                    <span className="font-bold text-[#FCA5A5]">{item.k}</span>
                    <p className="mt-0.5 text-[11px] text-[#D4D4D8]/80">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6 lg:col-span-6">
              <h3 className="font-display text-base font-bold text-white">
                7 Competitive Elo Tiers (Starting Baseline: {STARTING_DUEL_ELO})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {DUEL_ELO_TIERS.map((tier) => {
                  const isMine = myEloProfile.tier.id === tier.id;
                  return (
                    <div
                      key={tier.id}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                        isMine
                          ? `${tier.borderClass} ${tier.bgClass}`
                          : 'border-[#FCA5A5]/12 bg-[#100B10]'
                      }`}
                    >
                      <span className={`font-bold ${tier.textClass}`}>
                        {tier.name}
                        {isMine ? ' (You)' : ''}
                      </span>
                      <span className="font-mono text-[11px] text-[#D4D4D8] tabular-nums">
                        {tier.maxElo === null
                          ? `${tier.minElo}+`
                          : `${tier.minElo}–${tier.maxElo}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
