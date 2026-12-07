import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  ClubPermission,
  DqrUser,
  LiveQuizRound,
  LiveQuizShow,
  QuizPosition,
  QuizRecord,
  SystemMessage,
  Territory,
} from '../types';
import {
  enqueueOfflineOp,
  flushOfflineSyncQueue,
  getOfflineQueueCount,
} from '../utils/offlineSyncQueue';
import {
  hashPin,
  isHashedPin,
  redactPlaintextPin,
  verifyPin,
} from '../utils/pinAuth';
import { normalizeUserRole } from '../utils/rbac';

const rawSupabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://wmaklxnxmtvfshjzubic.supabase.co';

export const SUPABASE_URL = rawSupabaseUrl
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  'sb_publishable_ezxXFoFZJCEzh0ELJaaZnA_4Vy850UH';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export const PRESENCE_STALE_MS = 55_000;

const lastRowSerialized = new Map<string, string>();
let lastSupabaseSyncError: string | null = null;

export function formatRelativeLastSeen(timestampMs?: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'Last seen just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Last seen ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Last seen ${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `Last seen ${diffDays}d ago`;
  return `Last seen ${new Date(timestampMs).toLocaleDateString()}`;
}

export async function checkSupabaseSchemaReady(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('dqr_app_store')
      .select('store_key')
      .limit(1);
    return !error;
  } catch {
    return false;
  }
}

/* ==================== MEDIA COMPRESSION & STORAGE ==================== */

