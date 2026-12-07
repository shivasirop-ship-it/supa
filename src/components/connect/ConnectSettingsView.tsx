import { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  BellOff,
  Check,
  Database,
  Flag,
  Loader2,
  RefreshCw,
  Shield,
  Sliders,
} from 'lucide-react';
import {
  ConnectGlobalSettings,
  ConnectStateBundle,
  ConnectUserPreferences,
  DqrUser,
} from '../../types';
import { ConnectSchemaStatus } from '../../lib/connectSupabase';
import { createDefaultUserPreferences } from '../../utils/connectHelpers';
import { ConnectAvatar } from './ConnectSharedUi';
import { useClubTheme } from '../../utils/clubTheme';
import { hasPermission, normalizeUserRole } from '../../utils/rbac';

interface ConnectSettingsViewProps {
  currentUser: DqrUser;
  users: DqrUser[];
  state: ConnectStateBundle;
  schemaStatus: ConnectSchemaStatus | null;
  onRefreshSchemaStatus: () => Promise<void>;
  onSaveUserPreferences: (prefs: ConnectUserPreferences) => Promise<void>;
  onSaveGlobalSettings: (settings: ConnectGlobalSettings) => Promise<void>;
  onToggleBlockUser: (targetUserId: string) => Promise<void>;
  onToggleMuteConversation: (conversationId: string) => Promise<void>;
  onReviewReport: (
    reportId: string,
    status: 'reviewed' | 'dismissed' | 'actioned',
    note: string
  ) => Promise<void>;
  onTriggerExpiredCleanup: () => Promise<void>;
}

