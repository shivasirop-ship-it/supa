import {
  ConnectAssignment,
  ConnectMessage,
  ConnectStateBundle,
} from '../types';
import {
  isSupabaseConfigured,
  loadStoreValueFromSupabase,
  saveStoreToSupabase,
  supabase,
} from './supabase';
import {
  CompressedConnectImage,
  validateAndCompressConnectImage,
} from '../utils/connectHelpers';

export const CONNECT_STORE_KEY = 'dqr_v2_connect_state';
export const CONNECT_IMAGES_BUCKET = 'connect-images';

export interface ConnectSchemaStatus {
  tablesReady: boolean;
  bucketReady: boolean;
  checkedAt: number;
}

export async function probeConnectSchemaStatus(): Promise<ConnectSchemaStatus> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      tablesReady: false,
      bucketReady: false,
      checkedAt: Date.now(),
    };
  }

  let tablesReady = false;
  let bucketReady = false;
  try {
    const { error } = await supabase
      .from('connect_messages')
      .select('id')
      .limit(1);
    tablesReady = !error;
  } catch {
    tablesReady = false;
  }

  try {
    const { data, error } = await supabase.storage.getBucket(CONNECT_IMAGES_BUCKET);
    bucketReady = !error && Boolean(data);
  } catch {
    bucketReady = false;
  }

  return {
    tablesReady,
    bucketReady,
    checkedAt: Date.now(),
  };
}

export interface UploadedConnectImage {
  imagePath: string | null;
  imageUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  bucketUsed: 'connect-images' | 'dqr-media' | 'inline';
}

export async function uploadConnectImage(
  file: File,
  folder: 'assignments' | 'submissions' | 'chats',
  maxSizeMb = 4,
  onProgress?: (pct: number) => void
): Promise<UploadedConnectImage> {
  const compressed: CompressedConnectImage =
    await validateAndCompressConnectImage(file, maxSizeMb, onProgress);

  onProgress?.(88);

  const ext = compressed.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const safeBase = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 36);
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeBase}.${ext}`;

  if (supabase) {
    try {
      const { error: uploadErr } = await supabase.storage
        .from(CONNECT_IMAGES_BUCKET)
        .upload(path, compressed.blob, {
          contentType: compressed.mimeType,
          upsert: true,
        });
      if (!uploadErr) {
        const { data } = supabase.storage
          .from(CONNECT_IMAGES_BUCKET)
          .getPublicUrl(path);
        if (data?.publicUrl) {
          onProgress?.(100);
          return {
            imagePath: path,
            imageUrl: data.publicUrl,
            width: compressed.width,
            height: compressed.height,
            sizeBytes: compressed.sizeBytes,
            bucketUsed: 'connect-images',
          };
        }
      }
    } catch {
      // Fallback to dqr-media bucket below
    }

    try {
      const fallbackPath = `connect/${path}`;
      const { error: fbErr } = await supabase.storage
        .from('dqr-media')
        .upload(fallbackPath, compressed.blob, {
          contentType: compressed.mimeType,
          upsert: true,
        });
      if (!fbErr) {
        const { data } = supabase.storage
          .from('dqr-media')
          .getPublicUrl(fallbackPath);
        if (data?.publicUrl) {
          onProgress?.(100);
          return {
            imagePath: fallbackPath,
            imageUrl: data.publicUrl,
            width: compressed.width,
            height: compressed.height,
            sizeBytes: compressed.sizeBytes,
            bucketUsed: 'dqr-media',
          };
        }
      }
    } catch {
      // Inline fallback below
    }
  }

  onProgress?.(100);
  return {
    imagePath: null,
    imageUrl: compressed.dataUrl,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    bucketUsed: 'inline',
  };
}

export async function deleteConnectImagesFromStorage(
  paths: string[]
): Promise<void> {
  if (!supabase) return;
  const cleanPaths = paths.filter((p) => Boolean(p && p.trim()));
  if (cleanPaths.length === 0) return;

  const connectPaths = cleanPaths.filter((p) => !p.startsWith('connect/'));
  const mediaPaths = cleanPaths.filter((p) => p.startsWith('connect/'));

  try {
    if (connectPaths.length > 0) {
      await supabase.storage.from(CONNECT_IMAGES_BUCKET).remove(connectPaths);
    }
    if (mediaPaths.length > 0) {
      await supabase.storage.from('dqr-media').remove(mediaPaths);
    }
  } catch {
    // Best-effort cleanup
  }
}

export async function saveConnectBundleToStore(
  bundle: ConnectStateBundle
): Promise<void> {
  await saveStoreToSupabase(CONNECT_STORE_KEY, bundle);
}

export async function loadConnectBundleFromStore(): Promise<ConnectStateBundle | null> {
  return loadStoreValueFromSupabase<ConnectStateBundle>(CONNECT_STORE_KEY);
}

export async function syncConnectMessageSupabase(
  msg: ConnectMessage
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('connect_messages').upsert(
      {
        id: msg.id,
        conversation_id: msg.conversationId,
        sender_id: msg.senderId,
        reply_to_id: msg.replyToId ?? null,
        body: (msg.body || '').slice(0, 4000),
        image_path: msg.imagePath ?? null,
        image_url: msg.imageUrl ?? null,
        image_width: msg.imageWidth ?? null,
        image_height: msg.imageHeight ?? null,
        image_size_bytes: msg.imageSizeBytes ?? null,
        created_at: new Date(msg.createdAt || Date.now()).toISOString(),
        expires_at: new Date(
          msg.expiresAt || Date.now() + 72 * 3600 * 1000
        ).toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch {
    // Store sync already handles persistence fallback
  }
}

export async function deleteConnectMessageSupabase(
  messageId: string
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('connect_messages').delete().eq('id', messageId);
  } catch {
    // Best-effort delete
  }
}

export async function syncConnectAssignmentSupabase(
  assignment: ConnectAssignment
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('connect_assignments').upsert(
      {
        id: assignment.id,
        user_id: assignment.userId,
        title: assignment.title,
        instructions: assignment.instructions || '',
        question_count: Number(assignment.questionCount ?? 15),
        assigned_date: assignment.assignedDate || '',
        image_path: assignment.imagePath ?? null,
        image_url: assignment.imageUrl ?? null,
        status: assignment.status,
        issued_at: assignment.issuedAt
          ? new Date(assignment.issuedAt).toISOString()
          : null,
        due_at: assignment.dueAt
          ? new Date(assignment.dueAt).toISOString()
          : null,
        issued_by: assignment.issuedBy ?? null,
        xp_awarded: Number(assignment.xpAwarded ?? 0),
        streak_delta: Number(assignment.streakDelta ?? 0),
        reward_tx_id: assignment.rewardTxId ?? null,
        created_by: assignment.createdBy ?? '',
        created_at: assignment.createdAt
          ? new Date(assignment.createdAt).toISOString()
          : new Date().toISOString(),
        updated_at: assignment.updatedAt
          ? new Date(assignment.updatedAt).toISOString()
          : new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch {
    // Store sync already handles persistence fallback
  }
}

export async function deleteConnectAssignmentSupabase(
  assignmentId: string
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase
      .from('connect_assignments')
      .delete()
      .eq('id', assignmentId);
  } catch {
    // Best-effort delete
  }
}

export async function cleanupExpiredConnectMessagesSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('connect_cleanup_expired_messages');
  } catch {
    // RPC optional if migration hasn't run yet
  }
}
