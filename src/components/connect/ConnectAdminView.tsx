import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  MessageSquare,
  Search,
  ShieldCheck,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { ConnectSectionId, ConnectStateBundle, DqrUser } from '../../types';
import {
  computeQuestMetrics,
  formatShortDate,
} from '../../utils/connectHelpers';
import { getLocalDayKey } from '../../utils/yearEndHelpers';
import { AssignmentStatusLabel, ConnectAvatar } from './ConnectSharedUi';
import { useClubTheme } from '../../utils/clubTheme';
import { RoleCrestBadge } from '../MemberIdentityBadges';

interface ConnectAdminViewProps {
  users: DqrUser[];
  state: ConnectStateBundle;
  onNavigateSection: (section: ConnectSectionId) => void;
  onOpenMemberChat: (userId: string) => Promise<void>;
  onDeleteAssignment?: (assignmentId: string) => Promise<void>;
}

export function ConnectAdminView({
  users,
  state,
  onNavigateSection,
  onOpenMemberChat,
  onDeleteAssignment,
}: ConnectAdminViewProps) {
  const { theme } = useClubTheme();
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [inspectedMemberId, setInspectedMemberId] = useState<string>(
    () => users.find((u) => u.role !== 'admin')?.id || users[0]?.id || ''
  );

  const todayKey = getLocalDayKey();
  const now = Date.now();
  const members = useMemo(() => users.filter((u) => u.role !== 'admin'), [users]);

  const adminStats = useMemo(() => {
    const startOfToday = new Date(`${todayKey}T00:00:00`).getTime();
    const activeChats = state.conversations.length;
    const messagesToday = state.messages.filter(
      (m) => !m.deletedAt && m.expiresAt > now && m.createdAt >= startOfToday
    ).length;
    const issuedToday = state.assignments.filter(
      (a) => a.issuedAt && a.issuedAt >= startOfToday
    ).length;
    const pendingAssignments = state.assignments.filter(
      (a) => a.status === 'not_issued'
    ).length;
    const dailySubmissions = state.submissions.filter(
      (s) => s.createdAt >= startOfToday
    ).length;
    const activeQuests = state.quests.filter(
      (q) => q.status === 'active'
    ).length;
    const completedQuests = state.quests.filter(
      (q) => q.status === 'completed'
    ).length;

    const behindToday = members.filter((m) => {
      const q = state.quests.find(
        (item) => item.userId === m.id && item.status === 'active'
      );
      if (!q) return false;
      const metrics = computeQuestMetrics(q, state.questDailyProgress, now);
      return metrics.todayCompleted < metrics.currentDailyTarget;
    });

    const avgStreak =
      members.length > 0
        ? Math.round(
            (members.reduce((sum, m) => sum + m.streak, 0) / members.length) * 10
          ) / 10
        : 0;

    return {
      totalMembers: members.length,
      activeChats,
      messagesToday,
      issuedToday,
      pendingAssignments,
      dailySubmissions,
      activeQuests,
      completedQuests,
      behindToday,
      avgStreak,
    };
  }, [members, state, todayKey, now]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q)
    );
  }, [members, search]);

  const inspectedMember =
    users.find((u) => u.id === inspectedMemberId) || members[0] || null;

  const inspectorData = useMemo(() => {
    if (!inspectedMember) return null;
    const memberAssignments = state.assignments
      .filter((a) => a.userId === inspectedMember.id)
      .sort((a, b) => b.createdAt - a.createdAt);
    const memberQuest =
      state.quests.find(
        (q) => q.userId === inspectedMember.id && q.status === 'active'
      ) ||
      state.quests.find(
        (q) => q.userId === inspectedMember.id && q.status !== 'terminated'
      ) ||
      null;
    const questMetrics = memberQuest
      ? computeQuestMetrics(memberQuest, state.questDailyProgress, now)
      : null;
    const memberAudits = state.progressionAudit
      .filter((a) => a.userId === inspectedMember.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 12);
    const memberConvs = state.conversations.filter((c) =>
      state.participants.some(
        (p) => p.conversationId === c.id && p.userId === inspectedMember.id
      )
    );
    return {
      memberAssignments,
      memberQuest,
      questMetrics,
      memberAudits,
      memberConvs,
    };
  }, [inspectedMember, state, now]);

  const emeraldText = theme.isLight ? 'text-emerald-700' : 'text-emerald-400';
  const amberText = theme.isLight ? 'text-amber-700' : 'text-amber-300';
  const roseText = theme.isLight ? 'text-rose-700' : 'text-rose-300';

  return (
    <div className="space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${theme.panelClass}`}>
        <div>
          <p className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin Connect Control Center</span>
          </p>
          <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.headingClass}`}>
            DQR Connect Operations &amp; Member Inspector
          </h2>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            Monitor member targets, daily submissions, quest completions, streak trends, and inspect individual history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateSection('assignments')}
            className={`min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${theme.primaryCtaClass}`}
          >
            Open Assignments Queue
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('daily-quest')}
            className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${theme.secondaryCtaClass}`}
          >
            Manage Quests
          </button>
        </div>
      </div>

      {/* 10 ADMIN KPI COUNTERS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Members', val: adminStats.totalMembers, Icon: Users, cls: theme.headingClass },
          { label: 'Active Chats', val: adminStats.activeChats, Icon: MessageSquare, cls: theme.accentTextClass },
          { label: 'Messages Today', val: adminStats.messagesToday, Icon: MessageSquare, cls: theme.accentTextClass },
          { label: 'Issued Today', val: adminStats.issuedToday, Icon: ClipboardCheck, cls: emeraldText },
          { label: 'Pending Issue', val: adminStats.pendingAssignments, Icon: AlertTriangle, cls: amberText },
          { label: 'Submissions Today', val: adminStats.dailySubmissions, Icon: CheckCircle2, cls: emeraldText },
          { label: 'Active Quests', val: adminStats.activeQuests, Icon: Target, cls: theme.accentTextClass },
          { label: 'Completed Quests', val: adminStats.completedQuests, Icon: Award, cls: emeraldText },
          { label: 'Behind Today Target', val: adminStats.behindToday.length, Icon: AlertTriangle, cls: amberText },
          { label: 'Avg Member Streak', val: `${adminStats.avgStreak}d`, Icon: Flame, cls: emeraldText },
        ].map((kpi) => {
          const Icon = kpi.Icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-xl border p-3.5 ${theme.panelClass}`}
            >
              <div className={`flex items-center justify-between text-[11px] ${theme.mutedTextClass}`}>
                <span className="truncate">{kpi.label}</span>
                <Icon className={`h-3.5 w-3.5 shrink-0 ${theme.accentTextClass}`} />
              </div>
              <p className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${kpi.cls}`}>
                {kpi.val}
              </p>
            </div>
          );
        })}
      </div>

      {/* SPLIT INSPECTOR: MEMBER LIST (LEFT) + DEEP MEMBER INSPECTOR (RIGHT) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className={`space-y-3 rounded-2xl border p-4 lg:col-span-4 ${theme.panelClass}`}>
          <div className="relative">
            <Search className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${theme.mutedTextClass}`} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter members..."
              className={`min-h-[42px] w-full rounded-xl border py-2 pr-3 pl-9 text-xs ${theme.inputClass}`}
            />
          </div>

          <div className="max-h-[480px] space-y-1.5 overflow-y-auto pr-1">
            {filteredMembers.map((m) => {
              const selected = inspectedMember?.id === m.id;
              const isBehind = adminStats.behindToday.some((b) => b.id === m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setInspectedMemberId(m.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? `ring-1 ${theme.badgeClass}`
                      : theme.panelAltClass
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ConnectAvatar user={m} size="sm" />
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <p className={`truncate text-xs font-bold ${theme.headingClass}`}>
                          {m.fullName}
                        </p>
                        <RoleCrestBadge
                          role={m.role}
                          isLight={theme.isLight}
                          compact
                        />
                      </div>
                      <p className={`font-mono text-[10px] tabular-nums ${theme.mutedTextClass}`}>
                        XP {m.xp.toLocaleString()} · {m.streak}d streak
                      </p>
                    </div>
                  </div>
                  {isBehind && (
                    <span className={`shrink-0 font-mono text-[10px] font-semibold ${amberText}`}>
                      Behind
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* INSPECTOR PANEL */}
        <div className={`rounded-2xl border p-5 lg:col-span-8 ${theme.panelClass}`}>
          {!inspectedMember || !inspectorData ? (
            <p className={`text-sm ${theme.mutedTextClass}`}>
              Select a member to inspect.
            </p>
          ) : (
            <div className="space-y-5">
              <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${theme.sectionDividerClass}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <ConnectAvatar user={inspectedMember} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`truncate text-lg font-bold ${theme.headingClass}`}>
                        {inspectedMember.fullName}
                      </h3>
                      <RoleCrestBadge
                        role={inspectedMember.role}
                        isLight={theme.isLight}
                      />
                    </div>
                    <p className={`font-mono text-xs tabular-nums ${theme.mutedTextClass}`}>
                      @{inspectedMember.username} · Level {inspectedMember.level} ·{' '}
                      {inspectedMember.xp.toLocaleString()} XP ·{' '}
                      {inspectedMember.streak}d streak
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onOpenMemberChat(inspectedMember.id)}
                  className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Open Private Chat</span>
                </button>
              </div>

              {/* Quest Summary */}
              <div className={`rounded-xl border p-4 ${theme.panelAltClass}`}>
                <p className={`text-xs font-bold ${theme.accentTextClass}`}>
                  Daily Quest Status
                </p>
                {inspectorData.memberQuest && inspectorData.questMetrics ? (
                  <div className="mt-2 grid gap-3 font-mono text-xs tabular-nums sm:grid-cols-4">
                    <div>
                      <span className={theme.mutedTextClass}>Quest</span>
                      <p className={`mt-0.5 truncate font-sans font-semibold ${theme.headingClass}`}>
                        {inspectorData.memberQuest.title}
                      </p>
                    </div>
                    <div>
                      <span className={theme.mutedTextClass}>Today Target / Done</span>
                      <p className={`mt-0.5 font-bold ${theme.headingClass}`}>
                        {inspectorData.questMetrics.todayCompleted} /{' '}
                        {inspectorData.questMetrics.currentDailyTarget}
                      </p>
                    </div>
                    <div>
                      <span className={theme.mutedTextClass}>Overall Progress</span>
                      <p className={`mt-0.5 font-bold ${emeraldText}`}>
                        {inspectorData.questMetrics.totalCompleted} /{' '}
                        {inspectorData.memberQuest.overallGoal} (
                        {inspectorData.questMetrics.overallPct}%)
                      </p>
                    </div>
                    <div>
                      <span className={theme.mutedTextClass}>Days Elapsed</span>
                      <p className={`mt-0.5 font-bold ${theme.accentTextClass}`}>
                        {inspectorData.questMetrics.daysElapsed}d
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className={`mt-1.5 text-xs ${theme.mutedTextClass}`}>
                    No quest configured for this member yet.
                  </p>
                )}
              </div>

              {/* Assignment History */}
              <div>
                <h4 className={`text-xs font-bold tracking-wider uppercase ${theme.mutedTextClass}`}>
                  Assignment History ({inspectorData.memberAssignments.length})
                </h4>
                <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
                  {inspectorData.memberAssignments.length === 0 ? (
                    <p className={`text-xs ${theme.mutedTextClass}`}>
                      No assignments yet.
                    </p>
                  ) : (
                    inspectorData.memberAssignments.map((a) => {
                      const st = AssignmentStatusLabel(a.status, theme.isLight);
                      return (
                        <div
                          key={a.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${theme.panelAltClass}`}
                        >
                          <div className="min-w-0">
                            <p className={`truncate font-semibold ${theme.headingClass}`}>
                              {a.title}
                            </p>
                            <p className={`font-mono text-[10px] ${theme.mutedTextClass}`}>
                              {a.questionCount} Qs · {formatShortDate(a.assignedDate)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className={`font-semibold whitespace-nowrap ${st.textClass}`}>
                              {st.label}
                            </span>
                            {onDeleteAssignment &&
                              (confirmDeleteId === a.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={deletingId === a.id}
                                    onClick={async () => {
                                      setDeletingId(a.id);
                                      setDeleteError('');
                                      try {
                                        await onDeleteAssignment(a.id);
                                        setConfirmDeleteId(null);
                                      } catch (err) {
                                        setDeleteError(
                                          err instanceof Error
                                            ? err.message
                                            : 'Failed to delete assignment.'
                                        );
                                      } finally {
                                        setDeletingId(null);
                                      }
                                    }}
                                    className="rounded-md bg-rose-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      setDeleteError('');
                                    }}
                                    className={`rounded-md border px-2 py-1 text-[10px] cursor-pointer ${theme.secondaryCtaClass}`}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(a.id)}
                                  title="Delete assignment"
                                  aria-label={`Delete assignment ${a.title}`}
                                  className={`rounded-md border p-1 transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                {deleteError && (
                  <p className={`mt-2 rounded-lg border px-3 py-1.5 text-xs ${roseText}`}>
                    {deleteError}
                  </p>
                )}
              </div>

              {/* Audit Trail */}
              <div>
                <h4 className={`text-xs font-bold tracking-wider uppercase ${theme.mutedTextClass}`}>
                  XP &amp; Streak Audit History ({inspectorData.memberAudits.length})
                </h4>
                <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
                  {inspectorData.memberAudits.length === 0 ? (
                    <p className={`font-sans text-xs ${theme.mutedTextClass}`}>
                      No Connect progression logs recorded yet.
                    </p>
                  ) : (
                    inspectorData.memberAudits.map((aud) => (
                      <div
                        key={aud.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${theme.panelAltClass}`}
                      >
                        <span className={`truncate ${theme.bodyTextClass}`}>
                          {aud.actionType.replace(/_/g, ' ')} · {aud.note}
                        </span>
                        <span className={`shrink-0 tabular-nums ${emeraldText}`}>
                          {aud.previousValue} → {aud.newValue}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
