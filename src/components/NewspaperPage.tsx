import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Archive, ArrowLeft, BookOpen, Check, CheckCircle2, Download, EyeOff, Flame, Lightbulb, Moon, Newspaper, Radio, Sun, ThumbsUp, Vote } from 'lucide-react';
import {
  ArchivedNewspaperEdition,
  NewspaperEdition,
  NewspaperReactionKey,
} from '../types';
import { downloadNewspaperEditionPng } from '../utils/cardExportHelpers';
import { useClubTheme } from '../utils/clubTheme';

interface NewspaperPageProps {
  edition: NewspaperEdition;
  archive?: ArchivedNewspaperEdition[];
  tickerItems?: string[];
  currentUserId?: string;
  onReactEdition?: (editionId: string | 'live', key: NewspaperReactionKey) => void;
  onVotePoll?: (editionId: string | 'live', optionIndex: number) => void;
}

const NEWSPAPER_REACTIONS: {
  key: NewspaperReactionKey;
  label: string;
  emoji: string;
}[] = [
  { key: 'applaud', label: 'Applaud', emoji: '👏' },
  { key: 'hype', label: 'Hype', emoji: '🔥' },
  { key: 'insightful', label: 'Insightful', emoji: '🧠' },
];

export function NewspaperPage({
  edition,
  archive = [],
  tickerItems = [],
  currentUserId = 'guest',
  onReactEdition,
  onVotePoll,
}: NewspaperPageProps) {
  const { theme } = useClubTheme();
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [savingPng, setSavingPng] = useState(false);
  const [savedPng, setSavedPng] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [zenTone, setZenTone] = useState<'parchment' | 'night'>('parchment');

  const sortedArchive = useMemo(
    () => [...archive].sort((a, b) => b.archivedAt - a.archivedAt),
    [archive]
  );

  const activeArchived = selectedArchiveId
    ? sortedArchive.find((a) => a.id === selectedArchiveId) || null
    : null;
  const displayedEdition: NewspaperEdition = activeArchived || edition;

  const wireHeadlines = useMemo(() => {
    if (tickerItems.length > 0) return tickerItems;
    return [
      `${edition.volumeLabel || 'CHRONICLE'}: ${edition.headline}`,
      edition.subheadline,
    ].filter(Boolean);
  }, [tickerItems, edition.volumeLabel, edition.headline, edition.subheadline]);

  const handleSavePng = async () => {
    if (savingPng) return;
    setSavingPng(true);
    const ok = await downloadNewspaperEditionPng(displayedEdition);
    setSavingPng(false);
    if (ok) {
      setSavedPng(true);
      window.setTimeout(() => setSavedPng(false), 2200);
    }
  };

  const zenPaperBg =
    zenMode && zenTone === 'night'
      ? '#121116'
      : zenMode
        ? '#f7f1e3'
        : displayedEdition.paperBg;
  const zenInkColor =
    zenMode && zenTone === 'night'
      ? '#ebe5d8'
      : zenMode
        ? '#1d1812'
        : displayedEdition.inkColor;
  const zenAccentColor =
    zenMode && zenTone === 'night'
      ? '#e5b869'
      : displayedEdition.accentColor;

  const defaultOuterBg =
    theme.id === 'apple'
      ? 'bg-[#f5f5f7] text-[#1d1d1f] px-4 py-10 sm:px-8 sm:py-14'
      : theme.id === 'chesscom'
        ? 'bg-[#302e2b] text-white px-4 py-10 sm:px-8 sm:py-14'
        : theme.id === 'parchment'
          ? 'bg-[#e7dac1] text-[#1f1810] px-4 py-10 sm:px-8 sm:py-14'
          : theme.id === 'emerald'
            ? 'bg-[#061812] text-[#eef6f1] px-4 py-10 sm:px-8 sm:py-14'
            : theme.id === 'sovereign'
              ? 'bg-[#060d20] text-[#f7f1e3] px-4 py-10 sm:px-8 sm:py-14'
              : theme.id === 'strategist'
                ? 'bg-[#141110] text-[#f1e9d8] px-4 py-10 sm:px-8 sm:py-14'
                : theme.id === 'atelier'
                  ? 'bg-[#140f0a] text-[#f4ead8] px-4 py-10 sm:px-8 sm:py-14'
                  : 'bg-[#15120e] text-[#f5f2eb] px-4 py-10 sm:px-8 sm:py-14';

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        zenMode
          ? zenTone === 'night'
            ? 'bg-[#09090c] px-4 py-8 sm:px-8 sm:py-12'
            : 'bg-[#1c1813] px-4 py-8 sm:px-8 sm:py-12'
          : defaultOuterBg
      }`}
    >
      {/* COMPACT ZEN FOCUS CONTROL BAR */}
      <div
        className={`mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 transition-all ${
          zenMode ? 'max-w-3xl' : 'max-w-5xl'
        }`}
      >
        <div
          className={`flex items-center gap-2 text-xs ${
            zenMode ? 'text-[#d6cec0]' : theme.bodyTextClass
          }`}
        >
          <BookOpen className={`h-3.5 w-3.5 ${zenMode ? 'text-[#d4af37]' : theme.accentTextClass}`} />
          <span className="font-medium">
            {zenMode
              ? 'Zen Focus · Calm Editorial Column'
              : 'The DQR Chronicle'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {zenMode && (
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#12100d] p-0.5">
              <button
                type="button"
                onClick={() => setZenTone('parchment')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  zenTone === 'parchment'
                    ? 'bg-[#f7f1e3] text-[#1d1812]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>Warm Paper</span>
              </button>
              <button
                type="button"
                onClick={() => setZenTone('night')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  zenTone === 'night'
                    ? 'bg-[#2a2634] text-[#fde68a]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Moon className="h-3 w-3" />
                <span>Night Ink</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 hover:-translate-y-px cursor-pointer ${
              zenMode
                ? 'border-[#d4af37]/60 bg-[#d4af37] text-[#0b0907] hover:bg-[#eab308]'
                : theme.secondaryCtaClass
            }`}
          >
            {zenMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Exit Zen</span>
              </>
            ) : (
              <>
                <BookOpen className="h-3.5 w-3.5" />
                <span>Zen Focus</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* LIVE CHRONICLE DISPATCH TICKER (hidden in Zen Focus) */}
      {!zenMode && wireHeadlines.length > 0 && (
        <div
          onMouseEnter={() => setTickerPaused(true)}
          onMouseLeave={() => setTickerPaused(false)}
          className={`mx-auto mb-6 max-w-5xl overflow-hidden rounded-xl border shadow-lg ${
            theme.id === 'apple'
              ? 'border-[#000000] bg-[#000000] text-white'
              : theme.id === 'chesscom'
                ? 'border-[#81b64c]/40 bg-[#21201d] text-white'
                : 'border-[#d4af37]/35 bg-[#0b0907] text-[#f5efe2]'
          }`}
        >
          <div className="flex items-center">
            <div
              className={`flex shrink-0 items-center gap-2 border-r px-3.5 py-2.5 font-mono text-[10px] font-bold tracking-widest uppercase ${
                theme.id === 'apple'
                  ? 'border-white/15 bg-white text-black'
                  : theme.id === 'chesscom'
                    ? 'border-white/10 bg-[#81b64c] text-white'
                    : 'border-[#d4af37]/30 bg-[#1c160b] text-[#fde68a]'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${theme.id === 'apple' ? 'text-black' : theme.id === 'chesscom' ? 'text-white' : 'text-[#E63946]'}`} />
              <span className="whitespace-nowrap">DQR Wire</span>
            </div>
            <div className="relative flex-1 overflow-hidden py-2.5">
              <motion.div
                animate={tickerPaused ? undefined : { x: ['0%', '-50%'] }}
                transition={{
                  duration: Math.max(18, wireHeadlines.length * 7),
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="flex w-max items-center gap-8 px-4 font-mono text-xs whitespace-nowrap"
              >
                {[...wireHeadlines, ...wireHeadlines].map((item, idx) => (
                  <span
                    key={`${idx}-${item.slice(0, 16)}`}
                    className="inline-flex items-center gap-3"
                  >
                    <span className={theme.id === 'chesscom' ? 'text-[#81b64c]' : theme.id === 'apple' ? 'text-neutral-400' : 'text-[#d4af37]'}>◆</span>
                    <span>{item}</span>
                  </span>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      )}

      {!zenMode && sortedArchive.length > 0 && (
        <section
          aria-label="Broadsheet Archive Shelf"
          className={`mx-auto mb-8 max-w-5xl overflow-hidden rounded-2xl border p-5 shadow-[0_18px_50px_rgba(0,0,0,0.28)] ${theme.panelClass}`}
        >
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3.5 ${theme.sectionDividerClass}`}>
            <div className={`flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.18em] ${theme.accentTextClass}`}>
              <Archive className="h-4 w-4" />
              <span>
                The DQR Chronicle Folio Shelf ({sortedArchive.length + 1} Issues)
              </span>
            </div>
            {activeArchived && (
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 shadow hover:brightness-105 cursor-pointer transition-all ${theme.tabPillActiveClass} ${theme.tabActiveTextClass}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Current Edition</span>
              </button>
            )}
          </div>

          {/* 3D Perspective Shelf Display */}
          <div
            className="mt-5 flex items-end gap-4 overflow-x-auto px-2 pb-4 pt-3 no-scrollbar"
            style={{ perspective: '1200px' }}
          >
            {(
              [
                {
                  key: 'live',
                  archiveId: null as string | null,
                  isLive: true,
                  vol: edition.volumeLabel || 'LIVE',
                  date: edition.dateLabel || 'Current',
                  headline: edition.headline,
                  paperBg: edition.paperBg || '#F4EFE4',
                  inkColor: edition.inkColor || '#171411',
                  accentColor: edition.accentColor || '#8A1C1C',
                  imgUrl: edition.featuredImageUrl,
                },
                ...sortedArchive.map((item) => ({
                  key: item.id,
                  archiveId: item.id as string | null,
                  isLive: false,
                  vol: item.volumeLabel,
                  date: item.dateLabel,
                  headline: item.headline,
                  paperBg: item.paperBg || '#F4EFE4',
                  inkColor: item.inkColor || '#171411',
                  accentColor: item.accentColor || '#8A1C1C',
                  imgUrl: item.featuredImageUrl,
                })),
              ] as const
            ).map((folio) => {
              const isSelected = selectedArchiveId === folio.archiveId;
              return (
                <motion.button
                  key={folio.key}
                  type="button"
                  onClick={() => setSelectedArchiveId(folio.archiveId)}
                  whileHover={{
                    y: -12,
                    scale: 1.04,
                    rotateY: 0,
                    rotateX: 0,
                  }}
                  animate={{
                    y: isSelected ? -10 : 0,
                    scale: isSelected ? 1.03 : 0.97,
                    rotateY: isSelected ? 0 : -11,
                    rotateX: isSelected ? 0 : 4,
                  }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transformStyle: 'preserve-3d',
                    backgroundColor: folio.paperBg,
                    color: folio.inkColor,
                  }}
                  className={`group relative flex h-44 w-36 shrink-0 flex-col justify-between rounded-sm border p-2.5 text-left transition-shadow cursor-pointer ${
                    isSelected
                      ? 'border-[#f5dc82] ring-2 ring-[#d4af37] shadow-[0_18px_36px_rgba(212,175,55,0.34)]'
                      : 'border-black/35 shadow-[6px_10px_20px_rgba(0,0,0,0.55)] hover:ring-1 hover:ring-[#d4af37]/75'
                  }`}
                >
                  {/* Simulated folio binding spine */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/30 to-transparent"
                  />
                  {/* Top Brass / Live Ribbon */}
                  <div>
                    <div className="flex items-center justify-between gap-1 border-b border-current/25 pb-1">
                      <span
                        className="truncate font-mono text-[9px] font-extrabold uppercase tracking-wider"
                        style={{ color: folio.accentColor }}
                      >
                        {folio.vol}
                      </span>
                      {folio.isLive && (
                        <span className="inline-flex items-center gap-1 font-mono text-[8px] font-black uppercase text-rose-700">
                          <Newspaper className="h-2.5 w-2.5" />
                          <span>LIVE</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-display text-[11px] font-extrabold leading-snug line-clamp-3">
                      {folio.headline}
                    </p>
                  </div>

                  {/* Miniature Broadsheet Body / Photo Cutout */}
                  <div className="space-y-1.5">
                    {folio.imgUrl ? (
                      <div className="h-10 w-full overflow-hidden border border-current/25 bg-black/10">
                        <img
                          src={folio.imgUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover grayscale contrast-125 group-hover:grayscale-0 transition-all duration-300"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1 border-t border-current/15 pt-1.5 opacity-45">
                        <div className="h-1 w-full bg-current" />
                        <div className="h-1 w-4/5 bg-current" />
                        <div className="h-1 w-3/5 bg-current" />
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-current/20 pt-1 font-mono text-[8.5px] opacity-80">
                      <span className="truncate">{folio.date}</span>
                      {isSelected && (
                        <span
                          className="font-bold uppercase"
                          style={{ color: folio.accentColor }}
                        >
                          OPEN
                        </span>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Physical Mahogany + Brass Shelf Ledge */}
          <div
            aria-hidden="true"
            className="relative -mx-5 -mb-5 mt-0 h-4 border-t border-[#d4af37]/55 bg-gradient-to-b from-[#4c2e16] via-[#2c190a] to-[#140b04] shadow-[inset_0_2px_4px_rgba(255,220,130,0.2)]"
          >
            <div className="mx-auto h-[2px] w-11/12 bg-gradient-to-r from-transparent via-[#f5dc82]/50 to-transparent" />
          </div>
        </section>
      )}

      <AnimatePresence mode="wait">
        <motion.article
          key={`${activeArchived ? activeArchived.id : 'live-edition'}-${zenMode ? zenTone : 'classic'}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          style={{
            backgroundColor: zenPaperBg,
            color: zenInkColor,
          }}
          className={`dqr-preserve-theme mx-auto rounded-sm border transition-[max-width] duration-300 ${
            zenMode
              ? zenTone === 'night'
                ? 'max-w-3xl border-white/12 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.75)] sm:p-14'
                : 'max-w-3xl border-black/15 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.5)] sm:p-14'
              : 'max-w-5xl border-black/25 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:p-12'
          }`}
        >
          {activeArchived && (
            <div
              style={{ borderColor: zenAccentColor }}
              className="mb-5 flex flex-wrap items-center justify-between gap-2 border border-dashed bg-black/[0.04] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider"
            >
              <span>Archived Issue · {activeArchived.dateLabel}</span>
              <button
                type="button"
                onClick={() => setSelectedArchiveId(null)}
                style={{ color: displayedEdition.accentColor }}
                className="underline cursor-pointer"
              >
                Return to Live Issue
              </button>
            </div>
          )}

          {/* Front-Page Broadsheet Masthead */}
          <div
            style={{ borderColor: zenInkColor }}
            className={`border-b-4 pb-5 text-center ${
              zenMode ? 'border-b-2' : ''
            }`}
          >
            {/* Top Dispatch & Edition Index Rule */}
            <div
              className={`grid grid-cols-1 items-center gap-2 border-y py-2 font-mono text-[11px] tracking-[0.14em] uppercase sm:grid-cols-3 ${
                zenMode && zenTone === 'night'
                  ? 'border-white/15'
                  : 'border-black/25'
              }`}
            >
              <span className="opacity-75 sm:text-left">
                {displayedEdition.volumeLabel}
              </span>
              <span
                style={{ color: zenAccentColor }}
                className="font-bold tracking-[0.2em]"
              >
                Official District Broadsheet
              </span>
              <div className="flex items-center justify-center gap-3 sm:justify-end">
                <span className="opacity-75">{displayedEdition.dateLabel}</span>
                <button
                  type="button"
                  onClick={handleSavePng}
                  style={{ borderColor: zenAccentColor, color: zenAccentColor }}
                  className="inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase transition-colors hover:bg-black/5 cursor-pointer"
                >
                  {savedPng ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Download className="h-3 w-3" />
                  )}
                  <span>
                    {savingPng
                      ? 'Saving...'
                      : savedPng
                        ? 'Saved PNG'
                        : 'Save Edition PNG'}
                  </span>
                </button>
              </div>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className={`mt-5 font-display font-extrabold tracking-[0.06em] uppercase [text-wrap:balance] ${
                zenMode ? 'text-3xl sm:text-5xl' : 'text-4xl sm:text-6xl'
              }`}
            >
              {displayedEdition.masthead}
            </motion.h1>

            {!zenMode && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[11px] opacity-75">
                <span>Chief Dispatch · {displayedEdition.leadAuthor}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {Math.max(
                    1,
                    Math.round(
                      displayedEdition.leadBody
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean).length / 180
                    )
                  )}{' '}
                  min read
                </span>
                {displayedEdition.poll && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Reader Poll Active</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Animated Double Broadsheet Hairline */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            style={{ borderColor: zenAccentColor, transformOrigin: 'center' }}
            className="mt-1 border-b-2"
          />

          {/* Lead Story Broadsheet Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 text-center"
          >
            <p className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase opacity-65">
              Lead Dispatch
            </p>
            <h2
              style={{ color: zenAccentColor }}
              className="mx-auto mt-2 max-w-3xl font-display text-2xl leading-[1.12] font-extrabold uppercase sm:text-4xl [text-wrap:balance]"
            >
              {displayedEdition.headline}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl font-display text-base italic opacity-85 sm:text-lg">
              {displayedEdition.subheadline}
            </p>
          </motion.div>

          {/* Editorial Grid (collapses into focused 65-72ch reading column in Zen Mode) */}
          <div
            className={`mt-8 grid gap-8 border-t pt-8 ${
              zenMode && zenTone === 'night'
                ? 'border-white/15'
                : 'border-black/20'
            } ${zenMode ? 'grid-cols-1' : 'lg:grid-cols-12'}`}
          >
            {/* Main Column */}
            <div
              className={`space-y-5 ${
                zenMode
                  ? 'mx-auto w-full max-w-[68ch]'
                  : 'lg:col-span-8 lg:border-r lg:border-black/20 lg:pr-8'
              }`}
            >
              {displayedEdition.featuredImageUrl && (
                <figure className="overflow-hidden border border-black/30 bg-black/5">
                  <img
                    src={displayedEdition.featuredImageUrl}
                    alt={displayedEdition.headline}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] w-full object-cover"
                  />
                </figure>
              )}

              <p
                style={{ color: zenAccentColor }}
                className="font-mono text-xs font-bold tracking-wider uppercase"
              >
                {displayedEdition.leadAuthor}
              </p>

              <div
                className={`space-y-5 whitespace-pre-line ${
                  zenMode
                    ? 'text-[17px] leading-[1.85] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-none'
                    : 'text-[15px] leading-relaxed'
                }`}
              >
                {displayedEdition.leadBody}
              </div>
            </div>

            {/* Sidebar Column (quiet inline editorial companion in Zen Focus) */}
            <aside
              className={`flex flex-col justify-between gap-6 ${
                zenMode ? 'mx-auto w-full max-w-[68ch] border-t pt-6' : 'lg:col-span-4'
              } ${
                zenMode && zenTone === 'night'
                  ? 'border-white/15'
                  : zenMode
                    ? 'border-black/15'
                    : ''
              }`}
            >
              <div
                className={`border p-5 ${
                  zenMode && zenTone === 'night'
                    ? 'border-white/15 bg-white/[0.03]'
                    : 'border-black/25 bg-black/[0.03]'
                }`}
              >
                <h3
                  style={{ color: zenAccentColor }}
                  className={`border-b pb-2 font-display text-lg font-bold uppercase ${
                    zenMode && zenTone === 'night'
                      ? 'border-white/15'
                      : 'border-black/20'
                  }`}
                >
                  {displayedEdition.sideTitle}
                </h3>
                <p
                  className={`mt-3 whitespace-pre-line ${
                    zenMode
                      ? 'text-[15px] leading-[1.75]'
                      : 'text-sm leading-relaxed'
                  }`}
                >
                  {displayedEdition.sideBody}
                </p>
              </div>

              <blockquote
                style={{ borderColor: zenAccentColor }}
                className="border-y-2 py-5 text-center"
              >
                <p className="font-display text-lg italic leading-snug sm:text-xl">
                  “{displayedEdition.quoteText}”
                </p>
                <footer className="mt-2 font-mono text-xs font-semibold uppercase opacity-75">
                  — {displayedEdition.quoteAuthor}
                </footer>
              </blockquote>
            </aside>
          </div>

          {/* Interactive Reader Reactions & Quick Poll */}
          {(() => {
            const targetId = activeArchived ? activeArchived.id : 'live';
            const myReacts =
              displayedEdition.reactedBy?.[currentUserId] || [];
            const poll = displayedEdition.poll;
            const hasPoll =
              Boolean(poll?.question?.trim()) &&
              Array.isArray(poll?.options) &&
              poll.options.length >= 2;
            const myVoteIdx =
              hasPoll && poll?.votedBy && currentUserId in poll.votedBy
                ? poll.votedBy[currentUserId]
                : null;
            const totalPollVotes = hasPoll && poll
              ? poll.options.reduce(
                  (sum, _, i) => sum + (poll.votes?.[String(i)] || 0),
                  0
                )
              : 0;

            return (
              <div className="mt-8 grid gap-6 border-t-2 border-black/25 pt-6 lg:grid-cols-12">
                {/* Reader Reactions */}
                <div
                  className={
                    hasPoll ? 'lg:col-span-5' : 'lg:col-span-12'
                  }
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider uppercase opacity-75">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Reader Reactions</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {NEWSPAPER_REACTIONS.map((item) => {
                      const count =
                        displayedEdition.reactions?.[item.key] || 0;
                      const active = myReacts.includes(item.key);
                      const IconComp =
                        item.key === 'hype'
                          ? Flame
                          : item.key === 'insightful'
                            ? Lightbulb
                            : ThumbsUp;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onReactEdition?.(targetId, item.key)}
                          style={
                            active
                              ? {
                                  borderColor: displayedEdition.accentColor,
                                  backgroundColor: `${displayedEdition.accentColor}1c`,
                                }
                              : undefined
                          }
                          className={`inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'shadow-sm'
                              : 'border-black/25 bg-black/[0.03] hover:bg-black/[0.07]'
                          }`}
                        >
                          <IconComp className="h-3.5 w-3.5 opacity-80" />
                          <span>{item.emoji}</span>
                          <span>{item.label}</span>
                          <span className="font-mono font-bold tabular-nums opacity-80">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Edition Quick Poll */}
                {hasPoll && poll && (
                  <div className="border border-black/25 bg-black/[0.03] p-5 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-2">
                      <span
                        style={{ color: displayedEdition.accentColor }}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider uppercase"
                      >
                        <Vote className="h-3.5 w-3.5" />
                        <span>Chronicle Reader Poll</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-70 tabular-nums">
                        {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>

                    <p className="mt-3 font-display text-base font-bold sm:text-lg">
                      {poll.question}
                    </p>

                    <div className="mt-3 space-y-2">
                      {poll.options.map((opt, idx) => {
                        const count = poll.votes?.[String(idx)] || 0;
                        const pct =
                          totalPollVotes > 0
                            ? Math.round((count / totalPollVotes) * 100)
                            : 0;
                        const chosen = myVoteIdx === idx;
                        return (
                          <button
                            key={`${opt}-${idx}`}
                            type="button"
                            onClick={() => onVotePoll?.(targetId, idx)}
                            style={
                              chosen
                                ? { borderColor: displayedEdition.accentColor }
                                : undefined
                            }
                            className={`relative w-full overflow-hidden border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
                              chosen
                                ? 'bg-black/[0.06] font-bold'
                                : 'border-black/20 bg-white/35 hover:bg-black/[0.04]'
                            }`}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                backgroundColor: `${displayedEdition.accentColor}26`,
                              }}
                              className="pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300"
                            />
                            <div className="relative z-10 flex items-center justify-between gap-3">
                              <span className="inline-flex items-center gap-2">
                                {chosen && (
                                  <CheckCircle2
                                    style={{ color: displayedEdition.accentColor }}
                                    className="h-3.5 w-3.5 shrink-0"
                                  />
                                )}
                                <span>{opt}</span>
                              </span>
                              <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums opacity-80">
                                {pct}% ({count})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </motion.article>
      </AnimatePresence>
    </div>
  );
}
