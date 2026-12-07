import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import {
  ConnectAssignment,
  ConnectAssignmentStatus,
  ConnectConversation,
  ConnectDailyQuest,
  ConnectGlobalSettings,
  ConnectMessage,
  ConnectParticipant,
  ConnectProgressionAudit,
  ConnectQuestDailyProgress,
  ConnectQuestStatus,
  ConnectSectionId,
  ConnectStateBundle,
  ConnectSubmission,
  ConnectUserPreferences,
  DqrUser,
  SystemConfig,
} from '../../types';
import { supabase } from '../../lib/supabase';
import {
  cleanupExpiredConnectMessagesSupabase,
  ConnectSchemaStatus,
  deleteConnectAssignmentSupabase,
  deleteConnectImagesFromStorage,
  deleteConnectMessageSupabase,
  loadConnectBundleFromStore,
  probeConnectSchemaStatus,
  syncConnectAssignmentSupabase,
  syncConnectMessageSupabase,
} from '../../lib/connectSupabase';
import {
  addDaysToIso,
  computeAssignmentDqrRewards,
  computeQuestDailyTargetForDate,
  CONNECT_GLOBAL_CONVERSATION_ID,
  formatReportCardDate,
  getPendingAssignmentsCount,
  getTotalUnreadMessagesCount,
  isBlockedBetween,
  makeDirectPairKey,
  pruneExpiredConnectMessages,
  syncGlobalCommunityParticipants,
} from '../../utils/connectHelpers';
import { parseQuestionsCount } from '../../utils/rivalHelpers';
import { getLocalDayKey } from '../../utils/yearEndHelpers';
import { ConnectAdminView } from './ConnectAdminView';
import { ConnectAssignmentsView } from './ConnectAssignmentsView';
import { ConnectChatsView } from './ConnectChatsView';
import { ConnectDailyQuestView } from './ConnectDailyQuestView';
import { ConnectDashboardView } from './ConnectDashboardView';
import { ConnectMembersView } from './ConnectMembersView';
import { ConnectSettingsView } from './ConnectSettingsView';
import { useClubTheme } from '../../utils/clubTheme';
import { hasPermission, normalizeUserRole } from '../../utils/rbac';

interface DqrConnectPageProps {
  currentUser: DqrUser;
  users: DqrUser[];
  systemConfig: SystemConfig;
  connectState: ConnectStateBundle;
  onUpdateConnectState: (
    updater: (prev: ConnectStateBundle) => ConnectStateBundle
  ) => void;
  onUpdateUserAny: (userId: string, patch: Partial<DqrUser>) => void;
  onToast: (message: string, tone?: 'gold' | 'blue' | 'emerald' | 'rose') => void;
}

