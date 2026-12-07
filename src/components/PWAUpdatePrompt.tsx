import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { useClubTheme } from '../utils/clubTheme';

interface PWAUpdatePromptProps {
  suppressAutoReload?: boolean;
}

const CURRENT_BUILD_ID =
  typeof __DQR_BUILD_ID__ !== 'undefined' ? __DQR_BUILD_ID__ : 'dev';

export function PWAUpdatePrompt({
  suppressAutoReload = false,
}: PWAUpdatePromptProps) {
  const { theme } = useClubTheme();
  const [updateReady, setUpdateReady] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [remoteVersionTag, setRemoteVersionTag] = useState<string | null>(null);
  const reloadingRef = useRef(false);
  const autoTriggeredRef = useRef(false);

  const applyUpdateNow = useCallback(
    async (workerOverride?: ServiceWorker | null) => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      const targetWorker = workerOverride ?? waitingWorker;

      try {
        if (targetWorker) {
          targetWorker.postMessage({ type: 'SKIP_WAITING' });
        }
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg?.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          await reg?.update().catch(() => {});
        }
        if ('caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.includes('workbox-precache') || k.includes('html'))
              .map((k) => window.caches.delete(k).catch(() => false))
          );
        }
      } catch {
        // Ignore cleanup failures and proceed with hard reload
      }

      window.location.reload();
    },
    [waitingWorker]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    let hadController =
      'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);

    const triggerReady = (worker: ServiceWorker | null, buildLabel?: string) => {
      if (cancelled) return;
      if (worker) setWaitingWorker(worker);
      if (buildLabel) setRemoteVersionTag(buildLabel);
      setUpdateReady(true);
      setDismissed(false);
    };

    const checkVersionManifest = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok) return;
        const ctype = res.headers.get('content-type') || '';
        if (!ctype.includes('application/json')) return;
        const data = (await res.json()) as { buildId?: string };
        if (
          !cancelled &&
          data?.buildId &&
          CURRENT_BUILD_ID !== 'dev' &&
          data.buildId !== CURRENT_BUILD_ID
        ) {
          triggerReady(null, data.buildId);
        }
      } catch {
        // Ignore network/offline manifest polling errors
      }
    };

    const handleControllerChange = () => {
      if (cancelled) return;
      if (hadController) {
        triggerReady(null);
      } else {
        hadController = true;
      }
    };

    const checkServiceWorker = async () => {
      if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg || cancelled) return;

        if (reg.waiting) {
          triggerReady(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller &&
              !cancelled
            ) {
              triggerReady(reg.waiting || installing);
            }
          });
        });

        await reg.update().catch(() => {});
      } catch {
        // Ignore service worker lookup errors
      }
    };

    const runAllChecks = () => {
      void checkServiceWorker();
      void checkVersionManifest();
    };

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        handleControllerChange
      );
    }

    runAllChecks();

    const intervalId = window.setInterval(runAllChecks, 60_000);
    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        runAllChecks();
      }
    };
    const handleOnline = () => {
      runAllChecks();
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
      window.removeEventListener('online', handleOnline);
      if ('serviceWorker' in navigator && import.meta.env.PROD) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          handleControllerChange
        );
      }
    };
  }, []);

  // Auto-apply countdown when an update is detected and no timed battle is active
  useEffect(() => {
    if (!updateReady || dismissed || suppressAutoReload) {
      setCountdownSec(null);
      autoTriggeredRef.current = false;
      return;
    }

    setCountdownSec(4);
    const interval = window.setInterval(() => {
      setCountdownSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [updateReady, dismissed, suppressAutoReload]);

  useEffect(() => {
    if (
      countdownSec === 0 &&
      updateReady &&
      !dismissed &&
      !suppressAutoReload &&
      !autoTriggeredRef.current
    ) {
      autoTriggeredRef.current = true;
      void applyUpdateNow();
    }
  }, [
    countdownSec,
    updateReady,
    dismissed,
    suppressAutoReload,
    applyUpdateNow,
  ]);

  if (!updateReady || dismissed) return null;

  return (
    <div
      className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 z-[120] w-[min(calc(100vw-1.5rem),420px)] -translate-x-1/2 rounded-2xl border p-3.5 shadow-[0_20px_55px_rgba(0,0,0,0.45)] backdrop-blur-md md:bottom-5 ${theme.popoverClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${theme.badgeClass}`}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className={`text-xs font-bold ${theme.accentTextClass}`}>
              DQR Auto-Update Ready
              {remoteVersionTag ? ` · ${remoteVersionTag.slice(0, 7)}` : ''}
            </p>
            <p className={`truncate text-[11px] ${theme.mutedTextClass}`}>
              {suppressAutoReload
                ? 'Paused while your timed match finishes.'
                : countdownSec !== null
                  ? `Applying latest build automatically in ${countdownSec}s...`
                  : 'Refresh to apply the newest features.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void applyUpdateNow()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${theme.loginBtnClass}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Update Now</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Delay auto update"
            className="rounded-lg p-1.5 opacity-70 hover:bg-current/10 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
