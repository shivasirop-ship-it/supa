import {
  ConnectAssignment,
  ConnectBlock,
  ConnectConversation,
  ConnectDailyQuest,
  ConnectMessage,
  ConnectParticipant,
  ConnectQuestDailyProgress,
  ConnectStateBundle,
  ConnectUserPreferences,
  DqrUser,
  SystemConfig,
} from '../types';
import { getLocalDayKey } from './yearEndHelpers';
import { hasPermission } from './rbac';

export const CONNECT_GLOBAL_CONVERSATION_ID = 'connect-global-community';
export const CONNECT_DAILY_WINDOW_HOURS = 25;
export const CONNECT_MESSAGE_EXPIRATION_HOURS = 72;

export function createDefaultUserPreferences(
  userId: string
): ConnectUserPreferences {
  return {
    userId,
    notifyMessages: true,
    notifyAssignments: true,
    notifyQuestReminders: true,
    notifyGlobalChat: true,
    updatedAt: Date.now(),
  };
}

export function createInitialConnectState(
  users: DqrUser[] = []
): ConnectStateBundle {
  const now = Date.now();
  const adminUser = users.find((u) => u.role === 'admin') || users[0];
  const creatorId = adminUser?.id || 'usr-admin-1';

  const globalConv: ConnectConversation = {
    id: CONNECT_GLOBAL_CONVERSATION_ID,
    type: 'global_group',
    title: 'DQR GLOBAL COMMUNITY',
    createdBy: creatorId,
    directPairKey: null,
    lastMessageAt: null,
    lastMessagePreview: 'Welcome to DQR GLOBAL COMMUNITY.',
    createdAt: now,
    updatedAt: now,
  };

  const globalParticipants: ConnectParticipant[] = users.map((u) => ({
    id: `part-global-${u.id}`,
    conversationId: CONNECT_GLOBAL_CONVERSATION_ID,
    userId: u.id,
    role:
      u.role === 'admin' || hasPermission(u, 'connect.moderate_chats')
        ? 'admin'
        : 'member',
    joinedAt: now,
    lastReadAt: now,
    muted: false,
    removedAt: null,
  }));

  return {
    settings: {
      defaultQuestionCount: 15,
      dailyWindowHours: CONNECT_DAILY_WINDOW_HOURS,
      messageExpirationHours: CONNECT_MESSAGE_EXPIRATION_HOURS,
      maxImageSizeMb: 4,
    },
    userPreferences: {},
    conversations: [globalConv],
    participants: globalParticipants,
    messages: [],
    reports: [],
    blocks: [],
    assignments: [],
    submissions: [],
    quests: [],
    questDailyProgress: [],
    progressionAudit: [],
  };
}

export function syncGlobalCommunityParticipants(
  state: ConnectStateBundle,
  users: DqrUser[]
): ConnectStateBundle {
  const now = Date.now();
  const adminUser = users.find((u) => u.role === 'admin') || users[0];
  let conversations = state.conversations;
  const hasGlobal = conversations.some(
    (c) => c.id === CONNECT_GLOBAL_CONVERSATION_ID
  );
  if (!hasGlobal) {
    conversations = [
      {
        id: CONNECT_GLOBAL_CONVERSATION_ID,
        type: 'global_group',
        title: 'DQR GLOBAL COMMUNITY',
        createdBy: adminUser?.id || 'usr-admin-1',
        directPairKey: null,
        lastMessageAt: null,
        lastMessagePreview: 'Welcome to DQR GLOBAL COMMUNITY.',
        createdAt: now,
        updatedAt: now,
      },
      ...conversations,
    ];
  }

  const existingGlobalUsers = new Set(
    state.participants
      .filter((p) => p.conversationId === CONNECT_GLOBAL_CONVERSATION_ID)
      .map((p) => p.userId)
  );

  const missingParticipants: ConnectParticipant[] = users
    .filter((u) => !existingGlobalUsers.has(u.id))
    .map((u) => ({
      id: `part-global-${u.id}`,
      conversationId: CONNECT_GLOBAL_CONVERSATION_ID,
      userId: u.id,
      role:
        u.role === 'admin' || hasPermission(u, 'connect.moderate_chats')
          ? 'admin'
          : 'member',
      joinedAt: now,
      lastReadAt: now,
      muted: false,
      removedAt: null,
    }));

  if (missingParticipants.length === 0 && hasGlobal) {
    return state;
  }

  return {
    ...state,
    conversations,
    participants: [...state.participants, ...missingParticipants],
  };
}