export function DqrConnectPage({
  currentUser,
  users,
  systemConfig,
  connectState,
  onUpdateConnectState,
  onUpdateUserAny,
  onToast,
}: DqrConnectPageProps) {
  const { theme } = useClubTheme();
  const isFullAdmin = normalizeUserRole(currentUser.role) === 'admin';
  const canManageAssignments = hasPermission(
    currentUser,
    'connect.manage_assignments'
  );
  const canModerateChats = hasPermission(currentUser, 'connect.moderate_chats');
  const canOpenConnectAdmin =
    isFullAdmin || canManageAssignments || canModerateChats;
  const [section, setSection] = useState<ConnectSectionId>('dashboard');
  const [chatInitialConvId, setChatInitialConvId] = useState<string | null>(null);
  const [schemaStatus, setSchemaStatus] = useState<ConnectSchemaStatus | null>(
    null
  );
  const rewardLockRef = useRef<Set<string>>(new Set());
  const connectStateRef = useRef(connectState);
  connectStateRef.current = connectState;
  const lastServerCleanupAtRef = useRef<number>(0);

  const refreshSchemaAndRelational = useCallback(async () => {
    const status = await probeConnectSchemaStatus();
    setSchemaStatus(status);
    if (status.tablesReady) {
      await cleanupExpiredConnectMessagesSupabase();
      const cloudBundle = await loadConnectBundleFromStore();
      if (cloudBundle) {
        const synced = syncGlobalCommunityParticipants(cloudBundle, users);
        onUpdateConnectState(() => synced);
      }
    }
  }, [users, onUpdateConnectState]);

  useEffect(() => {
    void refreshSchemaAndRelational();
  }, [refreshSchemaAndRelational]);

  // Supabase Realtime postgres_changes on connect_messages (zero polling)
  useEffect(() => {
    if (!supabase || !schemaStatus?.tablesReady) {
      return;
    }

    const channel = supabase
      .channel('dqr-connect-messages-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'connect_messages' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (!oldId) return;
            onUpdateConnectState((prev) => {
              if (!prev.messages.some((m) => m.id === oldId)) return prev;
              return {
                ...prev,
                messages: prev.messages.filter((m) => m.id !== oldId),
              };
            });
            return;
          }

          const row = payload.new as Record<string, unknown> | null;
          if (!row || !row.id) return;
          const incoming: ConnectMessage = {
            id: String(row.id),
            conversationId: String(row.conversation_id || ''),
            senderId: String(row.sender_id || ''),
            replyToId: row.reply_to_id ? String(row.reply_to_id) : null,
            body: String(row.body || ''),
            imagePath: row.image_path ? String(row.image_path) : null,
            imageUrl: row.image_url ? String(row.image_url) : null,
            imageWidth:
              row.image_width !== null && row.image_width !== undefined
                ? Number(row.image_width)
                : null,
            imageHeight:
              row.image_height !== null && row.image_height !== undefined
                ? Number(row.image_height)
                : null,
            imageSizeBytes:
              row.image_size_bytes !== null && row.image_size_bytes !== undefined
                ? Number(row.image_size_bytes)
                : null,
            createdAt: row.created_at
              ? new Date(String(row.created_at)).getTime()
              : Date.now(),
            expiresAt: row.expires_at
              ? new Date(String(row.expires_at)).getTime()
              : Date.now() + 72 * 3600 * 1000,
            deletedAt: row.deleted_at
              ? new Date(String(row.deleted_at)).getTime()
              : null,
            deletedBy: row.deleted_by ? String(row.deleted_by) : null,
          };
          if (incoming.expiresAt <= Date.now() || incoming.deletedAt) return;

          onUpdateConnectState((prev) => {
            const exists = prev.messages.some((m) => m.id === incoming.id);
            if (exists) return prev;
            return {
              ...prev,
              messages: [...prev.messages, incoming].sort(
                (a, b) => a.createdAt - b.createdAt
              ),
            };
          });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [schemaStatus?.tablesReady, onUpdateConnectState]);

  // Auto-enroll active DQR members into DQR GLOBAL COMMUNITY & purge any legacy terminated quests
  useEffect(() => {
    onUpdateConnectState((prev) => {
      let next = syncGlobalCommunityParticipants(prev, users);
      const terminatedIds = new Set(
        next.quests.filter((q) => q.status === 'terminated').map((q) => q.id)
      );
      if (terminatedIds.size > 0) {
        next = {
          ...next,
          quests: next.quests.filter((q) => !terminatedIds.has(q.id)),
          questDailyProgress: next.questDailyProgress.filter(
            (l) => !terminatedIds.has(l.questId)
          ),
          progressionAudit: next.progressionAudit
            .filter(
              (a) =>
                !(
                  a.questId &&
                  terminatedIds.has(a.questId) &&
                  a.actionType.startsWith('quest_')
                )
            )
            .map((a) =>
              a.questId && terminatedIds.has(a.questId)
                ? { ...a, questId: null }
                : a
            ),
        };
      }
      return next;
    });
  }, [users, onUpdateConnectState]);

  // Automatic 72-hour message expiration sweep (never resets on new messages)
  const runExpirationSweep = useCallback(async () => {
    const now = Date.now();
    const { nextState, removedImagePaths } = pruneExpiredConnectMessages(
      connectStateRef.current,
      now
    );
    if (nextState !== connectStateRef.current) {
      onUpdateConnectState((prev) => pruneExpiredConnectMessages(prev, now).nextState);
    }
    if (removedImagePaths.length > 0) {
      await deleteConnectImagesFromStorage(removedImagePaths);
    }
    if (
      schemaStatus?.tablesReady &&
      (removedImagePaths.length > 0 ||
        now - lastServerCleanupAtRef.current >= 15 * 60_000)
    ) {
      lastServerCleanupAtRef.current = now;
      await cleanupExpiredConnectMessagesSupabase();
    }
  }, [onUpdateConnectState, schemaStatus?.tablesReady]);

  useEffect(() => {
    void runExpirationSweep();
    const id = window.setInterval(() => {
      void runExpirationSweep();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [runExpirationSweep]);

  const unreadMessagesCount = getTotalUnreadMessagesCount(
    connectState,
    currentUser.id
  );
  const pendingAssignmentsCount = getPendingAssignmentsCount(
    connectState.assignments,
    currentUser.id,
    canManageAssignments
  );

  /* ---- ASSIGNMENTS HANDLERS ---- */
  const handleCreateAssignments = async (
    items: Omit<
      ConnectAssignment,
      | 'id'
      | 'createdAt'
      | 'updatedAt'
      | 'issuedAt'
      | 'issuedBy'
      | 'xpAwarded'
      | 'streakDelta'
      | 'rewardTxId'
    >[]
  ) => {
    const now = Date.now();
    const created: ConnectAssignment[] = items.map((item, idx) => ({
      ...item,
      id: `asg-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      issuedAt: null,
      issuedBy: null,
      xpAwarded: 0,
      streakDelta: 0,
      rewardTxId: null,
      createdAt: now,
      updatedAt: now,
    }));

    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        assignments: [...created, ...prev.assignments],
      };
      return next;
    });

    if (schemaStatus?.tablesReady) {
      await Promise.all(created.map((a) => syncConnectAssignmentSupabase(a)));
    }
    onToast(`Published ${created.length} personalized assignment(s).`, 'emerald');
  };

  const handleUpdateAssignmentBeforeIssue = async (
    assignmentId: string,
    patch: Partial<
      Pick<
        ConnectAssignment,
        'title' | 'instructions' | 'questionCount' | 'assignedDate' | 'imagePath' | 'imageUrl'
      >
    >
  ) => {
    let updatedItem: ConnectAssignment | null = null;
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== assignmentId || a.status !== 'not_issued') return a;
          updatedItem = { ...a, ...patch, updatedAt: Date.now() };
          return updatedItem;
        }),
      };
      return next;
    });
    if (updatedItem && schemaStatus?.tablesReady) {
      await syncConnectAssignmentSupabase(updatedItem);
    }
    onToast('Assignment updated before issuance.', 'gold');
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!canManageAssignments) return;
    const targetAssignment = connectState.assignments.find(
      (a) => a.id === assignmentId
    );
    if (!targetAssignment) return;

    const childSubs = connectState.submissions.filter(
      (s) => s.assignmentId === assignmentId
    );
    const storagePaths = [
      targetAssignment.imagePath || '',
      ...childSubs.map((s) => s.imagePath || ''),
    ].filter(Boolean);

    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== assignmentId),
        submissions: prev.submissions.filter(
          (s) => s.assignmentId !== assignmentId
        ),
      };
      return next;
    });

    if (storagePaths.length > 0) {
      await deleteConnectImagesFromStorage(storagePaths);
    }

    if (schemaStatus?.tablesReady) {
      await deleteConnectAssignmentSupabase(assignmentId);
    }
    onToast(`Assignment "${targetAssignment.title}" deleted.`, 'gold');
  };

  /**
   * MARK QUESTIONS AS GIVEN — Issues the assignment & starts the 25h timer.
   * Streak, XP, and Report Card Questions Studied unlock ONLY after daily questions are completed.
   */
  const handleMarkQuestionsAsGiven = async (
    assignmentId: string
  ): Promise<string | null> => {
    const assignment = connectState.assignments.find(
      (a) => a.id === assignmentId
    );
    if (!assignment) return 'Assignment not found.';
    if (assignment.status !== 'not_issued') {
      return 'Questions already marked as given.';
    }

    const member = users.find((u) => u.id === assignment.userId);
    if (!member) return 'Target member account not found.';

    const now = Date.now();
    const windowMs =
      (connectState.settings.dailyWindowHours || 25) * 60 * 60 * 1000;
    const dueAt = now + windowMs;

    const auditEntry: ConnectProgressionAudit = {
      id: `aud-${now}-${Math.random().toString(36).slice(2, 6)}`,
      userId: member.id,
      assignmentId: assignment.id,
      questId: null,
      actionType: 'assignment_issued',
      xpDelta: 0,
      streakDelta: 0,
      questionsDelta: 0,
      previousValue: 'not_issued',
      newValue: 'issued',
      note: `Issued "${assignment.title}" (${assignment.questionCount} Qs · XP, Streak & Report Card unlock on completion)`,
      actorId: currentUser.id,
      createdAt: now,
    };

    let updatedAssignment: ConnectAssignment | null = null;
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== assignment.id) return a;
          updatedAssignment = {
            ...a,
            status: 'issued',
            issuedAt: now,
            dueAt,
            issuedBy: currentUser.id,
            updatedAt: now,
          };
          return updatedAssignment;
        }),
        progressionAudit: [auditEntry, ...prev.progressionAudit],
      };
      return next;
    });

    if (updatedAssignment && schemaStatus?.tablesReady) {
      await syncConnectAssignmentSupabase(updatedAssignment);
    }

    onToast(
      `Questions marked as given for ${member.fullName}. XP, Streak & Questions Studied will unlock once completed.`,
      'emerald'
    );
    return null;
  };

  /**
   * Idempotently grants XP, Streak, Report Card Questions Studied, and 100% completion
   * of 1 day's active Daily Quest ONLY once an assignment is completed.
   */
  const completeAssignmentAndAwardRewards = async (
    assignmentId: string,
    nextStatus: 'submitted' | 'reviewed',
    subRecord?: ConnectSubmission
  ): Promise<{
    rewardedNow: boolean;
    questDayAwarded: boolean;
    questGoalReached: boolean;
  }> => {
    if (rewardLockRef.current.has(assignmentId)) {
      return { rewardedNow: false, questDayAwarded: false, questGoalReached: false };
    }
    const assignment = connectState.assignments.find(
      (a) => a.id === assignmentId
    );
    if (!assignment) {
      return { rewardedNow: false, questDayAwarded: false, questGoalReached: false };
    }

    const txId = `reward-tx-${assignment.id}`;
    const alreadyRewarded =
      Boolean(assignment.rewardTxId) ||
      connectState.progressionAudit.some((a) => a.idempotencyKey === txId);
    const member = users.find((u) => u.id === assignment.userId);
    if (!member) {
      return { rewardedNow: false, questDayAwarded: false, questGoalReached: false };
    }

    rewardLockRef.current.add(assignmentId);
    try {
      const now = Date.now();
      const rewardDateKey = assignment.assignedDate || getLocalDayKey(new Date(now));
      const alreadyAwardedDailyBonusOnDate =
        connectState.assignments.some(
          (a) =>
            a.id !== assignment.id &&
            a.userId === member.id &&
            a.assignedDate === rewardDateKey &&
            Boolean(a.rewardTxId) &&
            (a.xpAwarded > 0 || a.streakDelta > 0)
        ) ||
        connectState.questDailyProgress.some(
          (l) =>
            l.userId === member.id &&
            l.progressDate === rewardDateKey &&
            Boolean(l.rewardTxId) &&
            ((l.xpAwarded ?? 0) > 0 || (l.streakDelta ?? 0) > 0)
        );

      const rewards =
        alreadyRewarded || alreadyAwardedDailyBonusOnDate
          ? { xpDelta: 0, streakDelta: 0 }
          : computeAssignmentDqrRewards(member, systemConfig);

      // Prepare automatic 100% completion of 1 day's Daily Quest if member has an active quest
      const activeQuest = !alreadyRewarded
        ? connectState.quests.find(
            (q) => q.userId === member.id && q.status === 'active'
          ) || null
        : null;

      let questLogItem: ConnectQuestDailyProgress | null = null;
      let questAuditEntry: ConnectProgressionAudit | null = null;
      let questNewTotalCompleted = 0;
      let questGoalReached = false;
      let questTargetForDay = 0;
      let questUnrewardedDelta = 0;

      if (activeQuest) {
        const rawBaseDate = assignment.assignedDate || getLocalDayKey(new Date(now));
        const startCheckDate =
          rawBaseDate < activeQuest.startDate ? activeQuest.startDate : rawBaseDate;

        let chosenDate = startCheckDate;
        for (let offset = 0; offset < 365; offset += 1) {
          const candidateDate =
            offset === 0 ? startCheckDate : addDaysToIso(startCheckDate, offset);
          const candidateTarget = computeQuestDailyTargetForDate(
            activeQuest,
            candidateDate
          );
          const candidateLog = connectState.questDailyProgress.find(
            (l) => l.questId === activeQuest.id && l.progressDate === candidateDate
          );
          if (!candidateLog || candidateLog.completedCount < candidateTarget) {
            chosenDate = candidateDate;
            break;
          }
        }

        questTargetForDay = computeQuestDailyTargetForDate(activeQuest, chosenDate);
        const existingQuestLog = connectState.questDailyProgress.find(
          (l) => l.questId === activeQuest.id && l.progressDate === chosenDate
        );
        const questCompletedCount = Math.max(
          questTargetForDay,
          existingQuestLog?.completedCount ?? 0
        );
        const prevAwardedQuestQs = existingQuestLog?.awardedQuestions ?? 0;
        questUnrewardedDelta = Math.max(0, questCompletedCount - prevAwardedQuestQs);

        const dayRewardKey = `quest-day-${activeQuest.id}-${chosenDate}`;
        const existingLogRewarded = Boolean(existingQuestLog?.rewardTxId);

        questLogItem = {
          id:
            existingQuestLog?.id ||
            `qdp-${now}-${Math.random().toString(36).slice(2, 6)}`,
          questId: activeQuest.id,
          userId: member.id,
          progressDate: chosenDate,
          targetCount: questTargetForDay,
          completedCount: questCompletedCount,
          completionPctCapped: 100,
          exceededBonus: Math.max(0, questCompletedCount - questTargetForDay),
          windowExpiresAt:
            existingQuestLog?.windowExpiresAt ||
            now + (activeQuest.dailyWindowHours || 25) * 3600 * 1000,
          note: `Auto-awarded 100% daily quest completion from "${assignment.title}"`,
          updatedBy: currentUser.id,
          awardedQuestions: questCompletedCount,
          xpAwarded: existingLogRewarded
            ? existingQuestLog?.xpAwarded ?? 0
            : rewards.xpDelta,
          streakDelta: existingLogRewarded
            ? existingQuestLog?.streakDelta ?? 0
            : rewards.streakDelta,
          rewardTxId: existingQuestLog?.rewardTxId || dayRewardKey,
          createdAt: existingQuestLog?.createdAt || now,
          updatedAt: now,
        };

        const previewLogs = existingQuestLog
          ? connectState.questDailyProgress.map((l) =>
              l.id === existingQuestLog.id ? questLogItem! : l
            )
          : [...connectState.questDailyProgress, questLogItem];

        questNewTotalCompleted = previewLogs
          .filter((l) => l.questId === activeQuest.id)
          .reduce((sum, l) => sum + l.completedCount, 0);
        questGoalReached = questNewTotalCompleted >= activeQuest.overallGoal;

        questAuditEntry = {
          id: `aud-q-${now}-${Math.random().toString(36).slice(2, 6)}`,
          userId: member.id,
          assignmentId: assignment.id,
          questId: activeQuest.id,
          actionType: existingQuestLog ? 'quest_daily_edited' : 'quest_daily_logged',
          xpDelta: 0,
          streakDelta: 0,
          questionsDelta: 0,
          previousValue: `${existingQuestLog?.completedCount ?? 0} Qs (${chosenDate})`,
          newValue: `${questCompletedCount} Qs (100%)`,
          note: `Auto-awarded 100% completion of 1 day's quest (${chosenDate}) via "${assignment.title}"`,
          actorId: currentUser.id,
          idempotencyKey: dayRewardKey,
          createdAt: now,
        };
      }

      const questionsDelta = alreadyRewarded
        ? 0
        : Math.max(assignment.questionCount, questUnrewardedDelta);

      let updatedMemberXp = member.xp;
      let auditEntry: ConnectProgressionAudit | null = null;

      if (!alreadyRewarded) {
        const prevQuestions = parseQuestionsCount(
          member.reportCard?.totalQuestionsStudied
        );
        const nextQuestions = prevQuestions + questionsDelta;
        updatedMemberXp = member.xp + rewards.xpDelta;

        onUpdateUserAny(member.id, {
          xp: updatedMemberXp,
          streak: member.streak + rewards.streakDelta,
          reportCard: {
            ...member.reportCard,
            totalQuestionsStudied: nextQuestions.toLocaleString(),
            updatedAt: formatReportCardDate(now),
          },
        });

        auditEntry = {
          id: `aud-${now}-${Math.random().toString(36).slice(2, 6)}`,
          userId: member.id,
          assignmentId: assignment.id,
          questId: activeQuest?.id ?? null,
          actionType: 'assignment_completed',
          xpDelta: rewards.xpDelta,
          streakDelta: rewards.streakDelta,
          questionsDelta,
          previousValue: `${prevQuestions} Qs`,
          newValue: `${nextQuestions} Qs`,
          note: `Completed "${assignment.title}" (+${questionsDelta} Qs, +${rewards.xpDelta} XP, +${rewards.streakDelta}d streak${questLogItem ? `, 100% quest day ${questLogItem.progressDate}` : ''})`,
          actorId: currentUser.id,
          idempotencyKey: txId,
          createdAt: now,
        };
      }

      let updatedAssignment: ConnectAssignment | null = null;
      const updatedQuests: ConnectDailyQuest[] = [];

      onUpdateConnectState((prev) => {
        const existingSub = subRecord
          ? prev.submissions.some((s) => s.id === subRecord.id)
          : false;
        const nextSubs = subRecord
          ? existingSub
            ? prev.submissions.map((s) => (s.id === subRecord.id ? subRecord : s))
            : [subRecord, ...prev.submissions]
          : prev.submissions;

        const nextQuestDailyProgress = questLogItem
          ? prev.questDailyProgress.some((l) => l.id === questLogItem!.id)
            ? prev.questDailyProgress.map((l) =>
                l.id === questLogItem!.id ? questLogItem! : l
              )
            : [...prev.questDailyProgress, questLogItem]
          : prev.questDailyProgress;

        const nextQuests = prev.quests.map((q) => {
          if (q.userId !== member.id || q.status !== 'active' || alreadyRewarded) {
            return q;
          }
          if (activeQuest && q.id === activeQuest.id && questLogItem) {
            const totalForQ = nextQuestDailyProgress
              .filter((l) => l.questId === q.id)
              .reduce((sum, l) => sum + l.completedCount, 0);
            const reachedNow = totalForQ >= q.overallGoal;
            const syncedQ: ConnectDailyQuest = {
              ...q,
              totalCompleted: totalForQ,
              currentDailyTarget: questTargetForDay || q.currentDailyTarget,
              status: reachedNow ? 'completed' : q.status,
              completedAt: reachedNow ? now : q.completedAt,
              xpEarnedTotal: updatedMemberXp,
              updatedAt: now,
            };
            updatedQuests.push(syncedQ);
            return syncedQ;
          }
          const syncedQ = { ...q, xpEarnedTotal: updatedMemberXp, updatedAt: now };
          updatedQuests.push(syncedQ);
          return syncedQ;
        });

        const newAuditItems: ConnectProgressionAudit[] = [];
        if (questAuditEntry) newAuditItems.push(questAuditEntry);
        if (auditEntry) newAuditItems.push(auditEntry);

        const next: ConnectStateBundle = {
          ...prev,
          submissions: nextSubs,
          quests: nextQuests,
          questDailyProgress: nextQuestDailyProgress,
          assignments: prev.assignments.map((a) => {
            if (a.id !== assignment.id) return a;
            updatedAssignment = {
              ...a,
              status: nextStatus,
              issuedAt: a.issuedAt || now,
              issuedBy: a.issuedBy || currentUser.id,
              xpAwarded: alreadyRewarded ? a.xpAwarded : rewards.xpDelta,
              streakDelta: alreadyRewarded ? a.streakDelta : rewards.streakDelta,
              rewardTxId: a.rewardTxId || txId,
              updatedAt: now,
            };
            return updatedAssignment;
          }),
          progressionAudit:
            newAuditItems.length > 0
              ? [...newAuditItems, ...prev.progressionAudit]
              : prev.progressionAudit,
        };
        return next;
      });

      if (schemaStatus?.tablesReady && updatedAssignment) {
        await syncConnectAssignmentSupabase(updatedAssignment);
      }

      return {
        rewardedNow: !alreadyRewarded,
        questDayAwarded: Boolean(questLogItem),
        questGoalReached,
      };
    } finally {
      rewardLockRef.current.delete(assignmentId);
    }
  };

  const handleMemberUpdateStatus = async (
    assignmentId: string,
    status: ConnectAssignmentStatus
  ) => {
    let updated: ConnectAssignment | null = null;
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== assignmentId) return a;
          updated = { ...a, status, updatedAt: Date.now() };
          return updated;
        }),
      };
      return next;
    });
    if (updated && schemaStatus?.tablesReady) {
      await syncConnectAssignmentSupabase(updated);
    }
  };

  const handleMemberSubmitAnswer = async (
    assignmentId: string,
    answerText: string,
    imagePath: string | null,
    imageUrl: string | null
  ) => {
    const now = Date.now();
    const existingSub = connectState.submissions.find(
      (s) => s.assignmentId === assignmentId && s.userId === currentUser.id
    );
    const subRecord: ConnectSubmission = {
      id: existingSub?.id || `sub-${now}-${Math.random().toString(36).slice(2, 6)}`,
      assignmentId,
      userId: currentUser.id,
      answerText,
      imagePath,
      imageUrl,
      adminFeedback: existingSub?.adminFeedback || '',
      reviewedBy: existingSub?.reviewedBy || null,
      reviewedAt: existingSub?.reviewedAt || null,
      createdAt: existingSub?.createdAt || now,
      updatedAt: now,
    };

    const res = await completeAssignmentAndAwardRewards(
      assignmentId,
      'submitted',
      subRecord
    );
    onToast(
      res.rewardedNow
        ? res.questDayAwarded
          ? 'Assignment completed! 100% Daily Quest day, Streak, XP & Report Card updated.'
          : 'Daily assignment completed! Streak, XP & Report Card updated.'
        : 'Updated answer submitted to Admin.',
      'emerald'
    );
  };

  const handleAdminReviewSubmission = async (
    submissionId: string,
    assignmentId: string,
    feedback: string
  ) => {
    const now = Date.now();
    const existingSub = connectState.submissions.find(
      (s) => s.id === submissionId
    );
    const reviewedSub: ConnectSubmission | undefined = existingSub
      ? {
          ...existingSub,
          adminFeedback: feedback,
          reviewedBy: currentUser.id,
          reviewedAt: now,
          updatedAt: now,
        }
      : undefined;

    const res = await completeAssignmentAndAwardRewards(
      assignmentId,
      'reviewed',
      reviewedSub
    );
    onToast(
      res.rewardedNow
        ? res.questDayAwarded
          ? 'Assignment reviewed! 100% Daily Quest day, Streak, XP & Report Card updated.'
          : 'Assignment completed & reviewed! Streak, XP & Report Card updated.'
        : 'Submission marked as reviewed.',
      'emerald'
    );
  };

  const handleAdminCompleteAssignment = async (assignmentId: string) => {
    if (!canManageAssignments) return;
    const res = await completeAssignmentAndAwardRewards(
      assignmentId,
      'reviewed'
    );
    onToast(
      res.rewardedNow
        ? res.questGoalReached
          ? 'Assignment complete! 100% Daily Quest day awarded & Overall Quest Goal reached!'
          : res.questDayAwarded
            ? 'Assignment marked complete! 100% Daily Quest day, Streak, XP & Report Card updated.'
            : 'Assignment marked complete! Streak, XP & Report Card updated.'
        : 'Assignment marked as completed.',
      'emerald'
    );
  };

  /* ---- DAILY QUEST HANDLERS ---- */
  const handleCreateQuest = async (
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
  ) => {
    const now = Date.now();
    const targetUser = users.find((u) => u.id === payload.userId);
    const quest: ConnectDailyQuest = {
      ...payload,
      id: `qst-${now}-${Math.random().toString(36).slice(2, 6)}`,
      currentDailyTarget: payload.startingTarget,
      totalCompleted: 0,
      status: 'active',
      completedAt: null,
      xpEarnedTotal: targetUser?.xp || 0,
      dailyWindowStartedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const auditEntry: ConnectProgressionAudit = {
      id: `aud-${now}-${Math.random().toString(36).slice(2, 6)}`,
      userId: payload.userId,
      questId: quest.id,
      actionType: 'quest_created',
      xpDelta: 0,
      streakDelta: 0,
      questionsDelta: 0,
      previousValue: 'None',
      newValue: `${payload.startingTarget}/day -> Goal ${payload.overallGoal}`,
      note: `Created quest "${payload.title}"`,
      actorId: currentUser.id,
      createdAt: now,
    };

    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        quests: [quest, ...prev.quests],
        progressionAudit: [auditEntry, ...prev.progressionAudit],
      };
      return next;
    });

    onToast(`Daily Quest activated for ${targetUser?.fullName || 'member'}.`, 'emerald');
  };

  const handleUpdateQuestStatus = async (
    questId: string,
    status: ConnectQuestStatus
  ) => {
    const now = Date.now();
    if (status === 'terminated') {
      onUpdateConnectState((prev) => {
        const exists = prev.quests.some((q) => q.id === questId);
        if (!exists) return prev;
        const next: ConnectStateBundle = {
          ...prev,
          quests: prev.quests.filter((q) => q.id !== questId),
          questDailyProgress: prev.questDailyProgress.filter(
            (l) => l.questId !== questId
          ),
          progressionAudit: prev.progressionAudit
            .filter(
              (a) =>
                !(a.questId === questId && a.actionType.startsWith('quest_'))
            )
            .map((a) =>
              a.questId === questId ? { ...a, questId: null } : a
            ),
        };
        return next;
      });

      onToast('Daily Quest terminated and removed.', 'gold');
      return;
    }

    let updatedQuest: ConnectDailyQuest | null = null;
    let auditEntry: ConnectProgressionAudit | null = null;

    onUpdateConnectState((prev) => {
      const existing = prev.quests.find((q) => q.id === questId);
      if (!existing) return prev;
      updatedQuest = {
        ...existing,
        status,
        completedAt: status === 'completed' ? now : existing.completedAt,
        updatedAt: now,
      };
      auditEntry = {
        id: `aud-${now}-${Math.random().toString(36).slice(2, 6)}`,
        userId: existing.userId,
        questId: existing.id,
        actionType: 'quest_status_changed',
        xpDelta: 0,
        streakDelta: 0,
        questionsDelta: 0,
        previousValue: existing.status,
        newValue: status,
        note: `Quest status changed to ${status}`,
        actorId: currentUser.id,
        createdAt: now,
      };
      const next: ConnectStateBundle = {
        ...prev,
        quests: prev.quests.map((q) => (q.id === questId ? updatedQuest! : q)),
        progressionAudit: [auditEntry, ...prev.progressionAudit],
      };
      return next;
    });

    onToast(`Quest marked as ${status}.`, 'gold');
  };

  const handleLogDailyCompletion = async (
    questId: string,
    progressDate: string,
    completedCount: number,
    note: string
  ): Promise<boolean> => {
    const quest = connectState.quests.find((q) => q.id === questId);
    if (!quest) return false;
    const member = users.find((u) => u.id === quest.userId);

    const now = Date.now();
    const targetCount = computeQuestDailyTargetForDate(quest, progressDate);
    const completionPctCapped = Math.min(
      100,
      Math.round((completedCount / Math.max(1, targetCount)) * 1000) / 10
    );
    const exceededBonus = Math.max(0, completedCount - targetCount);
    const existingLog = connectState.questDailyProgress.find(
      (l) => l.questId === questId && l.progressDate === progressDate
    );

    const dayRewardKey = `quest-day-${questId}-${progressDate}`;
    const wasRewarded = Boolean(
      existingLog?.rewardTxId ||
        (existingLog &&
          connectState.progressionAudit.some(
            (a) => a.idempotencyKey === dayRewardKey && a.streakDelta > 0
          ))
    );
    const prevAwardedQuestions = existingLog?.awardedQuestions ?? 0;
    const prevXpAwarded = existingLog?.xpAwarded ?? 0;
    const prevStreakDelta = existingLog?.streakDelta ?? 0;

    // Streak, XP, and Report Card Questions Studied ONLY increase once the daily question target is 100% complete!
    const isCompleteNow = completedCount >= targetCount;
    let xpDelta = 0;
    let streakDelta = 0;
    let questionsStudiedDelta = 0;
    let nextRewardTxId: string | null = existingLog?.rewardTxId ?? null;
    let nextLogXpAwarded = prevXpAwarded;
    let nextLogStreakDelta = prevStreakDelta;
    let nextAwardedQuestions = prevAwardedQuestions;

    if (member) {
      const dailyAlreadyGivenByAssignment = connectState.assignments.some(
        (a) =>
          a.userId === quest.userId &&
          a.assignedDate === progressDate &&
          Boolean(a.rewardTxId) &&
          (a.xpAwarded > 0 || a.streakDelta > 0)
      );
      const assignmentQsCoveredOnDate = connectState.assignments
        .filter(
          (a) =>
            a.userId === quest.userId &&
            a.assignedDate === progressDate &&
            Boolean(a.rewardTxId)
        )
        .reduce((sum, a) => sum + a.questionCount, 0);

      if (isCompleteNow && !wasRewarded) {
        const rewards = dailyAlreadyGivenByAssignment
          ? { xpDelta: 0, streakDelta: 0 }
          : computeAssignmentDqrRewards(member, systemConfig);
        xpDelta = rewards.xpDelta;
        streakDelta = rewards.streakDelta;
        const alreadyCoveredQs = Math.max(
          prevAwardedQuestions,
          assignmentQsCoveredOnDate
        );
        questionsStudiedDelta = Math.max(0, completedCount - alreadyCoveredQs);
        nextRewardTxId = dayRewardKey;
        nextLogXpAwarded = xpDelta;
        nextLogStreakDelta = streakDelta;
        nextAwardedQuestions = completedCount;
      } else if (isCompleteNow && wasRewarded) {
        // Already rewarded for this date: never double-award XP or Streak, only adjust Questions Studied diff
        questionsStudiedDelta = completedCount - prevAwardedQuestions;
        nextAwardedQuestions = completedCount;
      } else if (!isCompleteNow && wasRewarded) {
        // Admin corrected count back below 100% target: cleanly revert previously awarded XP, Streak & Qs
        xpDelta = -prevXpAwarded;
        streakDelta = -prevStreakDelta;
        questionsStudiedDelta = -prevAwardedQuestions;
        nextRewardTxId = null;
        nextLogXpAwarded = 0;
        nextLogStreakDelta = 0;
        nextAwardedQuestions = 0;
      }
    }

    let nextMemberXp = member?.xp ?? quest.xpEarnedTotal;
    if (
      member &&
      (xpDelta !== 0 || streakDelta !== 0 || questionsStudiedDelta !== 0)
    ) {
      const prevReportQs = parseQuestionsCount(
        member.reportCard?.totalQuestionsStudied
      );
      const nextReportQs = Math.max(0, prevReportQs + questionsStudiedDelta);
      nextMemberXp = Math.max(0, member.xp + xpDelta);

      onUpdateUserAny(member.id, {
        xp: nextMemberXp,
        streak: Math.max(0, member.streak + streakDelta),
        reportCard: {
          ...member.reportCard,
          totalQuestionsStudied: nextReportQs.toLocaleString(),
          updatedAt: formatReportCardDate(now),
        },
      });
    }

    const logItem: ConnectQuestDailyProgress = {
      id: existingLog?.id || `qdp-${now}-${Math.random().toString(36).slice(2, 6)}`,
      questId,
      userId: quest.userId,
      progressDate,
      targetCount,
      completedCount,
      completionPctCapped,
      exceededBonus,
      windowExpiresAt:
        existingLog?.windowExpiresAt ||
        now + (quest.dailyWindowHours || 25) * 3600 * 1000,
      note,
      updatedBy: currentUser.id,
      awardedQuestions: nextAwardedQuestions,
      xpAwarded: nextLogXpAwarded,
      streakDelta: nextLogStreakDelta,
      rewardTxId: nextRewardTxId,
      createdAt: existingLog?.createdAt || now,
      updatedAt: now,
    };

    const nextLogs = existingLog
      ? connectState.questDailyProgress.map((l) =>
          l.id === existingLog.id ? logItem : l
        )
      : [...connectState.questDailyProgress, logItem];

    const newTotalCompleted = nextLogs
      .filter((l) => l.questId === questId)
      .reduce((sum, l) => sum + l.completedCount, 0);

    const reachedGoalNow =
      newTotalCompleted >= quest.overallGoal && quest.status !== 'completed';
    const nextStatus: ConnectQuestStatus =
      newTotalCompleted >= quest.overallGoal ? 'completed' : quest.status;

    const updatedQuest: ConnectDailyQuest = {
      ...quest,
      totalCompleted: newTotalCompleted,
      currentDailyTarget: targetCount,
      status: nextStatus,
      completedAt: reachedGoalNow ? now : quest.completedAt,
      xpEarnedTotal: nextMemberXp,
      updatedAt: now,
    };

    const auditEntry: ConnectProgressionAudit = {
      id: `aud-${now}-${Math.random().toString(36).slice(2, 6)}`,
      userId: quest.userId,
      questId,
      actionType: existingLog ? 'quest_daily_edited' : 'quest_daily_logged',
      xpDelta,
      streakDelta,
      questionsDelta: questionsStudiedDelta,
      previousValue: `${existingLog?.completedCount ?? 0} Qs (${progressDate})`,
      newValue: `${completedCount} Qs (${completionPctCapped}%)`,
      note:
        note ||
        (isCompleteNow
          ? `Completed daily target for ${progressDate} (+${questionsStudiedDelta} Qs, +${xpDelta} XP, +${streakDelta}d streak)`
          : `Partial progress for ${progressDate} (Streak, XP & Report Card unlock at 100%)`),
      actorId: currentUser.id,
      ...(isCompleteNow && !wasRewarded ? { idempotencyKey: dayRewardKey } : {}),
      createdAt: now,
    };

    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        quests: prev.quests.map((q) => (q.id === questId ? updatedQuest : q)),
        questDailyProgress: nextLogs,
        progressionAudit: [auditEntry, ...prev.progressionAudit],
      };
      return next;
    });

    onToast(
      reachedGoalNow
        ? `Goal reached! "${quest.title}" completed (+${xpDelta} XP, +${streakDelta}d streak, Report Card updated).`
        : isCompleteNow
          ? `Daily target completed (${completedCount}/${targetCount})! Streak, XP & Report Card updated.`
          : `Saved ${completedCount}/${targetCount} Qs for ${progressDate}. Streak, XP & Questions Studied unlock once daily target is complete.`,
      reachedGoalNow || isCompleteNow ? 'emerald' : 'gold'
    );
    return reachedGoalNow;
  };

  /* ---- CHAT HANDLERS ---- */
  const handleStartDirectChat = async (
    targetUserId: string
  ): Promise<string | null> => {
    if (isBlockedBetween(connectState.blocks, currentUser.id, targetUserId)) {
      onToast('Cannot start chat while blocked.', 'rose');
      return null;
    }

    const pairKey = makeDirectPairKey(currentUser.id, targetUserId);
    const existing = connectState.conversations.find(
      (c) => c.directPairKey === pairKey
    );
    if (existing) {
      return existing.id;
    }

    const targetUser = users.find((u) => u.id === targetUserId);
    const convType =
      currentUser.role === 'admin' || targetUser?.role === 'admin'
        ? 'admin_dm'
        : 'direct';
    const now = Date.now();
    const convId = `conv-${now}-${Math.random().toString(36).slice(2, 6)}`;

    const newConv: ConnectConversation = {
      id: convId,
      type: convType,
      title: null,
      createdBy: currentUser.id,
      directPairKey: pairKey,
      lastMessageAt: null,
      lastMessagePreview: '',
      createdAt: now,
      updatedAt: now,
    };

    const newParticipants: ConnectParticipant[] = [
      {
        id: `part-${convId}-${currentUser.id}`,
        conversationId: convId,
        userId: currentUser.id,
        role: normalizeUserRole(currentUser.role),
        joinedAt: now,
        lastReadAt: now,
        muted: false,
        removedAt: null,
      },
      {
        id: `part-${convId}-${targetUserId}`,
        conversationId: convId,
        userId: targetUserId,
        role: targetUser ? normalizeUserRole(targetUser.role) : 'member',
        joinedAt: now,
        lastReadAt: now,
        muted: false,
        removedAt: null,
      },
    ];

    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        conversations: [newConv, ...prev.conversations],
        participants: [...prev.participants, ...newParticipants],
      };
      return next;
    });

    return convId;
  };

  const handleSendMessage = async (payload: {
    conversationId: string;
    body: string;
    replyToId: string | null;
    imagePath: string | null;
    imageUrl: string | null;
    imageWidth?: number | null;
    imageHeight?: number | null;
    imageSizeBytes?: number | null;
  }): Promise<string | null> => {
    const conv = connectState.conversations.find(
      (c) => c.id === payload.conversationId
    );
    if (!conv) return 'Conversation not found.';

    const part = connectState.participants.find(
      (p) =>
        p.conversationId === conv.id && p.userId === currentUser.id
    );
    if (!part || part.removedAt) {
      return 'You are not an active participant in this chat.';
    }

    if (conv.type !== 'global_group') {
      const other = connectState.participants.find(
        (p) => p.conversationId === conv.id && p.userId !== currentUser.id
      );
      if (
        other &&
        isBlockedBetween(connectState.blocks, currentUser.id, other.userId)
      ) {
        return 'Messaging blocked between these members.';
      }
    }

    const now = Date.now();
    const expHours = connectState.settings.messageExpirationHours || 72;
    const msg: ConnectMessage = {
      id: `msg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      conversationId: conv.id,
      senderId: currentUser.id,
      replyToId: payload.replyToId,
      body: payload.body,
      imagePath: payload.imagePath,
      imageUrl: payload.imageUrl,
      imageWidth: payload.imageWidth ?? null,
      imageHeight: payload.imageHeight ?? null,
      imageSizeBytes: payload.imageSizeBytes ?? null,
      createdAt: now,
      expiresAt: now + expHours * 60 * 60 * 1000,
      deletedAt: null,
      deletedBy: null,
    };

    if (schemaStatus?.tablesReady) {
      await syncConnectMessageSupabase(msg);
    }

    const preview = msg.body.trim() ? msg.body.trim().slice(0, 90) : '[Image]';
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        messages: [...prev.messages, msg],
        conversations: prev.conversations.map((c) =>
          c.id === conv.id
            ? {
                ...c,
                lastMessageAt: now,
                lastMessagePreview: preview,
                updatedAt: now,
              }
            : c
        ),
        participants: prev.participants.map((p) =>
          p.conversationId === conv.id && p.userId === currentUser.id
            ? { ...p, lastReadAt: now }
            : p
        ),
      };
      return next;
    });

    return null;
  };

  const handleMarkConversationRead = useCallback(
    async (conversationId: string) => {
      const now = Date.now();
      onUpdateConnectState((prev) => {
        const hasUnread = prev.messages.some((m) => {
          const part = prev.participants.find(
            (p) =>
              p.conversationId === conversationId &&
              p.userId === currentUser.id
          );
          return (
            m.conversationId === conversationId &&
            !m.deletedAt &&
            m.senderId !== currentUser.id &&
            m.createdAt > (part?.lastReadAt ?? 0)
          );
        });
        if (!hasUnread) return prev;
        const next: ConnectStateBundle = {
          ...prev,
          participants: prev.participants.map((p) =>
            p.conversationId === conversationId && p.userId === currentUser.id
              ? { ...p, lastReadAt: now }
              : p
          ),
        };
        return next;
      });
    },
    [currentUser.id, onUpdateConnectState]
  );

  const handleToggleMuteConversation = async (conversationId: string) => {
    let nextMuted = false;
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        participants: prev.participants.map((p) => {
          if (
            p.conversationId === conversationId &&
            p.userId === currentUser.id
          ) {
            nextMuted = !p.muted;
            return { ...p, muted: nextMuted };
          }
          return p;
        }),
      };
      return next;
    });
    onToast(nextMuted ? 'Conversation muted.' : 'Conversation unmuted.', 'gold');
  };

  const handleToggleBlockUser = async (targetUserId: string) => {
    if (targetUserId === currentUser.id) return;
    const exists = connectState.blocks.some(
      (b) => b.blockerId === currentUser.id && b.blockedId === targetUserId
    );
    onUpdateConnectState((prev) => {
      const nextBlocks = exists
        ? prev.blocks.filter(
            (b) =>
              !(b.blockerId === currentUser.id && b.blockedId === targetUserId)
          )
        : [
            ...prev.blocks,
            {
              blockerId: currentUser.id,
              blockedId: targetUserId,
              createdAt: Date.now(),
            },
          ];
      const next: ConnectStateBundle = { ...prev, blocks: nextBlocks };
      return next;
    });
    onToast(exists ? 'Member unblocked.' : 'Member blocked.', 'gold');
  };

  const handleReportMessage = async (msg: ConnectMessage, reason: string) => {
    const now = Date.now();
    const rep = {
      id: `rep-${now}-${Math.random().toString(36).slice(2, 6)}`,
      messageId: msg.id,
      conversationId: msg.conversationId,
      reporterId: currentUser.id,
      reportedUserId: msg.senderId,
      reason,
      status: 'pending' as const,
      adminNote: '',
      createdAt: now,
      reviewedAt: null,
      reviewedBy: null,
    };
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        reports: [rep, ...prev.reports],
      };
      return next;
    });
    onToast('Message reported to Admin.', 'gold');
  };

  const handleAdminDeleteMessage = async (msg: ConnectMessage) => {
    if (!canModerateChats) return;
    if (msg.imagePath) {
      await deleteConnectImagesFromStorage([msg.imagePath]);
    }
    if (schemaStatus?.tablesReady) {
      await deleteConnectMessageSupabase(msg.id);
    }
    onUpdateConnectState((prev) => {
      const remaining = prev.messages.filter((m) => m.id !== msg.id);
      const latest = remaining
        .filter((m) => m.conversationId === msg.conversationId)
        .sort((a, b) => b.createdAt - a.createdAt)[0];
      const next: ConnectStateBundle = {
        ...prev,
        messages: remaining,
        conversations: prev.conversations.map((c) =>
          c.id === msg.conversationId
            ? {
                ...c,
                lastMessageAt: latest ? latest.createdAt : null,
                lastMessagePreview: latest
                  ? latest.body.trim() || '[Image]'
                  : '',
              }
            : c
        ),
      };
      return next;
    });
    onToast('Message and attachment deleted.', 'gold');
  };

  const handleAdminClearConversation = async (conversationId: string) => {
    if (!canModerateChats) return;
    const paths = connectState.messages
      .filter((m) => m.conversationId === conversationId && m.imagePath)
      .map((m) => m.imagePath!)
      .filter(Boolean);
    if (paths.length > 0) {
      await deleteConnectImagesFromStorage(paths);
    }
    const targetMsgIds = connectState.messages
      .filter((m) => m.conversationId === conversationId)
      .map((m) => m.id);
    if (schemaStatus?.tablesReady && targetMsgIds.length > 0) {
      await Promise.all(
        targetMsgIds.map((id) => deleteConnectMessageSupabase(id))
      );
    }
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        messages: prev.messages.filter(
          (m) => m.conversationId !== conversationId
        ),
        conversations: prev.conversations.map((c) =>
          c.id === conversationId
            ? { ...c, lastMessageAt: null, lastMessagePreview: '' }
            : c
        ),
      };
      return next;
    });
    onToast('Conversation messages cleared.', 'gold');
  };

  const handleAdminToggleGlobalMember = async (
    userId: string,
    remove: boolean
  ) => {
    if (!canModerateChats) return;
    const now = Date.now();
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        participants: prev.participants.map((p) =>
          p.conversationId === CONNECT_GLOBAL_CONVERSATION_ID &&
          p.userId === userId
            ? { ...p, removedAt: remove ? now : null }
            : p
        ),
      };
      return next;
    });
    onToast(
      remove
        ? 'Member removed from DQR GLOBAL COMMUNITY.'
        : 'Member restored to DQR GLOBAL COMMUNITY.',
      'gold'
    );
  };

  /* ---- SETTINGS & REPORTS ---- */
  const handleSaveUserPreferences = async (prefs: ConnectUserPreferences) => {
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        userPreferences: {
          ...prev.userPreferences,
          [prefs.userId]: prefs,
        },
      };
      return next;
    });
    onToast('Preferences updated.', 'emerald');
  };

  const handleSaveGlobalSettings = async (settings: ConnectGlobalSettings) => {
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = { ...prev, settings };
      return next;
    });
    onToast('Global Connect settings saved.', 'emerald');
  };

  const handleReviewReport = async (
    reportId: string,
    status: 'reviewed' | 'dismissed' | 'actioned',
    note: string
  ) => {
    const now = Date.now();
    onUpdateConnectState((prev) => {
      const next: ConnectStateBundle = {
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status,
                adminNote: note,
                reviewedAt: now,
                reviewedBy: currentUser.id,
              }
            : r
        ),
      };
      return next;
    });
    onToast(`Report marked ${status}.`, 'emerald');
  };

  const navButtons: {
    id: ConnectSectionId;
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    {
      id: 'assignments',
      label: 'Assignments',
      Icon: ClipboardList,
      badge: pendingAssignmentsCount,
    },
    {
      id: 'chats',
      label: 'Chats',
      Icon: MessageSquare,
      badge: unreadMessagesCount,
    },
    { id: 'members', label: 'Members', Icon: Users },
    { id: 'daily-quest', label: 'Daily Quest', Icon: Target },
    { id: 'settings', label: 'Settings', Icon: Settings },
    ...(canOpenConnectAdmin
      ? [
          {
            id: 'admin' as ConnectSectionId,
            label: 'Admin Connect',
            Icon: ShieldCheck,
          },
        ]
      : []),
  ];

  return (
    <div className={`${theme.pageShellClass} min-h-[calc(100vh-4rem)]`}>
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* DESKTOP SIDEBAR */}
        <aside className={`hidden w-64 shrink-0 border-r p-4 lg:flex lg:flex-col lg:justify-between ${theme.panelClass}`}>
          <div className="space-y-6">
            <div className="px-2 pt-1">
              <p className={`font-mono text-[10px] font-bold tracking-[0.22em] uppercase ${theme.accentTextClass}`}>
                Dijan Quiz Rankings
              </p>
              <h1 className={`mt-1 text-lg font-bold tracking-tight ${theme.headingClass}`}>
                DQR CONNECT
              </h1>
              <p className={`mt-0.5 text-[11px] ${theme.mutedTextClass}`}>
                Assignments · Quests · Chats
              </p>
            </div>

            <nav className="space-y-1">
              {navButtons.map((item) => {
                const Icon = item.Icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? `${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                        : `${theme.tabInactiveTextClass} hover:bg-current/5`
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-white/20 text-current'
                            : theme.badgeClass
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className={`rounded-xl border p-3 text-[11px] ${theme.panelAltClass}`}>
            <p className={`font-semibold ${theme.headingClass}`}>System Rules Active</p>
            <p className={`mt-1 font-mono tabular-nums ${theme.mutedTextClass}`}>
              {connectState.settings.dailyWindowHours}h assignment/quest cycle
            </p>
            <p className={`font-mono tabular-nums ${theme.mutedTextClass}`}>
              {connectState.settings.messageExpirationHours}h chat auto-expiry
            </p>
          </div>
        </aside>

        {/* MOBILE TOP SECTION STRIP */}
        <div className={`border-b px-3 py-2.5 lg:hidden ${theme.panelClass}`}>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {navButtons.map((item) => {
              const Icon = item.Icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? `border-transparent ${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                      : `${theme.panelAltClass} ${theme.tabInactiveTextClass}`
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-[10px] opacity-85">
                      ({item.badge})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* MAIN CONTENT VIEWPORT */}
        <div className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8">
          {section === 'dashboard' && (
            <ConnectDashboardView
              currentUser={currentUser}
              users={users}
              state={connectState}
              onNavigateSection={setSection}
              onOpenAdminInspector={
                canOpenConnectAdmin ? () => setSection('admin') : undefined
              }
            />
          )}

          {section === 'assignments' && (
            <ConnectAssignmentsView
              currentUser={currentUser}
              users={users}
              assignments={connectState.assignments}
              submissions={connectState.submissions}
              settings={connectState.settings}
              systemConfig={systemConfig}
              onCreateAssignments={handleCreateAssignments}
              onUpdateAssignmentBeforeIssue={handleUpdateAssignmentBeforeIssue}
              onDeleteAssignment={handleDeleteAssignment}
              onMarkQuestionsAsGiven={handleMarkQuestionsAsGiven}
              onMemberUpdateStatus={handleMemberUpdateStatus}
              onMemberSubmitAnswer={handleMemberSubmitAnswer}
              onAdminReviewSubmission={handleAdminReviewSubmission}
              onAdminCompleteAssignment={handleAdminCompleteAssignment}
            />
          )}

          {section === 'chats' && (
            <div className="dqr-preserve-theme">
              <ConnectChatsView
                currentUser={currentUser}
                users={users}
                state={connectState}
                initialConversationId={chatInitialConvId}
                onStartDirectChat={handleStartDirectChat}
                onSendMessage={handleSendMessage}
                onMarkConversationRead={handleMarkConversationRead}
                onToggleMuteConversation={handleToggleMuteConversation}
                onToggleBlockUser={handleToggleBlockUser}
                onReportMessage={handleReportMessage}
                onAdminDeleteMessage={handleAdminDeleteMessage}
                onAdminClearConversation={handleAdminClearConversation}
                onAdminToggleGlobalMember={handleAdminToggleGlobalMember}
              />
            </div>
          )}

          {section === 'members' && (
            <ConnectMembersView
              currentUser={currentUser}
              users={users}
              state={connectState}
              onStartChatAndOpen={async (uid) => {
                const cid = await handleStartDirectChat(uid);
                if (cid) {
                  setChatInitialConvId(cid);
                  setSection('chats');
                }
              }}
              onToggleBlockUser={handleToggleBlockUser}
            />
          )}

          {section === 'daily-quest' && (
            <ConnectDailyQuestView
              currentUser={currentUser}
              users={users}
              quests={connectState.quests}
              questDailyProgress={connectState.questDailyProgress}
              progressionAudit={connectState.progressionAudit}
              systemConfig={systemConfig}
              defaultWindowHours={connectState.settings.dailyWindowHours}
              onCreateQuest={handleCreateQuest}
              onUpdateQuestStatus={handleUpdateQuestStatus}
              onLogDailyCompletion={handleLogDailyCompletion}
            />
          )}

          {section === 'settings' && (
            <ConnectSettingsView
              currentUser={currentUser}
              users={users}
              state={connectState}
              schemaStatus={schemaStatus}
              onRefreshSchemaStatus={refreshSchemaAndRelational}
              onSaveUserPreferences={handleSaveUserPreferences}
              onSaveGlobalSettings={handleSaveGlobalSettings}
              onToggleBlockUser={handleToggleBlockUser}
              onToggleMuteConversation={handleToggleMuteConversation}
              onReviewReport={handleReviewReport}
              onTriggerExpiredCleanup={async () => {
                await runExpirationSweep();
                onToast('72-hour expiration cleanup completed.', 'emerald');
              }}
            />
          )}

          {section === 'admin' && canOpenConnectAdmin && (
            <ConnectAdminView
              users={users}
              state={connectState}
              onNavigateSection={setSection}
              onDeleteAssignment={handleDeleteAssignment}
              onOpenMemberChat={async (uid) => {
                const cid = await handleStartDirectChat(uid);
                if (cid) {
                  setChatInitialConvId(cid);
                  setSection('chats');
                }
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
