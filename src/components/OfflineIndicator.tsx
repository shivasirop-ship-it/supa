import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { flushSupabaseOfflineQueue } from '../lib/supabase';
import {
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
  const syncedTimerRef = useRef<number | null>(null);

  const scheduleClearSynced = useCallback((count: number) => {
    setJustSyncedCount(count);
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
    try {
      const res = await flushSupabaseOfflineQueue();
      if (res.synced > 0) {
        scheduleClearSynced(res.synced);
      }
    } finally {
      setSyncing(false);
    }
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
          <span>
            {syncing
              ? `Syncing ${queuedCount} queued change${queuedCount === 1 ? '' : 's'}...`
              : `${queuedCount} pending sync`}
          </span>
          {!syncing && (
            <button
              type="button"
              onClick={handleManualSync}
              className="ml-1 inline-flex items-center gap-1 rounded-md border border-[#d4af37]/50 bg-[#d4af37]/20 px-2 py-0.5 text-[10px] font-bold text-[#f8e6a0] hover:bg-[#d4af37]/35 cursor-pointer"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              <span>Sync Now</span>
            </button>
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
