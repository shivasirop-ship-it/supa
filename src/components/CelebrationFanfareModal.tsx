import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Crown, Sparkles, X } from 'lucide-react';
import { AvatarFrameItem, RankDef, TitleItem } from '../types';
import { TitleBadge } from './TitleBadge';

export type FanfareEvent =
  | {
      kind: 'rank-up';
      rank: RankDef;
      previousRankName?: string;
    }
  | {
      kind: 'title-unlock';
      title: TitleItem;
      source: 'shop' | 'auction' | 'admin';
    }
  | {
      kind: 'frame-unlock';
      frame: AvatarFrameItem;
    };

interface CelebrationFanfareModalProps {
  event: FanfareEvent | null;
  userPhotoUrl?: string | null;
  userFullName: string;
  onClose: () => void;
  onEquipUnlocked?: () => void;
}

export function CelebrationFanfareModal({
  event,
  userPhotoUrl,
  userFullName,
  onClose,
  onEquipUnlocked,
}: CelebrationFanfareModalProps) {
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onClose]);

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.84, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#d4af37]/55 bg-gradient-to-b from-[#21131C] via-[#130d18] to-[#100B10] p-7 text-center text-white shadow-[0_32px_90px_rgba(212,175,55,0.28)]"
          >
            {/* Subtle rotating halo */}
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-30 blur-2xl"
              style={{
                background:
                  event.kind === 'rank-up'
                    ? `conic-gradient(from 0deg, ${event.rank.color}, transparent, #E63946, transparent)`
                    : event.kind === 'frame-unlock'
                      ? `conic-gradient(from 0deg, ${event.frame.ringColorHex}, transparent, #d4af37, transparent)`
                      : 'conic-gradient(from 0deg, #d4af37, transparent, #a855f7, transparent)',
              }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close celebration"
              className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative z-10 flex flex-col items-center">
              <motion.span
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/15 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.18em] text-[#fde68a] uppercase"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {event.kind === 'rank-up'
                    ? 'Rank Ascension Achieved'
                    : event.kind === 'frame-unlock'
                      ? 'Avatar Frame Unlocked'
                      : event.source === 'auction'
                        ? 'Auction Lot Claimed'
                        : 'Prestige Title Unlocked'}
                </span>
              </motion.span>

              {/* Central Crest Reveal */}
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.18, type: 'spring', stiffness: 220, damping: 16 }}
                className="mt-6 flex items-center justify-center"
              >
                {event.kind === 'rank-up' && (
                  <div
                    style={{
                      borderColor: event.rank.color,
                      backgroundColor: event.rank.bgTint,
                      boxShadow: `0 0 36px ${event.rank.color}66`,
                    }}
                    className="flex h-24 w-24 items-center justify-center rounded-full border-2 text-4xl"
                  >
                    <span style={{ color: event.rank.color }}>
                      {event.rank.emblem}
                    </span>
                  </div>
                )}

                {event.kind === 'title-unlock' && (
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#d4af37]/15">
                      <Crown className="h-8 w-8 text-[#fde047]" />
                    </div>
                    <TitleBadge title={event.title} size="lg" />
                  </div>
                )}

                {event.kind === 'frame-unlock' && (
                  <div
                    style={{
                      background: event.frame.borderGradient,
                      boxShadow: event.frame.glowCss,
                    }}
                    className="rounded-full p-1.5"
                  >
                    <div className="h-22 w-22 overflow-hidden rounded-full bg-[#100B10]">
                      {userPhotoUrl ? (
                        <img
                          src={userPhotoUrl}
                          alt={userFullName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-display text-3xl font-bold text-[#fde68a]">
                          {userFullName.charAt(0)}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>

              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="mt-5 font-display text-2xl font-bold text-white"
              >
                {event.kind === 'rank-up'
                  ? event.rank.name
                  : event.kind === 'frame-unlock'
                    ? event.frame.name
                    : event.title.name}
              </motion.h3>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.32 }}
                className="mt-2 max-w-xs text-xs leading-relaxed text-[#D4D4D8]"
              >
                {event.kind === 'rank-up'
                  ? event.previousRankName
                    ? `Promoted from ${event.previousRankName} to ${event.rank.name}. Your Dossier reflects the new crest immediately.`
                    : `Welcome to ${event.rank.name}. Every scoreboard and member dossier now bears this emblem.`
                  : event.kind === 'frame-unlock'
                    ? event.frame.description
                    : event.title.description ||
                      'This title has been added to your Vault.'}
              </motion.p>

              <div className="mt-7 flex w-full gap-2.5">
                {onEquipUnlocked && event.kind !== 'rank-up' && (
                  <button
                    type="button"
                    onClick={() => {
                      onEquipUnlocked();
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E63946] to-[#d4af37] py-2.5 text-xs font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
                  >
                    <Award className="h-4 w-4" />
                    <span>Equip Now</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
