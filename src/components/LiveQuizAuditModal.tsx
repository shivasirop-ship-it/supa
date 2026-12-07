import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Pause,
  Play,
  SkipForward,
  X,
  Zap,
} from 'lucide-react';
import { LiveQuizAuditEntry } from '../types';
import { downloadLiveAuditCsv } from '../utils/liveQuizExport';
import { OfficialAnswerFlipCard } from './LiveQuizVisualPrimitives';

interface LiveQuizAuditModalProps {
  open: boolean;
  quizName: string;
  entries: LiveQuizAuditEntry[];
  rounds: { id: string; name: string }[];
  teams: { id: string; name: string }[];
  onClose: () => void;
}

export function LiveQuizAuditModal({
  open,
  quizName,
  entries,
  rounds,
  teams,
  onClose,
}: LiveQuizAuditModalProps) {
  const [viewTab, setViewTab] = useState<'feed' | 'replay'>('feed');
  const [filterRound, setFilterRound] = useState<string>('all');
  const [filterTeam, setFilterTeam] = useState<string>('all');
  const [filterOutcome, setFilterOutcome] = useState<string>('all');
  const [replayIdx, setReplayIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (filterRound !== 'all' && entry.roundId !== filterRound) return false;
      if (filterTeam !== 'all' && entry.teamName !== filterTeam) return false;
      if (filterOutcome === 'correct' && entry.status !== 'correct') return false;
      if (filterOutcome === 'wrong' && entry.status !== 'wrong') return false;
      if (
        filterOutcome === 'other' &&
        entry.status !== 'unanswered' &&
        entry.status !== 'ended' &&
        entry.status !== 'skipped'
      ) {
        return false;
      }
      return true;
    });
  }, [entries, filterRound, filterTeam, filterOutcome]);

  useEffect(() => {
    if (replayIdx >= filteredEntries.length) {
      setReplayIdx(Math.max(0, filteredEntries.length - 1));
    }
  }, [filteredEntries.length, replayIdx]);

  useEffect(() => {
    if (!open || viewTab !== 'replay' || !autoPlay || filteredEntries.length <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      setReplayIdx((prev) =>
        prev + 1 >= filteredEntries.length ? 0 : prev + 1
      );
    }, 3200);
    return () => window.clearInterval(id);
  }, [open, viewTab, autoPlay, filteredEntries.length]);

  const stats = useMemo(() => {
    const total = entries.length;
    const correctCount = entries.filter((e) => e.status === 'correct').length;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const fastestReaction = entries.reduce<number | null>((best, e) => {
      if (typeof e.reactionMs !== 'number') return best;
      if (best === null || e.reactionMs < best) return e.reactionMs;
      return best;
    }, null);
    const totalAwarded = entries.reduce(
      (sum, e) => (e.pointsDelta > 0 ? sum + e.pointsDelta : sum),
      0
    );
    const totalDeducted = entries.reduce(
      (sum, e) => (e.pointsDelta < 0 ? sum + Math.abs(e.pointsDelta) : sum),
      0
    );
    return { total, correctCount, accuracy, fastestReaction, totalAwarded, totalDeducted };
  }, [entries]);

  const activeSlide = filteredEntries[replayIdx] || null;

  const teamNamesFromEntries = useMemo(() => {
    const set = new Set<string>(teams.map((t) => t.name));
    entries.forEach((e) => {
      if (e.teamName && e.teamName !== 'Unanswered') {
        set.add(e.teamName);
      }
    });
    return Array.from(set);
  }, [teams, entries]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAutoPlay(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setAutoPlay(false);
            onClose();
          }}
          className="fixed inset-0 z-[10055] flex items-center justify-center overflow-y-auto bg-black/92 p-4 sm:p-6 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-indigo-400/35 bg-[#0a0d1b] shadow-[0_28px_90px_rgba(0,0,0,0.85)]"
          >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0e1326] px-6 py-4">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-[0.22em] text-[#d4af37] uppercase">
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Question-by-Question Replay &amp; Audit Log</span>
              </p>
              <h3 className="mt-0.5 font-display text-2xl font-bold text-white">
                {quizName}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Segmented Tab Switch */}
              <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setViewTab('feed');
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    viewTab === 'feed'
                      ? 'bg-[#d4af37] text-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  Audit Feed ({filteredEntries.length})
                </button>
                <button
                  type="button"
                  disabled={filteredEntries.length === 0}
                  onClick={() => setViewTab('replay')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
                    viewTab === 'replay'
                      ? 'bg-[#d4af37] text-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  Slide Replay Deck
                </button>
              </div>

              <button
                type="button"
                disabled={entries.length === 0}
                onClick={() => downloadLiveAuditCsv({ quizName, entries })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  onClose();
                }}
                className="rounded-xl border border-white/15 bg-white/5 p-2 text-neutral-300 hover:text-white cursor-pointer"
                aria-label="Close Audit Log"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-3 border-b border-white/10 bg-black/30 px-6 py-3.5 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                Questions Logged
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-white tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                Accuracy Rate
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
                {stats.accuracy}% ({stats.correctCount}/{stats.total})
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                Points Awarded / Deducted
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold tabular-nums">
                <span className="text-emerald-300">+{stats.totalAwarded}</span>
                <span className="mx-1.5 text-neutral-600">/</span>
                <span className="text-rose-300">-{stats.totalDeducted}</span>
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                Fastest Buzzer Reaction
              </p>
              <p className="mt-0.5 font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                {typeof stats.fastestReaction === 'number'
                  ? `${(stats.fastestReaction / 1000).toFixed(2)}s`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-[#0b0e1f] px-6 py-3">
            <select
              value={filterRound}
              onChange={(e) => {
                setFilterRound(e.target.value);
                setReplayIdx(0);
              }}
              className="rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 font-mono text-xs text-neutral-200 outline-none focus:border-[#d4af37]"
            >
              <option value="all">All Rounds</option>
              {rounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              value={filterTeam}
              onChange={(e) => {
                setFilterTeam(e.target.value);
                setReplayIdx(0);
              }}
              className="rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 font-mono text-xs text-neutral-200 outline-none focus:border-[#d4af37]"
            >
              <option value="all">All Teams</option>
              {teamNamesFromEntries.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'correct', label: 'Correct' },
                { id: 'wrong', label: 'Wrong' },
                { id: 'other', label: 'Unanswered / Ended' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilterOutcome(opt.id);
                    setReplayIdx(0);
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    filterOutcome === opt.id
                      ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f8e6a0]'
                      : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-16 text-center">
                <ClipboardList className="h-10 w-10 text-neutral-500" />
                <p className="mt-3 font-display text-xl font-bold text-neutral-300">
                  No matching audit entries yet
                </p>
                <p className="mt-1 max-w-md text-xs text-neutral-400">
                  Every question answered, passed, buzzed, gambled, or completed during Rapid Fire is recorded here automatically with timestamps and team trails.
                </p>
              </div>
            ) : viewTab === 'feed' ? (
              <div className="space-y-3">
                {filteredEntries.map((entry, idx) => {
                  const statusTone =
                    entry.status === 'correct'
                      ? 'border-emerald-400/35 bg-emerald-950/25'
                      : entry.status === 'wrong'
                        ? 'border-rose-400/35 bg-rose-950/25'
                        : 'border-white/12 bg-white/[0.03]';
                  const deltaClass =
                    entry.pointsDelta > 0
                      ? 'text-emerald-300'
                      : entry.pointsDelta < 0
                        ? 'text-rose-300'
                        : 'text-neutral-400';

                  return (
                    <div
                      key={entry.id}
                      className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${statusTone}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-neutral-400">
                          <span className="font-bold text-[#f8e6a0] tabular-nums">
                            #{idx + 1}
                          </span>
                          <span>·</span>
                          <span>
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-indigo-200">
                            {entry.roundName}
                          </span>
                          <span>·</span>
                          <span>Q#{entry.questionNumber}</span>
                          {entry.gamblingTier && (
                            <>
                              <span>·</span>
                              <span className="font-bold text-amber-300 uppercase">
                                {entry.gamblingTier} Tier
                              </span>
                            </>
                          )}
                          {entry.rapidSetName && (
                            <>
                              <span>·</span>
                              <span className="text-sky-300">
                                {entry.rapidSetName}
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" />
                            {entry.timeTakenSec}s
                          </span>
                        </div>

                        <p className="mt-1.5 text-base font-bold text-white leading-snug">
                          {entry.questionText}
                        </p>

                        <p className="mt-1 text-xs text-[#f8e6a0]">
                          Answer:{' '}
                          <span className="font-semibold">
                            {entry.officialAnswer}
                          </span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-neutral-300">
                          <span>
                            Team:{' '}
                            <strong className="text-white">
                              {entry.teamName}
                            </strong>
                          </span>
                          {entry.passTrail && entry.passTrail.length > 1 && (
                            <span className="text-amber-300">
                              Pass Trail: {entry.passTrail.join(' → ')}
                            </span>
                          )}
                          {entry.chosenOptionLabel && (
                            <span className="text-sky-300">
                              Picked: {entry.chosenOptionLabel}
                            </span>
                          )}
                          {entry.lifelinesUsed && entry.lifelinesUsed.length > 0 && (
                            <span className="text-indigo-300">
                              Lifelines: {entry.lifelinesUsed.join(', ')}
                            </span>
                          )}
                          {typeof entry.reactionMs === 'number' && (
                            <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                              <Zap className="h-3 w-3" />
                              {(entry.reactionMs / 1000).toFixed(2)}s buzz
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end">
                        <div className="text-right">
                          <p
                            className={`font-mono text-2xl font-black tabular-nums ${deltaClass}`}
                          >
                            {entry.pointsDelta > 0
                              ? `+${entry.pointsDelta}`
                              : entry.pointsDelta}
                          </p>
                          <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                            {entry.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReplayIdx(idx);
                            setViewTab('replay');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:border-[#d4af37] hover:text-[#f8e6a0] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="h-3 w-3" />
                          <span>Replay Slide</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Interactive Step-by-Step Replay Slide Deck */
              activeSlide && (
                <div className="mx-auto flex max-w-4xl flex-col items-center">
                  {/* Replay Scrubber Controls */}
                  <div className="mb-6 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setReplayIdx((i) => Math.max(0, i - 1))
                        }
                        disabled={replayIdx === 0}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Previous</span>
                      </button>
                      <span className="px-2 font-mono text-xs font-bold text-[#f8e6a0] tabular-nums">
                        Slide {replayIdx + 1} / {filteredEntries.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setReplayIdx((i) =>
                            Math.min(filteredEntries.length - 1, i + 1)
                          )
                        }
                        disabled={replayIdx >= filteredEntries.length - 1}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-35 cursor-pointer"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAutoPlay((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-mono text-xs font-bold cursor-pointer ${
                        autoPlay
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/15 bg-white/5 text-neutral-300 hover:text-white'
                      }`}
                    >
                      {autoPlay ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause Auto-Replay</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          <span>Auto-Replay (3s)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Animated 3D Flip Slide Card */}
                  <div
                    className="w-full"
                    style={{ perspective: '1400px' }}
                  >
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, rotateY: -35, scale: 0.94 }}
                      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="flex flex-col items-center rounded-3xl border border-[#d4af37]/35 bg-gradient-to-b from-[#131830] to-[#080a14] px-6 py-8 text-center shadow-2xl sm:px-10"
                    >
                      <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs text-neutral-300">
                        <span className="font-bold text-[#d4af37] uppercase">
                          {activeSlide.roundName}
                        </span>
                        <span>·</span>
                        <span>Question #{activeSlide.questionNumber}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {new Date(activeSlide.timestamp).toLocaleTimeString()}
                        </span>
                      </div>

                      <h4 className="mt-5 max-w-3xl text-2xl font-bold leading-snug text-white sm:text-3xl [text-wrap:balance]">
                        {activeSlide.questionText}
                      </h4>

                      <OfficialAnswerFlipCard answer={activeSlide.officialAnswer} />

                      {/* Replay Outcome Breakdown */}
                      <div className="mt-6 grid w-full max-w-2xl gap-3 sm:grid-cols-3 text-left">
                        <div className="rounded-xl border border-white/10 bg-black/45 p-3.5">
                          <p className="font-mono text-[10px] text-neutral-400 uppercase">
                            Team Outcome
                          </p>
                          <p className="mt-1 font-display text-lg font-bold text-white">
                            {activeSlide.teamName}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-black/45 p-3.5">
                          <p className="font-mono text-[10px] text-neutral-400 uppercase">
                            Score Impact
                          </p>
                          <p
                            className={`mt-1 inline-flex items-center gap-1.5 font-mono text-xl font-black tabular-nums ${
                              activeSlide.pointsDelta > 0
                                ? 'text-emerald-300'
                                : activeSlide.pointsDelta < 0
                                  ? 'text-rose-300'
                                  : 'text-neutral-300'
                            }`}
                          >
                            {activeSlide.status === 'correct' ? (
                              <Check className="h-4 w-4" />
                            ) : activeSlide.status === 'skipped' ? (
                              <SkipForward className="h-4 w-4" />
                            ) : null}
                            <span>
                              {activeSlide.pointsDelta > 0
                                ? `+${activeSlide.pointsDelta}`
                                : activeSlide.pointsDelta}{' '}
                              pts
                            </span>
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-black/45 p-3.5">
                          <p className="font-mono text-[10px] text-neutral-400 uppercase">
                            Timing &amp; Details
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold text-indigo-200 tabular-nums">
                            {activeSlide.timeTakenSec}s elapsed
                            {typeof activeSlide.reactionMs === 'number'
                              ? ` · ${(activeSlide.reactionMs / 1000).toFixed(2)}s buzz`
                              : ''}
                          </p>
                          {activeSlide.passTrail && activeSlide.passTrail.length > 1 && (
                            <p className="mt-1 font-mono text-[11px] text-amber-300">
                              {activeSlide.passTrail.join(' → ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </div>
              )
            )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
