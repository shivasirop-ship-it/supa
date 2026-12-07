import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { KeyRound, Lock, Play, Presentation, Radio, ShieldCheck, Users, X, Zap } from 'lucide-react';
import { LiveQuizConfig, LiveQuizShow } from '../types';
import { liveQuizAudio } from '../utils/liveQuizAudio';
import { LiveQuizStage } from './LiveQuizStage';
import { useClubTheme } from '../utils/clubTheme';

interface LiveQuizPageProps {
  quizzes: LiveQuizShow[];
  config: LiveQuizConfig;
  unlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onLaunchQuiz: (quizId: string) => void;
  onOpenAudienceWatch?: (code?: string) => void;
  onOpenReflexTrainer?: () => void;
  onStageActiveChange?: (active: boolean) => void;
}

export function LiveQuizPage({
  quizzes,
  config,
  unlocked,
  onUnlock,
  onLock,
  onLaunchQuiz,
  onOpenAudienceWatch,
  onOpenReflexTrainer,
  onStageActiveChange,
}: LiveQuizPageProps) {
  const { theme } = useClubTheme();
  const [gateTab, setGateTab] = useState<'host' | 'audience'>('host');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [audienceCodeInput, setAudienceCodeInput] = useState('');
  const [audienceCodeError, setAudienceCodeError] = useState<string | null>(null);
  const [activeShowId, setActiveShowId] = useState<string | null>(null);
  const [pendingQuizId, setPendingQuizId] = useState<string | null>(null);
  const [quizPinInput, setQuizPinInput] = useState('');
  const [quizPinError, setQuizPinError] = useState(false);

  const activeShow = quizzes.find((q) => q.id === activeShowId) || null;
  const pendingQuiz = quizzes.find((q) => q.id === pendingQuizId) || null;

  useEffect(() => {
    onStageActiveChange?.(Boolean(activeShow));
    return () => {
      onStageActiveChange?.(false);
    };
  }, [activeShow, onStageActiveChange]);

  useEffect(() => {
    if (!pendingQuizId) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingQuizId(null);
        setQuizPinInput('');
        setQuizPinError(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [pendingQuizId]);

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === config.accessPin.trim()) {
      setPinError(false);
      setPinInput('');
      onUnlock();
    } else {
      setPinError(true);
      window.setTimeout(() => setPinError(false), 600);
    }
  };

  const handleAudienceSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = audienceCodeInput.trim().replace(/\D/g, '');
    if (clean.length !== 6) {
      setAudienceCodeError('Please enter a valid 6-digit party code');
      window.setTimeout(() => setAudienceCodeError(null), 1600);
      return;
    }
    onOpenAudienceWatch?.(clean);
  };

  const handleOpenQuizShow = (quiz: LiveQuizShow) => {
    liveQuizAudio.warmUp();
    onLaunchQuiz(quiz.id);
    setActiveShowId(quiz.id);
  };

  const handleQuizPinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pendingQuiz) return;
    const expectedPin = (pendingQuiz.launchPin || '1111').trim();
    if (quizPinInput.trim() === expectedPin) {
      const target = pendingQuiz;
      setQuizPinError(false);
      setQuizPinInput('');
      setPendingQuizId(null);
      handleOpenQuizShow(target);
    } else {
      setQuizPinError(true);
      window.setTimeout(() => setQuizPinError(false), 600);
    }
  };

  if (activeShow) {
    return (
      <LiveQuizStage
        quiz={activeShow}
        config={config}
        onExit={() => setActiveShowId(null)}
      />
    );
  }

  if (!unlocked) {
    return (
      <div className={`flex min-h-[75vh] items-center justify-center px-5 py-14 ${theme.pageShellClass}`}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{
            opacity: 1,
            y: 0,
            x: pinError || audienceCodeError ? [-8, 8, -6, 6, 0] : 0,
          }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={`w-full max-w-md rounded-2xl border p-8 text-center shadow-2xl ${theme.panelClass}`}
        >
          {/* Gate Selector Tabs */}
          <div className={`mb-6 grid grid-cols-2 gap-1 p-1 font-mono text-xs font-bold ${theme.tabStripClass}`}>
            <button
              type="button"
              onClick={() => setGateTab('host')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition-all cursor-pointer ${
                gateTab === 'host'
                  ? `${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                  : theme.tabInactiveTextClass
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Host Arena</span>
            </button>
            <button
              type="button"
              onClick={() => setGateTab('audience')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 transition-all cursor-pointer ${
                gateTab === 'audience'
                  ? `${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`
                  : theme.tabInactiveTextClass
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Audience Live</span>
            </button>
          </div>

          {gateTab === 'host' ? (
            /* HOST GATE */
            <>
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${theme.badgeClass}`}>
                <Lock className="h-6 w-6" />
              </div>
              <p className={`mt-5 font-mono text-xs tracking-[0.24em] uppercase ${theme.accentTextClass}`}>
                Arena Gate · Host Access
              </p>
              <h1 className={`mt-1.5 font-display text-3xl font-bold ${theme.headingClass}`}>
                Live Quiz Arena
              </h1>
              <p className={`mt-2 text-sm ${theme.mutedTextClass}`}>
                Enter the Arena Entry PIN to manage quizzes and host live shows.
              </p>

              <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
                <div className="relative">
                  <KeyRound className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.accentTextClass}`} />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter Arena PIN"
                    autoFocus
                    className={`w-full rounded-xl border py-3 pl-10 pr-4 text-center font-mono text-lg tracking-[0.35em] outline-none ${theme.inputClass}`}
                  />
                </div>

                {pinError && (
                  <p className="font-mono text-xs font-semibold text-rose-500">
                    Incorrect Arena PIN. Ask the Quizmaster for the entry PIN.
                  </p>
                )}

                <button
                  type="submit"
                  className={`sheen-hover w-full rounded-xl py-3 text-sm font-extrabold transition-all hover:-translate-y-px cursor-pointer ${theme.primaryCtaClass}`}
                >
                  Enter Live Arena Lobby
                </button>
              </form>
            </>
          ) : (
            /* AUDIENCE SPECTATOR GATE */
            <>
              <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${theme.badgeClass}`}>
                <Users className="h-6 w-6" />
              </div>
              <p className={`mt-5 font-mono text-xs tracking-[0.24em] uppercase ${theme.accentTextClass}`}>
                Spectator Portal · Read-Only
              </p>
              <h1 className={`mt-1.5 font-display text-3xl font-bold ${theme.headingClass}`}>
                Watch Live Quiz
              </h1>
              <p className={`mt-2 text-sm ${theme.mutedTextClass}`}>
                Enter the 6-digit party code provided by your host to spectate in real time.
              </p>

              <form onSubmit={handleAudienceSubmit} className="mt-6 space-y-4">
                <div className="relative">
                  <Radio className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.accentTextClass}`} />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={audienceCodeInput}
                    onChange={(e) =>
                      setAudienceCodeInput(
                        e.target.value.replace(/\D/g, '').slice(0, 6)
                      )
                    }
                    placeholder="6-DIGIT CODE"
                    autoFocus
                    className={`w-full rounded-xl border py-3 pl-10 pr-4 text-center font-mono text-xl tracking-[0.4em] font-extrabold outline-none ${theme.inputClass}`}
                  />
                </div>

                {audienceCodeError && (
                  <p className="font-mono text-xs font-semibold text-rose-500">
                    {audienceCodeError}
                  </p>
                )}

                <button
                  type="submit"
                  className={`sheen-hover w-full rounded-xl py-3 text-sm font-extrabold transition-all hover:-translate-y-px cursor-pointer ${theme.primaryCtaClass}`}
                >
                  Watch Live Arena
                </button>
              </form>
            </>
          )}

          {onOpenReflexTrainer && (
            <div className={`mt-6 border-t pt-4 ${theme.sectionDividerClass}`}>
              <button
                type="button"
                onClick={onOpenReflexTrainer}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-xs font-bold transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Practice Buzzer Reaction Trainer</span>
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className={`${theme.pageShellClass} px-5 py-12 sm:px-8 ${
        theme.id === 'chesscom' ? 'dqr-chess-board-subtle' : ''
      }`}
    >
      <div className="mx-auto max-w-6xl">
        <div className={`flex flex-wrap items-end justify-between gap-4 border-b pb-6 ${theme.sectionDividerClass}`}>
          <div>
            <p className={`font-mono text-xs tracking-[0.24em] uppercase ${theme.accentTextClass}`}>
              Presentation Lobby · Quiz PIN Protected
            </p>
            <h1 className={`mt-1.5 font-display text-4xl font-bold sm:text-5xl ${theme.headingClass}`}>
              Prepared Live Quizzes
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenReflexTrainer && (
              <button
                type="button"
                onClick={onOpenReflexTrainer}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all hover:-translate-y-px cursor-pointer ${theme.secondaryCtaClass}`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Buzzer Trainer</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenAudienceWatch?.()}
              title="Open Audience Spectator View to test party code"
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all hover:-translate-y-px cursor-pointer ${theme.badgeClass}`}
            >
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              <span>Audience View</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPendingQuizId(null);
                setQuizPinInput('');
                setActiveShowId(null);
                onLock();
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all hover:-translate-y-px cursor-pointer ${theme.secondaryCtaClass}`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Lock Arena</span>
            </button>
          </div>
        </div>

        {quizzes.length === 0 ? (
          <div className={`mt-14 rounded-2xl border p-12 text-center ${theme.panelClass}`}>
            <Presentation className={`mx-auto h-10 w-10 ${theme.accentTextClass}`} />
            <h2 className={`mt-4 font-display text-2xl font-bold ${theme.headingClass}`}>
              No Live Quizzes Yet
            </h2>
            <p className={`mt-2 text-sm ${theme.mutedTextClass}`}>
              No live quiz shows have been prepared yet.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((quiz, idx) => (
              <motion.button
                key={quiz.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                onClick={() => {
                  setPendingQuizId(quiz.id);
                  setQuizPinInput('');
                  setQuizPinError(false);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all hover:shadow-xl cursor-pointer ${theme.panelClass}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className={`font-display text-2xl font-bold transition-colors [text-wrap:balance] ${theme.headingClass}`}>
                      {quiz.name}
                    </h2>
                    <span
                      title="Requires Quiz Launch PIN"
                      className={`mt-1 inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${theme.badgeClass}`}
                    >
                      <Lock className="h-2.5 w-2.5" />
                      <span>PIN</span>
                    </span>
                  </div>

                  <div className={`mt-4 border-t pt-4 ${theme.sectionDividerClass}`}>
                    <p className={`font-mono text-[11px] tracking-wider uppercase ${theme.mutedTextClass}`}>
                      Rounds ({quiz.rounds.length})
                    </p>
                    <p className={`mt-1.5 text-sm leading-relaxed ${theme.bodyTextClass}`}>
                      {quiz.rounds.length > 0
                        ? quiz.rounds.map((r) => r.name).join(' · ')
                        : 'No rounds added'}
                    </p>
                  </div>
                </div>

                <div className={`mt-6 flex items-center justify-between border-t pt-4 font-mono text-xs ${theme.sectionDividerClass}`}>
                  <span className={`tabular-nums ${theme.mutedTextClass}`}>
                    Used {quiz.usedCount}{' '}
                    {quiz.usedCount === 1 ? 'time' : 'times'}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 font-bold group-hover:translate-x-0.5 transition-transform ${theme.accentTextClass}`}>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Enter Quiz PIN</span>
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {/* Step 2 Modal: Specific Quiz Launch PIN */}
      <AnimatePresence>
        {pendingQuiz && (
          <div
            onClick={() => {
              setPendingQuizId(null);
              setQuizPinInput('');
              setQuizPinError(false);
            }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                x: quizPinError ? [-8, 8, -6, 6, 0] : 0,
              }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: quizPinError ? 0.35 : 0.24 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-md rounded-2xl border p-7 text-center shadow-2xl ${theme.panelClass}`}
            >
              <button
                type="button"
                onClick={() => {
                  setPendingQuizId(null);
                  setQuizPinInput('');
                  setQuizPinError(false);
                }}
                aria-label="Cancel Quiz Launch"
                className={`absolute right-4 top-4 rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer ${theme.headingClass}`}
              >
                <X className="h-4 w-4" />
              </button>

              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${theme.badgeClass}`}>
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className={`mt-4 font-mono text-[11px] tracking-[0.22em] uppercase ${theme.accentTextClass}`}>
                Quiz Gate · Step 2 of 2
              </p>
              <h2 className={`mt-1 font-display text-2xl font-bold [text-wrap:balance] ${theme.headingClass}`}>
                {pendingQuiz.name}
              </h2>
              <p className={`mt-2 text-xs ${theme.mutedTextClass}`}>
                Enter this specific quiz&apos;s Launch PIN to open the live presentation deck.
              </p>

              <form onSubmit={handleQuizPinSubmit} className="mt-5 space-y-3.5">
                <div className="relative">
                  <KeyRound className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.accentTextClass}`} />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={quizPinInput}
                    onChange={(e) => setQuizPinInput(e.target.value)}
                    placeholder="Enter Quiz Launch PIN"
                    autoFocus
                    className={`w-full rounded-xl border py-3 pl-10 pr-4 text-center font-mono text-lg tracking-[0.35em] outline-none ${theme.inputClass}`}
                  />
                </div>

                {quizPinError && (
                  <p className="font-mono text-xs font-semibold text-rose-500">
                    Incorrect Launch PIN for this quiz.
                  </p>
                )}

                <button
                  type="submit"
                  className={`sheen-hover w-full rounded-xl py-3 text-sm font-extrabold transition-all hover:-translate-y-px cursor-pointer ${theme.primaryCtaClass}`}
                >
                  Unlock &amp; Launch Quiz
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
