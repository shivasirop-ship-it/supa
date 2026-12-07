import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  History,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  ConnectDailyQuest,
  ConnectProgressionAudit,
  ConnectQuestDailyProgress,
  ConnectQuestStatus,
  DqrUser,
  SystemConfig,
} from '../../types';
import {
  addDaysToIso,
  computeQuestDailyTargetForDate,
  computeQuestMetrics,
  formatCountdownHms,
  formatShortDate,
} from '../../utils/connectHelpers';
import { getLocalDayKey } from '../../utils/yearEndHelpers';
import { parseQuestionsCount } from '../../utils/rivalHelpers';
import { ConnectAvatar } from './ConnectSharedUi';
import { useClubTheme } from '../../utils/clubTheme';
import { hasPermission } from '../../utils/rbac';

interface ConnectDailyQuestViewProps {
  currentUser: DqrUser;
  users: DqrUser[];
  quests: ConnectDailyQuest[];
  questDailyProgress: ConnectQuestDailyProgress[];
  progressionAudit: ConnectProgressionAudit[];
  systemConfig: SystemConfig;
  defaultWindowHours: number;
  onCreateQuest: (
    payload: Omit<
      ConnectDailyQuest,
      | 'id'
      | 'currentDailyTarget'
      | 'totalCompleted'
      | 'status'
      | 'completedAt'
      | 'xpEarnedTotal'
      | 'dailyWindowStartedAt'
      | 'createdAt'
      | 'updatedAt'
    >
  ) => Promise<void>;
  onUpdateQuestStatus: (
    questId: string,
    status: ConnectQuestStatus
  ) => Promise<void>;
  onLogDailyCompletion: (
    questId: string,
    progressDate: string,
    completedCount: number,
    note: string
  ) => Promise<boolean>;
}

interface ChartPoint {
  label: string;
  value: number;
  secondary?: number;
  hint: string;
}

