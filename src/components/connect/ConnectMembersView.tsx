import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Ban,
  BookOpen,
  Flame,
  Lock,
  MessageSquare,
  Search,
  Target,
  X,
} from 'lucide-react';
import { ConnectStateBundle, DqrUser } from '../../types';
import {
  computeQuestMetrics,
  isBlockedBetween,
} from '../../utils/connectHelpers';
import { parseQuestionsCount } from '../../utils/rivalHelpers';
import { ConnectAvatar } from './ConnectSharedUi';
import { useClubTheme } from '../../utils/clubTheme';
import { hasPermission } from '../../utils/rbac';
import { RoleCrestBadge } from '../MemberIdentityBadges';

interface ConnectMembersViewProps {
  currentUser: DqrUser;
  users: DqrUser[];
  state: ConnectStateBundle;
  onStartChatAndOpen: (targetUserId: string) => Promise<void>;
  onToggleBlockUser: (targetUserId: string) => Promise<void>;
}

export function ConnectMembersView({
  currentUser,
  users,
  state,
  onStartChatAndOpen,
  onToggleBlockUser,
}: ConnectMembersViewProps) {
  const { theme } = useClubTheme();
  const [search, setSearch] = useState('');
  const [filterOnline, setFilterOnline] = useState<'all' | 'online'>('all');
  const [selectedMember, setSelectedMember] = useState<DqrUser | null>(null);

  useEffect(() => {
    if (!selectedMember) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedMember]);

  const canViewAllQuests = hasPermission(
    currentUser,
    'connect.manage_assignments'
  );

  const memberCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (filterOnline === 'online' && !u.isOnline) return false;
        if (!q) return true;
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          (u.favouriteTopic || '').toLowerCase().includes(q)
        );
      })
      .map((u) => {
        const canViewQuest = canViewAllQuests || u.id === currentUser.id;
        const quest = canViewQuest
          ? state.quests.find((item) => item.userId === u.id && item.status === 'active') ||
            state.quests.find((item) => item.userId === u.id && item.status !== 'terminated') ||
            null
          : null;
        const metrics = quest
          ? computeQuestMetrics(quest, state.questDailyProgress)
          : null;

        return {
          user: u,
          canViewQuest,
          quest,
          dailyTarget: metrics ? metrics.currentDailyTarget : 0,
          dailyCompleted: metrics ? metrics.todayCompleted : 0,
          questPct: metrics ? metrics.overallPct : 0,
        };
      });
  }, [users, search, filterOnline, state.quests, state.questDailyProgress, currentUser.id, canViewAllQuests]);

  const selectedBlockedByMe = useMemo(() => {
    if (!selectedMember) return false;
    return state.blocks.some(
      (b) =>
        b.blockerId === currentUser.id && b.blockedId === selectedMember.id
    );
  }, [selectedMember, state.blocks, currentUser.id]);

  const selectedBlockedEither = useMemo(() => {
    if (!selectedMember) return false;
    return isBlockedBetween(state.blocks, currentUser.id, selectedMember.id);
  }, [selectedMember, state.blocks, currentUser.id]);

  const emeraldText = theme.isLight ? 'text-emerald-700' : 'text-emerald-400';

  return (
    <div className="space-y-6">
      <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${theme.panelClass}`}>
        <div>
          <p className={`font-mono text-[11px] font-semibold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
            DQR Connect Directory
          </p>
          <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.headingClass}`}>
            Members Directory
          </h2>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            View public DQR Connect progression stats, start private chats, or manage blocks. Private chats &amp; assignments stay confidential.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${theme.mutedTextClass}`} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or @username..."
              className={`min-h-[44px] w-full rounded-xl border py-2 pr-3 pl-9 text-xs sm:min-h-0 ${theme.inputClass}`}
            />
          </div>
          <div className={`flex rounded-xl border p-1 ${theme.panelAltClass}`}>
            {(['all', 'online'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterOnline(mode)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  filterOnline === mode
                    ? theme.primaryCtaClass
                    : theme.mutedTextClass
                }`}
              >
                {mode === 'all' ? 'All' : 'Online'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {memberCards.length === 0 ? (
        <div className={`rounded-2xl border border-dashed p-10 text-center text-sm ${theme.panelAltClass} ${theme.mutedTextClass}`}>
          No members match your search.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {memberCards.map(
            ({ user, canViewQuest, quest, dailyTarget, dailyCompleted, questPct }) => {
              const isSelf = user.id === currentUser.id;
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setSelectedMember(user)}
                  className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer ${theme.cardClass}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <ConnectAvatar user={user} size="md" />
                        <div className="min-w-0">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <p className={`truncate text-sm font-bold ${theme.headingClass}`}>
                              {user.fullName}
                              {isSelf ? ' (You)' : ''}
                            </p>
                            <RoleCrestBadge
                              role={user.role}
                              isLight={theme.isLight}
                              compact
                            />
                          </div>
                          <p className={`mt-0.5 truncate font-mono text-[11px] ${theme.mutedTextClass}`}>
                            @{user.username} ·{' '}
                            <span className={user.isOnline ? emeraldText : theme.mutedTextClass}>
                              {user.isOnline
                                ? 'Online now'
                                : user.lastLoggedIn || 'Recent'}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className={`mt-4 grid grid-cols-3 gap-2 rounded-xl border p-3 font-mono text-xs tabular-nums ${theme.panelAltClass}`}>
                      <div>
                        <span className={`text-[10px] ${theme.mutedTextClass}`}>Streak</span>
                        <p className={`mt-0.5 font-bold ${emeraldText}`}>
                          {user.streak}d
                        </p>
                      </div>
                      <div>
                        <span className={`text-[10px] ${theme.mutedTextClass}`}>Total XP</span>
                        <p className={`mt-0.5 font-bold ${theme.headingClass}`}>
                          {user.xp.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className={`text-[10px] ${theme.mutedTextClass}`}>Daily</span>
                        <p className={`mt-0.5 font-bold ${theme.accentTextClass}`}>
                          {!canViewQuest ? (
                            <span className={`inline-flex items-center gap-1 ${theme.mutedTextClass}`}>
                              <Lock className="h-3 w-3" />
                              Private
                            </span>
                          ) : dailyTarget > 0 ? (
                            `${dailyCompleted}/${dailyTarget}`
                          ) : (
                            '—'
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={`inline-flex min-w-0 items-center gap-1 truncate ${theme.mutedTextClass}`}>
                          {!canViewQuest ? (
                            <>
                              <Lock className="h-3 w-3 shrink-0 opacity-75" />
                              <span className="truncate">Private Daily Quest</span>
                            </>
                          ) : quest ? (
                            <span className="truncate">{quest.title}</span>
                          ) : (
                            'No active quest'
                          )}
                        </span>
                        <span className={`shrink-0 font-mono font-bold tabular-nums ${theme.accentTextClass}`}>
                          {!canViewQuest
                            ? 'Hidden'
                            : quest
                              ? `${questPct}%`
                              : '—'}
                        </span>
                      </div>
                      <div className={`h-2 w-full overflow-hidden rounded-full ${theme.isLight ? 'bg-black/10' : 'bg-white/10'}`}>
                        <div
                          style={{ width: `${canViewQuest ? questPct : 0}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                        />
                      </div>
                    </div>
                  </div>
                </button>
              );
            }
          )}
        </div>
      )}

      {/* MEMBER PROFILE MODAL */}
      {selectedMember && (
        <div
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${theme.panelClass}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <ConnectAvatar user={selectedMember} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className={`truncate text-lg font-bold ${theme.headingClass}`}>
                      {selectedMember.fullName}
                    </h3>
                    <RoleCrestBadge
                      role={selectedMember.role}
                      isLight={theme.isLight}
                      compact
                    />
                  </div>
                  <p className={`font-mono text-xs ${theme.mutedTextClass}`}>
                    @{selectedMember.username} · Level {selectedMember.level}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close member profile"
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg p-1.5 cursor-pointer ${theme.mutedTextClass}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedMember.bio && (
              <p className={`mt-4 rounded-xl border p-3 text-xs leading-relaxed ${theme.panelAltClass} ${theme.bodyTextClass}`}>
                {selectedMember.bio}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-center font-mono sm:grid-cols-4">
              <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                <Flame className={`mx-auto h-4 w-4 ${emeraldText}`} />
                <p className={`mt-1 text-sm font-bold tabular-nums ${theme.headingClass}`}>
                  {selectedMember.streak}d
                </p>
                <p className={`text-[10px] ${theme.mutedTextClass}`}>Streak</p>
              </div>
              <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                <Award className={`mx-auto h-4 w-4 ${theme.accentTextClass}`} />
                <p className={`mt-1 text-sm font-bold tabular-nums ${theme.headingClass}`}>
                  {selectedMember.xp.toLocaleString()}
                </p>
                <p className={`text-[10px] ${theme.mutedTextClass}`}>XP</p>
              </div>
              <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                <BookOpen className={`mx-auto h-4 w-4 ${theme.isLight ? 'text-amber-700' : 'text-amber-400'}`} />
                <p className={`mt-1 text-sm font-bold tabular-nums ${theme.headingClass}`}>
                  {parseQuestionsCount(
                    selectedMember.reportCard?.totalQuestionsStudied
                  ).toLocaleString()}
                </p>
                <p className={`text-[10px] ${theme.mutedTextClass}`}>Qs Studied</p>
              </div>
              <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                <Target className={`mx-auto h-4 w-4 ${theme.accentTextClass}`} />
                <p className={`mt-1 text-sm font-bold tabular-nums ${theme.headingClass}`}>
                  {(() => {
                    const canViewSelected =
                      canViewAllQuests ||
                      selectedMember.id === currentUser.id;
                    if (!canViewSelected) return 'Private';
                    const q =
                      state.quests.find(
                        (x) =>
                          x.userId === selectedMember.id && x.status === 'active'
                      ) ||
                      state.quests.find(
                        (x) =>
                          x.userId === selectedMember.id &&
                          x.status !== 'terminated'
                      );
                    return q
                      ? `${computeQuestMetrics(q, state.questDailyProgress).overallPct}%`
                      : '—';
                  })()}
                </p>
                <p className={`text-[10px] ${theme.mutedTextClass}`}>Quest</p>
              </div>
            </div>

            {selectedMember.id !== currentUser.id && (
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={selectedBlockedEither}
                  onClick={async () => {
                    const targetId = selectedMember.id;
                    setSelectedMember(null);
                    await onStartChatAndOpen(targetId);
                  }}
                  className={`min-h-[44px] inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer ${theme.primaryCtaClass}`}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>
                    {selectedBlockedEither ? 'Messaging Blocked' : 'Message'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void onToggleBlockUser(selectedMember.id)}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer ${
                    selectedBlockedByMe
                      ? theme.isLight
                        ? 'border-emerald-600/40 bg-emerald-100 text-emerald-800'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : theme.isLight
                        ? 'border-rose-600/40 bg-rose-100 text-rose-800'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  <Ban className="h-4 w-4" />
                  <span>{selectedBlockedByMe ? 'Unblock' : 'Block'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
