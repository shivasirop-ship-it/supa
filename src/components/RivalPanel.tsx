import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Castle,
  Check,
  Clock,
  Crown,
  Flame,
  History,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Swords,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import {
  DqrUser,
  DuelMatch,
  RankDef,
  RivalHistoryEvent,
  RivalHistoryEventType,
  RivalRecord,
  SystemChallenge,
  Territory,
  UserWeeklyTracker,
} from '../types';
import {
  countUserTerritories,
  formatRivalDate,
  formatRivalTimestamp,
  getOverallEncouragement,
  parseQuestionsCount,
  resolveRank,
} from '../utils/rivalHelpers';
import {
  formatWeekRangeLabel,
  getMondayOfWeek,
  getWeekStartIso,
} from '../utils/weeklyHelpers';

const RIVAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RivalPanelProps {
  currentUser: DqrUser;
  users: DqrUser[];
  ranks: RankDef[];
  territories: Territory[];
  challenges: SystemChallenge[];
  rivalries: RivalRecord[];
  duelMatches?: DuelMatch[];
  weeklyTrackers?: Record<string, UserWeeklyTracker>;
  onSendRivalRequest: (
    requesterId: string,
    recipientId: string,
    wagerXp?: number
  ) => string | null;
  onRespondRivalRequest: (rivalryId: string, accept: boolean) => void;
  onCancelRivalRequest: (rivalryId: string) => void;
  onEndRivalry: (rivalryId: string, endedByUserId: string) => void;
}

type TimelineFilter = 'all' | 'stats' | 'challenges' | 'ranks';