function MiniSvgBarChart({
  title,
  subtitle,
  points,
  barColor = '#3b82f6',
  maxOverride,
  unit = '',
}: {
  title: string;
  subtitle: string;
  points: ChartPoint[];
  barColor?: string;
  maxOverride?: number;
  unit?: string;
}) {
  const { theme } = useClubTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal =
    maxOverride ??
    Math.max(1, ...points.map((p) => Math.max(p.value, p.secondary ?? 0)));

  return (
    <div className={`rounded-2xl border p-4 ${theme.panelClass}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className={`text-xs font-bold ${theme.headingClass}`}>{title}</h4>
          <p className={`text-[11px] ${theme.mutedTextClass}`}>{subtitle}</p>
        </div>
        {hoveredIdx !== null && points[hoveredIdx] && (
          <span className={`font-mono text-[11px] font-semibold tabular-nums ${theme.accentTextClass}`}>
            {points[hoveredIdx].hint}
          </span>
        )}
      </div>

      {points.length === 0 ? (
        <div className={`mt-4 flex h-36 items-center justify-center rounded-xl border border-dashed text-xs ${theme.panelAltClass} ${theme.mutedTextClass}`}>
          No logged records yet
        </div>
      ) : (
        <div className="mt-4">
          <svg viewBox="0 0 320 120" className="h-36 w-full overflow-visible">
            {[0.25, 0.5, 0.75, 1].map((frac) => (
              <line
                key={frac}
                x1={0}
                x2={320}
                y1={105 - frac * 90}
                y2={105 - frac * 90}
                stroke={theme.isLight ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.14)'}
                strokeDasharray="3 3"
              />
            ))}
            {points.map((pt, i) => {
              const slotW = 320 / Math.max(1, points.length);
              const barW = Math.min(26, Math.max(6, slotW * 0.58));
              const x = i * slotW + (slotW - barW) / 2;
              const h = Math.max(2, (pt.value / maxVal) * 90);
              const y = 105 - h;
              const secH =
                pt.secondary !== undefined
                  ? Math.max(2, (pt.secondary / maxVal) * 90)
                  : null;
              return (
                <g
                  key={pt.label + i}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {secH !== null && (
                    <rect
                      x={x - 2}
                      y={105 - secH}
                      width={barW + 4}
                      height={secH}
                      rx={3}
                      fill={theme.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)'}
                    />
                  )}
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={3}
                    fill={
                      hoveredIdx === i
                        ? '#60a5fa'
                        : pt.value >= 100 && unit === '%'
                          ? '#10b981'
                          : barColor
                    }
                  />
                  {(points.length <= 10 || i % Math.ceil(points.length / 6) === 0) && (
                    <text
                      x={x + barW / 2}
                      y={118}
                      textAnchor="middle"
                      fill={theme.isLight ? '#475569' : '#94a3b8'}
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

function MiniSvgAreaChart({
  title,
  subtitle,
  points,
  strokeColor = '#38bdf8',
  maxOverride,
}: {
  title: string;
  subtitle: string;
  points: ChartPoint[];
  strokeColor?: string;
  maxOverride?: number;
}) {
  const { theme } = useClubTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = maxOverride ?? Math.max(1, ...points.map((p) => p.value));

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1 ? 160 : (idx / Math.max(1, points.length - 1)) * 300 + 10;
    const y = 102 - (pt.value / maxVal) * 86;
    return { x, y, pt };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `M ${coords[0].x},102 ` +
        coords.map((c) => `L ${c.x},${c.y}`).join(' ') +
        ` L ${coords[coords.length - 1].x},102 Z`
      : '';

  return (
    <div className={`rounded-2xl border p-4 ${theme.panelClass}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className={`text-xs font-bold ${theme.headingClass}`}>{title}</h4>
          <p className={`text-[11px] ${theme.mutedTextClass}`}>{subtitle}</p>
        </div>
        {hoveredIdx !== null && points[hoveredIdx] && (
          <span className={`font-mono text-[11px] font-semibold tabular-nums ${theme.accentTextClass}`}>
            {points[hoveredIdx].hint}
          </span>
        )}
      </div>

      {points.length === 0 ? (
        <div className={`mt-4 flex h-36 items-center justify-center rounded-xl border border-dashed text-xs ${theme.panelAltClass} ${theme.mutedTextClass}`}>
          No progression data logged yet
        </div>
      ) : (
        <div className="mt-4">
          <svg viewBox="0 0 320 120" className="h-36 w-full overflow-visible">
            {[0.25, 0.5, 0.75, 1].map((frac) => (
              <line
                key={frac}
                x1={0}
                x2={320}
                y1={102 - frac * 86}
                y2={102 - frac * 86}
                stroke={theme.isLight ? 'rgba(15,23,42,0.1)' : 'rgba(148,163,184,0.14)'}
                strokeDasharray="3 3"
              />
            ))}
            <defs>
              <linearGradient id={`area-${title.replace(/\W/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.38" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {coords.length > 1 && (
              <>
                <path
                  d={areaPath}
                  fill={`url(#area-${title.replace(/\W/g, '')})`}
                />
                <polyline
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polyline}
                />
              </>
            )}
            {coords.map((c, idx) => (
              <g
                key={c.pt.label + idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={hoveredIdx === idx ? 5 : 3.2}
                  fill={strokeColor}
                  stroke={theme.isLight ? '#ffffff' : '#081020'}
                  strokeWidth="1.5"
                />
                {(coords.length <= 8 || idx === 0 || idx === coords.length - 1) && (
                  <text
                    x={c.x}
                    y={116}
                    textAnchor="middle"
                    fill={theme.isLight ? '#475569' : '#94a3b8'}
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {c.pt.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

export function ConnectDailyQuestView({
  currentUser,
  users,
  quests,
  questDailyProgress,
  progressionAudit,
  systemConfig,
  defaultWindowHours,
  onCreateQuest,
  onUpdateQuestStatus,
  onLogDailyCompletion,
}: ConnectDailyQuestViewProps) {
  const { theme } = useClubTheme();
  const isAdmin = hasPermission(currentUser, 'connect.manage_assignments');
  const [now, setNow] = useState(() => Date.now());
  const members = useMemo(() => users.filter((u) => u.role !== 'admin'), [users]);

  const [selectedUserId, setSelectedUserId] = useState<string>(() =>
    isAdmin ? members[0]?.id || currentUser.id : currentUser.id
  );
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [celebrateQuest, setCelebrateQuest] = useState<ConnectDailyQuest | null>(
    null
  );

  // Admin Create Quest Form
  const todayKey = getLocalDayKey();
  const [formMemberId, setFormMemberId] = useState(
    () => members[0]?.id || currentUser.id
  );
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formStartingTarget, setFormStartingTarget] = useState(10);
  const [formDailyIncrement, setFormDailyIncrement] = useState<number>(() => {
    const firstId = members[0]?.id || currentUser.id;
    return systemConfig.dailyAutomation?.perUserRules?.[firstId]?.dailyQuestions ?? 1;
  });
  const [formOverallGoal, setFormOverallGoal] = useState(1000);
  const [formStartDate, setFormStartDate] = useState(todayKey);
  const [formEndDate, setFormEndDate] = useState(() => addDaysToIso(todayKey, 60));
  const [formError, setFormError] = useState('');
  const [creatingQuest, setCreatingQuest] = useState(false);

  // Admin Log Daily Completion Form
  const [logDate, setLogDate] = useState(todayKey);
  const [logCompleted, setLogCompleted] = useState(0);
  const [logNote, setLogNote] = useState('');
  const [savingLog, setSavingLog] = useState(false);
  const [logError, setLogError] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    if (members.length > 0 && !members.some((m) => m.id === selectedUserId)) {
      setSelectedUserId(members[0].id);
    }
    if (members.length > 0 && !members.some((m) => m.id === formMemberId)) {
      setFormMemberId(members[0].id);
    }
  }, [isAdmin, members, selectedUserId, formMemberId]);

  useEffect(() => {
    if (!celebrateQuest) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCelebrateQuest(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [celebrateQuest]);

  useEffect(() => {
    const rule = systemConfig.dailyAutomation?.perUserRules?.[formMemberId];
    if (rule) {
      setFormDailyIncrement(Math.max(0, rule.dailyQuestions || 0));
    }
  }, [formMemberId, systemConfig.dailyAutomation]);

  const visibleMemberId = isAdmin ? selectedUserId : currentUser.id;
  const inspectedUser =
    users.find((u) => u.id === visibleMemberId) || currentUser;

  const memberQuests = useMemo(
    () =>
      quests
        .filter((q) => q.userId === visibleMemberId && q.status !== 'terminated')
        .sort((a, b) => b.createdAt - a.createdAt),
    [quests, visibleMemberId]
  );

  const activeQuest = useMemo(() => {
    if (selectedQuestId) {
      const explicit = memberQuests.find((q) => q.id === selectedQuestId);
      if (explicit) return explicit;
    }
    return (
      memberQuests.find((q) => q.status === 'active') || memberQuests[0] || null
    );
  }, [memberQuests, selectedQuestId]);

  const metrics = useMemo(() => {
    if (!activeQuest) return null;
    return computeQuestMetrics(activeQuest, questDailyProgress, now);
  }, [activeQuest, questDailyProgress, now]);

  useEffect(() => {
    if (!activeQuest) return;
    const existingLog = questDailyProgress.find(
      (l) => l.questId === activeQuest.id && l.progressDate === logDate
    );
    setLogCompleted(existingLog ? existingLog.completedCount : 0);
  }, [activeQuest, logDate, questDailyProgress]);

  const existingRuleForFormMember =
    systemConfig.dailyAutomation?.perUserRules?.[formMemberId];

  const handleCreateQuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (creatingQuest) return;
    setFormError('');
    if (!formTitle.trim()) {
      setFormError('Enter a quest title.');
      return;
    }
    if (formOverallGoal < formStartingTarget) {
      setFormError('Overall goal should be at least equal to starting target.');
      return;
    }
    setCreatingQuest(true);
    try {
      await onCreateQuest({
        userId: formMemberId,
        title: formTitle.trim(),
        description: formDescription.trim(),
        startingTarget: Math.max(1, formStartingTarget),
        dailyIncrement: Math.max(0, formDailyIncrement),
        overallGoal: Math.max(1, formOverallGoal),
        startDate: formStartDate,
        expectedEndDate: formEndDate,
        dailyWindowHours: defaultWindowHours || 25,
        createdBy: currentUser.id,
      });
      setSelectedUserId(formMemberId);
      setFormTitle('');
      setFormDescription('');
      setCreateOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to create daily quest.'
      );
    } finally {
      setCreatingQuest(false);
    }
  };

  const handleLogSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeQuest || savingLog) return;
    setSavingLog(true);
    setLogError('');
    try {
      const completedNow = await onLogDailyCompletion(
        activeQuest.id,
        logDate,
        Math.max(0, logCompleted),
        logNote.trim()
      );
      setLogNote('');
      if (completedNow) {
        setCelebrateQuest({ ...activeQuest, status: 'completed' });
      }
    } catch (err) {
      setLogError(
        err instanceof Error ? err.message : 'Failed to save daily quest log.'
      );
    } finally {
      setSavingLog(false);
    }
  };

  const chartsData = useMemo(() => {
    if (!activeQuest || !metrics) {
      return {
        dailyCompleted: [] as ChartPoint[],
        dailyTargets: [] as ChartPoint[],
        cumulativeCompleted: [] as ChartPoint[],
        overallProgression: [] as ChartPoint[],
        dailyCompletionPct: [] as ChartPoint[],
        streakHistory: [] as ChartPoint[],
      };
    }

    const logs = metrics.questLogs;
    let runningTotal = 0;

    const dailyCompleted: ChartPoint[] = [];
    const dailyTargets: ChartPoint[] = [];
    const cumulativeCompleted: ChartPoint[] = [];
    const overallProgression: ChartPoint[] = [];
    const dailyCompletionPct: ChartPoint[] = [];

    for (const log of logs) {
      const shortLbl = log.progressDate.slice(5);
      runningTotal += log.completedCount;
      const pctOverall = Math.min(
        100,
        Math.round((runningTotal / Math.max(1, activeQuest.overallGoal)) * 1000) /
          10
      );

      dailyCompleted.push({
        label: shortLbl,
        value: log.completedCount,
        secondary: log.targetCount,
        hint: `${shortLbl}: ${log.completedCount}/${log.targetCount} Qs`,
      });
      dailyTargets.push({
        label: shortLbl,
        value: log.targetCount,
        hint: `${shortLbl}: Target ${log.targetCount} Qs`,
      });
      cumulativeCompleted.push({
        label: shortLbl,
        value: runningTotal,
        hint: `${shortLbl}: ${runningTotal.toLocaleString()} cumulative Qs`,
      });
      overallProgression.push({
        label: shortLbl,
        value: pctOverall,
        hint: `${shortLbl}: ${pctOverall}% of ${activeQuest.overallGoal}`,
      });
      dailyCompletionPct.push({
        label: shortLbl,
        value: log.completionPctCapped,
        hint: `${shortLbl}: ${log.completionPctCapped}% (${log.completedCount} done)`,
      });
    }

    const streakEvents = progressionAudit
      .filter((a) => a.userId === inspectedUser.id && a.streakDelta > 0)
      .sort((a, b) => a.createdAt - b.createdAt);

    let cumulativeStreak = Math.max(
      0,
      inspectedUser.streak -
        streakEvents.reduce((acc, ev) => acc + ev.streakDelta, 0)
    );
    const streakHistory: ChartPoint[] = streakEvents.map((ev) => {
      cumulativeStreak += ev.streakDelta;
      const lbl = new Date(ev.createdAt).toISOString().slice(5, 10);
      return {
        label: lbl,
        value: cumulativeStreak,
        hint: `${lbl}: ${cumulativeStreak}d (+${ev.streakDelta})`,
      };
    });

    if (streakHistory.length === 0 && logs.length > 0) {
      logs.forEach((log, idx) => {
        const val = Math.max(0, inspectedUser.streak - (logs.length - 1 - idx));
        streakHistory.push({
          label: log.progressDate.slice(5),
          value: val,
          hint: `${log.progressDate.slice(5)}: ${val}d streak`,
        });
      });
    }

    return {
      dailyCompleted,
      dailyTargets,
      cumulativeCompleted,
      overallProgression,
      dailyCompletionPct,
      streakHistory,
    };
  }, [activeQuest, metrics, progressionAudit, inspectedUser]);

  const userAuditLogs = useMemo(
    () =>
      progressionAudit
        .filter((a) =>
          activeQuest
            ? a.questId === activeQuest.id || a.userId === inspectedUser.id
            : a.userId === inspectedUser.id
        )
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 20),
    [progressionAudit, activeQuest, inspectedUser.id]
  );

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = metrics
    ? ringCircumference - (metrics.overallPct / 100) * ringCircumference
    : ringCircumference;

  const emeraldText = theme.isLight ? 'text-emerald-700' : 'text-emerald-400';
  const amberText = theme.isLight ? 'text-amber-700' : 'text-amber-300';
  const roseText = theme.isLight ? 'text-rose-700' : 'text-rose-400';
  const trackBg = theme.isLight ? 'bg-black/10' : 'bg-white/10';

  return (
    <div className="space-y-6">
      {/* Header & Member Switcher (for Admin) */}
      <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${theme.panelClass}`}>
        <div>
          <p className={`font-mono text-[11px] font-semibold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
            Long-Term Progression System
          </p>
          <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.headingClass}`}>
            Individual Daily Quest
          </h2>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            Powered by DQR&apos;s existing AI Studio daily progression configuration · {defaultWindowHours}-hour daily completion window.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <>
              <select
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  setSelectedQuestId(null);
                }}
                className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold ${theme.inputClass}`}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} (@{m.username})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setCreateOpen((v) => !v)}
                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
              >
                <Plus className="h-4 w-4" />
                <span>{createOpen ? 'Close Quest Form' : 'New Member Quest'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ADMIN QUEST CREATOR */}
      {isAdmin && createOpen && (
        <form
          onSubmit={handleCreateQuestSubmit}
          className={`space-y-4 rounded-2xl border p-5 ${theme.panelClass}`}
        >
          <div className={`border-b pb-3 ${theme.sectionDividerClass}`}>
            <h3 className={`text-base font-bold ${theme.headingClass}`}>
              Configure Personalized Quest
            </h3>
            <p className={`text-xs ${theme.mutedTextClass}`}>
              Daily increment defaults directly to this member&apos;s existing AI Studio <span className={`font-mono ${theme.accentTextClass}`}>dailyAutomation.perUserRules</span> setting (+{existingRuleForFormMember?.dailyQuestions ?? 0} Qs/day) without altering existing DQR config.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Target Member
              <select
                value={formMemberId}
                onChange={(e) => setFormMemberId(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm ${theme.inputClass}`}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} (@{m.username})
                  </option>
                ))}
              </select>
            </label>

            <label className={`block text-xs font-semibold sm:col-span-2 ${theme.bodyTextClass}`}>
              Quest Title
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Road to 1,000 Questions — District Prep"
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Starting Daily Target
              <input
                type="number"
                min={1}
                value={formStartingTarget}
                onChange={(e) =>
                  setFormStartingTarget(Math.max(1, Number(e.target.value) || 1))
                }
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Daily Increment (AI Studio Rule)
              <input
                type="number"
                min={0}
                value={formDailyIncrement}
                onChange={(e) =>
                  setFormDailyIncrement(Math.max(0, Number(e.target.value) || 0))
                }
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Overall Question Goal
              <input
                type="number"
                min={10}
                value={formOverallGoal}
                onChange={(e) =>
                  setFormOverallGoal(Math.max(10, Number(e.target.value) || 10))
                }
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Start Date
              <input
                type="date"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
              Expected End Date
              <input
                type="date"
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm ${theme.inputClass}`}
              />
            </label>

            <label className={`block text-xs font-semibold sm:col-span-2 lg:col-span-1 ${theme.bodyTextClass}`}>
              Optional Description
              <input
                type="text"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Focus subjects or milestone reward note..."
                className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm ${theme.inputClass}`}
              />
            </label>
          </div>

          {formError && (
            <p className={`text-xs ${roseText}`}>{formError}</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingQuest}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-50 cursor-pointer ${theme.primaryCtaClass}`}
            >
              {creatingQuest ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Target className="h-4 w-4" />
              )}
              <span>{creatingQuest ? 'Activating...' : 'Activate Daily Quest'}</span>
            </button>
          </div>
        </form>
      )}

      {/* QUEST SELECTOR (Single-line horizontally scrollable on mobile) */}
      {memberQuests.length > 1 && (
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {memberQuests.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedQuestId(q.id)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeQuest?.id === q.id
                  ? theme.primaryCtaClass
                  : theme.secondaryCtaClass
              }`}
            >
              {q.title} · <span className="uppercase">{q.status}</span>
            </button>
          ))}
        </div>
      )}

      {!activeQuest || !metrics ? (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${theme.panelAltClass}`}>
          <Target className={`mx-auto h-10 w-10 ${theme.mutedTextClass}`} />
          <p className={`mt-2 text-base font-bold ${theme.headingClass}`}>
            No Daily Quest Configured for {inspectedUser.fullName}
          </p>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            {isAdmin
              ? 'Click "New Member Quest" above to launch an individualized progression challenge.'
              : 'Once Admin assigns your personalized quest, your daily targets and charts will appear here.'}
          </p>
        </div>
      ) : (
        <>
          {/* HERO QUEST PROGRESS DASHBOARD */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className={`rounded-2xl border p-6 lg:col-span-5 ${theme.panelClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <ConnectAvatar user={inspectedUser} size="md" />
                  <div className="min-w-0">
                    <h3 className={`truncate text-lg font-bold ${theme.headingClass}`}>
                      {activeQuest.title}
                    </h3>
                    <p className={`font-mono text-xs ${theme.mutedTextClass}`}>
                      {inspectedUser.fullName} · Status:{' '}
                      <span
                        className={`font-bold uppercase ${
                          activeQuest.status === 'completed'
                            ? emeraldText
                            : activeQuest.status === 'paused'
                              ? amberText
                              : activeQuest.status === 'terminated'
                                ? roseText
                                : theme.accentTextClass
                        }`}
                      >
                        {activeQuest.status}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {activeQuest.description && (
                <p className={`mt-3 text-xs leading-relaxed ${theme.bodyTextClass}`}>
                  {activeQuest.description}
                </p>
              )}

              <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
                  <svg className="h-36 w-36 -rotate-90" viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r={ringRadius}
                      fill="none"
                      stroke={theme.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.2)'}
                      strokeWidth="12"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={ringRadius}
                      fill="none"
                      stroke="url(#questCircleGrad)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                    <defs>
                      <linearGradient id="questCircleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={theme.isLight ? '#2563eb' : '#d4af37'} />
                        <stop offset="100%" stopColor={theme.isLight ? '#0ea5e9' : '#38bdf8'} />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`font-mono text-2xl font-bold tabular-nums ${theme.headingClass}`}>
                      {metrics.overallPct}%
                    </span>
                    <span className={`text-[11px] ${theme.mutedTextClass}`}>Overall</span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className={theme.mutedTextClass}>Overall Goal Progress</span>
                      <span className={`font-mono font-bold tabular-nums ${theme.headingClass}`}>
                        {metrics.totalCompleted.toLocaleString()} /{' '}
                        {activeQuest.overallGoal.toLocaleString()}
                      </span>
                    </div>
                    <div className={`mt-1.5 h-3 w-full overflow-hidden rounded-full ${trackBg}`}>
                      <div
                        style={{ width: `${metrics.overallPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 transition-all duration-300"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs">
                      <span className={theme.mutedTextClass}>
                        Today&apos;s Completion (capped 100%)
                      </span>
                      <span className={`font-mono font-bold tabular-nums ${emeraldText}`}>
                        {metrics.dailyPctCapped}% ({metrics.todayCompleted}/
                        {metrics.currentDailyTarget})
                      </span>
                    </div>
                    <div className={`mt-1.5 h-2.5 w-full overflow-hidden rounded-full ${trackBg}`}>
                      <div
                        style={{ width: `${metrics.dailyPctCapped}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                      />
                    </div>
                    {metrics.todayExceededBonus > 0 && (
                      <p className={`mt-1 font-mono text-[11px] ${emeraldText}`}>
                        +{metrics.todayExceededBonus} bonus questions beyond daily target preserved
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Admin Quest Lifecycle Controls */}
              {isAdmin && activeQuest.status !== 'completed' && (
                <div className={`mt-5 flex flex-wrap gap-2 border-t pt-4 ${theme.sectionDividerClass}`}>
                  {activeQuest.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateQuestStatus(activeQuest.id, 'paused')
                      }
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                        theme.isLight
                          ? 'border-amber-600/40 bg-amber-100 text-amber-900'
                          : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Quest</span>
                    </button>
                  ) : (
                    activeQuest.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateQuestStatus(activeQuest.id, 'active')
                        }
                        className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                          theme.isLight
                            ? 'border-emerald-600/40 bg-emerald-100 text-emerald-900'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Resume Quest</span>
                      </button>
                    )
                  )}

                  {activeQuest.status !== 'terminated' && (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateQuestStatus(activeQuest.id, 'terminated')
                      }
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                        theme.isLight
                          ? 'border-rose-600/40 bg-rose-100 text-rose-900'
                          : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>Terminate Quest</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right: All Required Live Quest Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
              {[
                {
                  label: 'Total Question Goal',
                  value: activeQuest.overallGoal.toLocaleString(),
                  sub: `Start target ${activeQuest.startingTarget}/day`,
                  Icon: Target,
                  tone: theme.headingClass,
                },
                {
                  label: 'Total Completed',
                  value: metrics.totalCompleted.toLocaleString(),
                  sub: `${metrics.overallPct}% overall completed`,
                  Icon: CheckCircle2,
                  tone: emeraldText,
                },
                {
                  label: 'Current Daily Target',
                  value: `${metrics.currentDailyTarget}`,
                  sub: `+${activeQuest.dailyIncrement}/day AI Studio rule`,
                  Icon: TrendingUp,
                  tone: theme.accentTextClass,
                },
                {
                  label: 'Completed Today',
                  value: `${metrics.todayCompleted}`,
                  sub: `${metrics.dailyPctCapped}% daily completion`,
                  Icon: BarChart3,
                  tone: emeraldText,
                },
                {
                  label: 'Remaining Today',
                  value: `${metrics.todayRemaining}`,
                  sub: `${formatCountdownHms(metrics.windowRemainingMs)} left (25h)`,
                  Icon: Clock,
                  tone: amberText,
                },
                {
                  label: 'Days Elapsed / Left',
                  value: `${metrics.daysElapsed}d / ${metrics.daysRemaining}d`,
                  sub: `${formatShortDate(activeQuest.startDate)} -> ${formatShortDate(activeQuest.expectedEndDate)}`,
                  Icon: CalendarDays,
                  tone: theme.headingClass,
                },
                {
                  label: 'Current Streak',
                  value: `${inspectedUser.streak}d`,
                  sub: 'Unlocks after 100% daily Qs',
                  Icon: Flame,
                  tone: emeraldText,
                },
                {
                  label: 'Total XP Earned (DQR)',
                  value: inspectedUser.xp.toLocaleString(),
                  sub: `Lv ${inspectedUser.level} · ${parseQuestionsCount(inspectedUser.reportCard?.totalQuestionsStudied).toLocaleString()} Report Card Qs`,
                  Icon: Award,
                  tone: theme.accentTextClass,
                },
                {
                  label: 'Completion Status',
                  value:
                    activeQuest.status === 'completed'
                      ? 'Completed'
                      : `${(activeQuest.overallGoal - metrics.totalCompleted).toLocaleString()} left`,
                  sub: activeQuest.completedAt
                    ? `Finished ${formatShortDate(activeQuest.completedAt)}`
                    : 'Cumulative goal remaining',
                  Icon: Sparkles,
                  tone:
                    activeQuest.status === 'completed'
                      ? emeraldText
                      : theme.bodyTextClass,
                },
              ].map((stat) => {
                const Icon = stat.Icon;
                return (
                  <div
                    key={stat.label}
                    className={`rounded-xl border p-3.5 ${theme.panelClass}`}
                  >
                    <div className={`flex items-center justify-between text-[11px] ${theme.mutedTextClass}`}>
                      <span className="truncate">{stat.label}</span>
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${theme.accentTextClass}`} />
                    </div>
                    <p
                      className={`mt-1.5 font-mono text-xl font-bold tabular-nums ${stat.tone}`}
                    >
                      {stat.value}
                    </p>
                    <p className={`mt-0.5 truncate font-mono text-[10px] ${theme.mutedTextClass}`}>
                      {stat.sub}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ADMIN DAILY COMPLETION ENTRY / CORRECTION PANEL */}
          {isAdmin && activeQuest.status !== 'terminated' && (
            <form
              onSubmit={handleLogSubmit}
              className={`rounded-2xl border p-5 ${theme.panelClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
                    <Edit3 className={`h-4 w-4 ${theme.accentTextClass}`} />
                    <span>Log or Correct Daily Questions Completed</span>
                  </h3>
                  <p className={`mt-0.5 text-xs ${theme.mutedTextClass}`}>
                    Formula: Completion % = min(100, (Completed / Daily Target) × 100). Raw counts above target are preserved and audited.
                  </p>
                </div>
                <span className={`font-mono text-xs tabular-nums ${theme.accentTextClass}`}>
                  Target for {logDate}:{' '}
                  {computeQuestDailyTargetForDate(activeQuest, logDate)} Qs
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Date
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className={`mt-1 min-h-[42px] w-full rounded-xl border px-3 py-2 font-mono text-xs ${theme.inputClass}`}
                  />
                </label>

                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Questions Completed
                  <input
                    type="number"
                    min={0}
                    value={logCompleted}
                    onChange={(e) =>
                      setLogCompleted(Math.max(0, Number(e.target.value) || 0))
                    }
                    className={`mt-1 min-h-[42px] w-full rounded-xl border px-3 py-2 font-mono text-xs font-bold ${theme.inputClass}`}
                  />
                </label>

                <label className={`block text-xs sm:col-span-2 ${theme.mutedTextClass}`}>
                  Audit Note (Optional)
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      placeholder="Daily verification or correction reason..."
                      className={`min-h-[42px] flex-1 rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
                    />
                    <button
                      type="submit"
                      disabled={savingLog}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
                    >
                      {savingLog && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{savingLog ? 'Saving...' : 'Save Log'}</span>
                    </button>
                  </div>
                </label>
              </div>

              {(() => {
                const targetForDate = computeQuestDailyTargetForDate(activeQuest, logDate);
                const pct =
                  targetForDate > 0
                    ? Math.min(100, Math.round((logCompleted / targetForDate) * 100))
                    : 0;
                const unlocks = targetForDate > 0 && logCompleted >= targetForDate;
                return (
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-2 text-xs ${
                      unlocks
                        ? theme.isLight
                          ? 'border-emerald-600/35 bg-emerald-50 text-emerald-900'
                          : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : theme.isLight
                          ? 'border-amber-600/35 bg-amber-50 text-amber-900'
                          : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {unlocks
                      ? `100% Daily Target Reached (${logCompleted}/${targetForDate} Qs) — Saving unlocks Streak, XP & Report Card Questions Studied for ${logDate}.`
                      : `${pct}% of Daily Target (${logCompleted}/${targetForDate} Qs) — Streak, XP & Report Card Questions remain locked until all ${targetForDate} daily questions are complete.`}
                  </div>
                );
              })()}
              {logError && (
                <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${roseText}`}>
                  {logError}
                </p>
              )}
            </form>
          )}

          {/* 6 REAL DATABASE-BACKED CHARTS */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className={`text-sm font-bold ${theme.headingClass}`}>
                Real-Time Quest Analytics (6 Live Charts)
              </h3>
              <span className={`font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
                {metrics.questLogs.length} daily database record(s)
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <MiniSvgBarChart
                title="1. Daily Questions Completed"
                subtitle="Actual completed questions vs daily target silhouette"
                points={chartsData.dailyCompleted}
                barColor="#3b82f6"
              />
              <MiniSvgBarChart
                title="2. Daily Question Targets"
                subtitle="AI Studio incremental daily question targets"
                points={chartsData.dailyTargets}
                barColor="#6366f1"
              />
              <MiniSvgAreaChart
                title="3. Cumulative Questions Completed"
                subtitle={`Progress toward ${activeQuest.overallGoal.toLocaleString()} question goal`}
                points={chartsData.cumulativeCompleted}
                strokeColor="#38bdf8"
              />
              <MiniSvgAreaChart
                title="4. Overall Quest Progression %"
                subtitle="Cumulative completion curve (0–100%)"
                points={chartsData.overallProgression}
                strokeColor="#10b981"
                maxOverride={100}
              />
              <MiniSvgBarChart
                title="5. Daily Completion Percentage"
                subtitle="Capped at 100% per day; full raw counts saved"
                points={chartsData.dailyCompletionPct}
                barColor="#2563eb"
                maxOverride={100}
                unit="%"
              />
              <MiniSvgAreaChart
                title="6. Streak History"
                subtitle="Recorded streak trajectory from progression logs"
                points={chartsData.streakHistory}
                strokeColor="#f59e0b"
              />
            </div>
          </div>

          {/* AUDIT HISTORY LOG */}
          <div className={`rounded-2xl border p-5 ${theme.panelClass}`}>
            <div className="flex items-center justify-between">
              <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
                <History className={`h-4 w-4 ${theme.accentTextClass}`} />
                <span>Progression &amp; Correction Audit History</span>
              </h3>
              <span className={`font-mono text-[11px] ${theme.mutedTextClass}`}>
                {userAuditLogs.length} entries
              </span>
            </div>

            {userAuditLogs.length === 0 ? (
              <p className={`mt-4 text-xs ${theme.mutedTextClass}`}>
                Audit records appear automatically when quests are created, daily counts logged/edited, or assignments issued.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b font-mono text-[10px] uppercase ${theme.sectionDividerClass} ${theme.mutedTextClass}`}>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Action</th>
                      <th className="py-2 pr-3">Change</th>
                      <th className="py-2 pr-3">Note</th>
                      <th className="py-2">Actor</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme.sectionDividerClass}`}>
                    {userAuditLogs.map((entry) => {
                      const actor = users.find((u) => u.id === entry.actorId);
                      return (
                        <tr key={entry.id}>
                          <td className={`py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap ${theme.mutedTextClass}`}>
                            {new Date(entry.createdAt).toLocaleString()}
                          </td>
                          <td className={`py-2.5 pr-3 font-semibold whitespace-nowrap ${theme.accentTextClass}`}>
                            {entry.actionType.replace(/_/g, ' ')}
                          </td>
                          <td className={`py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap ${theme.headingClass}`}>
                            {entry.previousValue} → {entry.newValue}
                            {entry.xpDelta > 0 && (
                              <span className={`ml-1.5 ${emeraldText}`}>
                                (+{entry.xpDelta} XP)
                              </span>
                            )}
                          </td>
                          <td className={`py-2.5 pr-3 ${theme.bodyTextClass}`}>
                            {entry.note || '—'}
                          </td>
                          <td className={`py-2.5 whitespace-nowrap ${theme.mutedTextClass}`}>
                            {actor?.fullName || entry.actorId}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* QUEST COMPLETION CELEBRATION MODAL */}
      {celebrateQuest && (
        <div
          onClick={() => setCelebrateQuest(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-3xl border p-7 text-center shadow-2xl ${theme.panelClass}`}
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.28)]">
              <Sparkles className="h-8 w-8" />
            </div>
            <p className={`mt-4 font-mono text-xs font-bold tracking-[0.2em] uppercase ${emeraldText}`}>
              Overall Goal Achieved
            </p>
            <h3 className={`mt-1 text-2xl font-bold ${theme.headingClass}`}>
              Quest Completed!
            </h3>
            <p className={`mt-2 text-sm ${theme.bodyTextClass}`}>
              {celebrateQuest.title} has reached 100% completion. Quest history and analytics remain permanently preserved.
            </p>
            <button
              type="button"
              onClick={() => setCelebrateQuest(null)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