export async function compressImageFile(
  file: File,
  maxWidth = 1000,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Invalid image.'));
      };
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadDqrMedia(
  file: File,
  folder: string
): Promise<string> {
  const compressedDataUrl = await compressImageFile(file, 960, 0.76);

  if (supabase) {
    try {
      const res = await fetch(compressedDataUrl);
      const blob = await res.blob();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${folder}/${Date.now()}_${safeName}`;
      const { error } = await supabase.storage
        .from('dqr-media')
        .upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });
      if (!error) {
        const { data } = supabase.storage.from('dqr-media').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Fallback to compressed inline JPEG data URL below
    }
  }

  if (compressedDataUrl.length <= 240_000) {
    return compressedDataUrl;
  }
  return compressImageFile(file, 640, 0.6);
}

export async function uploadDqrAudio(
  file: File,
  folder = 'soundtrack'
): Promise<string> {
  if (supabase) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${folder}/${Date.now()}_${safeName}`;
      const { error } = await supabase.storage
        .from('dqr-media')
        .upload(path, file, {
          contentType: file.type || 'audio/mpeg',
          upsert: true,
        });
      if (!error) {
        const { data } = supabase.storage.from('dqr-media').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Storage fallback below
    }
  }

  if (file.size > 350 * 1024) {
    throw new Error(
      'Audio exceeds 350 KB inline limit while Supabase Storage is unavailable. Configure VITE_SUPABASE_ANON_KEY and the dqr-media bucket, or paste an audio URL.'
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read audio file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid audio data.'));
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadDqrVideo(
  file: File,
  folder = 'live-quiz-av'
): Promise<string> {
  if (supabase) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${folder}/${Date.now()}_${safeName}`;
      const { error } = await supabase.storage
        .from('dqr-media')
        .upload(path, file, {
          contentType: file.type || 'video/mp4',
          upsert: true,
        });
      if (!error) {
        const { data } = supabase.storage.from('dqr-media').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Storage fallback below
    }
  }

  if (file.size > 350 * 1024) {
    throw new Error(
      'Video exceeds 350 KB inline limit while Supabase Storage is unavailable. Paste a direct or YouTube URL instead.'
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read video file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Invalid video data.'));
    };
    reader.readAsDataURL(file);
  });
}

/* ==================== KEY-VALUE STORE (dqr_app_store) ==================== */

function sanitizeStorePayloadForSupabase(
  storeKey: string,
  payload: unknown
): unknown {
  if (
    storeKey === 'dqr_v2_user_extras' &&
    payload &&
    typeof payload === 'object' &&
    !Array.isArray(payload)
  ) {
    const cleaned: Record<string, unknown> = {};
    for (const [uid, val] of Object.entries(payload as Record<string, unknown>)) {
      if (val && typeof val === 'object') {
        const copy = { ...(val as Record<string, unknown>) };
        delete copy.pinHash;
        delete copy.sentinelPin;
        cleaned[uid] = copy;
      }
    }
    return cleaned;
  }
  if (storeKey === 'dqr_v2_users' && Array.isArray(payload)) {
    return payload.map((u) => {
      if (!u || typeof u !== 'object') return u;
      const copy = redactPlaintextPin(u as DqrUser) as unknown as Record<string, unknown>;
      delete copy.pin;
      delete copy.pinHash;
      return copy;
    });
  }
  return payload;
}

export async function loadAllStoreFromSupabase(): Promise<
  Record<string, unknown>
> {
  if (!supabase) return {};
  try {
    const { data, error } = await supabase
      .from('dqr_app_store')
      .select('store_key, payload')
      .limit(100);
    if (error || !data) return {};
    const out: Record<string, unknown> = {};
    for (const row of data) {
      const k = String(row.store_key || '');
      if (!k) continue;
      out[k] = row.payload;
      lastRowSerialized.set(`dqr_app_store/${k}`, JSON.stringify(row.payload));
    }
    return out;
  } catch {
    return {};
  }
}

export async function loadStoreValueFromSupabase<T = unknown>(
  storeKey: string
): Promise<T | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_app_store')
      .select('payload')
      .eq('store_key', storeKey)
      .maybeSingle();
    if (error || !data) return null;
    return data.payload as T;
  } catch {
    return null;
  }
}

export async function saveStoreToSupabase(
  storeKey: string,
  payload: unknown,
  skipQueue = false
): Promise<boolean> {
  const sanitized = sanitizeStorePayloadForSupabase(storeKey, payload);
  const serialized = JSON.stringify(sanitized);
  const cacheKey = `dqr_app_store/${storeKey}`;
  if (lastRowSerialized.get(cacheKey) === serialized) {
    return true;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue) enqueueOfflineOp('store', sanitized, storeKey);
    return false;
  }
  if (!supabase) {
    lastSupabaseSyncError = 'Supabase is not configured in this build.';
    if (!skipQueue) enqueueOfflineOp('store', sanitized, storeKey);
    return false;
  }

  try {
    const { error } = await supabase.from('dqr_app_store').upsert(
      {
        store_key: storeKey,
        payload: sanitized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'store_key' }
    );
    if (error) {
      lastSupabaseSyncError = error.message || 'Store upsert failed';
      if (!skipQueue) enqueueOfflineOp('store', sanitized, storeKey);
      return false;
    }
    lastRowSerialized.set(cacheKey, serialized);
    return true;
  } catch (err) {
    lastSupabaseSyncError =
      err instanceof Error ? err.message : 'Network error saving store';
    if (!skipQueue) enqueueOfflineOp('store', sanitized, storeKey);
    return false;
  }
}

/* ==================== USERS & CREDENTIALS (dqr_users) ==================== */

export function mapRowToDqrUser(row: Record<string, unknown>): DqrUser {
  const customPermissions = Array.isArray(row.custom_permissions)
    ? (row.custom_permissions as ClubPermission[])
    : Array.isArray(row.customPermissions)
      ? (row.customPermissions as ClubPermission[])
      : undefined;

  const pinHash =
    typeof row.pin_hash === 'string' && isHashedPin(row.pin_hash)
      ? row.pin_hash
      : typeof row.pinHash === 'string' && isHashedPin(row.pinHash)
        ? row.pinHash
        : undefined;

  return redactPlaintextPin({
    id: String(row.id || ''),
    username: String(row.username || ''),
    pin: '',
    ...(pinHash ? { pinHash } : {}),
    fullName: String(row.full_name ?? row.fullName ?? ''),
    role: normalizeUserRole(row.role),
    ...(customPermissions ? { customPermissions } : {}),
    createdAt: String(row.created_at ?? row.createdAt ?? ''),
    photoUrl: (row.photo_url ?? row.photoUrl ?? null) as string | null,
    bio: String(row.bio ?? ''),
    favouriteTopic: String(row.favourite_topic ?? row.favouriteTopic ?? ''),
    isOnline: Boolean(row.is_online ?? row.isOnline),
    lastLoggedIn: String(row.last_logged_in ?? row.lastLoggedIn ?? ''),
    xp: Number(row.xp ?? 500),
    level: Number(row.level ?? 1),
    rankId: String(row.rank_id ?? row.rankId ?? 'rk-g4'),
    streak: Number(row.streak ?? 1),
    tagline: String(row.tagline ?? ''),
    announcement: String(row.announcement ?? ''),
    announcementChecked: Boolean(
      row.announcement_checked ?? row.announcementChecked
    ),
    ownedTitleIds: Array.isArray(row.owned_title_ids)
      ? (row.owned_title_ids as string[])
      : [],
    equippedTitleId: (row.equipped_title_id ??
      row.equippedTitleId ??
      null) as string | null,
    achievementIds: Array.isArray(row.achievement_ids)
      ? (row.achievement_ids as string[])
      : [],
    equippedAchievementIds: Array.isArray(row.equipped_achievement_ids)
      ? (row.equipped_achievement_ids as string[])
      : [],
    reportCard: (row.report_card ?? row.reportCard ?? {}) as DqrUser['reportCard'],
    mood: (row.mood ?? null) as string | null,
    profileAccent: (row.profile_accent ?? row.profileAccent) as DqrUser['profileAccent'],
    openForDuel: Boolean(row.open_for_duel ?? row.openForDuel),
    duelStatusNote: String(row.duel_status_note ?? row.duelStatusNote ?? ''),
    ownedFrameIds: Array.isArray(row.owned_frame_ids)
      ? (row.owned_frame_ids as string[])
      : undefined,
    equippedFrameId: (row.equipped_frame_id ??
      row.equippedFrameId ??
      null) as string | null,
    showcaseStats: Array.isArray(row.showcase_stats)
      ? (row.showcase_stats as DqrUser['showcaseStats'])
      : undefined,
    showcasePattern: (row.showcase_pattern ??
      row.showcasePattern) as DqrUser['showcasePattern'],
  });
}

function userToSupabaseRow(user: DqrUser): Record<string, unknown> {
  const clean = redactPlaintextPin(user);
  return {
    id: clean.id,
    username: clean.username,
    pin: 'HASHED',
    ...(isHashedPin(clean.pinHash) ? { pin_hash: clean.pinHash } : {}),
    full_name: clean.fullName,
    role: normalizeUserRole(clean.role),
    custom_permissions: Array.isArray(clean.customPermissions)
      ? clean.customPermissions
      : [],
    created_at: clean.createdAt,
    photo_url: clean.photoUrl ?? null,
    bio: clean.bio ?? '',
    favourite_topic: clean.favouriteTopic ?? '',
    is_online: Boolean(clean.isOnline),
    last_logged_in: clean.lastLoggedIn ?? '',
    xp: Number(clean.xp ?? 500),
    level: Number(clean.level ?? 1),
    rank_id: clean.rankId || 'rk-g4',
    streak: Number(clean.streak ?? 1),
    tagline: clean.tagline ?? '',
    announcement: clean.announcement ?? '',
    announcement_checked: Boolean(clean.announcementChecked),
    owned_title_ids: clean.ownedTitleIds ?? [],
    equipped_title_id: clean.equippedTitleId ?? null,
    achievement_ids: clean.achievementIds ?? [],
    equipped_achievement_ids: clean.equippedAchievementIds ?? [],
    report_card: clean.reportCard ?? {},
    mood: clean.mood ?? null,
    profile_accent: clean.profileAccent ?? null,
    open_for_duel: Boolean(clean.openForDuel),
    duel_status_note: clean.duelStatusNote ?? '',
    owned_frame_ids: clean.ownedFrameIds ?? [],
    equipped_frame_id: clean.equippedFrameId ?? null,
    showcase_stats: clean.showcaseStats ?? [],
    showcase_pattern: clean.showcasePattern ?? 'obsidian-weave',
    updated_at: new Date().toISOString(),
  };
}

export async function loadUsersFromSupabase(): Promise<DqrUser[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_users')
      .select('*')
      .limit(150);
    if (error || !data) return null;
    const out: DqrUser[] = [];
    for (const row of data) {
      const mapped = mapRowToDqrUser(row as Record<string, unknown>);
      out.push(mapped);
    }
    return out;
  } catch {
    return null;
  }
}

export async function upsertUserToSupabase(user: DqrUser): Promise<boolean> {
  if (!supabase) return false;
  const row = userToSupabaseRow(user);
  const { updated_at: _u, ...comparable } = row;
  const serialized = JSON.stringify(comparable);
  const cacheKey = `dqr_users/${user.id}`;
  if (lastRowSerialized.get(cacheKey) === serialized) return true;

  try {
    const { error } = await supabase
      .from('dqr_users')
      .upsert(row, { onConflict: 'id' });
    if (!error) {
      lastRowSerialized.set(cacheKey, serialized);
      return true;
    }

    // Fallback if optional migration columns aren't installed yet
    const baseRow = {
      id: row.id,
      username: row.username,
      pin: row.pin,
      full_name: row.full_name,
      role: row.role,
      created_at: row.created_at,
      photo_url: row.photo_url,
      bio: row.bio,
      favourite_topic: row.favourite_topic,
      is_online: row.is_online,
      last_logged_in: row.last_logged_in,
      xp: row.xp,
      level: row.level,
      rank_id: row.rank_id,
      streak: row.streak,
      tagline: row.tagline,
      announcement: row.announcement,
      announcement_checked: row.announcement_checked,
      owned_title_ids: row.owned_title_ids,
      equipped_title_id: row.equipped_title_id,
      achievement_ids: row.achievement_ids,
      equipped_achievement_ids: row.equipped_achievement_ids,
      report_card: row.report_card,
    };
    const retry = await supabase
      .from('dqr_users')
      .upsert(baseRow, { onConflict: 'id' });
    if (!retry.error) {
      lastRowSerialized.set(cacheKey, serialized);
      return true;
    }
    lastSupabaseSyncError = retry.error.message || 'User sync failed';
    return false;
  } catch (err) {
    lastSupabaseSyncError =
      err instanceof Error ? err.message : 'User sync network error';
    return false;
  }
}

export async function syncUsersToSupabase(
  users: DqrUser[],
  skipQueue = false
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue && users.length > 0) enqueueOfflineOp('users', users);
    return false;
  }
  if (!supabase) {
    if (!skipQueue && users.length > 0) enqueueOfflineOp('users', users);
    return false;
  }
  if (users.length === 0) return true;

  let allOk = true;
  for (const u of users) {
    if (!(await upsertUserToSupabase(u))) allOk = false;
  }
  if (!allOk && !skipQueue) {
    enqueueOfflineOp('users', users);
  }
  return allOk;
}

export async function deleteUserFromSupabase(userId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('dqr_users')
      .delete()
      .eq('id', userId);
    lastRowSerialized.delete(`dqr_users/${userId}`);
    return !error;
  } catch {
    return false;
  }
}

export async function verifyUserCredentialsInSupabase(
  username: string,
  pin: string,
  storedPinHashHint?: string
): Promise<
  { status: 'ok'; user: DqrUser } | { status: 'invalid' } | { status: 'offline' }
> {
  const cleanUser = username.trim().toLowerCase();
  const cleanPin = pin.trim();
  if (!supabase) return { status: 'offline' };

  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      'dqr_verify_login',
      {
        p_username: cleanUser,
        p_pin: cleanPin,
      }
    );

    if (!rpcError && rpcData && typeof rpcData === 'object') {
      const payload = rpcData as {
        status?: string;
        user?: Record<string, unknown>;
      };
      if (payload.status === 'invalid') {
        return { status: 'invalid' };
      }
      if (payload.status === 'ok' && payload.user) {
        let user = mapRowToDqrUser(payload.user);
        if (!isHashedPin(user.pinHash)) {
          const upgradedHash = await hashPin(cleanPin);
          user = redactPlaintextPin({ ...user, pinHash: upgradedHash });
          void upsertUserToSupabase(user);
        }
        return { status: 'ok', user };
      }
    }

    // Fallback when dqr_verify_login RPC isn't installed yet
    const { data: rows, error } = await supabase
      .from('dqr_users')
      .select('*')
      .ilike('username', cleanUser)
      .limit(1);

    if (error || !rows || rows.length === 0) {
      return error ? { status: 'offline' } : { status: 'invalid' };
    }

    const rawRow = rows[0] as Record<string, unknown>;
    let user = mapRowToDqrUser(rawRow);
    const candidateHash =
      (isHashedPin(user.pinHash) ? user.pinHash : undefined) ||
      (isHashedPin(storedPinHashHint) ? storedPinHashHint : undefined);
    const legacyPin =
      typeof rawRow.pin === 'string' && rawRow.pin !== 'HASHED'
        ? rawRow.pin
        : '';

    const check = await verifyPin(cleanPin, candidateHash, legacyPin);
    if (!check.valid) return { status: 'invalid' };

    if (check.needsUpgrade || !isHashedPin(user.pinHash)) {
      const nextHash = await hashPin(cleanPin);
      user = redactPlaintextPin({ ...user, pinHash: nextHash });
      void upsertUserToSupabase(user);
    } else if (candidateHash) {
      user = redactPlaintextPin({ ...user, pinHash: candidateHash });
    }

    return { status: 'ok', user };
  } catch {
    return { status: 'offline' };
  }
}

/* ==================== PRESENCE (dqr_users lightweight update) ==================== */

export async function updateUserPresenceInSupabase(
  userId: string,
  isOnline: boolean,
  lastLoggedIn = ''
): Promise<boolean> {
  if (!userId || !supabase) return false;
  try {
    const { error } = await supabase
      .from('dqr_users')
      .update({
        is_online: isOnline,
        last_logged_in: lastLoggedIn || (isOnline ? 'Online now' : 'Last seen just now'),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
    return !error;
  } catch {
    return false;
  }
}

export function markUserOfflineKeepalive(
  userId: string,
  lastLoggedIn = 'Last seen just now'
): void {
  if (!userId || !isSupabaseConfigured) return;
  try {
    const endpoint = `${SUPABASE_URL}/rest/v1/dqr_users?id=eq.${encodeURIComponent(
      userId
    )}`;
    void fetch(endpoint, {
      method: 'PATCH',
      keepalive: true,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        is_online: false,
        last_logged_in: lastLoggedIn,
        updated_at: new Date().toISOString(),
      }),
    }).catch(() => undefined);
  } catch {
    // Best-effort unload signal
  }
}

/* ==================== QUIZZES (dqr_quizzes) ==================== */

export async function loadQuizzesFromSupabase(): Promise<QuizRecord[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_quizzes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error || !data) return null;
    return data.map((row) => ({
      id: String(row.id || ''),
      quizName: String(row.quiz_name || ''),
      yearBS: String(row.year_bs || ''),
      position: String(row.position || 'QuizMaster') as QuizPosition,
      host: String(row.host || ''),
      players: Array.isArray(row.players) ? (row.players as string[]) : [],
      teamCount: Number(row.team_count ?? 1),
      rating: Number(row.rating ?? 8),
      playerRatings:
        row.player_ratings && typeof row.player_ratings === 'object'
          ? (row.player_ratings as Record<string, number>)
          : undefined,
      mvpPlayer: row.mvp_player ? String(row.mvp_player) : undefined,
      extraNote: String(row.extra_note || ''),
      photos: Array.isArray(row.photos) ? (row.photos as string[]) : [],
      createdAt: Number(row.created_at ?? Date.now()),
    }));
  } catch {
    return null;
  }
}

export async function upsertQuizToSupabase(quiz: QuizRecord): Promise<boolean> {
  if (!supabase) return false;
  const row = {
    id: quiz.id,
    quiz_name: quiz.quizName,
    year_bs: quiz.yearBS,
    position: quiz.position,
    host: quiz.host,
    players: quiz.players,
    team_count: quiz.teamCount,
    rating: quiz.rating,
    player_ratings: quiz.playerRatings ?? {},
    mvp_player: quiz.mvpPlayer ?? null,
    extra_note: quiz.extraNote || '',
    photos: quiz.photos ?? [],
    created_at: Number(quiz.createdAt || Date.now()),
  };
  const serialized = JSON.stringify(row);
  const cacheKey = `dqr_quizzes/${quiz.id}`;
  if (lastRowSerialized.get(cacheKey) === serialized) return true;

  try {
    const { error } = await supabase
      .from('dqr_quizzes')
      .upsert(row, { onConflict: 'id' });
    if (!error) {
      lastRowSerialized.set(cacheKey, serialized);
      return true;
    }
    lastSupabaseSyncError = error.message || 'Quiz sync failed';
    return false;
  } catch (err) {
    lastSupabaseSyncError =
      err instanceof Error ? err.message : 'Quiz sync network error';
    return false;
  }
}

export async function syncQuizzesToSupabase(
  quizzes: QuizRecord[],
  skipQueue = false
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue && quizzes.length > 0) enqueueOfflineOp('quizzes', quizzes);
    return false;
  }
  if (!supabase) {
    if (!skipQueue && quizzes.length > 0) enqueueOfflineOp('quizzes', quizzes);
    return false;
  }
  let allOk = true;
  for (const q of quizzes) {
    if (!(await upsertQuizToSupabase(q))) allOk = false;
  }
  if (!allOk && !skipQueue) enqueueOfflineOp('quizzes', quizzes);
  return allOk;
}

export async function deleteQuizFromSupabase(quizId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('dqr_quizzes')
      .delete()
      .eq('id', quizId);
    lastRowSerialized.delete(`dqr_quizzes/${quizId}`);
    return !error;
  } catch {
    return false;
  }
}

/* ==================== TERRITORIES (dqr_territories) ==================== */

export async function loadTerritoriesFromSupabase(): Promise<Territory[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_territories')
      .select('*')
      .limit(80);
    if (error || !data) return null;
    const out = data.map((row) => ({
      id: String(row.id || ''),
      code: String(row.code || ''),
      name: String(row.name || ''),
      description: String(row.description || ''),
      iconType: (row.icon_type || 'citadel') as Territory['iconType'],
      customIconUrl: (row.custom_icon_url ?? null) as string | null,
      durationMinutes: Number(row.duration_minutes ?? 10),
      currentHolderUserId: (row.current_holder_user_id ?? null) as string | null,
      currentHolderName: (row.current_holder_name ?? null) as string | null,
      highestScore: Number(row.highest_score ?? 0),
      wonOn: (row.won_on ?? null) as string | null,
      questions: Array.isArray(row.questions)
        ? (row.questions as Territory['questions'])
        : [],
      history: Array.isArray(row.history)
        ? (row.history as Territory['history'])
        : [],
      attemptedUserIds: Array.isArray(row.attempted_user_ids)
        ? (row.attempted_user_ids as string[])
        : [],
    }));
    out.sort((a, b) => a.code.localeCompare(b.code));
    return out;
  } catch {
    return null;
  }
}

export async function upsertTerritoryToSupabase(
  t: Territory
): Promise<boolean> {
  if (!supabase) return false;
  const row = {
    id: t.id,
    code: t.code,
    name: t.name,
    description: t.description || '',
    icon_type: t.iconType || 'citadel',
    custom_icon_url: t.customIconUrl ?? null,
    duration_minutes: Number(t.durationMinutes ?? 10),
    current_holder_user_id: t.currentHolderUserId ?? null,
    current_holder_name: t.currentHolderName ?? null,
    highest_score: Number(t.highestScore ?? 0),
    won_on: t.wonOn ?? null,
    questions: t.questions ?? [],
    history: t.history ?? [],
    attempted_user_ids: t.attemptedUserIds ?? [],
  };
  const serialized = JSON.stringify(row);
  const cacheKey = `dqr_territories/${t.id}`;
  if (lastRowSerialized.get(cacheKey) === serialized) return true;

  try {
    const { error } = await supabase
      .from('dqr_territories')
      .upsert(row, { onConflict: 'id' });
    if (!error) {
      lastRowSerialized.set(cacheKey, serialized);
      return true;
    }
    lastSupabaseSyncError = error.message || 'Territory sync failed';
    return false;
  } catch (err) {
    lastSupabaseSyncError =
      err instanceof Error ? err.message : 'Territory sync network error';
    return false;
  }
}

export async function syncTerritoriesToSupabase(
  territories: Territory[],
  skipQueue = false
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue && territories.length > 0)
      enqueueOfflineOp('territories', territories);
    return false;
  }
  if (!supabase) {
    if (!skipQueue && territories.length > 0)
      enqueueOfflineOp('territories', territories);
    return false;
  }
  let allOk = true;
  for (const t of territories) {
    if (!(await upsertTerritoryToSupabase(t))) allOk = false;
  }
  if (!allOk && !skipQueue) enqueueOfflineOp('territories', territories);
  return allOk;
}

/* ==================== SYSTEM MESSAGES (dqr_system_messages) ==================== */

export async function loadSystemMessagesFromSupabase(): Promise<
  SystemMessage[] | null
> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_system_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(200);
    if (error || !data) return null;
    return data.map((row) => ({
      id: String(row.id || ''),
      userId: String(row.user_id || ''),
      sender: row.sender === 'system' ? 'system' : 'user',
      text: String(row.text || ''),
      createdAt: Number(row.created_at ?? Date.now()),
      readByAdmin: Boolean(row.read_by_admin),
      readByUser: Boolean(row.read_by_user),
    }));
  } catch {
    return null;
  }
}

export async function upsertSystemMessageToSupabase(
  msg: SystemMessage
): Promise<boolean> {
  if (!supabase) return false;
  const row = {
    id: msg.id,
    user_id: msg.userId,
    sender: msg.sender,
    text: (msg.text || ' ').slice(0, 4000),
    created_at: Number(msg.createdAt || Date.now()),
    read_by_admin: Boolean(msg.readByAdmin),
    read_by_user: Boolean(msg.readByUser),
  };
  const serialized = JSON.stringify(row);
  const cacheKey = `dqr_system_messages/${msg.id}`;
  if (lastRowSerialized.get(cacheKey) === serialized) return true;

  try {
    const { error } = await supabase
      .from('dqr_system_messages')
      .upsert(row, { onConflict: 'id' });
    if (!error) {
      lastRowSerialized.set(cacheKey, serialized);
      return true;
    }
    lastSupabaseSyncError = error.message || 'System message sync failed';
    return false;
  } catch (err) {
    lastSupabaseSyncError =
      err instanceof Error ? err.message : 'System message sync network error';
    return false;
  }
}

export async function syncSystemMessagesToSupabase(
  messages: SystemMessage[],
  skipQueue = false
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue && messages.length > 0) enqueueOfflineOp('messages', messages);
    return false;
  }
  if (!supabase) {
    if (!skipQueue && messages.length > 0) enqueueOfflineOp('messages', messages);
    return false;
  }
  let allOk = true;
  for (const m of messages) {
    if (!(await upsertSystemMessageToSupabase(m))) allOk = false;
  }
  if (!allOk && !skipQueue) enqueueOfflineOp('messages', messages);
  return allOk;
}

/* ==================== LIVE QUIZZES (dqr_live_quizzes) ==================== */

export async function loadLiveQuizzesFromSupabase(): Promise<
  LiveQuizShow[] | null
> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('dqr_live_quizzes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);
    if (error || !data) return null;
    return data.map((row) => ({
      id: String(row.id || ''),
      name: String(row.name || 'Untitled Live Quiz'),
      usedCount: Number(row.used_count ?? 0),
      rounds: Array.isArray(row.rounds)
        ? (row.rounds as LiveQuizRound[])
        : [],
      createdAt: Number(row.created_at ?? Date.now()),
      updatedAt: Number(row.updated_at ?? Date.now()),
      launchPin: row.launch_pin ? String(row.launch_pin) : '1111',
      subtitle: row.subtitle ? String(row.subtitle) : undefined,
      typographyPreset: row.typography_preset
        ? (String(row.typography_preset) as LiveQuizShow['typographyPreset'])
        : undefined,
      eventCrestUrl: row.event_crest_url ? String(row.event_crest_url) : undefined,
    }));
  } catch {
    return null;
  }
}

export async function syncLiveQuizzesToSupabase(
  quizzes: LiveQuizShow[],
  skipQueue = false
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (!skipQueue && quizzes.length > 0)
      enqueueOfflineOp('liveQuizzes', quizzes);
    return false;
  }
  if (!supabase) {
    if (!skipQueue && quizzes.length > 0)
      enqueueOfflineOp('liveQuizzes', quizzes);
    return false;
  }
  let allOk = true;
  for (const q of quizzes) {
    const row = {
      id: q.id,
      name: (q.name || 'Untitled Live Quiz').slice(0, 160),
      used_count: Number(q.usedCount ?? 0),
      rounds: q.rounds ?? [],
      created_at: Number(q.createdAt || Date.now()),
      updated_at: Number(q.updatedAt || Date.now()),
      launch_pin: q.launchPin || '1111',
      subtitle: q.subtitle || '',
      typography_preset: q.typographyPreset || 'royal-serif',
      event_crest_url: q.eventCrestUrl || null,
    };
    const serialized = JSON.stringify(row);
    const cacheKey = `dqr_live_quizzes/${q.id}`;
    if (lastRowSerialized.get(cacheKey) === serialized) continue;

    try {
      const { error } = await supabase
        .from('dqr_live_quizzes')
        .upsert(row, { onConflict: 'id' });
      if (!error) {
        lastRowSerialized.set(cacheKey, serialized);
      } else {
        lastSupabaseSyncError = error.message || 'Live quiz sync failed';
        allOk = false;
      }
    } catch (err) {
      lastSupabaseSyncError =
        err instanceof Error ? err.message : 'Live quiz sync network error';
      allOk = false;
    }
  }
  if (!allOk && !skipQueue) enqueueOfflineOp('liveQuizzes', quizzes);
  return allOk;
}

export async function deleteLiveQuizFromSupabase(
  quizId: string
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('dqr_live_quizzes')
      .delete()
      .eq('id', quizId);
    lastRowSerialized.delete(`dqr_live_quizzes/${quizId}`);
    return !error;
  } catch {
    return false;
  }
}

/* ==================== OFFLINE QUEUE FLUSH ==================== */

export async function flushSupabaseOfflineQueue(): Promise<{
  synced: number;
  remaining: number;
  error?: string | null;
}> {
  const currentCount = getOfflineQueueCount();
  if (!supabase) {
    return {
      synced: 0,
      remaining: currentCount,
      error: 'Supabase key not configured in this browser build.',
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      synced: 0,
      remaining: currentCount,
      error: 'Browser is offline.',
    };
  }
  lastSupabaseSyncError = null;
  const res = await flushOfflineSyncQueue({
    saveStore: (storeKey, payload) =>
      saveStoreToSupabase(storeKey, payload, true),
    syncUsers: (payload) => syncUsersToSupabase(payload as DqrUser[], true),
    syncQuizzes: (payload) =>
      syncQuizzesToSupabase(payload as QuizRecord[], true),
    syncTerritories: (payload) =>
      syncTerritoriesToSupabase(payload as Territory[], true),
    syncMessages: (payload) =>
      syncSystemMessagesToSupabase(payload as SystemMessage[], true),
    syncLiveQuizzes: (payload) =>
      syncLiveQuizzesToSupabase(payload as LiveQuizShow[], true),
  });
  return {
    ...res,
    error: res.remaining > 0 ? lastSupabaseSyncError : null,
  };
}
