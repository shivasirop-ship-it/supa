export type OfflineQueueOpKind =
  | 'store'
  | 'users'
  | 'quizzes'
  | 'territories'
  | 'messages'
  | 'liveQuizzes';

export interface OfflineSyncOperation {
  id: string;
  kind: OfflineQueueOpKind;
  storeKey?: string;
  payload: unknown;
  queuedAt: number;
  attempts: number;
}

const OFFLINE_QUEUE_STORAGE_KEY = 'dqr_offline_sync_queue_v1';

type QueueListener = (ops: OfflineSyncOperation[]) => void;
const listeners = new Set<QueueListener>();

function readQueueFromStorage(): OfflineSyncOperation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineSyncOperation[]) : [];
  } catch {
    return [];
  }
}

function writeQueueToStorage(ops: OfflineSyncOperation[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(ops));
  } catch {
    // Ignore quota errors on oversized offline payloads
  }
  listeners.forEach((cb) => {
    try {
      cb(ops);
    } catch {
      // ignore listener error
    }
  });
}

export function getOfflineSyncQueue(): OfflineSyncOperation[] {
  return readQueueFromStorage();
}

export function getOfflineQueueCount(): number {
  return readQueueFromStorage().length;
}

export function subscribeOfflineQueue(cb: QueueListener): () => void {
  listeners.add(cb);
  try {
    cb(readQueueFromStorage());
  } catch {
    // ignore
  }
  return () => {
    listeners.delete(cb);
  };
}

export function enqueueOfflineOp(
  kind: OfflineQueueOpKind,
  payload: unknown,
  storeKey?: string
) {
  const id = kind === 'store' && storeKey ? `store:${storeKey}` : `table:${kind}`;
  const current = readQueueFromStorage().filter((op) => op.id !== id);
  const nextOp: OfflineSyncOperation = {
    id,
    kind,
    storeKey,
    payload,
    queuedAt: Date.now(),
    attempts: 0,
  };
  writeQueueToStorage([...current, nextOp]);
}

export function clearOfflineSyncQueue() {
  writeQueueToStorage([]);
}

export interface OfflineSyncExecutors {
  saveStore: (storeKey: string, payload: unknown) => Promise<boolean>;
  syncUsers: (payload: unknown) => Promise<boolean>;
  syncQuizzes: (payload: unknown) => Promise<boolean>;
  syncTerritories: (payload: unknown) => Promise<boolean>;
  syncMessages: (payload: unknown) => Promise<boolean>;
  syncLiveQuizzes: (payload: unknown) => Promise<boolean>;
}

let flushInFlight: Promise<{ synced: number; remaining: number }> | null = null;

export async function flushOfflineSyncQueue(
  executors: OfflineSyncExecutors
): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, remaining: readQueueFromStorage().length };
  }
  if (flushInFlight) {
    return flushInFlight;
  }

  flushInFlight = (async () => {
    const ops = readQueueFromStorage();
    if (ops.length === 0) return { synced: 0, remaining: 0 };

    let synced = 0;
    const stillPending: OfflineSyncOperation[] = [];

    for (const op of ops) {
      let ok = false;
      try {
        switch (op.kind) {
          case 'store': {
            let targetKey = op.storeKey;
            let targetPayload = op.payload;
            if (
              !targetKey &&
              op.payload &&
              typeof op.payload === 'object' &&
              'storeKey' in op.payload &&
              'payload' in op.payload
            ) {
              const wrapped = op.payload as {
                storeKey?: string;
                payload?: unknown;
              };
              targetKey = wrapped.storeKey;
              targetPayload = wrapped.payload;
            }
            ok = targetKey
              ? await executors.saveStore(targetKey, targetPayload)
              : true;
            break;
          }
          case 'users':
            ok = await executors.syncUsers(op.payload);
            break;
          case 'quizzes':
            ok = await executors.syncQuizzes(op.payload);
            break;
          case 'territories':
            ok = await executors.syncTerritories(op.payload);
            break;
          case 'messages':
            ok = await executors.syncMessages(op.payload);
            break;
          case 'liveQuizzes':
            ok = await executors.syncLiveQuizzes(op.payload);
            break;
        }
      } catch {
        ok = false;
      }

      if (ok) {
        synced += 1;
      } else {
        stillPending.push({
          ...op,
          attempts: (op.attempts || 0) + 1,
        });
      }
    }

    writeQueueToStorage(stillPending);
    return { synced, remaining: stillPending.length };
  })();

  try {
    return await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}
