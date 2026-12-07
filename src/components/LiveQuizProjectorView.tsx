import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Music, Presentation, QrCode, Swords } from 'lucide-react';
import {
  getTypographyClasses,
  LiveQuizProjectorSnapshot,
  PROJECTOR_CHANNEL_NAME,
  PROJECTOR_STORAGE_KEY,
  readStoredProjectorSnapshot,
} from '../utils/liveQuizProjector';
import {
  formatRoundStakesSummary,
  LiveQuizCutsceneOverlay,
  LiveRoundEmblem,
  MinecraftTierIcon,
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
  WinnerColumnSpotlightBeam,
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

export function LiveQuizProjectorView() {
  const [snapshot, setSnapshot] = useState<LiveQuizProjectorSnapshot | null>(
    () => readStoredProjectorSnapshot()
  );
  const prevRoundIdRef = useRef<string | null>(null);
  const [curtainState, setCurtainState] = useState<{
    key: string;
    roundName: string;
    accentHex: string;
  } | null>(null);
  const [projectorRulesOpen, setProjectorRulesOpen] = useState(false);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROJECTOR_STORAGE_KEY && e.newValue) {
        try {
          setSnapshot(JSON.parse(e.newValue) as LiveQuizProjectorSnapshot);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      ch.onmessage = (ev) => {
        if (ev.data) {
          setSnapshot(ev.data as LiveQuizProjectorSnapshot);
        }
      };
    }
    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    };
  }, []);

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

  useEffect(() => {
    if (!projectorRulesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProjectorRulesOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projectorRulesOpen]);

  const rankedTeams = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.teams].sort((a, b) => b.total - a.total);
  }, [snapshot]);

  if (!snapshot || !snapshot.active) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center text-[#f8f5ec]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#d4af37]/10 text-[#f8e6a0]">
          <Presentation className="h-8 w-8" />
        </div>
        <p className="mt-5 font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
          Audience Projector Display
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-white">
          Waiting for Host Show
        </h1>
        <p className="mt-2 max-w-md text-sm text-neutral-400">
          Keep this window on your projector screen. As soon as the host launches a Live Quiz presentation, slides will mirror here automatically without any host buttons.
        </p>
      </div>
    );
  }

  const typo = getTypographyClasses(snapshot.typographyPreset);
  const layoutPreset = snapshot.projectorLayout || 'cinema';
  const isSplitLayout = layoutPreset === 'split';
  const isSunlightLayout = layoutPreset === 'sunlight';
  const activeRound = snapshot.activeRound;
  const activeThemeMeta = activeRound ? getThemeMeta(activeRound.themeId) : null;
  const activeQuestion = snapshot.activeQuestion;
  const urgentPulse =
    snapshot.viewMode === 'question' &&
    snapshot.timerRunning &&
    snapshot.timerSec > 0 &&
    snapshot.timerSec <= 5;
  const showSplitSidebar =
    isSplitLayout &&
    rankedTeams.length > 0 &&
    (snapshot.viewMode === 'bubbles' ||
      snapshot.viewMode === 'gambling' ||
      snapshot.viewMode === 'rapid-fire' ||
      snapshot.viewMode === 'question');

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-y-auto no-scrollbar overscroll-contain antialiased transition-colors duration-300 ${
        isSunlightLayout
          ? 'bg-[#f4f6fb] text-slate-950'
          : 'bg-black text-[#f8f5ec]'
      }`}
    >
      {/* Pure Black Hub Spotlight OR Living Animated Theme OR Sunlight High-Contrast Matte */}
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

      {/* Clean Minimal Top Header (Quiz Name + Crest only, ZERO host controls) */}
      <header
        className={`relative z-20 flex items-center justify-between gap-4 border-b px-8 py-4 backdrop-blur-md ${
          isSunlightLayout
            ? 'border-slate-300 bg-white/90 text-slate-900'
            : 'border-white/10 bg-black/30'
        }`}
      >
        <div className="flex items-center gap-3.5">
          {snapshot.quizEventCrestUrl && (
            <img
              src={snapshot.quizEventCrestUrl}
              alt="Event Crest"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-xl border border-[#d4af37]/40 object-cover"
            />
          )}
          <div>
            <h1
              className={`${typo.heading} text-xl font-extrabold ${
                isSunlightLayout ? 'text-slate-900' : 'text-[#f8e6a0]'
              }`}
            >
              {snapshot.quizName}
            </h1>
            {snapshot.quizSubtitle && (
              <p
                className={`font-mono text-[11px] tracking-wider ${
                  isSunlightLayout ? 'text-slate-600' : 'text-neutral-300'
                }`}
              >
                {snapshot.quizSubtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {snapshot.partyCode && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/12 px-3 py-1 font-mono text-xs font-bold text-[#f8e6a0] shadow-sm">
              <span className="text-neutral-400 uppercase text-[10px]">Audience Code:</span>
              <span className="tracking-widest">{snapshot.partyCode}</span>
            </div>
          )}
          {activeRound && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setProjectorRulesOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-3.5 py-1.5 font-mono text-xs font-bold text-[#f8e6a0] shadow-[0_0_20px_rgba(212,175,55,0.25)] hover:bg-[#d4af37]/25 cursor-pointer"
              >
                <span>Round Rules</span>
              </button>
              <span
                className={`font-mono text-xs font-bold tracking-[0.22em] uppercase ${
                  isSunlightLayout ? 'text-slate-700' : 'text-neutral-200'
                }`}
              >
                {activeRound.name}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* AUDIENCE RULES MODAL */}
      <AnimatePresence>
        {projectorRulesOpen && activeRound && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProjectorRulesOpen(false)}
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
                onClose={() => setProjectorRulesOpen(false)}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {snapshot.stageDisplayStyle === 'broadcast' && rankedTeams.length > 0 && (
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-4 border-b border-[#d4af37]/25 bg-black/65 px-5 py-2 backdrop-blur-md">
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

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
      <main className="flex flex-1 flex-col items-center px-6 pt-8 pb-28">
        {/* HUB */}
        {snapshot.viewMode === 'hub' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center text-center"
          >
            {snapshot.quizEventCrestUrl && (
              <img
                src={snapshot.quizEventCrestUrl}
                alt="Event Crest"
                referrerPolicy="no-referrer"
                className="mb-4 h-20 w-20 rounded-2xl border border-[#d4af37]/45 object-cover shadow-2xl"
              />
            )}
            <p className="font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
              {snapshot.quizSubtitle || 'Live Championship Rounds'}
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

        {/* STANDARD BUBBLES */}
        {snapshot.viewMode === 'bubbles' && activeRound && (
          <div className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center text-center">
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
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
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

            <div className="mt-10 grid grid-cols-4 gap-5 sm:grid-cols-6 md:grid-cols-8">
              {activeRound.questions.slice(0, 32).map((q, idx) => {
                const catMatch =
                  activeRound.type !== 'choose-your-own' ||
                  !snapshot.categoryVoteState?.selectedCategoryId ||
                  q.categoryId === snapshot.categoryVoteState.selectedCategoryId;
                const catColor =
                  activeRound.type === 'choose-your-own' && q.categoryId
                    ? activeRound.chooseCategories?.find(
                        (c) => c.id === q.categoryId
                      )?.colorHex
                    : undefined;
                return (
                  <div
                    key={q.id}
                    className={catMatch ? '' : 'opacity-25 scale-90 transition-all'}
                  >
                    <FloatingCrystalBubble
                      label={idx + 1}
                      index={idx}
                      status={snapshot.usedQuestionMap[activeRound.id]?.[q.id]}
                      isSpinHighlighted={snapshot.highlightedQuestionId === q.id}
                      accentHex={catColor || activeThemeMeta?.accentHex || '#d4af37'}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* GAMBLING VAULTS (Silver Iron / Gold Ingot / Diamond Gem) */}
        {snapshot.viewMode === 'gambling' && activeRound && (
          <div className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center text-center">
            <p className="font-mono text-xs tracking-[0.26em] text-[#f8e6a0] uppercase">
              {snapshot.quizName} · Non-Passable High Stakes
            </p>
            <h2 className={`mt-2 ${typo.heading} text-4xl font-extrabold text-[#f8f5ec] sm:text-5xl`}>
              {activeRound.name}
            </h2>
            <GamblingTierVaults
              questions={activeRound.questions}
              gamblingConfig={activeRound.gamblingConfig}
              usedMap={snapshot.usedQuestionMap[activeRound.id] || {}}
            />
          </div>
        )}

        {/* RAPID FIRE (Clean Audience Slide) */}
        {snapshot.viewMode === 'rapid-fire' && activeRound && (
          <div className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center text-center">
            <p className="font-mono text-xs tracking-[0.26em] text-[#d4af37] uppercase">
              {snapshot.quizName} · {activeRound.name}
            </p>
            {snapshot.rapidState?.started && !snapshot.rapidState.finished ? (
              <>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                  {(() => {
                    const rfTeam = snapshot.teams.find(
                      (tm) => tm.name === snapshot.rapidState?.teamName
                    );
                    return (
                      <span
                        className={`inline-flex items-center gap-2 font-mono text-base font-bold ${
                          isSunlightLayout ? 'text-amber-700' : 'text-[#f8e6a0]'
                        }`}
                      >
                        {rfTeam && (
                          <LiveTeamCrestBadge
                            name={rfTeam.name}
                            colorHex={rfTeam.colorHex}
                            emblem={rfTeam.emblem}
                            size="sm"
                          />
                        )}
                        <span>
                          {snapshot.rapidState.teamName} · Q{snapshot.rapidState.qIdx + 1}/
                          {snapshot.rapidState.totalQ}
                        </span>
                      </span>
                    );
                  })()}
                  {snapshot.rapidState.loopingSkipped && (
                    <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-1 font-mono text-xs font-bold text-amber-300 uppercase">
                      Looping Skipped Queue ({snapshot.rapidState.remainingInQueue || 1} left)
                    </span>
                  )}
                  <BroadcastCountdownRing
                    timerSec={snapshot.timerSec}
                    timerMaxSec={snapshot.timerMaxSec}
                    timerRunning={snapshot.timerRunning}
                    accentHex={activeThemeMeta?.accentHex || '#facc15'}
                  />
                </div>
                <QuestionStageSpotlightCard
                  cardKey={`rf-${snapshot.rapidState.qIdx}-${snapshot.rapidState.results.length}`}
                  accentHex={activeThemeMeta?.accentHex || '#facc15'}
                >
                  <p className={`${typo.question} text-3xl font-bold text-white sm:text-5xl [text-wrap:balance]`}>
                    {snapshot.rapidState.qIdx + 1}){' '}
                    {snapshot.rapidState.currentQuestion}
                  </p>
                </QuestionStageSpotlightCard>
                {snapshot.rapidState.results.length > 0 && (
                  <div className="mt-6 w-full max-w-2xl rounded-2xl border border-[#d4af37]/30 bg-black/75 px-6 py-4 text-left backdrop-blur-md">
                    <p className="font-mono text-xs text-neutral-400">
                      Previous #{snapshot.rapidState.results[snapshot.rapidState.results.length - 1].index}{' '}
                      ({snapshot.rapidState.results[snapshot.rapidState.results.length - 1].status.toUpperCase()}):
                    </p>
                    <p className="mt-1 font-display text-xl font-bold text-[#f8e6a0]">
                      {snapshot.rapidState.results[snapshot.rapidState.results.length - 1].status ===
                      'skipped'
                        ? 'Moved to Loop-Back Queue'
                        : snapshot.rapidState.results[snapshot.rapidState.results.length - 1].answer}
                    </p>
                  </div>
                )}
              </>
            ) : snapshot.rapidState?.finished ? (
              <div className="mt-6 w-full">
                <h2
                  className={`${typo.heading} text-4xl font-extrabold ${
                    isSunlightLayout ? 'text-slate-900' : 'text-[#f8e6a0]'
                  }`}
                >
                  Rapid Fire Complete · {snapshot.rapidState.teamName}
                </h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 text-left">
                  {snapshot.rapidState.results.map((item, idx) => (
                    <div
                      key={`${item.index}-${idx}`}
                      className={`rounded-xl border px-4 py-3 text-sm backdrop-blur-md ${
                        item.status === 'right'
                          ? 'border-emerald-400/50 bg-emerald-950/75'
                          : item.status === 'skipped'
                            ? 'border-amber-400/50 bg-amber-950/70'
                            : 'border-rose-400/50 bg-rose-950/75'
                      }`}
                    >
                      <p className="font-semibold text-white">
                        #{item.index} {item.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[#f8e6a0]">
                        Ans: {item.answer} ({item.status.toUpperCase()})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <h2
                className={`mt-10 ${typo.heading} text-4xl font-extrabold ${
                  isSunlightLayout ? 'text-slate-900' : 'text-white'
                }`}
              >
                Preparing Rapid Fire Pack...
              </h2>
            )}
          </div>
        )}

        {/* ACTIVE QUESTION STAGE (3D Flip + Tension Ring + Media + Options + Answer) */}
        {snapshot.viewMode === 'question' && activeRound && activeQuestion && (
          <QuestionStageSpotlightCard
            cardKey={activeQuestion.id}
            accentHex={activeThemeMeta?.accentHex || '#d4af37'}
            className="my-auto"
          >
            <div className="mb-4 flex flex-col items-center">
              <span className="font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
                {snapshot.quizName}
              </span>
              <div className="mt-1 flex items-center gap-3 font-mono text-sm text-neutral-300">
                <span>{activeRound.name}</span>
                {activeRound.type === 'gambling' && activeQuestion.gamblingTier && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#f8e6a0] uppercase">
                      <MinecraftTierIcon
                        tier={activeQuestion.gamblingTier}
                        size={20}
                      />
                      <span>
                        {activeQuestion.gamblingTier} (+
                        {resolveGamblingStakes(
                          activeRound.gamblingConfig,
                          activeQuestion.gamblingTier
                        ).right}{' '}
                        / -
                        {Math.abs(
                          resolveGamblingStakes(
                            activeRound.gamblingConfig,
                            activeQuestion.gamblingTier
                          ).wrong
                        )}
                        )
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mb-5 flex items-center gap-4">
              <BroadcastCountdownRing
                timerSec={snapshot.timerSec}
                timerMaxSec={snapshot.timerMaxSec}
                timerRunning={snapshot.timerRunning}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
              {snapshot.timerRunning && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5">
                  <Music
                    className="h-3.5 w-3.5"
                    style={{ color: activeThemeMeta?.accentHex || '#f8e6a0' }}
                  />
                  <span className="font-mono text-[11px] text-neutral-300 uppercase">
                    Live
                  </span>
                </div>
              )}
            </div>

            {(activeRound.type === 'audio-visual' ||
              activeRound.type === 'group-question') &&
            (activeQuestion.imageUrl || activeQuestion.videoUrl) ? (
              <div className="mt-1 grid w-full max-w-4xl items-center gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#d4af37]/25 bg-black/50 p-3">
                  {activeQuestion.imageUrl && (
                    <img
                      src={activeQuestion.imageUrl}
                      alt="Audio Visual Clue"
                      referrerPolicy="no-referrer"
                      className="max-h-[40vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
                    />
                  )}
                  {activeQuestion.videoUrl &&
                    (() => {
                      const ytUrl = toYoutubeEmbedUrl(activeQuestion.videoUrl);
                      if (ytUrl) {
                        return (
                          <div className="h-[230px] sm:h-[280px] w-full overflow-hidden rounded-xl border border-[#d4af37]/30 shadow-2xl">
                            <iframe
                              src={ytUrl}
                              title="Audio Visual Video"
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
                          autoPlay
                          className="max-h-[40vh] w-full rounded-xl bg-black shadow-2xl"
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

                <div className="flex flex-col items-center justify-center text-center lg:items-start lg:text-left">
                  <h2
                    className={`${typo.question} text-xl leading-snug font-bold text-[#f8f5ec] sm:text-3xl [text-wrap:balance]`}
                  >
                    {activeQuestion.question}
                  </h2>
                </div>
              </div>
            ) : (
              <>
                {(activeRound.type === 'audio-visual' ||
                  activeRound.type === 'group-question') &&
                  activeQuestion.audioUrl && (
                    <div className="mb-4 flex w-full max-w-md items-center gap-3 rounded-2xl border border-emerald-400/35 bg-black/65 px-3.5 py-2">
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

                <h2
                  className={`max-w-4xl ${typo.question} text-2xl leading-snug font-bold text-[#f8f5ec] sm:text-4xl [text-wrap:balance]`}
                >
                  {activeQuestion.question}
                </h2>
              </>
            )}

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

            {activeRound.type === 'do-or-die' && activeQuestion.options && (
              <div className="mt-6 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
                {activeQuestion.options.map((opt, idx) => {
                  const isCorrectOpt =
                    idx === (activeQuestion.correctOptionIndex ?? 0);
                  const isPicked = idx === snapshot.selectedMcqOption;
                  const isLocked = idx === snapshot.lockedInMcqOption;
                  const isEliminated =
                    snapshot.eliminatedMcqIndices.includes(idx);

                  const stampState = isEliminated
                    ? 'eliminated'
                    : isLocked && !snapshot.questionClosed
                      ? 'locked'
                      : snapshot.questionClosed && isCorrectOpt
                        ? 'correct'
                        : snapshot.questionClosed && isPicked && !isCorrectOpt
                          ? 'wrong'
                          : 'idle';

                  return (
                    <McqWaxStampOption
                      key={idx}
                      letter={String.fromCharCode(65 + idx)}
                      label={opt}
                      state={stampState}
                      interactive={false}
                    />
                  );
                })}
              </div>
            )}

            {snapshot.buzzedTeamName && !snapshot.questionClosed && (
              <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-5 py-2.5 font-display text-xl font-bold text-amber-200">
                <span>Buzzed: {snapshot.buzzedTeamName}</span>
                {typeof snapshot.buzzerReactionMs === 'number' && (
                  <span className="font-mono text-xs text-amber-300/90 tabular-nums">
                    ({snapshot.buzzerReactionMs} ms)
                  </span>
                )}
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

            {snapshot.answerRevealed && (
              <OfficialAnswerFlipCard
                answer={activeQuestion.answer}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            )}

            {snapshot.stageFeedback && (
              <p
                className={`mt-4 font-mono text-sm font-bold ${
                  snapshot.stageFeedback.tone === 'correct'
                    ? 'text-emerald-300'
                    : snapshot.stageFeedback.tone === 'buzzer'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {snapshot.stageFeedback.text}
              </p>
            )}
          </QuestionStageSpotlightCard>
        )}
      </main>

      {/* Feature Upgrade 9: Split Stage + Live Scoreboard Sidebar */}
      {showSplitSidebar && (
        <aside
          className={`w-full lg:w-80 xl:w-96 shrink-0 border-t lg:border-t-0 lg:border-l p-5 backdrop-blur-xl ${
            isSunlightLayout
              ? 'border-slate-300 bg-white/92 text-slate-900'
              : 'border-white/10 bg-black/60 text-white'
          }`}
        >
          <p
            className={`font-mono text-[11px] font-bold tracking-[0.22em] uppercase ${
              isSunlightLayout ? 'text-amber-700' : 'text-[#d4af37]'
            }`}
          >
            Live Scoreboard
          </p>
          <div className="mt-4 space-y-2.5">
            {rankedTeams.map((team, idx) => {
              const isTurn = team.name === snapshot.activeTurnTeamName;
              return (
                <motion.div
                  key={team.id}
                  layout
                  style={
                    team.colorHex
                      ? {
                          borderLeftWidth: '3px',
                          borderLeftColor: team.colorHex,
                        }
                      : undefined
                  }
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    isTurn
                      ? isSunlightLayout
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-[#f8e6a0] bg-[#d4af37]/15 shadow-[0_0_24px_rgba(212,175,55,0.2)]'
                      : isSunlightLayout
                        ? 'border-slate-200 bg-slate-50'
                        : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-xs font-extrabold ${
                          isSunlightLayout ? 'text-slate-500' : 'text-neutral-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <LiveTeamCrestBadge
                        name={team.name}
                        colorHex={team.colorHex}
                        emblem={team.emblem}
                        size="sm"
                      />
                      <p className="truncate font-display text-base font-bold">
                        {team.name}
                      </p>
                    </div>
                    {isTurn && (
                      <p
                        className={`mt-0.5 font-mono text-[10px] font-bold uppercase ${
                          isSunlightLayout ? 'text-amber-700' : 'text-[#f8e6a0]'
                        }`}
                      >
                        Active Turn
                      </p>
                    )}
                  </div>
                  <span
                    className={`font-mono text-2xl font-extrabold tabular-nums ${
                      isSunlightLayout ? 'text-slate-900' : 'text-[#f8e6a0]'
                    }`}
                  >
                    {team.total}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </aside>
      )}
      </div>

      {/* Design 2: Reactive Ambient Soundwave Visualizer + Broadcast HUD + Score Deltas */}
      <AmbientSoundwaveBar
        active={snapshot.timerRunning}
        accentHex={activeThemeMeta?.accentHex || '#d4af37'}
        feedbackTone={snapshot.stageFeedback?.tone || null}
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

      {/* Design 4: Holographic Bottom-Right Team Turn Emblem */}
      {activeRound &&
        (activeRound.type === 'general' ||
          activeRound.type === 'audio-visual' ||
          activeRound.type === 'choose-your-own' ||
          activeRound.type === 'do-or-die' ||
          activeRound.type === 'gambling') &&
        snapshot.activeTurnTeamName && (
          <HolographicTeamTurnHud
            activeTeamName={snapshot.activeTurnTeamName}
            nextTeamName={snapshot.nextTurnTeamName}
            passDepth={snapshot.passDepth}
            direction={snapshot.direction}
            accentHex={activeThemeMeta?.accentHex || '#d4af37'}
            teamColorHex={snapshot.activeTurnTeamColorHex}
            teamEmblem={snapshot.activeTurnTeamEmblem}
            isHostControls={false}
          />
        )}

      {/* Design 3: Velvet & Gold Stage Curtain Wipe */}
      <StageTransitionCurtain
        curtainKey={curtainState?.key || null}
        roundName={curtainState?.roundName}
        accentHex={curtainState?.accentHex}
      />

      {/* Cutscene Overlay */}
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

      {/* QR Phone Buzzer Big-Screen Projection Overlay */}
      <AnimatePresence>
        {snapshot.showQrOnProjector && snapshot.qrDataUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10035] flex items-center justify-center bg-black/90 p-6 backdrop-blur-xl"
          >
            <div className="flex flex-col items-center rounded-3xl border border-[#d4af37]/50 bg-[#0d0f18] p-10 text-center shadow-[0_0_90px_rgba(212,175,55,0.28)]">
              <p className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.26em] text-[#d4af37] uppercase">
                <QrCode className="h-4 w-4" />
                <span>Scan to Join Team Buzzers</span>
              </p>
              <h2 className="mt-2 font-display text-4xl font-extrabold text-white">
                Room Code: {snapshot.qrRoomCode}
              </h2>
              <div className="mt-6 rounded-2xl bg-white p-4 shadow-2xl">
                <img
                  src={snapshot.qrDataUrl}
                  alt="Buzzer QR Code"
                  className="h-64 w-64"
                />
              </div>
              <p className="mt-5 max-w-md text-sm text-neutral-300">
                Open your phone camera, scan this QR code, pick your team name, and get ready to buzz live!
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaderboard Overlay */}
      <AnimatePresence>
        {snapshot.viewMode === 'leaderboard' && (
          <LuminousLeaderboardView
            quizName={snapshot.quizName}
            rounds={snapshot.rounds}
            rankedTeams={rankedTeams}
            finaleMode={snapshot.finaleMode}
            winnerSpotlight={snapshot.winnerSpotlight}
            isHostControls={false}
          />
        )}
      </AnimatePresence>

      {/* Intermission / Break Lobby Overlay */}
      <AnimatePresence>
        {snapshot.viewMode === 'intermission' && snapshot.intermission?.active && (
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
            musicEnabled={snapshot.intermission.musicEnabled !== false}
            musicTitle={snapshot.intermission.audioTitle}
            isHostControls={false}
          />
        )}
      </AnimatePresence>

      {/* Sudden-Death Tie-Breaker Display */}
      <AnimatePresence>
        {snapshot.tieBreaker?.active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10040] flex items-center justify-center bg-[#090d20]/95 p-6 backdrop-blur-xl"
          >
            <div className="w-full max-w-3xl rounded-3xl border border-rose-400/50 bg-black/75 p-8 text-center shadow-[0_0_80px_rgba(244,63,94,0.28)]">
              <p className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.25em] text-rose-300 uppercase">
                <Swords className="h-4 w-4" />
                <span>Sudden-Death Tie-Breaker</span>
              </p>
              <p className="mt-2 font-mono text-sm text-neutral-300">
                {snapshot.tieBreaker.teamNames.join(' vs ')}
              </p>
              <div className="my-5 flex justify-center">
                <BroadcastCountdownRing
                  timerSec={snapshot.tieBreaker.timerSec}
                  timerMaxSec={15}
                  timerRunning={!snapshot.tieBreaker.winnerName}
                  accentHex="#fb7185"
                />
              </div>
              <h3 className="font-sans text-2xl font-bold text-white sm:text-4xl [text-wrap:balance]">
                {snapshot.tieBreaker.question}
              </h3>
              {snapshot.tieBreaker.answerRevealed &&
                snapshot.tieBreaker.answer && (
                  <p className="mt-4 font-display text-2xl font-extrabold text-[#f8e6a0]">
                    Answer: {snapshot.tieBreaker.answer}
                  </p>
                )}
              {snapshot.tieBreaker.winnerName && (
                <div className="relative mt-6">
                  <WinnerColumnSpotlightBeam />
                  <div className="relative z-10 rounded-2xl border border-amber-300/75 bg-gradient-to-r from-emerald-500/25 via-amber-500/20 to-emerald-500/25 px-6 py-4 font-display text-3xl font-extrabold text-[#f8e6a0] shadow-[0_0_60px_rgba(251,191,36,0.35)]">
                    Winner: {snapshot.tieBreaker.winnerName}!
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
