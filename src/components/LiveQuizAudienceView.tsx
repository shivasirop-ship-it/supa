import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Eye,
  KeyRound,
  LogOut,
  Radio,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { liveQuizAudio } from '../utils/liveQuizAudio';
import { LivePartySession, validatePartyCode } from '../utils/liveQuizAudience';
import {
  getTypographyClasses,
  LiveQuizProjectorSnapshot,
} from '../utils/liveQuizProjector';
import {
  formatRoundStakesSummary,
  LiveQuizCutsceneOverlay,
  LiveRoundEmblem,
} from './LiveQuizCutscenes';
import { getThemeMeta, LiveQuizThemeBackdrop } from './LiveQuizThemes';
import {
  AmbientSoundwaveBar,
  BroadcastCountdownRing,
  FastestFingerQueuePanel,
  FinalFiveSecondEdgePulse,
  FloatingCrystalBubble,
  GamblingTierVaults,
  HolographicTeamTurnHud,
  IntermissionLobbyOverlay,
  LiveQuizBroadcastHud,
  LiveQuizRulesCard,
  LiveTeamCrestBadge,
  LuminousLeaderboardView,
  McqWaxStampOption,
  OfficialAnswerFlipCard,
  QuestionStageSpotlightCard,
  resolveGamblingStakes,
  ScoreDeltaPopupBar,
  StageTransitionCurtain,
} from './LiveQuizVisualPrimitives';
import { VictoryBurst } from './VictoryBurst';

function toYoutubeEmbedUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&autoplay=1`;
  }
  return null;
}

interface LiveQuizAudienceViewProps {
  initialPartyCode?: string;
  onExit: () => void;
}

export function LiveQuizAudienceView({
  initialPartyCode = '',
  onExit,
}: LiveQuizAudienceViewProps) {
  const [partyInput, setPartyInput] = useState(() =>
    initialPartyCode ? initialPartyCode.replace(/\s+/g, '').slice(0, 6) : ''
  );
  const [connecting, setConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<LivePartySession | null>(
    null
  );
  const [snapshot, setSnapshot] = useState<LiveQuizProjectorSnapshot | null>(
    null
  );
  const [connectedPartyCode, setConnectedPartyCode] = useState<string | null>(
    null
  );
  const [sessionEnded, setSessionEnded] = useState(false);
  const [viewerCount, setViewerCount] = useState(1);
  const [soundMuted, setSoundMuted] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  const prevRoundIdRef = useRef<string | null>(null);
  const [curtainState, setCurtainState] = useState<{
    key: string;
    roundName: string;
    accentHex: string;
  } | null>(null);

  // Auto-connect if initialPartyCode was provided in props / URL
  useEffect(() => {
    if (initialPartyCode && /^\d{6}$/.test(initialPartyCode.trim())) {
      void handleConnect(initialPartyCode.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnect = async (rawCode?: string) => {
    const code = (rawCode ?? partyInput).replace(/\s+/g, '').trim();
    if (!/^\d{6}$/.test(code)) {
      setErrorMessage('Please enter a valid 6-digit party code (e.g. 749102).');
      return;
    }

    setConnecting(true);
    setErrorMessage(null);

    try {
      const result = await validatePartyCode(code);
      if (!result.valid || !result.session) {
        setErrorMessage(
          result.error ||
            'Invalid or expired party code. Please check with the host.'
        );
        setConnecting(false);
        return;
      }

      setActiveSession(result.session);
      if (result.initialSnapshot) {
        setSnapshot(result.initialSnapshot);
      }
      setConnectedPartyCode(code);
      setSessionEnded(false);
    } catch {
      setErrorMessage(
        'Connection check failed. Please check your internet connection.'
      );
    } finally {
      setConnecting(false);
    }
  };

  // Realtime Supabase subscription (broadcast + presence) with zero polling
  useEffect(() => {
    if (!connectedPartyCode || !supabase) return;

    const clientAudienceId = `aud-${Math.random().toString(36).slice(2, 9)}`;
    const channel = supabase.channel(`dqr-live-party-${connectedPartyCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: clientAudienceId },
      },
    });

    const syncAudienceCount = () => {
      const state = channel.presenceState<{ role?: string }>();
      let count = 0;
      for (const metas of Object.values(state)) {
        const latest = Array.isArray(metas) ? metas[0] : undefined;
        if (latest?.role === 'audience') count += 1;
      }
      setViewerCount(Math.max(1, count));
    };

    channel
      .on('presence', { event: 'sync' }, syncAudienceCount)
      .on('presence', { event: 'join' }, syncAudienceCount)
      .on('presence', { event: 'leave' }, syncAudienceCount)
      .on('broadcast', { event: 'party-snapshot' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          setSnapshot(payload as LiveQuizProjectorSnapshot);
        }
      })
      .on('broadcast', { event: 'party-ended' }, () => {
        setSessionEnded(true);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.track({ role: 'audience', joinedAt: Date.now() });
          void channel.send({
            type: 'broadcast',
            event: 'party-request-sync',
            payload: { clientId: clientAudienceId },
          });
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [connectedPartyCode]);

  // Round transition curtain wipe
  useEffect(() => {
    const nextRoundId = snapshot?.activeRound?.id || null;
    if (nextRoundId && nextRoundId !== prevRoundIdRef.current) {
      const meta = snapshot?.activeRound
        ? getThemeMeta(snapshot.activeRound.themeId)
        : null;
      setCurtainState({
        key: `${nextRoundId}-${Date.now()}`,
        roundName: snapshot?.activeRound?.name || '',
        accentHex: meta?.accentHex || '#d4af37',
      });
      const timer = window.setTimeout(() => setCurtainState(null), 1150);
      prevRoundIdRef.current = nextRoundId;
      return () => window.clearTimeout(timer);
    }
    prevRoundIdRef.current = nextRoundId;
  }, [snapshot?.activeRound]);

  const rankedTeams = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.teams].sort((a, b) => b.total - a.total);
  }, [snapshot]);

  // Audience Break / Intermission Lobby Music sync + mute control
  const intermissionActiveAudio =
    snapshot?.viewMode === 'intermission' &&
    Boolean(snapshot.intermission?.active) &&
    snapshot.intermission?.musicEnabled !== false &&
    !soundMuted &&
    !sessionEnded;
  const intermissionAudioUrl = snapshot?.intermission?.audioUrl;

  useEffect(() => {
    liveQuizAudio.setMuted(soundMuted);
  }, [soundMuted]);

  useEffect(() => {
    return () => {
      liveQuizAudio.setMuted(false);
    };
  }, []);

  useEffect(() => {
    if (!rulesModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRulesModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [rulesModalOpen]);

  useEffect(() => {
    if (intermissionActiveAudio) {
      liveQuizAudio.warmUp();
      liveQuizAudio.startLobbyAmbient(intermissionAudioUrl);
    } else {
      liveQuizAudio.stopLobbyAmbient();
    }
    return () => {
      liveQuizAudio.stopLobbyAmbient();
    };
  }, [intermissionActiveAudio, intermissionAudioUrl]);

  // STEP 1: PARTY CODE ENTRY SCREEN (if not connected yet)
  if (!connectedPartyCode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#08080a] px-5 py-12 text-[#f5f2eb]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 70% 50% at 50% 25%, rgba(212, 175, 55, 0.12) 0%, transparent 70%)',
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-md rounded-3xl border border-[#d4af37]/40 bg-[#0e1017] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/45 bg-[#d4af37]/10 text-[#f8e6a0] shadow-inner">
            <Radio className="h-7 w-7 text-[#d4af37] animate-pulse" />
          </div>

          <p className="mt-5 font-mono text-xs tracking-[0.26em] text-[#d4af37] uppercase">
            Live Arena · Audience Stream
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Watch Live Quiz
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-neutral-400">
            Enter the 6-digit Party Code shown on the host&apos;s presentation
            screen to watch the championship in real time.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleConnect();
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-left font-mono text-[10px] font-bold tracking-wider text-neutral-400 uppercase">
                6-Digit Party Code
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#d4af37]" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={partyInput}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPartyInput(clean);
                    setErrorMessage(null);
                  }}
                  placeholder="e.g. 749102"
                  autoFocus
                  className="w-full rounded-2xl border border-[#d4af37]/40 bg-black/75 py-3.5 pl-11 pr-4 text-center font-mono text-2xl font-black tracking-[0.35em] text-[#f8e6a0] placeholder:tracking-normal placeholder:text-neutral-600 outline-none focus:border-[#f8e6a0] focus:shadow-[0_0_24px_rgba(212,175,55,0.25)]"
                />
              </div>
            </div>

            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-left font-mono text-xs text-rose-300"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span className="flex-1">{errorMessage}</span>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={connecting || partyInput.length !== 6}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d4af37] via-[#f8e6a0] to-[#d4af37] py-3.5 text-sm font-black text-black shadow-lg transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {connecting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-black" />
                  <span>Connecting to Arena...</span>
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 text-black" />
                  <span>Connect to Live Watch</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-neutral-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to DQR</span>
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-left">
            <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
              Audience Protocol
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">
              Audience View is strictly read-only. Questions, timers, scores,
              and rankings mirror the host&apos;s live stage instantly without
              revealing answers prematurely.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // STEP 2: CONNECTED WAITING SCREEN (Waiting for first host slide)
  if (!snapshot || !snapshot.active) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center text-[#f8f5ec]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f8e6a0]">
          <Radio className="h-8 w-8 text-[#d4af37] animate-pulse" />
        </div>
        <p className="mt-5 font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
          Live Arena · Party Code {connectedPartyCode}
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-white">
          Connected to Live Show
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-400">
          You are successfully connected as an audience viewer! As soon as the
          host opens the next question or round, it will mirror right here in real
          time.
        </p>

        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setConnectedPartyCode(null);
              setSnapshot(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-neutral-300 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Leave Session</span>
          </button>
        </div>
      </div>
    );
  }

  const typo = getTypographyClasses(snapshot.typographyPreset);
  const layoutPreset = snapshot.projectorLayout || 'cinema';
  const isSunlightLayout = layoutPreset === 'sunlight';
  const activeRound = snapshot.activeRound;
  const activeThemeMeta = activeRound ? getThemeMeta(activeRound.themeId) : null;
  const activeQuestion = snapshot.activeQuestion;
  const urgentPulse =
    snapshot.viewMode === 'question' &&
    snapshot.timerRunning &&
    snapshot.timerSec > 0 &&
    snapshot.timerSec <= 5;

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-y-auto no-scrollbar overscroll-contain antialiased transition-colors duration-300 ${
        isSunlightLayout
          ? 'bg-[#f4f6fb] text-slate-950'
          : 'bg-black text-[#f8f5ec]'
      }`}
    >
      {/* Background Ambience */}
      {isSunlightLayout ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 55% at 50% 0%, rgba(212, 175, 55, 0.16) 0%, rgba(244, 246, 251, 0) 70%), linear-gradient(180deg, #ffffff 0%, #e9eef7 100%)',
          }}
        />
      ) : activeRound ? (
        <LiveQuizThemeBackdrop themeId={activeRound.themeId} />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(212, 175, 55, 0.08) 0%, rgba(0, 0, 0, 0) 70%)',
          }}
        />
      )}

      <FinalFiveSecondEdgePulse active={urgentPulse} />
      <VictoryBurst triggerKey={snapshot.confettiTrigger} tone="gold" />
      <StageTransitionCurtain
        curtainKey={curtainState?.key || null}
        roundName={curtainState?.roundName}
        accentHex={curtainState?.accentHex}
      />

      <AnimatePresence>
        {snapshot.viewMode === 'cutscene' && activeRound && (() => {
          const roundIdx = snapshot.rounds.findIndex(
            (r) => r.id === activeRound.id
          );
          return (
            <LiveQuizCutsceneOverlay
              cutscene={activeRound.cutscene}
              roundName={activeRound.name}
              roundTypeLabel={activeRound.type.replace('-', ' ').toUpperCase()}
              customMediaUrl={activeRound.customCutsceneMediaUrl}
              customMediaType={activeRound.customCutsceneMediaType}
              roundNumber={roundIdx >= 0 ? roundIdx + 1 : undefined}
              totalRounds={snapshot.rounds.length}
              themeId={activeRound.themeId}
              accentHex={activeThemeMeta?.accentHex}
              stakesSummary={formatRoundStakesSummary(activeRound)}
              headingFontClass={typo.heading}
              onComplete={() => {}}
            />
          );
        })()}
      </AnimatePresence>

      {/* TOP AUDIENCE NAVIGATION BAR (Read-Only) */}
      <header
        className={`relative z-20 flex flex-wrap items-center justify-between gap-4 border-b px-6 py-3.5 backdrop-blur-md ${
          isSunlightLayout
            ? 'border-slate-300 bg-white/90 text-slate-900'
            : 'border-white/10 bg-black/60'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-rose-300 tracking-wider uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            <span>LIVE AUDIENCE</span>
          </span>

          {snapshot.quizEventCrestUrl && (
            <img
              src={snapshot.quizEventCrestUrl}
              alt="Crest"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-lg border border-[#d4af37]/40 object-cover"
            />
          )}

          <div>
            <h1
              className={`${typo.heading} text-sm sm:text-base font-bold ${
                isSunlightLayout ? 'text-slate-900' : 'text-[#f8e6a0]'
              }`}
            >
              {snapshot.quizName}
            </h1>
          </div>
        </div>

        {/* Right Info: Party Code, Viewer Count, Rules, Sound, Exit */}
        <div className="flex flex-wrap items-center gap-2">
          {activeRound && (
            <button
              type="button"
              onClick={() => setRulesModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 py-1 font-mono text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer shadow-sm"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Round Rules</span>
              <span className="sm:hidden">Rules</span>
            </button>
          )}

          <div
            title="Active 6-digit Party Code"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-black/50 px-3 py-1 font-mono text-xs font-extrabold text-[#f8e6a0]"
          >
            <span className="text-neutral-400">Party:</span>
            <span>{connectedPartyCode}</span>
          </div>

          <div
            title="Audience Members Watching Live"
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-neutral-300"
          >
            <Users className="h-3 w-3 text-emerald-400" />
            <span>{viewerCount}</span>
          </div>

          <button
            type="button"
            onClick={() => setSoundMuted((v) => !v)}
            title={soundMuted ? 'Unmute Arena Audio' : 'Mute Arena Audio'}
            className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-neutral-300 hover:text-white cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#f8e6a0]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setConnectedPartyCode(null);
              setSnapshot(null);
              onExit();
            }}
            title="Leave Audience View"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-neutral-300 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </header>

      {/* Broadcast Standings Ticker (if broadcast layout or broadcast ticker enabled) */}
      {snapshot.stageDisplayStyle === 'broadcast' && rankedTeams.length > 0 && (
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-4 border-b border-[#d4af37]/25 bg-black/75 px-5 py-2 backdrop-blur-md">
          <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#d4af37] uppercase">
            Live Standings
          </span>
          {rankedTeams.map((t, idx) => (
            <div
              key={t.id}
              className="flex items-center gap-1.5 rounded-lg border bg-white/5 px-2.5 py-0.5 font-mono text-xs tabular-nums"
              style={{
                borderColor: t.colorHex ? `${t.colorHex}55` : 'rgba(255,255,255,0.1)',
              }}
            >
              <span className="text-neutral-400">#{idx + 1}</span>
              <LiveTeamCrestBadge
                name={t.name}
                colorHex={t.colorHex}
                emblem={t.emblem}
                size="xs"
              />
              <span className="font-bold text-white">{t.name}</span>
              <span className="font-extrabold text-[#f8e6a0]">{t.total}</span>
            </div>
          ))}
        </div>
      )}

      {/* MAIN VIEWPORT */}
      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pt-8 pb-32">
        {/* VIEW 1: HUB */}
        {snapshot.viewMode === 'hub' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center text-center"
          >
            {snapshot.quizEventCrestUrl && (
              <img
                src={snapshot.quizEventCrestUrl}
                alt="Crest"
                referrerPolicy="no-referrer"
                className="mb-4 h-20 w-20 rounded-2xl border border-[#d4af37]/45 object-cover shadow-2xl"
              />
            )}
            <p className="font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
              {snapshot.quizSubtitle || 'Live Championship Arena'}
            </p>
            <h2
              className={`mt-2 ${typo.heading} text-4xl font-extrabold sm:text-6xl [text-wrap:balance] ${
                isSunlightLayout ? 'text-slate-900' : 'text-[#f8f5ec]'
              }`}
            >
              {snapshot.quizName}
            </h2>
            <div className="mt-4 h-[1px] w-44 bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent" />

            <div className="mt-14 flex flex-wrap items-center justify-center gap-x-14 gap-y-12">
              {snapshot.rounds.map((round) => (
                <div
                  key={round.id}
                  className="relative flex flex-col items-center"
                >
                  <div className="relative flex items-center justify-center">
                    <LiveRoundEmblem
                      preset={round.iconPreset}
                      customEmoji={round.customIconEmoji}
                      size={122}
                    />
                    {round.isDone && (
                      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-black shadow-lg">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <span
                    className={`mt-4 ${typo.heading} text-xl font-bold ${
                      isSunlightLayout ? 'text-slate-900' : 'text-[#f8f5ec]'
                    }`}
                  >
                    {round.name}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* VIEW 2: BUBBLES / ROUND LOBBY */}
        {snapshot.viewMode === 'bubbles' && activeRound && (
          <motion.div
            key={`bubbles-${activeRound.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.3, 1] }}
            className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center text-center"
          >
            <p
              className={`font-mono text-xs tracking-[0.26em] uppercase ${
                isSunlightLayout ? 'text-amber-700 font-bold' : 'text-[#d4af37]'
              }`}
            >
              {snapshot.quizName}
            </p>
            <h2
              className={`mt-2 ${typo.heading} text-4xl font-extrabold sm:text-5xl ${
                isSunlightLayout ? 'text-slate-900' : 'text-[#f8f5ec]'
              }`}
            >
              {activeRound.name}
            </h2>

            {/* Choose Your Own Topics */}
            {activeRound.type === 'choose-your-own' &&
              (activeRound.chooseCategories || []).length > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2.5 max-w-4xl">
                  {(activeRound.chooseCategories || []).map((cat) => {
                    const isChosen =
                      snapshot.categoryVoteState?.selectedCategoryId === cat.id;
                    const isSpinLit =
                      snapshot.categoryVoteState?.highlightedCatId === cat.id;
                    return (
                      <div
                        key={cat.id}
                        style={{
                          borderColor:
                            isChosen || isSpinLit
                              ? cat.colorHex
                              : 'rgba(255,255,255,0.16)',
                          boxShadow:
                            isChosen || isSpinLit
                              ? `0 0 24px ${cat.colorHex}55`
                              : undefined,
                        }}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                          isChosen || isSpinLit
                            ? 'bg-white/15 text-white scale-105'
                            : 'bg-black/45 text-neutral-300'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.colorHex }}
                        />
                        <span>{cat.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Questions Orbs */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
              {activeRound.questions.map((q, idx) => {
                const bubbleNum = idx + 1;
                const status =
                  snapshot.usedQuestionMap[activeRound.id]?.[q.id];
                const isLit = snapshot.highlightedQuestionId === q.id;
                return (
                  <FloatingCrystalBubble
                    key={q.id}
                    label={bubbleNum}
                    index={idx}
                    status={status}
                    isSpinHighlighted={isLit}
                    accentHex={activeThemeMeta?.accentHex || '#d4af37'}
                  />
                );
              })}
            </div>
          </motion.div>
        )}

        {/* VIEW 3: ACTIVE QUESTION */}
        {snapshot.viewMode === 'question' && activeRound && activeQuestion && (
          <motion.div
            key={`question-${activeQuestion.id || snapshot.activeBubbleNum}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.3, 1] }}
            className="mx-auto flex w-full max-w-4xl flex-col items-center"
          >
            {/* Holographic Turn HUD */}
            {snapshot.activeTurnTeamName && (
              <div className="mb-4 w-full">
                <HolographicTeamTurnHud
                  activeTeamName={snapshot.activeTurnTeamName}
                  nextTeamName={snapshot.nextTurnTeamName}
                  passDepth={snapshot.passDepth}
                  direction={snapshot.direction}
                  accentHex={activeThemeMeta?.accentHex || '#d4af37'}
                  teamColorHex={snapshot.activeTurnTeamColorHex}
                  teamEmblem={snapshot.activeTurnTeamEmblem}
                />
              </div>
            )}

            {/* Countdown Timer */}
            <div className="mb-6 flex items-center justify-center">
              <BroadcastCountdownRing
                timerSec={snapshot.timerSec}
                timerMaxSec={snapshot.timerMaxSec}
                timerRunning={snapshot.timerRunning}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            </div>

            {/* Question Spotlight Card */}
            <QuestionStageSpotlightCard
              cardKey={`q-${snapshot.activeBubbleNum}-${activeQuestion.question.slice(0, 10)}`}
              accentHex={activeThemeMeta?.accentHex || '#d4af37'}
            >
              {activeQuestion.imageUrl || activeQuestion.videoUrl ? (
                <div className="grid w-full items-center gap-6 lg:grid-cols-2">
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#d4af37]/25 bg-black/45 p-2.5">
                    {activeQuestion.imageUrl && (
                      <img
                        src={activeQuestion.imageUrl}
                        alt="Question Visual"
                        referrerPolicy="no-referrer"
                        className="max-h-[34vh] w-auto max-w-full rounded-xl object-contain shadow-xl"
                      />
                    )}
                    {activeQuestion.videoUrl &&
                      (() => {
                        const ytUrl = toYoutubeEmbedUrl(activeQuestion.videoUrl);
                        if (ytUrl) {
                          return (
                            <div className="h-[220px] w-full overflow-hidden rounded-xl border border-[#d4af37]/30 shadow-xl sm:h-[260px]">
                              <iframe
                                src={ytUrl}
                                title="Question Video"
                                className="h-full w-full"
                                allow="autoplay; encrypted-media"
                                allowFullScreen
                              />
                            </div>
                          );
                        }
                        return (
                          <video
                            src={activeQuestion.videoUrl}
                            controls
                            playsInline
                            className="max-h-[34vh] w-full rounded-xl bg-black shadow-xl"
                          />
                        );
                      })()}
                    {activeQuestion.audioUrl && (
                      <div className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-black/70 px-3 py-1.5">
                        <span className="shrink-0 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                          Audio
                        </span>
                        <audio
                          src={activeQuestion.audioUrl}
                          controls
                          className="h-8 w-full min-w-0"
                        />
                      </div>
                    )}
                  </div>
                  <p className={`${typo.question} text-xl font-bold text-white sm:text-3xl lg:text-left [text-wrap:balance]`}>
                    {activeQuestion.question}
                  </p>
                </div>
              ) : (
                <>
                  {(activeRound.type === 'audio-visual' ||
                    activeRound.type === 'group-question') &&
                    activeQuestion.audioUrl && (
                      <div className="mx-auto mb-4 flex w-full max-w-md items-center gap-3 rounded-2xl border border-emerald-400/35 bg-black/65 px-3.5 py-2">
                        <span className="shrink-0 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                          Audio
                        </span>
                        <audio
                          src={activeQuestion.audioUrl}
                          controls
                          className="h-9 w-full min-w-0"
                        />
                      </div>
                    )}
                  <p className={`${typo.question} text-2xl font-bold text-white sm:text-4xl [text-wrap:balance]`}>
                    {activeQuestion.question}
                  </p>
                </>
              )}
            </QuestionStageSpotlightCard>

            {activeRound.type === 'group-question' &&
              activeQuestion.questionFormat === 'match-following' &&
              activeQuestion.matchPairs &&
              activeQuestion.matchPairs.length > 0 && (
                <div className="mt-6 w-full max-w-3xl rounded-2xl border border-emerald-400/30 bg-black/55 p-4 text-left">
                  <p className="mb-3 font-mono text-xs font-bold tracking-wider text-emerald-300 uppercase">
                    Match the Following (All Teams — Non-Passable)
                  </p>
                  <div className="space-y-2">
                    {activeQuestion.matchPairs.map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="grid grid-cols-12 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm"
                      >
                        <div className="col-span-5 font-semibold text-white">
                          <span className="mr-2 font-mono text-[#d4af37]">
                            {idx + 1}.
                          </span>
                          {pair.left}
                        </div>
                        <div className="col-span-2 text-center font-mono text-xs text-neutral-500">
                          {snapshot.answerRevealed ? '══▶' : '↔'}
                        </div>
                        <div
                          className={`col-span-5 font-semibold ${
                            snapshot.answerRevealed
                              ? 'text-emerald-300'
                              : 'text-neutral-200'
                          }`}
                        >
                          {snapshot.answerRevealed
                            ? pair.right
                            : activeQuestion.matchPairs![
                                (idx + 1) % activeQuestion.matchPairs!.length
                              ].right}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {activeRound.type === 'hint-buzzer' &&
              activeQuestion.hints &&
              activeQuestion.hints.length > 0 && (
                <div className="mt-6 w-full max-w-3xl space-y-2.5 text-left">
                  {activeQuestion.hints
                    .slice(0, snapshot.revealedHintCount)
                    .map((hint, idx) => (
                      <motion.div
                        key={hint.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.3, 1] }}
                        className="flex items-start justify-between gap-4 rounded-xl border border-amber-500/35 bg-black/50 px-5 py-3.5"
                      >
                        <p className="text-base font-medium text-neutral-100 sm:text-lg">
                          <span className="mr-2 font-mono font-bold text-[#f8e6a0]">
                            {idx + 1})
                          </span>
                          {hint.text}
                        </p>
                        <span className="shrink-0 font-mono text-xs font-bold text-amber-300 tabular-nums">
                          +{hint.marks} pts
                        </span>
                      </motion.div>
                    ))}
                </div>
              )}

            {/* MCQ Options (Do or Die) */}
            {activeRound.type === 'do-or-die' && activeQuestion.options && (
              <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
                {activeQuestion.options.map((optText, optIdx) => {
                  const state = snapshot.lockedInMcqOption === optIdx
                    ? 'locked'
                    : snapshot.eliminatedMcqIndices.includes(optIdx)
                      ? 'eliminated'
                      : snapshot.answerRevealed && optIdx === activeQuestion.correctOptionIndex
                        ? 'correct'
                        : snapshot.answerRevealed && snapshot.selectedMcqOption === optIdx && optIdx !== activeQuestion.correctOptionIndex
                          ? 'wrong'
                          : 'idle';
                  return (
                    <McqWaxStampOption
                      key={optIdx}
                      letter={String.fromCharCode(65 + optIdx)}
                      label={optText}
                      state={state}
                      interactive={false}
                    />
                  );
                })}
              </div>
            )}

            {(activeRound.type === 'buzzer' ||
              activeRound.type === 'hint-buzzer') && (
              <FastestFingerQueuePanel
                buzzQueue={snapshot.buzzQueue}
                lockedOutTeamIds={snapshot.lockedOutTeamIds}
                teams={snapshot.teams}
                questionClosed={snapshot.questionClosed}
              />
            )}

            {/* Official Answer Card (Only revealed when host officially reveals it!) */}
            {snapshot.answerRevealed && (
              <div className="mt-6 w-full">
                <OfficialAnswerFlipCard
                  answer={activeQuestion.answer || '—'}
                  accentHex={activeThemeMeta?.accentHex || '#d4af37'}
                />
              </div>
            )}
          </motion.div>
        )}

        {/* VIEW 4: RAPID FIRE */}
        {snapshot.viewMode === 'rapid-fire' && snapshot.rapidState && (
          <motion.div
            key={`rapid-${snapshot.rapidState.setName}-${snapshot.rapidState.qIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.3, 1] }}
            className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center text-center"
          >
            {(() => {
              const rfTeam = snapshot.teams.find(
                (tm) => tm.name === snapshot.rapidState?.teamName
              );
              return (
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.24em] text-[#d4af37] uppercase">
                  {rfTeam && (
                    <LiveTeamCrestBadge
                      name={rfTeam.name}
                      colorHex={rfTeam.colorHex}
                      emblem={rfTeam.emblem}
                      size="xs"
                    />
                  )}
                  <span>Rapid Fire Round · {snapshot.rapidState.teamName}</span>
                </span>
              );
            })()}
            <h2 className={`mt-2 ${typo.heading} text-3xl font-extrabold text-white`}>
              {snapshot.rapidState.setName}
            </h2>

            <div className="my-6">
              <BroadcastCountdownRing
                timerSec={snapshot.timerSec}
                timerMaxSec={snapshot.timerMaxSec}
                timerRunning={snapshot.timerRunning}
                accentHex="#f43f5e"
              />
            </div>

            <div className="w-full rounded-3xl border border-white/15 bg-black/60 p-8 shadow-2xl backdrop-blur-xl">
              <p className="font-mono text-xs text-[#d4af37]">
                Question {snapshot.rapidState.qIdx + 1} of{' '}
                {snapshot.rapidState.totalQ}
              </p>
              <h3 className="mt-3 font-display text-2xl font-bold leading-relaxed text-white">
                {snapshot.rapidState.currentQuestion || 'Rapid Fire in progress...'}
              </h3>
            </div>
          </motion.div>
        )}

        {/* VIEW 5: GAMBLING VAULTS */}
        {snapshot.viewMode === 'gambling' && activeRound && (
          <motion.div
            key={`gambling-${activeRound.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.3, 1] }}
            className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center text-center"
          >
            <p className="font-mono text-xs tracking-[0.24em] text-[#d4af37] uppercase">
              Gambling Round
            </p>
            <h2 className={`mt-1 ${typo.heading} text-4xl font-extrabold text-white`}>
              Tier Stakes &amp; Vault Risk
            </h2>
            <div className="mt-8 w-full">
              <GamblingTierVaults
                questions={activeRound.questions}
                gamblingConfig={activeRound.gamblingConfig}
                usedMap={snapshot.usedQuestionMap[activeRound.id] || {}}
              />
            </div>
          </motion.div>
        )}

        {/* VIEW 6: LEADERBOARD */}
        {snapshot.viewMode === 'leaderboard' && (
          <div className="mx-auto my-auto w-full max-w-5xl">
            <LuminousLeaderboardView
              quizName={snapshot.quizName}
              rounds={snapshot.rounds}
              rankedTeams={rankedTeams}
              finaleMode={snapshot.finaleMode}
              winnerSpotlight={snapshot.winnerSpotlight}
              isHostControls={false}
            />
          </div>
        )}

        {/* VIEW 7: INTERMISSION */}
        {snapshot.viewMode === 'intermission' && snapshot.intermission && (
          <IntermissionLobbyOverlay
            quizName={snapshot.quizName}
            quizSubtitle={snapshot.quizSubtitle}
            quizEventCrestUrl={snapshot.quizEventCrestUrl}
            title={snapshot.intermission.title}
            subtitle={snapshot.intermission.subtitle}
            remainingSec={snapshot.intermission.remainingSec}
            totalSec={snapshot.intermission.totalSec}
            running={snapshot.intermission.running}
            rankedTeams={rankedTeams}
            musicEnabled={!soundMuted && snapshot.intermission.musicEnabled !== false}
            musicTitle={snapshot.intermission.audioTitle}
            isHostControls={false}
          />
        )}
      </main>

      {/* Audio pulse soundwave + Broadcast HUD + Score Deltas */}
      <AmbientSoundwaveBar
        active={snapshot.timerRunning}
        muted={soundMuted}
        accentHex={activeThemeMeta?.accentHex || '#d4af37'}
      />
      <ScoreDeltaPopupBar deltas={snapshot.scoreDeltas} />
      <LiveQuizBroadcastHud
        roundName={activeRound?.name}
        quizName={snapshot.quizName}
        viewMode={snapshot.viewMode}
        rankedTeams={rankedTeams}
        timerRunning={snapshot.timerRunning}
        isTieBreaker={Boolean(snapshot.tieBreaker?.active)}
        accentHex={activeThemeMeta?.accentHex || '#d4af37'}
      />

      {/* ROUND RULES MODAL FOR AUDIENCE */}
      <AnimatePresence>
        {rulesModalOpen && activeRound && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRulesModalOpen(false)}
            className="fixed inset-0 z-[10055] flex items-center justify-center overflow-y-auto no-scrollbar bg-black/85 p-5 backdrop-blur-md"
          >
            <div onClick={(e) => e.stopPropagation()}>
              <LiveQuizRulesCard
                roundName={activeRound.name}
                roundType={activeRound.type}
                roundTypeLabel={activeRound.type}
                rulesText={activeRound.rulesText}
                ownMarks={activeRound.ownMarks}
                passMarks={activeRound.passMarks}
                wrongDeduction={activeRound.wrongDeduction}
                onClose={() => setRulesModalOpen(false)}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SESSION ENDED MODAL */}
      <AnimatePresence>
        {sessionEnded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10060] flex items-center justify-center bg-black/90 p-5 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-md rounded-3xl border border-[#d4af37]/50 bg-[#0e1017] p-8 text-center text-[#f5f2eb] shadow-2xl"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
                <Sparkles className="h-7 w-7 text-[#d4af37]" />
              </div>
              <p className="mt-4 font-mono text-xs tracking-[0.24em] text-[#d4af37] uppercase">
                Broadcast Concluded
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Live Session Ended
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                The Quizmaster has ended this live championship session. Thank
                you for watching! Live records and standing summaries are
                archived in the DQR Hall of Fame.
              </p>

              <button
                type="button"
                onClick={() => {
                  setConnectedPartyCode(null);
                  setSnapshot(null);
                  setSessionEnded(false);
                  onExit();
                }}
                className="mt-6 w-full rounded-2xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] py-3 text-xs font-black text-black shadow-lg hover:brightness-110 cursor-pointer"
              >
                Return to DQR Portal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
