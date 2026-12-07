import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  LineChart,
  Newspaper,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  DqrUser,
  IntroSettings,
  NewspaperEdition,
  QuizRecord,
  Territory,
} from '../types';
import { GoldParticles } from './GoldParticles';
import { FounderGoldenSilhouette, WhatsAppContactBox } from './Crowns';
import { BentoStatsSparklines } from './BentoStatsSparklines';
import { WHATSAPP_NUMBER, WHATSAPP_URL } from '../data/initialData';
import { useClubTheme } from '../utils/clubTheme';

interface IntroductionPageProps {
  settings: IntroSettings;
  isLoggedIn: boolean;
  onGetStarted: () => void;
  onGoHallOfFame: () => void;
  latestNewspaper?: NewspaperEdition;
  onGoNewspaper?: () => void;
  focusSection?: 'home' | 'about';
  quizzes?: QuizRecord[];
  users?: DqrUser[];
  territories?: Territory[];
}

const PROVIDE_BUBBLES = [
  {
    id: 'material',
    title: 'Personalized Studying Material',
    description:
      'Focused daily quiz briefs and curated academic notes tailored to build steady retention without overwhelm.',
    icon: BookOpen,
    gradient: 'from-[#f8e6a0]/16 via-[#d4af37]/8 to-transparent',
    borderColor: 'border-[#f5dc82]/35 hover:border-[#f5dc82]/75',
    glowShadow: 'hover:shadow-[0_18px_48px_rgba(245,220,130,0.20)]',
    iconBg: 'bg-[#f5dc82]/14 text-[#f8e6a0]',
    floatDelay: 0,
    floatDuration: 5.2,
  },
  {
    id: 'tracking',
    title: 'Performance Tracking',
    description:
      'Measure accuracy, consistency streaks, and ranking progression across every quiz session over time.',
    icon: LineChart,
    gradient: 'from-[#e6b83a]/16 via-[#b8861b]/8 to-transparent',
    borderColor: 'border-[#d4af37]/35 hover:border-[#f0c75e]/75',
    glowShadow: 'hover:shadow-[0_18px_48px_rgba(212,175,55,0.22)]',
    iconBg: 'bg-[#d4af37]/15 text-[#f0c75e]',
    floatDelay: 0.4,
    floatDuration: 5.8,
  },
  {
    id: 'accountability',
    title: 'Accountability',
    description:
      'A structured daily habit loop that keeps you showing up for a few intentional minutes instead of cramming.',
    icon: ShieldCheck,
    gradient: 'from-[#f0a830]/16 via-[#a86d14]/8 to-transparent',
    borderColor: 'border-[#e0a238]/35 hover:border-[#f5b94c]/75',
    glowShadow: 'hover:shadow-[0_18px_48px_rgba(224,162,56,0.22)]',
    iconBg: 'bg-[#e0a238]/15 text-[#f7c568]',
    floatDelay: 0.8,
    floatDuration: 5.5,
  },
  {
    id: 'competition',
    title: 'Competition',
    description:
      'Climb transparent rankings alongside driven peers and sharpen composure for district-level academic stages.',
    icon: Trophy,
    gradient: 'from-[#d99b4e]/16 via-[#8c5a18]/8 to-transparent',
    borderColor: 'border-[#c98b3e]/35 hover:border-[#e6aa5c]/75',
    glowShadow: 'hover:shadow-[0_18px_48px_rgba(201,139,62,0.22)]',
    iconBg: 'bg-[#c98b3e]/15 text-[#f2be79]',
    floatDelay: 1.2,
    floatDuration: 6.1,
  },
];