export function ConnectSettingsView({
  currentUser,
  users,
  state,
  schemaStatus,
  onRefreshSchemaStatus,
  onSaveUserPreferences,
  onSaveGlobalSettings,
  onToggleBlockUser,
  onToggleMuteConversation,
  onReviewReport,
  onTriggerExpiredCleanup,
}: ConnectSettingsViewProps) {
  const { theme } = useClubTheme();
  const isAdmin = normalizeUserRole(currentUser.role) === 'admin';
  const canModerateChats = hasPermission(currentUser, 'connect.moderate_chats');
  const myPrefs =
    state.userPreferences[currentUser.id] ||
    createDefaultUserPreferences(currentUser.id);

  const [globalDraft, setGlobalDraft] = useState<ConnectGlobalSettings>(
    state.settings
  );
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savedGlobal, setSavedGlobal] = useState(false);
  const [saveError, setSaveError] = useState('');
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setGlobalDraft(state.settings);
  }, [state.settings]);

  const myBlocks = state.blocks.filter((b) => b.blockerId === currentUser.id);
  const myMutedConvs = state.participants
    .filter((p) => p.userId === currentUser.id && p.muted && !p.removedAt)
    .map((p) => ({
      part: p,
      conv: state.conversations.find((c) => c.id === p.conversationId),
    }));

  const togglePref = async (
    key: keyof Pick<
      ConnectUserPreferences,
      | 'notifyMessages'
      | 'notifyAssignments'
      | 'notifyQuestReminders'
      | 'notifyGlobalChat'
    >
  ) => {
    await onSaveUserPreferences({
      ...myPrefs,
      [key]: !myPrefs[key],
      updatedAt: Date.now(),
    });
  };

  const emeraldText = theme.isLight ? 'text-emerald-700' : 'text-emerald-400';
  const amberText = theme.isLight ? 'text-amber-700' : 'text-amber-300';
  const roseText = theme.isLight ? 'text-rose-700' : 'text-rose-300';

  return (
    <div className="space-y-6">
      <div className={`rounded-2xl border p-5 ${theme.panelClass}`}>
        <p className={`font-mono text-[11px] font-semibold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
          Preferences &amp; Controls
        </p>
        <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.headingClass}`}>
          Connect Settings
        </h2>
        <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
          Manage your notification settings, muted threads, and blocked members.
        </p>
      </div>

      {/* MEMBER PREFERENCES */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className={`space-y-4 rounded-2xl border p-5 ${theme.panelClass}`}>
          <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
            <Bell className={`h-4 w-4 ${theme.accentTextClass}`} />
            <span>Notification Preferences</span>
          </h3>

          {(
            [
              {
                key: 'notifyMessages',
                title: 'Direct Message Notifications',
                desc: 'Highlight unread private Admin and member chat alerts.',
              },
              {
                key: 'notifyAssignments',
                title: 'Assignment Issuance Alerts',
                desc: 'Notify when Admin issues new personalized question sheets.',
              },
              {
                key: 'notifyQuestReminders',
                title: 'Daily Quest 25h Window Reminders',
                desc: 'Show remaining daily quest countdown alerts on Connect Overview.',
              },
              {
                key: 'notifyGlobalChat',
                title: 'DQR GLOBAL COMMUNITY Activity',
                desc: 'Show unread message indicators for the global community group.',
              },
            ] as const
          ).map((item) => {
            const enabled = myPrefs[item.key];
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${theme.panelAltClass}`}
              >
                <div>
                  <p className={`text-xs font-semibold ${theme.headingClass}`}>
                    {item.title}
                  </p>
                  <p className={`text-[11px] ${theme.mutedTextClass}`}>{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void togglePref(item.key)}
                  className={`min-h-[38px] min-w-[54px] shrink-0 rounded-xl px-3.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer ${
                    enabled
                      ? theme.primaryCtaClass
                      : `border ${theme.secondaryCtaClass}`
                  }`}
                >
                  {enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Muted Conversations & Blocked Users */}
        <div className="space-y-6">
          <div className={`rounded-2xl border p-5 ${theme.panelClass}`}>
            <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
              <BellOff className={`h-4 w-4 ${amberText}`} />
              <span>Muted Conversations ({myMutedConvs.length})</span>
            </h3>
            {myMutedConvs.length === 0 ? (
              <p className={`mt-3 text-xs ${theme.mutedTextClass}`}>
                You have no muted conversations.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {myMutedConvs.map(({ part, conv }) => (
                  <div
                    key={part.id}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${theme.panelAltClass}`}
                  >
                    <span className={`text-xs font-semibold ${theme.headingClass}`}>
                      {conv?.title || 'Direct Conversation'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void onToggleMuteConversation(part.conversationId)
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}
                    >
                      Unmute
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`rounded-2xl border p-5 ${theme.panelClass}`}>
            <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
              <Ban className={`h-4 w-4 ${roseText}`} />
              <span>Blocked Members ({myBlocks.length})</span>
            </h3>
            {myBlocks.length === 0 ? (
              <p className={`mt-3 text-xs ${theme.mutedTextClass}`}>
                You have not blocked any members.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {myBlocks.map((b) => {
                  const target = users.find((u) => u.id === b.blockedId);
                  return (
                    <div
                      key={b.blockedId}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${theme.panelAltClass}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <ConnectAvatar user={target} size="xs" />
                        <span className={`text-xs font-semibold ${theme.headingClass}`}>
                          {target?.fullName || b.blockedId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onToggleBlockUser(b.blockedId)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          theme.isLight
                            ? 'border-emerald-600/40 bg-emerald-100 text-emerald-800'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ADMIN CONNECT CONFIGURATION, MODERATION QUEUE & SUPABASE VERIFICATION */}
      {(isAdmin || canModerateChats) && (
        <div className="space-y-6">
          {isAdmin && (
            <div className={`space-y-4 rounded-2xl border p-5 ${theme.panelClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={`flex items-center gap-2 text-base font-bold ${theme.headingClass}`}>
                    <Sliders className={`h-4 w-4 ${theme.accentTextClass}`} />
                    <span>Admin Global Connect Settings</span>
                  </h3>
                  <p className={`text-xs ${theme.mutedTextClass}`}>
                    Configure default assignment question count, 25h active cycle, 72h auto-expiry, and compressed image upload limits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onTriggerExpiredCleanup()}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                    theme.isLight
                      ? 'border-amber-600/40 bg-amber-100 text-amber-900 hover:bg-amber-200/70'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                  }`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Run 72h Expiration Cleanup Now</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Default Question Count
                  <input
                    type="number"
                    min={1}
                    value={globalDraft.defaultQuestionCount}
                    onChange={(e) =>
                      setGlobalDraft((p) => ({
                        ...p,
                        defaultQuestionCount: Math.max(
                          1,
                          Number(e.target.value) || 1
                        ),
                      }))
                    }
                    className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums ${theme.inputClass}`}
                  />
                </label>

                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Daily Window (Hours)
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={globalDraft.dailyWindowHours}
                    onChange={(e) =>
                      setGlobalDraft((p) => ({
                        ...p,
                        dailyWindowHours: Math.max(
                          1,
                          Number(e.target.value) || 25
                        ),
                      }))
                    }
                    className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums ${theme.inputClass}`}
                  />
                </label>

                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Message Expiration (Hours)
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={globalDraft.messageExpirationHours}
                    onChange={(e) =>
                      setGlobalDraft((p) => ({
                        ...p,
                        messageExpirationHours: Math.max(
                          1,
                          Number(e.target.value) || 72
                        ),
                      }))
                    }
                    className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums ${theme.inputClass}`}
                  />
                </label>

                <label className={`block text-xs ${theme.mutedTextClass}`}>
                  Image Limit (MB)
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={globalDraft.maxImageSizeMb}
                    onChange={(e) =>
                      setGlobalDraft((p) => ({
                        ...p,
                        maxImageSizeMb: Math.max(
                          1,
                          Number(e.target.value) || 4
                        ),
                      }))
                    }
                    className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-sm tabular-nums ${theme.inputClass}`}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                {saveError && (
                  <span className={`text-xs ${roseText}`}>{saveError}</span>
                )}
                {savedGlobal && (
                  <span className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${emeraldText}`}>
                    <Check className="h-3.5 w-3.5" />
                    <span>Saved</span>
                  </span>
                )}
                <button
                  type="button"
                  disabled={savingGlobal}
                  onClick={async () => {
                    setSavingGlobal(true);
                    setSavedGlobal(false);
                    setSaveError('');
                    try {
                      await onSaveGlobalSettings(globalDraft);
                      setSavedGlobal(true);
                      if (savedTimerRef.current !== null) {
                        window.clearTimeout(savedTimerRef.current);
                      }
                      savedTimerRef.current = window.setTimeout(() => {
                        setSavedGlobal(false);
                        savedTimerRef.current = null;
                      }, 2500);
                    } catch (err) {
                      setSaveError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to save global settings.'
                      );
                    } finally {
                      setSavingGlobal(false);
                    }
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer ${theme.primaryCtaClass}`}
                >
                  {savingGlobal && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{savingGlobal ? 'Saving...' : 'Save Global Connect Settings'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Moderation Queue */}
          <div className={`rounded-2xl border p-5 ${theme.panelClass}`}>
            <h3 className={`flex items-center gap-2 text-sm font-bold ${theme.headingClass}`}>
              <Flag className={`h-4 w-4 ${amberText}`} />
              <span>Reported Messages Queue ({state.reports.length})</span>
            </h3>
            {state.reports.length === 0 ? (
              <p className={`mt-3 text-xs ${theme.mutedTextClass}`}>
                No reported messages awaiting moderation.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {state.reports.map((rep) => {
                  const reporter = users.find((u) => u.id === rep.reporterId);
                  const reported = users.find(
                    (u) => u.id === rep.reportedUserId
                  );
                  const msg = state.messages.find((m) => m.id === rep.messageId);
                  return (
                    <div
                      key={rep.id}
                      className={`space-y-2 rounded-xl border p-3.5 ${theme.panelAltClass}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold ${theme.headingClass}`}>
                          Reported: {reported?.fullName || rep.reportedUserId} ·
                          By: {reporter?.fullName || rep.reporterId}
                        </span>
                        <span className={`font-mono text-[11px] uppercase ${amberText}`}>
                          {rep.status}
                        </span>
                      </div>
                      <p className={`text-xs ${theme.bodyTextClass}`}>
                        Reason: {rep.reason}
                      </p>
                      {msg && (
                        <p className={`rounded-lg border px-3 py-2 text-xs ${theme.panelClass} ${theme.mutedTextClass}`}>
                          Message: {msg.body || '[Image attachment]'}
                        </p>
                      )}
                      {rep.status === 'pending' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              void onReviewReport(
                                rep.id,
                                'actioned',
                                'Action taken by Admin.'
                              )
                            }
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Mark Actioned
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void onReviewReport(
                                rep.id,
                                'dismissed',
                                'Dismissed by Admin.'
                              )
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Supabase Relational & Storage Status */}
          {isAdmin && (
            <div className={`space-y-3 rounded-2xl border p-5 ${theme.panelClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Database className={`h-4 w-4 ${theme.accentTextClass}`} />
                  <h3 className={`text-sm font-bold ${theme.headingClass}`}>
                    Supabase Relational &amp; Storage Status
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void onRefreshSchemaStatus()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Verify Schema</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
                <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                  <span className={theme.mutedTextClass}>Relational Tables (PostgreSQL)</span>
                  <p
                    className={`mt-1 font-bold ${
                      schemaStatus?.tablesReady ? emeraldText : amberText
                    }`}
                  >
                    {schemaStatus?.tablesReady
                      ? 'CONNECTED (connect_messages & assignments active)'
                      : 'App Store Fallback Mode (Run connect_migration.sql)'}
                  </p>
                </div>
                <div className={`rounded-xl border p-3 ${theme.panelAltClass}`}>
                  <span className={theme.mutedTextClass}>
                    Storage Bucket (connect-images)
                  </span>
                  <p
                    className={`mt-1 font-bold ${
                      schemaStatus?.bucketReady ? emeraldText : amberText
                    }`}
                  >
                    {schemaStatus?.bucketReady
                      ? 'CONNECTED (connect-images Bucket Active)'
                      : 'Using dqr-media / Compressed Inline Fallback'}
                  </p>
                </div>
              </div>

              {(!schemaStatus?.tablesReady || !schemaStatus?.bucketReady) && (
                <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs ${theme.panelAltClass} ${theme.bodyTextClass}`}>
                  <span className="flex items-center gap-2">
                    <Shield className={`h-4 w-4 shrink-0 ${theme.accentTextClass}`} />
                    <span>
                      Run <code className="font-mono text-white/90">supabase/connect_migration.sql</code> in Supabase SQL Editor and ensure <code className="font-mono text-white/90">VITE_SUPABASE_ANON_KEY</code> is set for full relational Connect sync.
                    </span>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