export function pruneExpiredConnectMessages(
  state: ConnectStateBundle,
  nowMs = Date.now()
): { nextState: ConnectStateBundle; removedImagePaths: string[] } {
  const expired = state.messages.filter((m) => m.expiresAt <= nowMs);
  if (expired.length === 0) {
    return { nextState: state, removedImagePaths: [] };
  }

  const expiredIds = new Set(expired.map((m) => m.id));
  const removedImagePaths = expired
    .map((m) => m.imagePath)
    .filter((p): p is string => Boolean(p));

  const remainingMessages = state.messages.filter((m) => !expiredIds.has(m.id));

  const nextConversations = state.conversations.map((conv) => {
    const convMsgs = remainingMessages
      .filter((m) => m.conversationId === conv.id && !m.deletedAt)
      .sort((a, b) => b.createdAt - a.createdAt);
    const latest = convMsgs[0];
    return {
      ...conv,
      lastMessageAt: latest ? latest.createdAt : null,
      lastMessagePreview: latest
        ? latest.body.trim()
          ? latest.body.trim().slice(0, 90)
          : '[Image]'
        : conv.type === 'global_group'
          ? 'Messages expire automatically after 72 hours.'
          : '',
    };
  });

  return {
    nextState: {
      ...state,
      messages: remainingMessages,
      conversations: nextConversations,
      reports: state.reports.filter((r) => !expiredIds.has(r.messageId)),
    },
    removedImagePaths,
  };
}

/**
 * Computes XP and Streak deltas strictly using DQR's existing dailyAutomation
 * configuration for the target user, preserving pause & freeze switches.
 */
export function computeAssignmentDqrRewards(
  user: DqrUser,
  systemConfig: SystemConfig
): {
  xpDelta: number;
  streakDelta: number;
  dailyQuestionsRule: number;
  xpFrozen: boolean;
  streakFrozen: boolean;
  rulePaused: boolean;
} {
  const autoCfg = systemConfig.dailyAutomation;
  const rule = autoCfg?.perUserRules?.[user.id];
  const rulePaused = Boolean(rule?.paused);

  const xpFrozen = Boolean(autoCfg?.freezeAllXp || rule?.freezeXp || rulePaused);
  const streakFrozen = Boolean(
    autoCfg?.freezeAllStreaks || rule?.freezeStreak || rulePaused
  );

  const xpDelta = !xpFrozen && rule && rule.dailyXp > 0 ? rule.dailyXp : 0;

  const streakDelta = !streakFrozen
    ? rule
      ? Math.max(0, rule.dailyStreak ?? 1)
      : (autoCfg?.autoStreakEnabled ?? true)
        ? 1
        : 0
    : 0;

  const dailyQuestionsRule = Math.max(0, rule?.dailyQuestions ?? 0);

  return {
    xpDelta,
    streakDelta,
    dailyQuestionsRule,
    xpFrozen,
    streakFrozen,
    rulePaused,
  };
}

/**
 * Uses the member's quest configuration (initialized from DQR's AI Studio daily
 * progression increment rule) to calculate day-by-day question target.
 */
export function computeQuestDailyTargetForDate(
  quest: ConnectDailyQuest,
  dateKey: string
): number {
  const start = parseIsoDayMs(quest.startDate);
  const target = parseIsoDayMs(dateKey);
  const daysElapsed = Math.max(0, Math.floor((target - start) / 86400000));
  return Math.max(1, quest.startingTarget + daysElapsed * quest.dailyIncrement);
}