function UserAvatar({
  user,
  accentColor,
  size = 'md',
}: {
  user: DqrUser;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'lg'
      ? 'h-16 w-16 text-xl'
      : size === 'sm'
        ? 'h-10 w-10 text-sm'
        : 'h-12 w-12 text-base';

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (user.photoUrl) {
    return (
      <img
        src={user.photoUrl}
        alt={user.fullName}
        style={{ borderColor: `${accentColor}88` }}
        className={`${dims} shrink-0 rounded-xl border object-cover bg-[#100B10]`}
      />
    );
  }

  return (
    <div
      style={{
        borderColor: `${accentColor}66`,
        color: accentColor,
      }}
      className={`${dims} flex shrink-0 items-center justify-center rounded-xl border bg-[#100B10] font-mono font-bold`}
    >
      {initials || user.username.slice(0, 2).toUpperCase()}
    </div>
  );
}

function getEventVisual(type: RivalHistoryEventType) {
  switch (type) {
    case 'started':
      return { icon: Swords, label: 'RIVALRY BEGAN', color: '#E63946' };
    case 'xp':
      return { icon: Zap, label: 'XP EARNED', color: '#FCA5A5' };
    case 'territory':
      return { icon: Castle, label: 'TERRITORIES', color: '#F59E0B' };
    case 'streak':
      return { icon: Flame, label: 'STREAK', color: '#FB923C' };
    case 'questions':
      return { icon: BookOpen, label: 'QUESTIONS', color: '#10B981' };
    case 'challenge':
      return { icon: Award, label: 'CHALLENGE', color: '#FCA5A5' };
    case 'rank':
      return { icon: Crown, label: 'RANK CHANGE', color: '#FDE047' };
    case 'ended':
      return { icon: FlagIconProxy, label: 'CONCLUDED', color: '#D4D4D8' };
  }
}

function FlagIconProxy({ className }: { className?: string }) {
  return <History className={className} />;
}

export function RivalPanel({
  currentUser,
  users,
  ranks,
  territories,
  challenges,
  rivalries,
  duelMatches = [],
  weeklyTrackers = {},
  onSendRivalRequest,
  onRespondRivalRequest,
  onCancelRivalRequest,
  onEndRivalry,
}: RivalPanelProps) {
  const [viewMode, setViewMode] = useState<'current' | 'archive'>('current');
  const [searchQuery, setSearchQuery] = useState('');
  const [showChangeSearch, setShowChangeSearch] = useState(false);
  const [confirmEndId, setConfirmEndId] = useState<string | null>(null);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [selectedWagerXp, setSelectedWagerXp] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const userById = useMemo(() => {
    const map = new Map<string, DqrUser>();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  const activeRivalry = useMemo(
    () =>
      rivalries.find(
        (r) =>
          r.status === 'active' &&
          (r.requesterId === currentUser.id || r.recipientId === currentUser.id)
      ) || null,
    [rivalries, currentUser.id]
  );

  const incomingRequests = useMemo(
    () =>
      rivalries
        .filter(
          (r) => r.status === 'pending' && r.recipientId === currentUser.id
        )
        .sort((a, b) => b.createdAt - a.createdAt),
    [rivalries, currentUser.id]
  );

  const outgoingRequests = useMemo(
    () =>
      rivalries
        .filter(
          (r) => r.status === 'pending' && r.requesterId === currentUser.id
        )
        .sort((a, b) => b.createdAt - a.createdAt),
    [rivalries, currentUser.id]
  );

  const pastRivalries = useMemo(
    () =>
      rivalries
        .filter(
          (r) =>
            r.status === 'ended' &&
            (r.requesterId === currentUser.id ||
              r.recipientId === currentUser.id)
        )
        .sort((a, b) => (b.endedAt || b.createdAt) - (a.endedAt || a.createdAt)),
    [rivalries, currentUser.id]
  );

  const rivalUser = useMemo(() => {
    if (!activeRivalry) return null;
    const otherId =
      activeRivalry.requesterId === currentUser.id
        ? activeRivalry.recipientId
        : activeRivalry.requesterId;
    return userById.get(otherId) || null;
  }, [activeRivalry, currentUser.id, userById]);

  const myEarnedXp = useMemo(() => {
    if (!activeRivalry) return 0;
    return activeRivalry.requesterId === currentUser.id
      ? activeRivalry.requesterEarnedXp
      : activeRivalry.recipientEarnedXp;
  }, [activeRivalry, currentUser.id]);

  const rivalEarnedXp = useMemo(() => {
    if (!activeRivalry) return 0;
    return activeRivalry.requesterId === currentUser.id
      ? activeRivalry.recipientEarnedXp
      : activeRivalry.requesterEarnedXp;
  }, [activeRivalry, currentUser.id]);

  const myStats = useMemo(
    () => ({
      territories: countUserTerritories(currentUser.id, territories),
      xpEarned: myEarnedXp,
      streak: currentUser.streak,
      questions: parseQuestionsCount(
        currentUser.reportCard?.totalQuestionsStudied
      ),
    }),
    [currentUser, territories, myEarnedXp]
  );

  const rivalStats = useMemo(() => {
    if (!rivalUser) {
      return { territories: 0, xpEarned: 0, streak: 0, questions: 0 };
    }
    return {
      territories: countUserTerritories(rivalUser.id, territories),
      xpEarned: rivalEarnedXp,
      streak: rivalUser.streak,
      questions: parseQuestionsCount(
        rivalUser.reportCard?.totalQuestionsStudied
      ),
    };
  }, [rivalUser, territories, rivalEarnedXp]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().replace(/^@/, '').toLowerCase();
    const others = users.filter((u) => u.id !== currentUser.id);
    if (!q) return others;
    return others
      .filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aExact = a.username.toLowerCase().startsWith(q) ? 0 : 1;
        const bExact = b.username.toLowerCase().startsWith(q) ? 0 : 1;
        return aExact - bExact || a.username.localeCompare(b.username);
      });
  }, [users, currentUser.id, searchQuery]);

  const filteredHistory = useMemo(() => {
    if (!activeRivalry) return [];
    return activeRivalry.history.filter((ev) => {
      if (timelineFilter === 'all') return true;
      if (timelineFilter === 'challenges') return ev.type === 'challenge';
      if (timelineFilter === 'ranks') return ev.type === 'rank';
      return (
        ev.type === 'xp' ||
        ev.type === 'territory' ||
        ev.type === 'streak' ||
        ev.type === 'questions'
      );
    });
  }, [activeRivalry, timelineFilter]);

  const myRank = resolveRank(ranks, currentUser.rankId);
  const rivalRank = rivalUser ? resolveRank(ranks, rivalUser.rankId) : undefined;

  const handleSendClick = (target: DqrUser) => {
    const err = onSendRivalRequest(
      currentUser.id,
      target.id,
      selectedWagerXp
    );
    if (err) {
      setFeedback({ kind: 'err', text: err });
      return;
    }
    setFeedback({
      kind: 'ok',
      text:
        selectedWagerXp > 0
          ? `Rival challenge sent to @${target.username} with ${selectedWagerXp} XP friendly stakes!`
          : `Rival request sent to @${target.username}. Your rivalry will start once they accept.`,
    });
    setShowChangeSearch(false);
  };

  const handleAcceptClick = (rivalry: RivalRecord) => {
    const sender = userById.get(rivalry.requesterId);
    onRespondRivalRequest(rivalry.id, true);
    setConfirmEndId(null);
    setShowChangeSearch(false);
    setFeedback({
      kind: 'ok',
      text: sender
        ? `Rivalry active with @${sender.username}! Both XP earned counters begin at 0 XP today.`
        : 'Rivalry accepted and active!',
    });
  };

  const handleDeclineClick = (rivalry: RivalRecord) => {
    const sender = userById.get(rivalry.requesterId);
    onRespondRivalRequest(rivalry.id, false);
    setFeedback({
      kind: 'ok',
      text: sender
        ? `Declined rival request from @${sender.username}.`
        : 'Rival request declined.',
    });
  };

  const handleCancelOutgoing = (rivalry: RivalRecord) => {
    const target = userById.get(rivalry.recipientId);
    onCancelRivalRequest(rivalry.id);
    setFeedback({
      kind: 'ok',
      text: target
        ? `Cancelled outgoing request to @${target.username}.`
        : 'Outgoing request cancelled.',
    });
  };

  const handleConfirmEnd = (rivalry: RivalRecord) => {
    onEndRivalry(rivalry.id, currentUser.id);
    setConfirmEndId(null);
    setShowChangeSearch(false);
    setFeedback({
      kind: 'ok',
      text: 'Rivalry concluded. Your full progression timeline has been saved to Past Rivalries.',
    });
  };

  const statRows = [
    {
      key: 'territories',
      label: 'Total Territories Acquired',
      sub: 'Territories currently held in DQR',
      icon: Castle,
      youVal: myStats.territories,
      rivalVal: rivalStats.territories,
      format: (n: number) => `${n.toLocaleString()}`,
      unit: (n: number) => (n === 1 ? 'territory' : 'territories'),
    },
    {
      key: 'xpEarned',
      label: 'Total XP Earned',
      sub: 'Earned after rivalry started · Both began at 0 XP',
      icon: Zap,
      youVal: myStats.xpEarned,
      rivalVal: rivalStats.xpEarned,
      format: (n: number) => `${n.toLocaleString()} XP`,
      unit: () => 'since start',
    },
    {
      key: 'streak',
      label: 'Current Streak',
      sub: 'Consecutive days of active preparation',
      icon: Flame,
      youVal: myStats.streak,
      rivalVal: rivalStats.streak,
      format: (n: number) => `${n.toLocaleString()}`,
      unit: (n: number) => (n === 1 ? 'day' : 'days'),
    },
    {
      key: 'questions',
      label: 'Total Questions Completed',
      sub: 'Official cumulative figure from Report Card',
      icon: BookOpen,
      youVal: myStats.questions,
      rivalVal: rivalStats.questions,
      format: (n: number) => `${n.toLocaleString()}`,
      unit: () => 'questions',
    },
  ];

  // Baseline snapshot helper for active rivalry comparison
  const myBaseline = activeRivalry?.baselineStats
    ? activeRivalry.requesterId === currentUser.id
      ? activeRivalry.baselineStats.requester
      : activeRivalry.baselineStats.recipient
    : null;
  const rivalBaseline = activeRivalry?.baselineStats
    ? activeRivalry.requesterId === currentUser.id
      ? activeRivalry.baselineStats.recipient
      : activeRivalry.baselineStats.requester
    : null;

  const completedChallengeCounts = useMemo(() => {
    if (!activeRivalry || !rivalUser) return { mine: 0, theirs: 0 };
    const startTs = activeRivalry.startedAt || 0;
    const mineEvents = activeRivalry.history.filter(
      (h) =>
        h.type === 'challenge' &&
        h.actorUserId === currentUser.id &&
        h.timestamp >= startTs
    ).length;
    const theirEvents = activeRivalry.history.filter(
      (h) =>
        h.type === 'challenge' &&
        h.actorUserId === rivalUser.id &&
        h.timestamp >= startTs
    ).length;
    return {
      mine: mineEvents,
      theirs: theirEvents,
      totalCatalogMine: challenges.filter((c) =>
        c.completedByUserIds.includes(currentUser.id)
      ).length,
      totalCatalogTheirs: challenges.filter((c) =>
        c.completedByUserIds.includes(rivalUser.id)
      ).length,
    };
  }, [activeRivalry, rivalUser, challenges, currentUser.id]);

  const weeklyNemesisLedger = useMemo(() => {
    if (!activeRivalry || !rivalUser) return null;
    const weekStartDate = getMondayOfWeek(new Date());
    const weekStartTs = weekStartDate.getTime();
    const weekIso = getWeekStartIso(new Date());
    const weekLabel = formatWeekRangeLabel(weekIso);

    const myWeeklySummary = weeklyTrackers[currentUser.id]?.activeWeek;
    const rivalWeeklySummary = weeklyTrackers[rivalUser.id]?.activeWeek;

    const myWeeklyXp =
      myWeeklySummary && myWeeklySummary.weekStartIso === weekIso
        ? myWeeklySummary.xpEarned
        : 0;
    const rivalWeeklyXp =
      rivalWeeklySummary && rivalWeeklySummary.weekStartIso === weekIso
        ? rivalWeeklySummary.xpEarned
        : 0;

    // 1v1 Duels H2H (both weekly and all-time between these two players)
    const completedH2h = duelMatches.filter(
      (m) =>
        m.status === 'completed' &&
        ((m.challengerId === currentUser.id && m.opponentId === rivalUser.id) ||
          (m.challengerId === rivalUser.id && m.opponentId === currentUser.id))
    );
    const weeklyH2h = completedH2h.filter(
      (m) => (m.settledAt || m.createdAt) >= weekStartTs
    );

    const myDuelWinsAll = completedH2h.filter(
      (m) => m.winnerId === currentUser.id
    ).length;
    const rivalDuelWinsAll = completedH2h.filter(
      (m) => m.winnerId === rivalUser.id
    ).length;

    const myDuelWinsWeek = weeklyH2h.filter(
      (m) => m.winnerId === currentUser.id
    ).length;
    const rivalDuelWinsWeek = weeklyH2h.filter(
      (m) => m.winnerId === rivalUser.id
    ).length;

    const categories = [
      {
        label: 'Weekly XP Gained',
        mine: myWeeklyXp,
        theirs: rivalWeeklyXp,
        unit: 'XP',
      },
      {
        label: '1v1 Duels (Week)',
        mine: myDuelWinsWeek,
        theirs: rivalDuelWinsWeek,
        unit: 'W',
      },
      {
        label: 'Territories Held',
        mine: myStats.territories,
        theirs: rivalStats.territories,
        unit: '',
      },
      {
        label: 'Active Streak',
        mine: myStats.streak,
        theirs: rivalStats.streak,
        unit: 'd',
      },
    ];

    let myCats = 0;
    let rivalCats = 0;
    for (const c of categories) {
      if (c.mine > c.theirs) myCats += 1;
      else if (c.theirs > c.mine) rivalCats += 1;
    }

    return {
      weekLabel,
      categories,
      myCats,
      rivalCats,
      myDuelWinsAll,
      rivalDuelWinsAll,
      totalDuelsAll: completedH2h.length,
    };
  }, [
    activeRivalry,
    rivalUser,
    weeklyTrackers,
    currentUser.id,
    duelMatches,
    myStats.territories,
    rivalStats.territories,
    myStats.streak,
    rivalStats.streak,
  ]);

  const showFinder = !activeRivalry || showChangeSearch;

  return (
    <motion.div
      key="rival"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: RIVAL_EASE }}
      className="space-y-7"
    >
      {/* SECTION HEADER & VIEW CONTROLS */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#FCA5A5]/15 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[#FCA5A5]">
            Peer-to-Peer Accountability
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
            Friendly Rivalry
          </h2>
          <p className="mt-1 text-xs text-[#D4D4D8]/80">
            Challenge a peer in friendly competition. Track steady progress side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#FCA5A5]/15 bg-[#100B10] p-1">
            {(
              [
                {
                  id: 'current',
                  label:
                    incomingRequests.length > 0
                      ? `Overview & Requests (${incomingRequests.length})`
                      : 'Overview & Requests',
                },
                {
                  id: 'archive',
                  label: `Past Rivalries (${pastRivalries.length})`,
                },
              ] as const
            ).map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`relative rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'text-white' : 'text-[#D4D4D8]/75 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="rival-view-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#E63946] shadow-[0_4px_14px_rgba(230,57,70,0.35)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            feedback.kind === 'ok'
              ? 'border-[#FCA5A5]/35 bg-[#21131C] text-white'
              : 'border-[#E63946]/55 bg-[#2A1118] text-[#FCA5A5]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[#FCA5A5]" />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded p-1 text-[#D4D4D8] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
      {viewMode === 'current' ? (
        <motion.div
          key="rival-current"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: RIVAL_EASE }}
          className="space-y-7"
        >
          {/* PENDING REQUESTS (INCOMING + OUTGOING) */}
          {(incomingRequests.length > 0 || outgoingRequests.length > 0) && (
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Incoming Requests */}
              {incomingRequests.length > 0 && (
                <div className="rounded-2xl border border-[#E63946]/45 bg-[#21131C] p-5">
                  <div className="flex items-center justify-between border-b border-[#FCA5A5]/15 pb-3">
                    <div className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-[#FCA5A5]" />
                      <h3 className="font-mono text-xs font-bold tracking-wider text-[#FCA5A5] uppercase">
                        Incoming Rival Requests · {incomingRequests.length}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 divide-y divide-[#FCA5A5]/10">
                    {incomingRequests.map((req) => {
                      const sender = userById.get(req.requesterId);
                      if (!sender) return null;
                      const senderRank = resolveRank(ranks, sender.rankId);
                      return (
                        <div
                          key={req.id}
                          className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              user={sender}
                              accentColor={senderRank?.color || '#FCA5A5'}
                              size="sm"
                            />
                            <div>
                              <p className="text-sm font-semibold text-white">
                                {sender.fullName}{' '}
                                <span className="font-mono text-xs text-[#FCA5A5]">
                                  @{sender.username}
                                </span>
                              </p>
                              <p className="font-mono text-[11px] text-[#D4D4D8]/80">
                                <span style={{ color: senderRank?.color }}>
                                  {senderRank?.emblem} {senderRank?.name || 'Ranked'}
                                </span>{' '}
                                · Level {sender.level} · Sent{' '}
                                {formatRivalDate(req.createdAt)}
                              </p>
                              {(req.wagerXp || 0) > 0 && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                                  ⚡ Friendly Stakes: {req.wagerXp} XP
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAcceptClick(req)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-3.5 py-1.5 font-mono text-xs font-bold text-white hover:bg-[#f04956] cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeclineClick(req)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-1.5 font-mono text-xs font-semibold text-[#D4D4D8] hover:border-[#FCA5A5]/45 hover:text-white cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {activeRivalry && (
                    <p className="mt-3 border-t border-[#FCA5A5]/15 pt-2.5 text-[11px] text-[#D4D4D8]/75">
                      Accepting a new request concludes your current rivalry cleanly and keeps its full timeline in Past Rivalries.
                    </p>
                  )}
                </div>
              )}

              {/* Outgoing Requests */}
              {outgoingRequests.length > 0 && (
                <div className="rounded-2xl border border-[#D4D4D8]/25 bg-[#21131C] p-5">
                  <div className="flex items-center justify-between border-b border-[#FCA5A5]/15 pb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#D4D4D8]" />
                      <h3 className="font-mono text-xs font-bold tracking-wider text-[#D4D4D8] uppercase">
                        Outgoing Requests · {outgoingRequests.length}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 divide-y divide-[#FCA5A5]/10">
                    {outgoingRequests.map((req) => {
                      const target = userById.get(req.recipientId);
                      if (!target) return null;
                      const targetRank = resolveRank(ranks, target.rankId);
                      return (
                        <div
                          key={req.id}
                          className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              user={target}
                              accentColor={targetRank?.color || '#D4D4D8'}
                              size="sm"
                            />
                            <div>
                              <p className="text-sm font-semibold text-white">
                                {target.fullName}{' '}
                                <span className="font-mono text-xs text-[#D4D4D8]">
                                  @{target.username}
                                </span>
                              </p>
                              <p className="font-mono text-[11px] text-[#D4D4D8]/75">
                                Waiting for @{target.username} to accept ·{' '}
                                {formatRivalDate(req.createdAt)}
                              </p>
                              {(req.wagerXp || 0) > 0 && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                                  ⚡ Proposed Stakes: {req.wagerXp} XP
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCancelOutgoing(req)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-1.5 font-mono text-xs font-semibold text-[#D4D4D8] hover:border-[#FCA5A5]/45 hover:text-white shrink-0 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Cancel Request</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ACTIVE RIVALRY SECTION */}
          {activeRivalry && rivalUser && (
            <div className="space-y-6">
              {/* Encouraging Banner & Rivalry Controls */}
              <div className="rounded-2xl border border-[#E63946]/35 bg-gradient-to-br from-[#2A1420] via-[#21131C] to-[#160C13] p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-[11px] font-bold tracking-wider text-[#FCA5A5] uppercase">
                        Active Friendly Rivalry · Since{' '}
                        {formatRivalDate(
                          activeRivalry.startedAt || activeRivalry.createdAt
                        )}
                      </p>
                      {(activeRivalry.wagerXp || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                          ⚡ {activeRivalry.wagerXp} XP Stakes
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-[#D4D4D8]">
                      {getOverallEncouragement(
                        myStats,
                        rivalStats,
                        rivalUser.username
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowChangeSearch((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5]/35 bg-[#100B10] px-3.5 py-2 font-mono text-xs font-semibold text-[#FCA5A5] hover:border-[#E63946] hover:text-white cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        {showChangeSearch ? 'Close Search' : 'Change Rival'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmEndId((prev) =>
                          prev === activeRivalry.id ? null : activeRivalry.id
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] px-3.5 py-2 font-mono text-xs font-semibold text-[#D4D4D8] hover:border-[#FCA5A5]/45 hover:text-white cursor-pointer"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>End Rivalry</span>
                    </button>
                  </div>
                </div>

                {/* Inline Confirmation for End Rivalry */}
                {confirmEndId === activeRivalry.id && (
                  <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#E63946]/45 bg-[#100B10]/90 p-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-[#D4D4D8]">
                      Conclude your active rivalry with{' '}
                      <span className="font-mono font-bold text-white">
                        @{rivalUser.username}
                      </span>
                      ? Your full stats snapshot and timeline will stay saved in Past Rivalries.
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleConfirmEnd(activeRivalry)}
                        className="rounded-lg bg-[#E63946] px-3.5 py-1.5 font-mono text-xs font-bold text-white hover:bg-[#f04956] cursor-pointer"
                      >
                        Yes, Conclude Rivalry
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmEndId(null)}
                        className="rounded-lg border border-[#FCA5A5]/20 px-3 py-1.5 font-mono text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
                      >
                        Keep Going
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* CRIMSON VS GOLD SPLIT-SCREEN RIVALRY CLASH HEADER */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: RIVAL_EASE }}
                className="relative overflow-hidden rounded-3xl border border-[#d4af37]/35 bg-gradient-to-r from-[#2b0d17] via-[#120b12] to-[#261a08] p-5 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[radial-gradient(ellipse_at_left,rgba(230,57,70,0.2),transparent_68%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(ellipse_at_right,rgba(212,175,55,0.2),transparent_68%)]"
                />

                <div className="relative z-10 grid items-center gap-5 lg:grid-cols-[1fr_auto_1fr]">
                  {/* LEFT FIGHTER · YOU (CRIMSON) */}
                  <div className="flex items-center gap-4 rounded-2xl border border-[#E63946]/45 bg-[#1b0c14]/85 p-4 backdrop-blur-md">
                    <UserAvatar
                      user={currentUser}
                      accentColor={myRank?.color || '#E63946'}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#FCA5A5] uppercase">
                        Challenger · Crimson Corner
                      </p>
                      <h3 className="truncate font-display text-xl font-extrabold text-white">
                        {currentUser.fullName}
                      </h3>
                      <p className="font-mono text-xs text-[#E63946]">
                        @{currentUser.username}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                        <span
                          className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-bold"
                          style={{ color: myRank?.color || '#FCA5A5' }}
                        >
                          {myRank?.emblem} {myRank?.name || 'Ranked'}
                        </span>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-bold text-white tabular-nums">
                          Lv.{currentUser.level}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 font-bold text-rose-200 tabular-nums">
                          <Flame className="h-3 w-3" />
                          {currentUser.streak}d
                        </span>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-[#D4D4D8] tabular-nums">
                          {currentUser.xp.toLocaleString()} XP
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* CENTER VS CLASH CREST */}
                  <div className="flex flex-col items-center justify-center px-2 text-center">
                    <motion.div
                      animate={{ scale: [1, 1.07, 1], rotate: [-2, 2, -2] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#f8e6a0]/55 bg-gradient-to-br from-[#E63946]/35 via-[#181016] to-[#d4af37]/35 shadow-[0_0_28px_rgba(212,175,55,0.28)]"
                    >
                      <Swords className="h-6 w-6 text-[#f8e6a0]" />
                    </motion.div>
                    <span className="mt-1.5 font-display text-sm font-black tracking-[0.22em] text-[#f8e6a0] uppercase">
                      VS
                    </span>
                    {weeklyNemesisLedger && weeklyNemesisLedger.totalDuelsAll > 0 && (
                      <span className="mt-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-neutral-200 tabular-nums">
                        1v1 H2H {weeklyNemesisLedger.myDuelWinsAll}–{weeklyNemesisLedger.rivalDuelWinsAll}
                      </span>
                    )}
                    <span className="mt-1 font-mono text-[10px] text-neutral-300 tabular-nums">
                      {currentUser.xp === rivalUser.xp
                        ? 'Dead Even XP'
                        : currentUser.xp > rivalUser.xp
                          ? `You +${(currentUser.xp - rivalUser.xp).toLocaleString()} XP`
                          : `@${rivalUser.username} +${(rivalUser.xp - currentUser.xp).toLocaleString()} XP`}
                    </span>
                  </div>

                  {/* RIGHT FIGHTER · RIVAL (GOLD) */}
                  <div className="flex items-center gap-4 rounded-2xl border border-[#d4af37]/45 bg-[#1b150b]/85 p-4 backdrop-blur-md">
                    <UserAvatar
                      user={rivalUser}
                      accentColor={rivalRank?.color || '#d4af37'}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#f8e6a0] uppercase">
                        Personal Rival · Gold Corner
                      </p>
                      <h3 className="truncate font-display text-xl font-extrabold text-white">
                        {rivalUser.fullName}
                      </h3>
                      <p className="font-mono text-xs text-[#d4af37]">
                        @{rivalUser.username}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                        <span
                          className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-bold"
                          style={{ color: rivalRank?.color || '#f8e6a0' }}
                        >
                          {rivalRank?.emblem} {rivalRank?.name || 'Ranked'}
                        </span>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-bold text-white tabular-nums">
                          Lv.{rivalUser.level}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-bold text-amber-200 tabular-nums">
                          <Flame className="h-3 w-3" />
                          {rivalUser.streak}d
                        </span>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-[#D4D4D8] tabular-nums">
                          {rivalUser.xp.toLocaleString()} XP
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* WEEKLY NEMESIS LEDGER */}
              {weeklyNemesisLedger && (
                <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#231510] via-[#1c1018] to-[#120b12] p-6">
                  <div className="flex flex-col justify-between gap-3 border-b border-amber-400/15 pb-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Crown className="h-4 w-4 text-[#fde047]" />
                        <h3 className="font-mono text-xs font-bold tracking-wider text-[#fde68a] uppercase">
                          Weekly Nemesis Ledger · {weeklyNemesisLedger.weekLabel}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-[#D4D4D8]/80">
                        Live 4-pillar weekly dominance &amp; all-time 1v1 Arena H2H ({weeklyNemesisLedger.myDuelWinsAll}W – {weeklyNemesisLedger.rivalDuelWinsAll}L across {weeklyNemesisLedger.totalDuelsAll} duels).
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-amber-400/35 bg-black/40 px-3.5 py-2 text-right font-mono">
                      <span className="block text-[10px] text-white/60 uppercase">
                        Weekly Score
                      </span>
                      <span className="text-sm font-extrabold text-[#fde68a] tabular-nums">
                        {weeklyNemesisLedger.myCats} – {weeklyNemesisLedger.rivalCats}{' '}
                        <span className="text-[11px] font-semibold">
                          {weeklyNemesisLedger.myCats > weeklyNemesisLedger.rivalCats
                            ? '· Leading'
                            : weeklyNemesisLedger.rivalCats > weeklyNemesisLedger.myCats
                              ? '· Chasing'
                              : '· Tied'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {weeklyNemesisLedger.categories.map((cat) => {
                      const leading = cat.mine > cat.theirs;
                      const behind = cat.theirs > cat.mine;
                      return (
                        <div
                          key={cat.label}
                          className="rounded-xl border border-white/10 bg-[#100B10]/85 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-semibold text-[#D4D4D8]/75 uppercase">
                              {cat.label}
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold ${
                                leading
                                  ? 'text-emerald-300'
                                  : behind
                                    ? 'text-[#FCA5A5]'
                                    : 'text-amber-200'
                              }`}
                            >
                              {leading ? 'YOU LEAD' : behind ? 'BEHIND' : 'EVEN'}
                            </span>
                          </div>
                          <p className="mt-2 font-mono text-sm font-bold tabular-nums text-white">
                            <span className="text-[#FCA5A5]">
                              {cat.mine.toLocaleString()}
                              {cat.unit}
                            </span>{' '}
                            <span className="text-white/40 text-xs">vs</span>{' '}
                            <span className="text-[#D4D4D8]">
                              {cat.theirs.toLocaleString()}
                              {cat.unit}
                            </span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* FOUR CORE STATISTICS SIDE-BY-SIDE */}
              <div className="overflow-hidden rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FCA5A5]/15 bg-[#160C13] px-6 py-4">
                  <div>
                    <h3 className="font-mono text-sm font-bold tracking-wider text-white uppercase">
                      Head-to-Head Progress Comparison
                    </h3>
                    <p className="text-xs text-[#D4D4D8]/75">
                      Same measurement &amp; time scope applied equally to both rivals.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs">
                    <span className="flex items-center gap-1.5 text-[#FCA5A5]">
                      <span className="h-2 w-2 rounded-xs bg-[#E63946]" />
                      @{currentUser.username}
                    </span>
                    <span className="flex items-center gap-1.5 text-[#D4D4D8]">
                      <span className="h-2 w-2 rounded-xs bg-[#D4D4D8]" />
                      @{rivalUser.username}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[#FCA5A5]/10">
                  {statRows.map((stat) => {
                    const Icon = stat.icon;
                    const maxVal = Math.max(stat.youVal, stat.rivalVal, 1);
                    const youPct = Math.round((stat.youVal / maxVal) * 100);
                    const rivalPct = Math.round((stat.rivalVal / maxVal) * 100);
                    const diff = Math.abs(stat.youVal - stat.rivalVal);
                    const status: 'you' | 'rival' | 'tie' =
                      stat.youVal > stat.rivalVal
                        ? 'you'
                        : stat.rivalVal > stat.youVal
                          ? 'rival'
                          : 'tie';

                    const formattedDiff =
                      stat.key === 'xpEarned'
                        ? `${diff.toLocaleString()} XP`
                        : `${diff.toLocaleString()} ${stat.unit(diff)}`;

                    return (
                      <div key={stat.key} className="px-6 py-5">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FCA5A5]/20 bg-[#100B10] text-[#FCA5A5]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="font-display text-base font-bold text-white">
                                {stat.label}
                              </h4>
                              <p className="text-xs text-[#D4D4D8]/75">
                                {stat.sub}
                              </p>
                            </div>
                          </div>

                          {/* Friendly Ahead Indicator */}
                          <div className="font-mono text-xs font-semibold">
                            {status === 'you' && (
                              <span className="inline-flex items-center gap-1 text-[#FCA5A5]">
                                <ArrowUpRight className="h-3.5 w-3.5 text-[#E63946]" />
                                You are ahead by +{formattedDiff}
                              </span>
                            )}
                            {status === 'rival' && (
                              <span className="inline-flex items-center gap-1 text-[#D4D4D8]">
                                <TrendingUp className="h-3.5 w-3.5" />
                                @{rivalUser.username} ahead by +{formattedDiff} · Closing the gap
                              </span>
                            )}
                            {status === 'tie' && (
                              <span className="inline-flex items-center gap-1 text-emerald-400">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Tied · Even pace
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dual Comparison Bars */}
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {/* Your Bar */}
                          <div className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-3">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-mono text-[11px] text-[#D4D4D8]/80">
                                @{currentUser.username}
                              </span>
                              <span
                                className={`font-mono text-lg font-bold tabular-nums ${
                                  status === 'you'
                                    ? 'text-[#FCA5A5]'
                                    : 'text-white'
                                }`}
                              >
                                {stat.format(stat.youVal)}{' '}
                                {stat.key !== 'xpEarned' && (
                                  <span className="text-xs font-normal text-[#D4D4D8]/75">
                                    {stat.unit(stat.youVal)}
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                style={{ width: `${youPct}%` }}
                                className="h-full rounded-full bg-[#E63946] transition-all duration-500"
                              />
                            </div>
                          </div>

                          {/* Rival Bar */}
                          <div className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-3">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-mono text-[11px] text-[#D4D4D8]/80">
                                @{rivalUser.username}
                              </span>
                              <span
                                className={`font-mono text-lg font-bold tabular-nums ${
                                  status === 'rival'
                                    ? 'text-[#D4D4D8]'
                                    : 'text-white'
                                }`}
                              >
                                {stat.format(stat.rivalVal)}{' '}
                                {stat.key !== 'xpEarned' && (
                                  <span className="text-xs font-normal text-[#D4D4D8]/75">
                                    {stat.unit(stat.rivalVal)}
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                style={{ width: `${rivalPct}%` }}
                                className="h-full rounded-full bg-[#D4D4D8] transition-all duration-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIVAL HISTORY TIMELINE */}
              <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6">
                <div className="flex flex-col justify-between gap-4 border-b border-[#FCA5A5]/15 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-mono text-sm font-bold tracking-wider text-white uppercase">
                      Rivalry Progression Timeline
                    </h3>
                    <p className="mt-0.5 text-xs text-[#D4D4D8]/75">
                      Changes in the four metrics, completed System challenges, and rank progressions over time.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Events' },
                        { id: 'stats', label: 'Stat Updates' },
                        { id: 'challenges', label: 'Challenges' },
                        { id: 'ranks', label: 'Rank Changes' },
                      ] as { id: TimelineFilter; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTimelineFilter(f.id)}
                        className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                          timelineFilter === f.id
                            ? 'border-[#E63946] bg-[#E63946]/20 text-white'
                            : 'border-[#FCA5A5]/15 bg-[#100B10] text-[#D4D4D8]/80 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Start vs Now Summary */}
                {myBaseline && rivalBaseline && (
                  <div className="mt-4 grid gap-3 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-4 text-xs sm:grid-cols-3">
                    <div>
                      <p className="font-mono text-[10px] font-bold text-[#D4D4D8]/70 uppercase">
                        At Rivalry Start
                      </p>
                      <p className="mt-1 font-mono text-[#D4D4D8] tabular-nums">
                        @{currentUser.username}: {myBaseline.territories}T · 0 XP ·{' '}
                        {myBaseline.streak}d · {myBaseline.questions.toLocaleString()}Q
                      </p>
                      <p className="mt-0.5 font-mono text-[#D4D4D8] tabular-nums">
                        @{rivalUser.username}: {rivalBaseline.territories}T · 0 XP ·{' '}
                        {rivalBaseline.streak}d ·{' '}
                        {rivalBaseline.questions.toLocaleString()}Q
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] font-bold text-[#D4D4D8]/70 uppercase">
                        Challenges Completed (Since Start)
                      </p>
                      <p className="mt-1 font-mono text-[#FCA5A5] tabular-nums">
                        @{currentUser.username}: {completedChallengeCounts.mine}{' '}
                        since start ({completedChallengeCounts.totalCatalogMine} total)
                      </p>
                      <p className="mt-0.5 font-mono text-[#D4D4D8] tabular-nums">
                        @{rivalUser.username}: {completedChallengeCounts.theirs}{' '}
                        since start ({completedChallengeCounts.totalCatalogTheirs} total)
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] font-bold text-[#D4D4D8]/70 uppercase">
                        Current Standing
                      </p>
                      <p className="mt-1 font-mono text-white tabular-nums">
                        @{currentUser.username}: {myStats.territories}T ·{' '}
                        {myStats.xpEarned.toLocaleString()} XP · {myStats.streak}d ·{' '}
                        {myStats.questions.toLocaleString()}Q
                      </p>
                      <p className="mt-0.5 font-mono text-[#D4D4D8] tabular-nums">
                        @{rivalUser.username}: {rivalStats.territories}T ·{' '}
                        {rivalStats.xpEarned.toLocaleString()} XP ·{' '}
                        {rivalStats.streak}d ·{' '}
                        {rivalStats.questions.toLocaleString()}Q
                      </p>
                    </div>
                  </div>
                )}

                {/* Chronological Event List */}
                <div className="mt-5 space-y-3">
                  {filteredHistory.length === 0 ? (
                    <div className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-6 text-center text-xs text-[#D4D4D8]/75">
                      No events match this filter yet. Complete challenges, earn XP, or climb streaks to populate this timeline.
                    </div>
                  ) : (
                    filteredHistory.map((ev: RivalHistoryEvent) => {
                      const vis = getEventVisual(ev.type);
                      const EvIcon = vis.icon;
                      return (
                        <div
                          key={ev.id}
                          className="flex items-start gap-3.5 rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-4"
                        >
                          <div
                            style={{
                              borderColor: `${vis.color}55`,
                              color: vis.color,
                            }}
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-[#21131C]"
                          >
                            <EvIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                              <span
                                style={{ color: vis.color }}
                                className="font-bold uppercase"
                              >
                                {vis.label}
                              </span>
                              <span className="text-[#D4D4D8]/70 tabular-nums">
                                {formatRivalTimestamp(ev.timestamp)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-white">
                              {ev.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#D4D4D8]/80">
                              {ev.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* EMPTY STATE + USERNAME SEARCH PANEL */}
          {showFinder && (
            <div className="rounded-2xl border border-[#FCA5A5]/20 bg-[#21131C] p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-[#FCA5A5]/15 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-mono text-base font-bold text-white">
                    {activeRivalry
                      ? 'CHANGE YOUR CURRENT RIVAL'
                      : 'CHOOSE A PERSONAL RIVAL'}
                  </h3>
                  <p className="mt-1 text-xs text-[#D4D4D8]/80">
                    {activeRivalry
                      ? 'Search by username to invite a new rival. Once accepted, your current rivalry wraps up smoothly and this new matchup starts at 0 XP earned.'
                      : 'Search for another DQR member by username and send a friendly rival request. The rivalry begins once they accept.'}
                  </p>
                </div>

                {activeRivalry && (
                  <button
                    type="button"
                    onClick={() => setShowChangeSearch(false)}
                    className="self-start rounded-lg border border-[#FCA5A5]/20 px-3 py-1.5 font-mono text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
                  >
                    Cancel Search
                  </button>
                )}
              </div>

              {/* Wager Stake Selector */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCA5A5]/15 bg-[#100B10]/80 px-4 py-3">
                <div>
                  <p className="font-mono text-[11px] font-bold text-[#fde68a] uppercase">
                    Optional Rivalry XP Wager
                  </p>
                  <p className="text-[11px] text-[#D4D4D8]/75">
                    When concluded with an XP gap of 50+ XP, stakes transfer from runner-up to winner.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 100, 250, 500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setSelectedWagerXp(amt)}
                      className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition-colors cursor-pointer ${
                        selectedWagerXp === amt
                          ? 'border-amber-400 bg-amber-500/20 text-[#fde68a]'
                          : 'border-white/15 bg-black/40 text-white/70 hover:text-white'
                      }`}
                    >
                      {amt === 0 ? 'Friendly (0 XP)' : `${amt} XP`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Input */}
              <div className="relative mt-4">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4D4D8]/60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search user by @username (e.g., aarav, sujata, dijan)..."
                  className="w-full rounded-xl border border-[#FCA5A5]/20 bg-[#100B10] py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#D4D4D8]/50 focus:border-[#E63946] focus:outline-none"
                />
              </div>

              {/* Candidate Directory */}
              <div className="mt-4 divide-y divide-[#FCA5A5]/10">
                {filteredCandidates.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#D4D4D8]/75">
                    No users matched “{searchQuery}”. Try searching another username.
                  </p>
                ) : (
                  filteredCandidates.map((candidate) => {
                    const candRank = resolveRank(ranks, candidate.rankId);
                    const isCurrentRival = rivalUser?.id === candidate.id;
                    const outgoingPending = outgoingRequests.find(
                      (r) => r.recipientId === candidate.id
                    );
                    const incomingPending = incomingRequests.find(
                      (r) => r.requesterId === candidate.id
                    );

                    return (
                      <div
                        key={candidate.id}
                        className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3.5">
                          <UserAvatar
                            user={candidate}
                            accentColor={candRank?.color || '#FCA5A5'}
                            size="md"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-base font-bold text-white">
                                {candidate.fullName}
                              </span>
                              <span className="font-mono text-xs text-[#FCA5A5]">
                                @{candidate.username}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-[#D4D4D8]/80">
                              <span style={{ color: candRank?.color }}>
                                {candRank?.emblem}{' '}
                                {candRank?.name || 'Ranked'}
                              </span>{' '}
                              · Level {candidate.level} · {candidate.streak}d streak
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isCurrentRival ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E63946]/45 bg-[#E63946]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#FCA5A5]">
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>Current Rival</span>
                            </span>
                          ) : incomingPending ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleAcceptClick(incomingPending)
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-3.5 py-1.5 font-mono text-xs font-bold text-white hover:bg-[#f04956] cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Accept Their Request</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeclineClick(incomingPending)
                                }
                                className="rounded-lg border border-[#FCA5A5]/20 px-3 py-1.5 font-mono text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
                              >
                                Decline
                              </button>
                            </>
                          ) : outgoingPending ? (
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[#FCA5A5]">
                                Request Sent
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCancelOutgoing(outgoingPending)
                                }
                                className="rounded-lg border border-[#FCA5A5]/20 bg-[#100B10] px-3 py-1.5 font-mono text-xs text-[#D4D4D8] hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSendClick(candidate)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E63946] px-4 py-2 font-mono text-xs font-bold text-white shadow-[0_6px_18px_rgba(230,57,70,0.28)] hover:bg-[#f04956] cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5" />
                              <span>Send Rival Request</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </motion.div>
      ) : (
        /* ================= PAST RIVALRIES ARCHIVE ================= */
        <motion.div
          key="rival-archive"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: RIVAL_EASE }}
          className="space-y-5"
        >
          {pastRivalries.length === 0 ? (
            <div className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-12 text-center">
              <p className="font-mono text-sm font-semibold text-white">
                No Past Rivalries Yet
              </p>
              <p className="mt-1.5 text-xs text-[#D4D4D8]/80">
                Completed or concluded rivalries and their full timelines will appear here.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('current')}
                className="mt-4 rounded-xl bg-[#E63946] px-4 py-2 font-mono text-xs font-bold text-white hover:bg-[#f04956] cursor-pointer"
              >
                Back to Active Rivalry
              </button>
            </div>
          ) : (
            pastRivalries.map((past) => {
              const otherId =
                past.requesterId === currentUser.id
                  ? past.recipientId
                  : past.requesterId;
              const pastOther = userById.get(otherId);
              const pastOtherRank = pastOther
                ? resolveRank(ranks, pastOther.rankId)
                : undefined;
              const isReq = past.requesterId === currentUser.id;
              const mySnap = past.finalStats
                ? isReq
                  ? past.finalStats.requester
                  : past.finalStats.recipient
                : null;
              const theirSnap = past.finalStats
                ? isReq
                  ? past.finalStats.recipient
                  : past.finalStats.requester
                : null;

              return (
                <div
                  key={past.id}
                  className="rounded-2xl border border-[#FCA5A5]/15 bg-[#21131C] p-6"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#FCA5A5]/15 pb-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      {pastOther ? (
                        <UserAvatar
                          user={pastOther}
                          accentColor={pastOtherRank?.color || '#D4D4D8'}
                          size="sm"
                        />
                      ) : null}
                      <div>
                        <p className="font-display text-lg font-bold text-white">
                          vs {pastOther?.fullName || 'Former Competitor'}{' '}
                          {pastOther && (
                            <span className="font-mono text-xs text-[#FCA5A5]">
                              @{pastOther.username}
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-[#D4D4D8]/75">
                          {formatRivalDate(past.startedAt || past.createdAt)} →{' '}
                          {formatRivalDate(past.endedAt || past.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#D4D4D8]/80">
                      CONCLUDED · {past.history.length} EVENTS
                    </span>
                  </div>

                  {mySnap && theirSnap && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-4">
                      {[
                        {
                          label: 'Territories',
                          a: mySnap.territories,
                          b: theirSnap.territories,
                        },
                        {
                          label: 'XP Earned',
                          a: mySnap.xpEarned,
                          b: theirSnap.xpEarned,
                          suffix: ' XP',
                        },
                        {
                          label: 'Streak',
                          a: mySnap.streak,
                          b: theirSnap.streak,
                          suffix: 'd',
                        },
                        {
                          label: 'Questions',
                          a: mySnap.questions,
                          b: theirSnap.questions,
                        },
                      ].map((m) => (
                        <div
                          key={m.label}
                          className="rounded-xl border border-[#FCA5A5]/12 bg-[#100B10] p-3"
                        >
                          <p className="font-mono text-[10px] text-[#D4D4D8]/70 uppercase">
                            {m.label}
                          </p>
                          <p className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                            <span className="text-[#FCA5A5]">
                              {m.a.toLocaleString()}
                              {m.suffix || ''}
                            </span>{' '}
                            <span className="text-[#D4D4D8]/60">vs</span>{' '}
                            <span className="text-[#D4D4D8]">
                              {m.b.toLocaleString()}
                              {m.suffix || ''}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {past.history.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {past.history.slice(0, 8).map((ev) => {
                        const vis = getEventVisual(ev.type);
                        return (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#100B10] px-3.5 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                style={{ color: vis.color }}
                                className="font-mono text-[10px] font-bold uppercase"
                              >
                                {vis.label}
                              </span>
                              <span className="font-medium text-white">
                                {ev.title}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#D4D4D8]/70 tabular-nums">
                              {formatRivalTimestamp(ev.timestamp)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}
