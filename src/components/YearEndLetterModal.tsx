import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, MailOpen, RotateCcw, Sparkles, X } from 'lucide-react';
import { YearEndConfig } from '../types';
import {
  renderYearEndTemplate,
  resolveYearEndConfig,
  YearEndLetterData,
} from '../utils/yearEndHelpers';

interface YearEndLetterCardProps {
  data: YearEndLetterData;
  config?: Partial<YearEndConfig> | null;
  personalNote?: string;
  onClose?: () => void;
  onReplayEnvelope?: () => void;
  previewBadge?: string;
}

export function YearEndLetterCard({
  data,
  config,
  personalNote,
  onClose,
  onReplayEnvelope,
  previewBadge,
}: YearEndLetterCardProps) {
  const cfg = resolveYearEndConfig(config);
  const badgeText = renderYearEndTemplate(cfg.badgeLabel, data);
  const headlineText = renderYearEndTemplate(cfg.headlineTemplate, data);
  const bodyText = renderYearEndTemplate(cfg.openingTemplate, data);
  const closingText = renderYearEndTemplate(cfg.closingTemplate, data);
  const mottoText = renderYearEndTemplate(cfg.footerMotto, data);
  const btnText = renderYearEndTemplate(cfg.buttonLabel, data);
  const firstName = data.fullName.trim().split(/\s+/)[0] || data.fullName;
  const trimmedNote = personalNote?.trim()
    ? renderYearEndTemplate(personalNote.trim(), data)
    : '';

  return (
    <article className="relative w-full overflow-hidden rounded-sm border border-[#c7b38b] bg-gradient-to-b from-[#fbf7ee] via-[#f5ecda] to-[#ecdfc5] p-6 text-[#1e1714] shadow-[0_28px_80px_rgba(0,0,0,0.65)] sm:p-10">
      {/* Subtle Paper Grain & Stationery Double Inner Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 border border-[#8e2130]/20 sm:inset-3.5"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 border border-[#b48a34]/25 sm:inset-4.5"
      />

      {/* Top-right Controls */}
      <div className="absolute right-5 top-5 z-20 flex items-center gap-2 sm:right-7 sm:top-7">
        {onReplayEnvelope && (
          <button
            type="button"
            onClick={onReplayEnvelope}
            title="Replay envelope opening"
            className="inline-flex items-center gap-1 rounded-sm border border-[#8e2130]/25 bg-white/60 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#6e1a26] transition-colors hover:bg-white cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Seal</span>
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Year-End Letter"
            className="rounded-sm border border-[#1e1714]/15 bg-white/60 p-1.5 text-[#4f4139] transition-colors hover:bg-white hover:text-[#1e1714] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="relative z-10 px-1 sm:px-2">
        {/* Letterhead Crest & Date Line */}
        <div className="flex items-start justify-between gap-4 border-b border-[#8e2130]/20 pb-5 pr-16">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-[#8e2130] uppercase">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#a57821]" />
              <span>{badgeText}</span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#6d5d53]">
              To: <span className="font-semibold text-[#1e1714]">{data.fullName}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>Year {data.year}</span>
            </p>
            {previewBadge && (
              <p className="mt-1 font-mono text-[10px] font-bold tracking-wider text-[#9c2a3a] uppercase">
                {previewBadge}
              </p>
            )}
          </div>

          {/* Embossed Crimson Wax Seal Stamp */}
          <div
            aria-hidden="true"
            className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#fca5a5]/45 bg-gradient-to-br from-[#b82334] via-[#8e1726] to-[#5e0e18] font-display text-[11px] font-bold tracking-widest text-[#f8e6a0] shadow-[inset_0_2px_4px_rgba(255,255,255,0.28),0_4px_12px_rgba(142,23,38,0.35)] sm:flex"
          >
            DQR
          </div>
        </div>

        {/* Salutation & Headline */}
        <h2 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#1a120f] sm:text-3xl">
          {headlineText}
        </h2>

        {/* Letter Prose */}
        <div className="mt-5 space-y-4 font-display text-[16px] leading-[1.82] text-[#2a201c] sm:text-[17px]">
          <p className="whitespace-pre-line">{bodyText}</p>

          {trimmedNote && (
            <div className="my-5 border border-[#8e2130]/30 bg-[#8e2130]/[0.05] px-5 py-4">
              <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#8e2130] uppercase">
                Handwritten Postscript for {firstName}
              </p>
              <p className="mt-1.5 whitespace-pre-line font-display text-[15px] italic leading-relaxed text-[#331a1e]">
                “{trimmedNote}”
              </p>
            </div>
          )}

          <p className="whitespace-pre-line pt-1 font-display text-[16px] font-semibold italic leading-[1.75] text-[#6d1724] sm:text-[17px]">
            {closingText}
          </p>
        </div>

        {/* Compact Stationery Ledger Strip */}
        <div className="mt-7 grid grid-cols-2 divide-y divide-[#8e2130]/20 border-y border-[#8e2130]/20 bg-[#efe5d1]/60 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-2 py-3 text-center">
            <p className="font-mono text-[10px] tracking-wider text-[#6d5d53] uppercase">
              Quizzes
            </p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#1e1714] tabular-nums">
              {data.quizzesPlayed}
            </p>
          </div>
          <div className="border-l border-[#8e2130]/20 px-2 py-3 text-center sm:border-l-0">
            <p className="font-mono text-[10px] tracking-wider text-[#6d5d53] uppercase">
              Questions Studied
            </p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#1e1714] tabular-nums">
              {data.questionsStudied.toLocaleString()}
            </p>
          </div>
          <div className="px-2 py-3 text-center">
            <p className="font-mono text-[10px] tracking-wider text-[#6d5d53] uppercase">
              Territories
            </p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#1e1714] tabular-nums">
              {data.territoriesWon}
            </p>
          </div>
          <div className="border-l border-[#8e2130]/20 px-2 py-3 text-center sm:border-l-0">
            <p className="font-mono text-[10px] tracking-wider text-[#6d5d53] uppercase">
              Streak
            </p>
            <p className="mt-0.5 font-mono text-base font-bold text-[#8e2130] tabular-nums">
              {data.streakDays}d
            </p>
          </div>
        </div>

        {/* Signature Footer & Action */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5c4e46]">
            <Award className="h-4 w-4 shrink-0 text-[#8e2130]" />
            <span className="font-display italic">{mottoText}</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm bg-[#E63946] px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-white uppercase shadow-[0_8px_20px_rgba(230,57,70,0.3)] transition-colors hover:bg-[#c82835] whitespace-nowrap cursor-pointer"
            >
              {btnText}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

interface YearEndLetterModalProps {
  open: boolean;
  data: YearEndLetterData | null;
  config?: Partial<YearEndConfig> | null;
  userId?: string;
  previewBadge?: string;
  onClose: () => void;
}

export function YearEndLetterModal({
  open,
  data,
  config,
  userId,
  previewBadge,
  onClose,
}: YearEndLetterModalProps) {
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'opened'>('sealed');

  useEffect(() => {
    if (open) {
      setPhase('sealed');
    }
  }, [open, data?.fullName]);

  useEffect(() => {
    if (phase !== 'opening') return;
    const t = window.setTimeout(() => {
      setPhase('opened');
    }, 950);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!data) return null;

  const firstName = data.fullName.trim().split(/\s+/)[0] || data.fullName;
  const resolved = resolveYearEndConfig(config);
  const personalNote = userId ? resolved.perUserNotes?.[userId] : undefined;

  const triggerOpen = () => {
    if (phase === 'sealed') {
      setPhase('opening');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-[#0c070b]/90 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-xl"
          >
            <AnimatePresence mode="wait">
              {phase !== 'opened' ? (
                <motion.div
                  key="envelope-stage"
                  initial={{ opacity: 0, y: 24, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.96 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="mx-auto max-w-lg py-6"
                >
                  {/* 3D Interactive Sealed Envelope */}
                  <div
                    style={{ perspective: 1200 }}
                    className="relative mx-auto w-full"
                  >
                    <div
                      onClick={triggerOpen}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          triggerOpen();
                        }
                      }}
                      aria-label="Open your sealed Year-End Letter"
                      className="group relative h-[310px] w-full cursor-pointer select-none rounded-md border border-[#fca5a5]/25 bg-gradient-to-b from-[#2a1623] via-[#21131c] to-[#170c13] shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:h-[340px]"
                    >
                      {/* Close button on envelope corner */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClose();
                        }}
                        aria-label="Dismiss letter"
                        className="absolute right-3 top-3 z-40 rounded-sm border border-white/15 bg-black/30 p-1.5 text-[#d4d4d8] transition-colors hover:bg-black/60 hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      {/* Inner Letter Sheet Peeking Out When Flap Opens */}
                      <motion.div
                        initial={{ y: 12, opacity: 0.35 }}
                        animate={
                          phase === 'opening'
                            ? { y: -115, opacity: 1, scale: 1.01 }
                            : { y: 12, opacity: 0.35, scale: 0.97 }
                        }
                        transition={{
                          duration: 0.72,
                          delay: phase === 'opening' ? 0.22 : 0,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="pointer-events-none absolute inset-x-5 top-8 bottom-6 z-10 rounded-sm border border-[#c7b38b] bg-gradient-to-b from-[#fbf7ee] to-[#efe3cb] p-5 shadow-xl"
                      >
                        <p className="font-mono text-[9px] font-bold tracking-[0.22em] text-[#8e2130] uppercase">
                          DQR · Year {data.year}
                        </p>
                        <p className="mt-2 font-display text-lg font-bold text-[#1e1714]">
                          Dear {firstName},
                        </p>
                        <div className="mt-3 space-y-2 opacity-45">
                          <div className="h-2 w-11/12 rounded bg-[#1e1714]/25" />
                          <div className="h-2 w-9/12 rounded bg-[#1e1714]/25" />
                          <div className="h-2 w-10/12 rounded bg-[#1e1714]/20" />
                        </div>
                      </motion.div>

                      {/* Envelope Front Pocket (Side & Bottom Folds) */}
                      <svg
                        viewBox="0 0 400 240"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-md"
                      >
                        <polygon
                          points="0,0 200,132 0,240"
                          fill="#25151f"
                          stroke="rgba(252,165,165,0.12)"
                          strokeWidth="1"
                        />
                        <polygon
                          points="400,0 200,132 400,240"
                          fill="#22131c"
                          stroke="rgba(252,165,165,0.12)"
                          strokeWidth="1"
                        />
                        <polygon
                          points="0,240 200,115 400,240"
                          fill="#1b0f17"
                          stroke="rgba(252,165,165,0.18)"
                          strokeWidth="1.2"
                        />
                      </svg>

                      {/* Recipient Engraved Plaque on Front Pocket */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 px-6 text-center">
                        <p className="font-mono text-[10px] tracking-[0.25em] text-[#fca5a5]/85 uppercase">
                          Official Year-End Letter · {data.year}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                          For {data.fullName}
                        </h3>
                        <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#d4d4d8] transition-colors group-hover:text-white">
                          <MailOpen className="h-3.5 w-3.5 text-[#E63946]" />
                          <span>
                            {phase === 'opening'
                              ? 'Unfolding your letter...'
                              : 'Tap the wax seal to open'}
                          </span>
                        </p>
                      </div>

                      {/* 3D Hinged Top Flap */}
                      <motion.div
                        initial={{ rotateX: 0 }}
                        animate={
                          phase === 'opening' ? { rotateX: 175 } : { rotateX: 0 }
                        }
                        transition={{
                          duration: 0.58,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{
                          transformOrigin: 'top center',
                          transformStyle: 'preserve-3d',
                          zIndex: phase === 'opening' ? 5 : 30,
                        }}
                        className="pointer-events-none absolute inset-x-0 top-0 h-[56%]"
                      >
                        <svg
                          viewBox="0 0 400 140"
                          preserveAspectRatio="none"
                          className="h-full w-full drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
                        >
                          <polygon
                            points="0,0 400,0 200,136"
                            fill="#2e1825"
                            stroke="rgba(252,165,165,0.28)"
                            strokeWidth="1.4"
                          />
                        </svg>
                      </motion.div>

                      {/* Tactile Embossed Crimson Wax Seal */}
                      <motion.div
                        animate={
                          phase === 'opening'
                            ? { scale: 1.25, opacity: 0, y: -12 }
                            : { scale: 1, opacity: 1, y: 0 }
                        }
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.94 }}
                        transition={{ duration: 0.32 }}
                        className="absolute left-1/2 top-[44%] z-40 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#fca5a5]/60 bg-gradient-to-br from-[#e63946] via-[#b81d2a] to-[#74111b] font-display text-sm font-bold tracking-[0.16em] text-[#fff3d6] shadow-[0_10px_28px_rgba(230,57,70,0.55),inset_0_2px_6px_rgba(255,255,255,0.3)]"
                      >
                        DQR
                      </motion.div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="opened-letter-sheet"
                  initial={{ opacity: 0, y: 28, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.96 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  <YearEndLetterCard
                    data={data}
                    config={resolved}
                    personalNote={personalNote}
                    onClose={onClose}
                    onReplayEnvelope={() => setPhase('sealed')}
                    previewBadge={previewBadge}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