export function parseIsoDayMs(dayStr: string): number {
  const parts = dayStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return Date.now();
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

export function addDaysToIso(dayStr: string, days: number): string {
  const ms = parseIsoDayMs(dayStr) + days * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function computeQuestMetrics(
  quest: ConnectDailyQuest,
  logs: ConnectQuestDailyProgress[],
  nowMs = Date.now()
) {
  const todayKey = getLocalDayKey();
  const questLogs = logs
    .filter((l) => l.questId === quest.id)
    .sort((a, b) => a.progressDate.localeCompare(b.progressDate));

  const currentDailyTarget =
    quest.status === 'active'
      ? computeQuestDailyTargetForDate(quest, todayKey)
      : quest.currentDailyTarget;

  const todayLog = questLogs.find((l) => l.progressDate === todayKey);
  const todayCompleted = todayLog?.completedCount ?? 0;
  const todayTarget = todayLog?.targetCount ?? currentDailyTarget;
  const todayRemaining = Math.max(0, todayTarget - todayCompleted);
  const dailyPctCapped = Math.min(
    100,
    todayTarget > 0 ? Math.round((todayCompleted / todayTarget) * 1000) / 10 : 0
  );
  const todayExceededBonus = Math.max(0, todayCompleted - todayTarget);

  const totalCompletedFromLogs = questLogs.reduce(
    (sum, item) => sum + item.completedCount,
    0
  );
  const totalCompleted = Math.max(quest.totalCompleted, totalCompletedFromLogs);
  const overallPct = Math.min(
    100,
    quest.overallGoal > 0
      ? Math.round((totalCompleted / quest.overallGoal) * 1000) / 10
      : 0
  );

  const startMs = parseIsoDayMs(quest.startDate);
  const endMs = parseIsoDayMs(quest.expectedEndDate);
  const todayMs = parseIsoDayMs(todayKey);

  const daysElapsed = Math.max(0, Math.floor((todayMs - startMs) / 86400000) + 1);
  const daysRemaining = Math.max(0, Math.ceil((endMs - todayMs) / 86400000));

  const windowHours = quest.dailyWindowHours || CONNECT_DAILY_WINDOW_HOURS;
  const windowExpiresAt =
    todayLog?.windowExpiresAt ||
    quest.dailyWindowStartedAt + windowHours * 3600 * 1000;
  const windowRemainingMs = Math.max(0, windowExpiresAt - nowMs);

  return {
    todayKey,
    questLogs,
    currentDailyTarget: todayTarget,
    todayCompleted,
    todayRemaining,
    dailyPctCapped,
    todayExceededBonus,
    totalCompleted,
    overallPct,
    daysElapsed,
    daysRemaining,
    windowRemainingMs,
    windowExpiresAt,
  };
}

export function isBlockedBetween(
  blocks: ConnectBlock[],
  userA: string,
  userB: string
): boolean {
  return blocks.some(
    (b) =>
      (b.blockerId === userA && b.blockedId === userB) ||
      (b.blockerId === userB && b.blockedId === userA)
  );
}

export function makeDirectPairKey(userA: string, userB: string): string {
  return [userA, userB].sort().join('::');
}

export function getUnreadCountForConversation(
  conversationId: string,
  userId: string,
  participants: ConnectParticipant[],
  messages: ConnectMessage[],
  nowMs = Date.now()
): number {
  const part = participants.find(
    (p) =>
      p.conversationId === conversationId &&
      p.userId === userId &&
      !p.removedAt
  );
  if (!part) return 0;

  return messages.filter(
    (m) =>
      m.conversationId === conversationId &&
      !m.deletedAt &&
      m.expiresAt > nowMs &&
      m.senderId !== userId &&
      m.createdAt > part.lastReadAt
  ).length;
}

export function getTotalUnreadMessagesCount(
  state: ConnectStateBundle,
  userId: string,
  nowMs = Date.now()
): number {
  let total = 0;
  for (const conv of state.conversations) {
    total += getUnreadCountForConversation(
      conv.id,
      userId,
      state.participants,
      state.messages,
      nowMs
    );
  }
  return total;
}

export function getPendingAssignmentsCount(
  assignments: ConnectAssignment[],
  userId: string,
  isAdmin: boolean
): number {
  if (isAdmin) {
    return assignments.filter(
      (a) => a.status === 'not_issued' || a.status === 'submitted'
    ).length;
  }
  return assignments.filter(
    (a) =>
      a.userId === userId &&
      (a.status === 'issued' || a.status === 'in_progress')
  ).length;
}

export function formatCountdownHms(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatExpiryRemaining(expiresAt: number, nowMs = Date.now()): string {
  const diff = Math.max(0, expiresAt - nowMs);
  if (diff <= 0) return 'Expired';
  const totalMin = Math.floor(diff / 60000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours >= 1) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

export function formatShortTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(tsOrIso: number | string): string {
  const d =
    typeof tsOrIso === 'number'
      ? new Date(tsOrIso)
      : new Date(`${tsOrIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(tsOrIso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatReportCardDate(ts = Date.now()): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const ALLOWED_CONNECT_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

async function detectImageMagicType(
  file: File
): Promise<'image/jpeg' | 'image/png' | 'image/webp' | null> {
  const buffer = await file.slice(0, 16).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export interface CompressedConnectImage {
  blob: Blob;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Strictly validates JPG, JPEG, PNG, or WebP by MIME, extension, AND binary magic bytes.
 * Compresses large images cleanly on an offscreen canvas with progress callback.
 */
export async function validateAndCompressConnectImage(
  file: File,
  maxSizeMb = 4,
  onProgress?: (pct: number) => void
): Promise<CompressedConnectImage> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    throw new Error(
      'Unsupported file type. Only JPG, JPEG, PNG, and WebP images are permitted.'
    );
  }
  if (file.type && !ALLOWED_CONNECT_IMAGE_MIMES.has(file.type.toLowerCase())) {
    throw new Error(
      'Unsupported file format. PDF, audio, video, and document files are not allowed.'
    );
  }
  if (file.size > maxSizeMb * 1024 * 1024 * 2.5) {
    throw new Error(
      `Raw image is too large. Please keep uploads under ${Math.round(maxSizeMb * 2.5)} MB before compression.`
    );
  }

  onProgress?.(18);
  const magicMime = await detectImageMagicType(file);
  if (!magicMime) {
    throw new Error(
      'File signature verification failed. Please choose a valid JPG, PNG, or WebP image.'
    );
  }

  onProgress?.(38);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    onProgress?.(60);

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas compression unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outputMime: 'image/jpeg' | 'image/webp' =
      magicMime === 'image/webp' ? 'image/webp' : 'image/jpeg';

    let quality = 0.84;
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, quality)
    );
    const maxBytes = maxSizeMb * 1024 * 1024;
    while (blob && blob.size > maxBytes && quality > 0.45) {
      quality -= 0.12;
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, quality)
      );
    }

    if (!blob) {
      throw new Error('Image compression failed.');
    }
    if (blob.size > maxBytes) {
      throw new Error(
        `Compressed image still exceeds the ${maxSizeMb} MB limit.`
      );
    }

    onProgress?.(80);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to encode compressed image.'));
      reader.readAsDataURL(blob!);
    });

    return {
      blob,
      dataUrl,
      mimeType: outputMime,
      width,
      height,
      sizeBytes: blob.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