export function IntroductionPage({
  settings,
  isLoggedIn,
  onGetStarted,
  onGoHallOfFame,
  latestNewspaper,
  onGoNewspaper,
  quizzes = [],
  users = [],
  territories = [],
}: IntroductionPageProps) {
  const { theme } = useClubTheme();
  const [termsOpen, setTermsOpen] = useState(false);
  const [newsStripDismissed, setNewsStripDismissed] = useState(false);

  useEffect(() => {
    if (!termsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTermsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [termsOpen]);

  const headlineWords = ['Small', 'Actions', 'Accumulate'];

  return (
    <div className={theme.surfacePrimaryClass}>
      {/* NEWSPAPER BREAKING-NEWS DISPATCH STRIP */}
      <AnimatePresence>
        {latestNewspaper && !newsStripDismissed && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={`px-4 py-2.5 sm:px-8 ${theme.newsStripClass}`}
          >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${
                    theme.id === 'apple'
                      ? 'border-black bg-black text-white'
                      : theme.id === 'chesscom'
                        ? 'border-[#81b64c]/60 bg-[#81b64c]/20 text-[#d9f99d]'
                        : theme.isLight
                          ? 'border-[#9f1d2c]/45 bg-[#9f1d2c]/10 text-[#9f1d2c]'
                          : 'border-[#E63946]/50 bg-[#E63946]/20 text-[#FCA5A5]'
                  }`}
                >
                  <Newspaper className="h-3 w-3" />
                  <span>{latestNewspaper.volumeLabel || 'CHRONICLE'}</span>
                </span>
                <p className="truncate text-xs font-medium sm:text-sm">
                  <span className={`font-display font-bold ${theme.accentTextClass}`}>
                    {latestNewspaper.headline}
                  </span>
                  {latestNewspaper.dateLabel && (
                    <span className={`ml-2 hidden font-mono text-[11px] md:inline ${theme.mutedTextClass}`}>
                      · {latestNewspaper.dateLabel}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onGoNewspaper && (
                  <button
                    type="button"
                    onClick={onGoNewspaper}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
                  >
                    <span>Read Chronicle</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNewsStripDismissed(true)}
                  aria-label="Dismiss headline strip"
                  className="rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. HERO SECTION */}
      <section
        id="intro-hero"
        className={`relative flex min-h-[84vh] items-center justify-center overflow-hidden border-b px-5 py-24 sm:px-8 ${theme.sectionDividerClass} ${
          theme.id === 'chesscom' ? 'dqr-chess-board-subtle' : ''
        }`}
      >
        {/* Ambient radial backdrop */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${theme.heroBackdropStyle}`}
        />
        <GoldParticles />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className={`font-mono text-xs tracking-[0.22em] uppercase ${theme.accentTextClass}`}
          >
            Dijan Quiz Rankings · Daily Academic Discipline
          </motion.p>

          <h1
            className="mt-5 font-display text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-6xl lg:text-[4.25rem]"
            style={{ textWrap: 'balance' }}
          >
            {headlineWords.map((word, index) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{
                  duration: 0.7,
                  delay: 0.12 + index * 0.14,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="gold-shimmer-text mr-3 inline-block last:mr-0"
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className={`mx-auto mt-7 max-w-2xl text-base leading-relaxed sm:text-lg ${theme.bodyTextClass}`}
          >
            DQR — Dijan Quiz Rankings — is a platform that seeks to provide a few
            minutes for quiz or academics each day to make the journey easier,
            rather than piling everything on one day.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              onClick={onGetStarted}
              className={`group sheen-hover inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-bold tracking-wide transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryCtaClass}`}
            >
              <span>{isLoggedIn ? 'Enter Hall of Fame' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={onGoHallOfFame}
              className={`inline-flex items-center gap-2 rounded-xl border px-6 py-3.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${theme.secondaryCtaClass}`}
            >
              <span>Explore Hall of Fame</span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* 1.5 INTERACTIVE BENTO STATS & SPARKLINES */}
      {(quizzes.length > 0 || users.length > 0) && (
        <BentoStatsSparklines
          variant="home"
          quizzes={quizzes}
          users={users}
          territories={territories}
          onNavigateHallOfFame={onGoHallOfFame}
        />
      )}

      {/* 2. ABOUT / ORIGIN SECTION */}
      <section
        id="about-section"
        className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12"
        >
          {/* Founder Portrait Slot */}
          <div className="lg:col-span-5">
            <div
              className={`relative h-full min-h-[340px] overflow-hidden rounded-2xl border shadow-[0_20px_60px_rgba(0,0,0,0.45)] ${
                theme.id === 'apple'
                  ? 'border-[#d2d2d7] bg-[#1d1d1f] shadow-[0_20px_50px_rgba(0,0,0,0.12)]'
                  : theme.id === 'chesscom'
                    ? 'border-[#81b64c]/40 bg-[#262522]'
                    : 'border-[#d4af37]/30 bg-[#100f0c]'
              }`}
            >
              {settings.founderPhotoUrl ? (
                <img
                  src={settings.founderPhotoUrl}
                  alt={`Founder ${settings.founderName}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <FounderGoldenSilhouette />
              )}

              {/* Bottom caption scrim */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-6">
                <p
                  className={`font-mono text-xs tracking-wider ${
                    theme.id === 'apple'
                      ? 'text-neutral-300'
                      : theme.id === 'chesscom'
                        ? 'text-[#a3d160]'
                        : 'text-[#d4af37]'
                  }`}
                >
                  Founder · Established {settings.establishedDate}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-white">
                  {settings.founderName}
                </p>
              </div>
            </div>
          </div>

          {/* Origin Story & Mission */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className={`font-mono text-xs tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
              Origin & Philosophy
            </p>
            <h2
              className={`mt-3 font-display text-3xl leading-tight font-bold sm:text-4xl ${theme.headingClass}`}
              style={{ textWrap: 'balance' }}
            >
              {settings.aboutHeadline}
            </h2>

            <div className={`mt-5 flex flex-wrap items-center gap-3 text-xs font-medium ${theme.mutedTextClass}`}>
              <span>Established {settings.establishedDate}</span>
              <span aria-hidden="true">·</span>
              <span>Founder: {settings.founderName}</span>
            </div>

            <p className={`mt-6 text-base leading-relaxed ${theme.bodyTextClass}`}>
              {settings.aboutText}
            </p>

            <div className={`mt-8 rounded-xl border p-5 ${theme.cardClass}`}>
              <p className={`font-display text-lg italic ${theme.accentTextClass}`}>
                “{settings.missionLine}”
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 3. WHAT DQR PROVIDES — STAR SECTION */}
      <section className={`relative overflow-hidden border-y px-5 py-20 sm:px-8 sm:py-24 ${theme.sectionDividerClass} ${theme.surfaceMutedClass}`}>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${theme.heroBackdropStyle}`}
        />

        <div className="relative z-10 mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className={`font-mono text-xs tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
              Four Pillars of Daily Mastery
            </p>
            <h2 className={`mt-3 font-display text-3xl font-bold sm:text-4xl ${theme.headingClass}`}>
              What DQR Provides
            </h2>
            <p className={`mt-3 text-sm leading-relaxed sm:text-base ${theme.mutedTextClass}`}>
              Every pillar works together so small daily sessions turn into lasting
              confidence and measurable results.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROVIDE_BUBBLES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 28, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <motion.div
                    animate={{ y: [0, -7, 0] }}
                    transition={{
                      duration: item.floatDuration,
                      delay: item.floatDelay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    whileHover={{ y: -10, scale: 1.02 }}
                    className={`group relative flex h-full flex-col justify-between rounded-[28px] border p-7 transition-all duration-300 ${
                      theme.id === 'apple'
                        ? 'border-[#d2d2d7] bg-[#ffffff] text-[#1d1d1f] shadow-[0_8px_28px_rgba(0,0,0,0.05)] hover:border-[#000000] hover:shadow-[0_18px_44px_rgba(0,0,0,0.1)]'
                        : theme.id === 'chesscom'
                          ? 'border-white/10 bg-[#262522] text-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] hover:border-[#81b64c]/70 hover:shadow-[0_18px_42px_rgba(129,182,76,0.16)]'
                          : theme.isLight
                            ? 'border-[#9a6b16]/30 bg-[#fcf8ef] text-[#1f1810] shadow-[0_14px_38px_rgba(68,48,18,0.09)] hover:border-[#9f1d2c]/60'
                            : theme.id === 'emerald'
                              ? 'border-[#34d399]/30 bg-[#09221a]/95 text-[#eef6f1] hover:border-[#6ee7b7]/70 hover:shadow-[0_18px_48px_rgba(52,211,153,0.18)]'
                              : `bg-gradient-to-b ${item.gradient} ${item.borderColor} ${item.glowShadow} bg-[#11100d]/90`
                    }`}
                  >
                    <div>
                      <div
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-transform duration-300 group-hover:scale-110 ${
                          theme.id === 'apple'
                            ? 'border-black bg-black text-white'
                            : theme.id === 'chesscom'
                              ? 'border-[#81b64c]/40 bg-[#81b64c]/18 text-[#a3d160]'
                              : theme.isLight
                                ? 'border-[#9a6b16]/30 bg-[#f2e4c7] text-[#8a5b0c]'
                                : theme.id === 'emerald'
                                  ? 'border-[#34d399]/30 bg-[#10b981]/15 text-[#6ee7b7]'
                                  : `border-white/10 ${item.iconBg}`
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className={`mt-5 font-display text-xl font-semibold leading-snug ${theme.headingClass}`}>
                        {item.title}
                      </h3>
                      <p className={`mt-3 text-sm leading-relaxed ${theme.bodyTextClass}`}>
                        {item.description}
                      </p>
                    </div>

                    <div
                      className={`mt-6 h-px w-full bg-gradient-to-r to-transparent ${
                        theme.id === 'apple'
                          ? 'from-black/30 via-black/10'
                          : theme.id === 'chesscom'
                            ? 'from-[#81b64c]/55 via-[#81b64c]/15'
                            : theme.isLight
                              ? 'from-[#9a6b16]/45 via-[#9a6b16]/15'
                              : theme.id === 'emerald'
                                ? 'from-[#34d399]/45 via-[#34d399]/10'
                                : 'from-[#d4af37]/40 via-[#d4af37]/10'
                      }`}
                    />
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. FINAL CTA BANNER + WHATSAPP CONTACT ADMIN */}
      <section
        id="contact-section"
        className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className={`relative overflow-hidden rounded-3xl border p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.22)] sm:p-14 ${theme.cardClass}`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full blur-3xl ${
              theme.id === 'apple'
                ? 'bg-black/5'
                : theme.id === 'chesscom'
                  ? 'bg-[#81b64c]/18'
                  : 'bg-[#d4af37]/15'
            }`}
          />

          <h2 className={`relative z-10 font-display text-3xl font-bold sm:text-5xl ${theme.headingClass}`}>
            Ready to build the habit?
          </h2>
          <p className={`relative z-10 mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${theme.bodyTextClass}`}>
            Log in with your DQR username and 4–9 digit PIN, or message the
            admin directly on WhatsApp to request your account.
          </p>

          <div className="relative z-10 mt-9 flex flex-col items-center justify-center gap-5 sm:flex-row">
            <button
              type="button"
              onClick={onGetStarted}
              className={`group sheen-hover inline-flex items-center gap-2.5 rounded-xl px-8 py-4 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${theme.primaryCtaClass}`}
            >
              <span>{isLoggedIn ? 'Open Hall of Fame' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            <WhatsAppContactBox />
          </div>
        </motion.div>
      </section>

      {/* 5. FOOTER */}
      <footer className={`px-5 py-10 sm:px-8 ${theme.footerClass}`}>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className={`font-display text-xl font-bold tracking-wider ${theme.accentTextClass}`}>
              DQR
            </span>
            <span className="text-xs opacity-80">
              Dijan Quiz Rankings · Est. {settings.establishedDate}
            </span>
          </div>

          <nav className="flex items-center gap-6 text-xs font-medium">
            <a
              href="#about-section"
              className="transition-colors hover:opacity-100 opacity-85"
            >
              About
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-emerald-500 opacity-85"
            >
              Contact ({WHATSAPP_NUMBER})
            </a>
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="transition-colors hover:opacity-100 opacity-85 cursor-pointer"
            >
              Terms
            </button>
          </nav>

          <p className="text-xs opacity-70">
            © 2026 DQR. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Terms Modal */}
      <AnimatePresence>
        {termsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setTermsOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${theme.cardClass}`}
            >
              <div className={`flex items-center justify-between border-b pb-4 ${theme.sectionDividerClass}`}>
                <h3 className={`font-display text-xl font-bold ${theme.headingClass}`}>
                  DQR Terms & Account Policy
                </h3>
                <button
                  type="button"
                  onClick={() => setTermsOpen(false)}
                  aria-label="Close terms"
                  className="rounded-lg p-1.5 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className={`mt-4 space-y-3 text-sm leading-relaxed ${theme.bodyTextClass}`}>
                <p>
                  1. Accounts on DQR are created exclusively by the platform
                  administrator. Public self-registration is disabled to preserve
                  verified student standings.
                </p>
                <p>
                  2. Hall of Fame records reflect verified district-level quiz
                  appearances and external competition placements managed by the
                  DQR admin team.
                </p>
                <p>
                  3. For account provisioning or record inquiries, contact the
                  administrator via WhatsApp at {WHATSAPP_NUMBER}.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
