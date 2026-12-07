import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Clock,
  Lock,
  Radio,
  RefreshCw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { liveQuizAudio } from '../utils/liveQuizAudio';
import type { LiveBuzzerQueueEntry } from '../utils/liveQuizProjector';

export interface LiveBuzzerRoomState {
  quizName: string;
  roundName: string;
  roundActive: boolean;
  buzzerOpen: boolean;
  queueOpen?: boolean;
  teams: { id: string; name: string }[];
  winnerTeamId: string | null;
  winnerTeamName: string | null;
  winnerReactionMs?: number | null;
  questionOpenedAt?: number | null;
  lockedOutTeamIds: string[];
  buzzQueue?: LiveBuzzerQueueEntry[];
  questionLabel?: string;
}

export function LiveQuizPhoneBuzzer({ roomCode }: { roomCode: string }) {
  const cleanCode = roomCode.trim().toUpperCase();
  const [clientId] = useState(() => {
    const key = `dqr_buzzer_client_${cleanCode}`;
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const next = `mob-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, next);
    return next;
  });

  const [selectedTeamId, setSelectedTeamId] = useState<string>(() => {
    return sessionStorage.getItem(`dqr_buzzer_team_${cleanCode}`) || '';
  });
  const [roomState, setRoomState] = useState<LiveBuzzerRoomState | null>(null);
  const [connected, setConnected] = useState(false);
  const [justPressedAt, setJustPressedAt] = useState<number | null>(null);
  const [antiMisfireUntil, setAntiMisfireUntil] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const channelRef = useRef<RealtimeChannel | null>(null);
  const prevWinnerRef = useRef(false);

  useEffect(() => {
    if (!cleanCode || !supabase) {
      setConnected(false);
      return;
    }

    const channel = supabase.channel(`dqr-live-buzzer-${cleanCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: clientId },
      },
    });
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'buzzer-state' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          setRoomState(payload as LiveBuzzerRoomState);
          setConnected(true);
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          const savedTeam =
            sessionStorage.getItem(`dqr_buzzer_team_${cleanCode}`) || '';
          void channel.track({
            clientId,
            teamId: savedTeam || null,
            role: 'player',
          });
          void channel.send({
            type: 'broadcast',
            event: 'buzzer-hello',
            payload: { clientId, teamId: savedTeam || undefined },
          });
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setConnected(false);
        }
      });

    return () => {
      channelRef.current = null;
      void supabase?.removeChannel(channel);
    };
  }, [cleanCode, clientId]);

  const handleSelectTeam = async (teamId: string, teamName: string) => {
    setSelectedTeamId(teamId);
    sessionStorage.setItem(`dqr_buzzer_team_${cleanCode}`, teamId);
    const ch = channelRef.current;
    if (ch) {
      await ch.track({ clientId, teamId, teamName, role: 'player' });
      await ch.send({
        type: 'broadcast',
        event: 'buzzer-claim',
        payload: { clientId, teamId, teamName },
      });
    }
  };

  const selectedTeam =
    roomState?.teams.find((t) => t.id === selectedTeamId) || null;
  const myQueueEntry =
    roomState?.buzzQueue?.find((q) => q.teamId === selectedTeamId) || null;
  const isLockedOut = Boolean(
    selectedTeamId &&
      (roomState?.lockedOutTeamIds.includes(selectedTeamId) ||
        myQueueEntry?.status === 'wrong')
  );
  const isWinner = Boolean(
    selectedTeamId &&
      (roomState?.winnerTeamId === selectedTeamId ||
        myQueueEntry?.status === 'active' ||
        myQueueEntry?.status === 'won')
  );
  const isQueued = Boolean(
    myQueueEntry && myQueueEntry.status === 'queued' && !isWinner && !isLockedOut
  );
  const someoneElseWon = Boolean(
    roomState?.winnerTeamId && roomState.winnerTeamId !== selectedTeamId
  );

  const antiMisfireRemainingMs =
    antiMisfireUntil && antiMisfireUntil > nowTick
      ? antiMisfireUntil - nowTick
      : 0;
  const isAntiMisfireLocked = antiMisfireRemainingMs > 0;

  // Tick timer smoothly while false-start lock is active
  useEffect(() => {
    if (!antiMisfireUntil) return;
    if (Date.now() >= antiMisfireUntil) {
      setAntiMisfireUntil(null);
      return;
    }
    const id = window.setInterval(() => {
      const n = Date.now();
      setNowTick(n);
      if (n >= antiMisfireUntil) {
        setAntiMisfireUntil(null);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [antiMisfireUntil]);

  // Reset "Sent!" indicator after short confirmation and on new questions
  useEffect(() => {
    if (!justPressedAt) return;
    const t = window.setTimeout(() => setJustPressedAt(null), 1500);
    return () => window.clearTimeout(t);
  }, [justPressedAt]);

  useEffect(() => {
    setJustPressedAt(null);
  }, [roomState?.buzzerOpen, roomState?.questionOpenedAt, roomState?.questionLabel]);

  // Tactile celebration vibration when phone wins the buzz
  useEffect(() => {
    if (isWinner && !prevWinnerRef.current) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.([40, 20, 40, 20, 95]);
      }
    }
    prevWinnerRef.current = isWinner;
  }, [isWinner]);

  const canBuzz = Boolean(
    connected &&
      selectedTeam &&
      (roomState?.buzzerOpen ||
        (roomState?.queueOpen && !myQueueEntry)) &&
      !isLockedOut &&
      !isAntiMisfireLocked
  );

  const canPrematureTapGuard = Boolean(
    connected &&
      selectedTeam &&
      !roomState?.buzzerOpen &&
      !roomState?.queueOpen &&
      !isLockedOut &&
      !roomState?.winnerTeamId
  );

  const handleBuzzTap = async () => {
    // Anti-Misfire False-Start Guard if player mashes early before host unlocks buzzer
    if (!roomState?.buzzerOpen && !roomState?.queueOpen && canPrematureTapGuard) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.([35, 35, 35]);
      }
      const until = Date.now() + 2500;
      setNowTick(Date.now());
      setAntiMisfireUntil(until);
      return;
    }

    if (!canBuzz || !selectedTeam) return;
    const now = Date.now();
    // Double-tap debounce
    if (justPressedAt && now - justPressedAt < 650) return;

    liveQuizAudio.warmUp();
    liveQuizAudio.playBuzzerSfx();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([55, 25, 85]);
    }
    setJustPressedAt(now);
    const ch = channelRef.current;
    if (ch) {
      await ch.send({
        type: 'broadcast',
        event: 'buzzer-press',
        payload: {
          pressId: `${clientId}-${now}`,
          teamId: selectedTeam.id,
          teamName: selectedTeam.name,
        },
      });
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-between bg-[#07080e] px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#f8f5ec] select-none touch-manipulation sm:px-5 sm:py-7">
      {/* Top Status Bar */}
      <div className="flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 sm:px-4 sm:py-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#d4af37] uppercase">
            Room {cleanCode}
          </p>
          <p className="font-display text-base font-bold text-white truncate max-w-[190px] sm:max-w-[220px]">
            {roomState?.quizName || 'DQR Live Quiz Buzzer'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold ${
            connected
              ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-400/45 bg-amber-500/15 text-amber-200'
          }`}
        >
          <Radio className={`h-3 w-3 ${connected ? 'animate-pulse' : ''}`} />
          <span>{connected ? 'LIVE' : 'CONNECTING'}</span>
        </span>
      </div>

      {/* Center Stage: Wait / Team Picker / Giant Buzzer Dome */}
      <div className="my-6 flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        {!roomState ? (
          <div className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-8">
            <RefreshCw className="mx-auto h-10 w-10 animate-spin text-[#d4af37]" />
            <h1 className="font-display text-2xl font-bold text-white">
              Syncing with Host Stage...
            </h1>
            <p className="text-sm text-neutral-400">
              Keep this screen open. Once the quiz host configures teams on the main screen, your team buttons will appear automatically.
            </p>
          </div>
        ) : !selectedTeam ? (
          <div className="w-full space-y-5">
            <div>
              <p className="font-mono text-xs tracking-[0.22em] text-[#d4af37] uppercase">
                Step 1 · Claim Your Device
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white">
                Select Your Team
              </h1>
            </div>

            {roomState.teams.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-neutral-400">
                Waiting for host to enter team names...
              </p>
            ) : (
              <div className="grid gap-3">
                {roomState.teams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTeam(t.id, t.name)}
                    className="flex items-center justify-between rounded-2xl border border-[#d4af37]/35 bg-[#121420] px-5 py-4 text-left transition-all active:scale-95 hover:border-[#f8e6a0] cursor-pointer"
                  >
                    <span className="font-display text-xl font-bold text-[#f8f5ec]">
                      {t.name}
                    </span>
                    <span className="rounded-lg bg-[#d4af37]/20 px-3 py-1 font-mono text-xs font-bold text-[#f8e6a0]">
                      JOIN
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex w-full flex-col items-center">
            <p className="font-mono text-xs tracking-[0.22em] text-neutral-400 uppercase">
              {roomState.roundName || 'Live Arena'}
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-[#f8e6a0]">
              {selectedTeam.name}
            </h2>
            {roomState.questionLabel && (
              <p className="mt-1 font-mono text-xs text-sky-300">
                {roomState.questionLabel}
              </p>
            )}

            {/* Anti-Misfire / False Start Guard Banner */}
            {isAntiMisfireLocked && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-rose-400/60 bg-rose-950/85 px-4 py-1.5 font-mono text-xs font-extrabold text-rose-200 shadow-lg tabular-nums"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                <span>
                  False Start! Anti-Misfire Lock ({(antiMisfireRemainingMs / 1000).toFixed(1)}s)
                </span>
              </motion.div>
            )}

            {/* Giant Tactile Buzzer Dome */}
            <div className="my-5 flex items-center justify-center sm:my-7">
              <motion.button
                type="button"
                disabled={!canBuzz && !canPrematureTapGuard}
                onClick={handleBuzzTap}
                whileTap={canBuzz || canPrematureTapGuard ? { scale: 0.91 } : undefined}
                animate={
                  canBuzz
                    ? {
                        boxShadow: [
                          '0 0 36px rgba(239,68,68,0.45)',
                          '0 0 72px rgba(239,68,68,0.85)',
                          '0 0 36px rgba(239,68,68,0.45)',
                        ],
                      }
                    : {}
                }
                transition={{ duration: 1.4, repeat: Infinity }}
                className={`relative flex h-52 w-52 touch-manipulation flex-col items-center justify-center rounded-full border-8 font-display transition-all sm:h-60 sm:w-60 ${
                  isWinner
                    ? 'border-emerald-300 bg-gradient-to-b from-emerald-400 to-emerald-700 text-black shadow-[0_0_80px_rgba(16,185,129,0.65)]'
                    : isLockedOut || isAntiMisfireLocked
                      ? 'border-rose-900 bg-rose-950/75 text-rose-300 opacity-85'
                      : isQueued
                        ? 'border-sky-300/70 bg-gradient-to-b from-sky-500/25 to-slate-900 text-sky-100 shadow-[0_0_40px_rgba(56,189,248,0.28)]'
                        : canBuzz && someoneElseWon
                          ? 'border-amber-300 bg-gradient-to-b from-amber-500 via-orange-600 to-amber-800 text-white cursor-pointer'
                          : someoneElseWon
                            ? 'border-amber-600/60 bg-amber-950/50 text-amber-200 opacity-70'
                            : canBuzz
                              ? 'border-rose-300 bg-gradient-to-b from-rose-500 via-red-600 to-rose-800 text-white cursor-pointer'
                              : 'border-white/15 bg-neutral-900 text-neutral-500 cursor-pointer'
                }`}
              >
                {isWinner ? (
                  <>
                    <Check className="h-14 w-14 stroke-[3]" />
                    <span className="mt-2 text-2xl font-black tracking-wide">
                      FIRST!
                    </span>
                    {(typeof myQueueEntry?.reactionMs === 'number' ||
                      typeof roomState?.winnerReactionMs === 'number') && (
                      <span className="mt-1 rounded-full bg-black/25 px-3 py-0.5 font-mono text-xs font-extrabold text-emerald-950 tabular-nums">
                        ⚡{' '}
                        {myQueueEntry?.reactionMs ?? roomState?.winnerReactionMs}{' '}
                        ms
                      </span>
                    )}
                  </>
                ) : isAntiMisfireLocked ? (
                  <>
                    <ShieldAlert className="h-12 w-12 text-rose-400" />
                    <span className="mt-2 text-base font-extrabold uppercase">
                      Too Early!
                    </span>
                    <span className="mt-1 font-mono text-xs font-bold text-rose-200 tabular-nums">
                      {(antiMisfireRemainingMs / 1000).toFixed(1)}s Cooldown
                    </span>
                  </>
                ) : isLockedOut ? (
                  <>
                    <ShieldAlert className="h-12 w-12" />
                    <span className="mt-2 text-lg font-extrabold uppercase">
                      Locked Out
                    </span>
                  </>
                ) : isQueued && myQueueEntry ? (
                  <>
                    <Clock className="h-12 w-12 text-sky-300" />
                    <span className="mt-2 text-xl font-black uppercase">
                      Queued #{myQueueEntry.rank}
                    </span>
                    <span className="mt-1 font-mono text-xs font-bold text-amber-300 tabular-nums">
                      +{myQueueEntry.deltaMs} ms ({myQueueEntry.reactionMs} ms)
                    </span>
                  </>
                ) : canBuzz && someoneElseWon ? (
                  <>
                    <Zap className="h-12 w-12 fill-white" />
                    <span className="mt-2 px-4 text-xl font-black uppercase">
                      Join Queue #{(roomState?.buzzQueue?.length || 1) + 1}
                    </span>
                    <span className="mt-1 font-mono text-[10px] text-amber-100">
                      {roomState?.winnerTeamName} is #1
                    </span>
                  </>
                ) : someoneElseWon ? (
                  <>
                    <Lock className="h-11 w-11" />
                    <span className="mt-2 px-4 text-sm font-bold uppercase">
                      {roomState?.winnerTeamName} Buzzed!
                    </span>
                  </>
                ) : canBuzz ? (
                  <>
                    <Zap className="h-14 w-14 fill-white" />
                    <span className="mt-2 text-3xl font-black tracking-widest uppercase">
                      BUZZ!
                    </span>
                    <span className="mt-1 font-mono text-[10px] tracking-widest text-rose-100 uppercase">
                      Tap Instantly · Haptics On
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-10 w-10 opacity-50" />
                    <span className="mt-2 px-4 text-sm font-bold uppercase">
                      {justPressedAt ? 'Sent!' : 'Wait for Question'}
                    </span>
                    <span className="mt-1 font-mono text-[10px] text-neutral-500">
                      Anti-Misfire Guard Active
                    </span>
                  </>
                )}
              </motion.button>
            </div>

            {roomState?.buzzQueue && roomState.buzzQueue.length > 0 && (
              <div className="mb-4 w-full space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left">
                <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#d4af37] uppercase">
                  Fastest-Finger Order
                </p>
                {roomState.buzzQueue.slice(0, 4).map((q) => (
                  <div
                    key={q.teamId}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs tabular-nums ${
                      q.teamId === selectedTeamId
                        ? 'bg-[#d4af37]/20 text-[#f8e6a0] font-bold'
                        : 'text-neutral-300'
                    }`}
                  >
                    <span className="truncate">
                      #{q.rank} {q.teamName}
                      {q.status === 'wrong' ? ' (Locked)' : ''}
                    </span>
                    <span>
                      {q.rank === 1 ? `${q.reactionMs} ms` : `+${q.deltaMs} ms`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedTeamId('');
                sessionStorage.removeItem(`dqr_buzzer_team_${cleanCode}`);
              }}
              className="font-mono text-xs text-neutral-500 underline hover:text-neutral-300 cursor-pointer"
            >
              Switch Team
            </button>
          </div>
        )}
      </div>

      <p className="font-mono text-[10px] tracking-widest text-neutral-600 uppercase">
        Synchronized Real-Time Buzzer Link
      </p>
    </div>
  );
}
