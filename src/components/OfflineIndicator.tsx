import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw, WifiOff, X } from 'lucide-react';
import { flushSupabaseOfflineQueue } from '../lib/supabase';
import {
  clearOfflineSyncQueue,
  getOfflineQueueCount,
  subscribeOfflineQueue,
} from '../utils/offlineSyncQueue';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueueCount());
  const [syncing, setSyncing] = useState(false);
  const [justSyncedCount, setJustSyncedCount] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncedTimerRef = useRef<number | null>(null);

  const scheduleClearSynced = useCallback((count: number) => {
    setJustSyncedCount(count);
    setSyncError(null);
    if (syncedTimerRef.current !== null) {
      window.clearTimeout(syncedTimerRef.current);
    }
    syncedTimerRef.current = window.setTimeout(() => {
      setJustSyncedCount(null);
      syncedTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (syncedTimerRef.current !== null) {
        window.clearTimeout(syncedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsub = subscribeOfflineQueue((ops) => {
      setQueuedCount(ops.length);
      if (ops.length === 0) {
        setSyncError(null);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const runAutoFlush = async () => {
      if (getOfflineQueueCount() === 0) return;
      setSyncing(true);
      try {
        const res = await flushSupabaseOfflineQueue();
        if (res.synced > 0) {
          scheduleClearSynced(res.synced);
        } else if (res.remaining > 0) {
          setSyncError(res.error || 'Sync failed — check connection or DB schema');
        }
      } finally {
        setSyncing(false);
      }
    };

    const handleOnline = () => {
      setIsOnline(true);
      void runAutoFlush();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (typeof navigator !== 'undefined' && navigator.onLine && getOfflineQueueCount() > 0) {
      void runAutoFlush();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [scheduleClearSynced]);

  const handleManualSync = async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const res = await flushSupabaseOfflineQueue();
      if (res.synced > 0) {
        scheduleClearSynced(res.synced);
      } else if (res.remaining > 0) {
        setSyncError(res.error || 'Sync failed — check connection or DB schema');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleClearQueue = () => {
    clearOfflineSyncQueue();
    setSyncError(null);
  };

  if (isOnline && queuedCount === 0 && justSyncedCount === null) {
    return null;
  }

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 z-[120] flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center gap-2 rounded-xl border border-[#d4af37]/50 bg-[#14120c]/95 px-3.5 py-2 font-mono text-xs font-medium text-[#fde68a] shadow-lg backdrop-blur-sm sm:left-4 md:bottom-4">
      {!isOnline ? (
        <>
          <WifiOff className="h-3.5 w-3.5 text-[#d4af37]" />
          <span>
            Offline Mode
            {queuedCount > 0
              ? ` · ${queuedCount} change${queuedCount === 1 ? '' : 's'} queued`
              : ' · Using cached data'}
          </span>
        </>
      ) : queuedCount > 0 ? (
        <>
          <CloudOff className="h-3.5 w-3.5 text-amber-300" />
          <span className="max-w-[260px] truncate" title={syncError || undefined}>
            {syncing
              ? `Syncing ${queuedCount} queued change${queuedCount === 1 ? '' : 's'}...`
              : syncError
                ? `${queuedCount} pending (${syncError})`
                : `${queuedCount} pending sync`}
          </span>
          {!syncing && (
            <>
              <button
                type="button"
                onClick={handleManualSync}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-[#d4af37]/50 bg-[#d4af37]/20 px-2 py-0.5 text-[10px] font-bold text-[#f8e6a0] hover:bg-[#d4af37]/35 cursor-pointer"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                <span>Sync Now</span>
              </button>
              {syncError && (
                <button
                  type="button"
                  onClick={handleClearQueue}
                  title="Dismiss stuck offline queue item"
                  className="inline-flex items-center gap-1 rounded-md border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                  <span>Clear</span>
                </button>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-emerald-200">
            Synced {justSyncedCount} offline update
            {justSyncedCount === 1 ? '' : 's'}
          </span>
        </>
      )}
    </div>
  );
}
