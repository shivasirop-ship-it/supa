import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Award, Castle, Check, Download, Sparkles, Trophy } from 'lucide-react';
import {
  AchievementDef,
  DqrUser,
  DuelMatch,
  QuizRecord,
  RankDef,
  ShowcasePatternId,
  ShowcaseStatKey,
  Territory,
  TitleItem,
} from '../types';
import {
  DEFAULT_SHOWCASE_STATS,
  getAvatarFrameMeta,
  getProfileAccentMeta,
  getShowcaseBannerMeta,
  getShowcasePatternMeta,
  getUserMoodMeta,
  SHOWCASE_STAT_OPTIONS,
} from '../data/presets';
import { TitleBadge } from './TitleBadge';
import { RankSealBadge } from './RankSealBadge';
import { RoleCrestBadge } from './MemberIdentityBadges';
import {
  downloadShowcaseCardPng,
  resolveQuizMvp,
  ShowcaseStatDisplay,
} from '../utils/cardExportHelpers';
import { computeAllDuelElos, STARTING_DUEL_ELO } from '../utils/duelHelpers';
import { parseReportQuestionsStudied } from '../utils/yearEndHelpers';

interface ShowcaseMemberCardProps {
  user: DqrUser;
  users?: DqrUser[];
  rank: RankDef;
  title?: TitleItem;
  achievements: AchievementDef[];
  levelProgressRatio: number;
  quizzes?: QuizRecord[];
  territories?: Territory[];
  duelMatches?: DuelMatch[];
  onInspect?: () => void;
  compact?: boolean;
}

export function resolveShowcaseStatsForUser(params: {
  user: DqrUser;
  users?: DqrUser[];
  quizzes?: QuizRecord[];
  territories?: Territory[];
  duelMatches?: DuelMatch[];
}): ShowcaseStatDisplay[] {
  const { user, users = [], quizzes = [], territories = [], duelMatches = [] } = params;
  const selectedKeys: ShowcaseStatKey[] =
    user.showcaseStats && user.showcaseStats.length > 0
      ? user.showcaseStats.slice(0, 3)
      : DEFAULT_SHOWCASE_STATS;

  const eloLedger =
    duelMatches.length > 0 && users.length > 0
      ? computeAllDuelElos(duelMatches, users)
      : null;
  const userElo = eloLedger?.profiles[user.id];
  const peakElo = userElo?.peakElo ?? STARTING_DUEL_ELO;

  const heldTerritories = territories.filter(
    (t) => t.currentHolderUserId === user.id
  ).length;

  const targetName = user.fullName.trim().toLowerCase();
  const quizzesWon = quizzes.filter(
    (q) =>
      q.position === '1st' &&
      q.players.some((p) => p.trim().toLowerCase() === targetName)
  ).length;

  const quizMvps = quizzes.filter((q) => {
    const mvp = resolveQuizMvp(q);
    return mvp ? mvp.trim().toLowerCase() === targetName : false;
  }).length;

  const qStudied = parseReportQuestionsStudied(
    user.reportCard?.totalQuestionsStudied
  );

  return selectedKeys.map((key) => {
    const meta =
      SHOWCASE_STAT_OPTIONS.find((o) => o.key === key) ||
      SHOWCASE_STAT_OPTIONS[0];
    let value = '0';
    switch (key) {
      case 'peakElo':
        value = `${peakElo}`;
        break;
      case 'streak':
        value = `${user.streak}d`;
        break;
      case 'territories':
        value = `${heldTerritories}`;
        break;
      case 'quizzesWon':
        value = `${quizzesWon}`;
        break;
      case 'quizMvps':
        value = `${quizMvps}`;
        break;
      case 'questionsStudied':
        value = qStudied.toLocaleString();
        break;
      case 'totalXp':
        value = user.xp.toLocaleString();
        break;
      case 'level':
        value = `Lv.${user.level}`;
        break;
    }
    return {
      key,
      label: meta.shortLabel,
      value,
    };
  });
}

export function ShowcaseMemberCard({
  user,
  users = [],
  rank,
  title,
  achievements,
  levelProgressRatio,
  quizzes = [],
  territories = [],
  duelMatches = [],
  onInspect,
  compact = false,
}: ShowcaseMemberCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 30, active: false });
  const cardRef = useRef<HTMLDivElement | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6.5, -6.5]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-7.5, 7.5]), {
    stiffness: 260,
    damping: 22,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
    setGlarePos({
      x: Math.round((nx + 0.5) * 100),
      y: Math.round((ny + 0.5) * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setGlarePos((prev) => ({ ...prev, active: false }));
  };

  const accent = getProfileAccentMeta(user.profileAccent);
  const frame = getAvatarFrameMeta(user.equippedFrameId);
  const banner = getShowcaseBannerMeta(user.equippedBannerId);
  const motto = (user.mottoText || '').trim();
  const patternId: ShowcasePatternId = user.showcasePattern || 'obsidian-weave';
  const pattern = getShowcasePatternMeta(patternId);
  const mood = getUserMoodMeta(user.mood);

  const pinnedStats = resolveShowcaseStatsForUser({
    user,
    users,
    quizzes,
    territories,
    duelMatches,
  });

  const equippedAchList = user.equippedAchievementIds
    .map((aid) => achievements.find((a) => a.id === aid))
    .filter((a): a is AchievementDef => Boolean(a))
    .slice(0, 2);

  const ringSize = compact ? 68 : 76;
  const strokeWidth = 4;
  const radius = (ringSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedRatio = Math.max(0.04, Math.min(1, levelProgressRatio));
  const strokeDashoffset = circumference * (1 - clampedRatio);

  const handleDownloadPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    const ok = await downloadShowcaseCardPng({
      user,
      rank,
      title,
      frame,
      banner: user.equippedBannerId ? banner : null,
      pattern: patternId,
      accentHex: accent.primaryHex,
      levelProgressRatio: clampedRatio,
      pinnedStats,
      achievementTitles: equippedAchList.map((a) => a.title),
    });
    setDownloading(false);
    if (ok) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 1800);
    }
  };

  return (
    <div style={{ perspective: 1000 }}>
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        whileHover={onInspect ? { y: -4, scale: 1.012 } : { scale: 1.008 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={onInspect}
        role={onInspect ? 'button' : undefined}
        tabIndex={onInspect ? 0 : undefined}
        onKeyDown={
          onInspect
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onInspect();
                }
              }
            : undefined
        }
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          borderColor: glarePos.active
            ? frame?.ringColorHex || '#FCA5A5'
            : `${accent.primaryHex}60`,
          background: `linear-gradient(135deg, ${pattern.previewHexA}, ${pattern.previewHexB})`,
          boxShadow: `0 20px 54px rgba(0,0,0,0.5), 0 0 28px ${rank.color}30, inset 0 0 0 1px ${rank.color}2b`,
        }}
        className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-5 text-left transition-colors ${
          onInspect ? 'cursor-pointer' : ''
        }`}
      >
        {/* Rank-Aura Top Hairline Glow */}
        <div
          aria-hidden="true"
          style={{
            background: `linear-gradient(90deg, transparent, ${rank.color}aa, transparent)`,
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] z-20"
        />

        {/* Pattern texture overlay */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage: pattern.overlayStyle,
            backgroundSize:
              patternId === 'gold-lattice' ? '22px 22px' : undefined,
          }}
          className="pointer-events-none absolute inset-0 opacity-90"
        />

        {/* Interactive Holographic Metallic Foil Sheen */}
        <div
          aria-hidden="true"
          style={{
            opacity: glarePos.active ? 1 : 0,
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.22) 0%, rgba(252,165,165,0.14) 24%, rgba(212,175,55,0.10) 48%, transparent 72%)`,
          }}
          className="pointer-events-none absolute inset-0 z-20 mix-blend-screen transition-opacity duration-300"
        />

        {/* Subtle metallic edge bevel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10 group-hover:ring-[#FCA5A5]/30 transition-all duration-300"
        />

        {/* Accent ambient glow */}
        <div
          aria-hidden="true"
          style={{ backgroundColor: `${(user.equippedBannerId ? banner.accentHex : accent.primaryHex)}24` }}
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-2xl"
        />

      {/* Custom Showcase Banner Header Strip */}
      {user.equippedBannerId && (
        <div
          style={{
            background: banner.gradientCss,
            borderColor: `${banner.accentHex}40`,
          }}
          className="relative z-10 -mx-5 -mt-5 mb-4 flex items-center justify-between gap-2 border-b px-5 py-2"
        >
          <span
            style={{ color: banner.accentHex }}
            className="font-mono text-[10px] font-bold tracking-[0.16em] uppercase"
          >
            ✦ {banner.name}
          </span>
          <span
            style={{
              borderColor: `${banner.accentHex}55`,
              color: banner.accentHex,
            }}
            className="rounded border bg-black/30 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase"
          >
            {banner.badgeLabel}
          </span>
        </div>
      )}

      {/* Top Row: Avatar Ring + Identity + Rank */}
      <div className="relative z-10 flex items-start gap-4">
        <div
          style={{ width: ringSize, height: ringSize }}
          className="relative flex shrink-0 items-center justify-center"
        >
          {/* Optional Shop Frame Outer Aura */}
          {frame && (
            <motion.div
              animate={{ opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 2.8, repeat: Infinity }}
              style={{
                background: frame.borderGradient,
                boxShadow: frame.glowCss,
              }}
              className="absolute -inset-1 rounded-full p-[2px]"
            >
              <div className="h-full w-full rounded-full bg-[#100B10]/90" />
            </motion.div>
          )}

          {/* Circular SVG XP Level Ring */}
          <svg
            width={ringSize}
            height={ringSize}
            className="absolute inset-0 -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={strokeWidth}
            />
            <motion.circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={frame?.ringColorHex || accent.primaryHex}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>

          {/* Avatar inner image */}
          <div className="relative z-10 h-[calc(100%-12px)] w-[calc(100%-12px)] overflow-hidden rounded-full bg-[#1a1026]">
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-lg font-bold text-[#fde68a]">
                {user.fullName.charAt(0)}
              </div>
            )}
          </div>

          <span
            style={{ backgroundColor: accent.primaryHex }}
            className="absolute -bottom-1 z-20 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#0b0714] shadow"
          >
            Lv.{user.level}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h3 className="truncate font-display text-lg font-bold text-white group-hover:text-[#fde68a]">
              {user.fullName}
            </h3>
            <RankSealBadge rank={rank} variant="compact" />
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <p className="truncate font-mono text-[11px] text-[#D4D4D8]/80">
              @{user.username}
              {frame ? ` · ${frame.name}` : ''}
            </p>
            <RoleCrestBadge role={user.role} compact />
          </div>

          {/* Equipped Title + Mood + Open for 1v1 */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {title && <TitleBadge title={title} size="sm" />}
            {mood && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${mood.chipClass}`}
              >
                <span>{mood.emoji}</span>
                <span>{mood.label}</span>
              </span>
            )}
            {user.openForDuel && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                ⚡ 1v1 Ready
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Pinned 3 Highlight Stats */}
      <div className="relative z-10 mt-4 grid grid-cols-3 gap-2">
        {pinnedStats.map((stat) => (
          <div
            key={stat.key}
            className="rounded-xl border border-white/10 bg-black/35 px-2.5 py-2 text-center backdrop-blur-sm"
          >
            <span className="block truncate font-mono text-[9px] font-semibold tracking-wider text-[#D4D4D8]/75 uppercase">
              {stat.label}
            </span>
            <span className="mt-0.5 block truncate font-mono text-sm font-extrabold text-white tabular-nums">
              {stat.value}
            </span>
          </div>
        ))}
      </div>

      {/* Custom Motto Marquee Bar */}
      {motto && (
        <div
          style={{
            borderColor: `${user.equippedBannerId ? banner.accentHex : accent.primaryHex}35`,
          }}
          className="relative z-10 mt-3 overflow-hidden rounded-xl border bg-black/40 px-3 py-1.5"
        >
          {motto.length > 34 ? (
            <motion.div
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              className="flex w-max items-center gap-6 whitespace-nowrap font-display text-[11px] italic text-[#fde68a]"
            >
              <span>“{motto}”</span>
              <span className="text-white/30">✦</span>
              <span>“{motto}”</span>
              <span className="text-white/30">✦</span>
            </motion.div>
          ) : (
            <p className="truncate text-center font-display text-[11px] italic text-[#fde68a]">
              “{motto}”
            </p>
          )}
        </div>
      )}

      {/* Custom Career Spotlight Pin */}
      {user.spotlightPin && (
        <div
          style={{
            borderColor: `${user.equippedBannerId ? banner.accentHex : accent.primaryHex}40`,
          }}
          className="relative z-10 mt-3 flex items-center gap-2.5 rounded-xl border bg-black/45 px-3 py-2"
        >
          <span
            style={{
              color: user.equippedBannerId ? banner.accentHex : accent.primaryHex,
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5"
          >
            {user.spotlightPin.kind === 'territory' ? (
              <Castle className="h-3.5 w-3.5" />
            ) : (
              <Trophy className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] font-bold tracking-[0.14em] text-[#f5dc82]/85 uppercase">
              {user.spotlightPin.kind === 'territory'
                ? 'Territory Spotlight'
                : 'Career Spotlight'}
            </p>
            <p className="truncate text-xs font-semibold text-white">
              {user.spotlightPin.title}{' '}
              <span className="font-mono text-[10px] font-normal text-neutral-300">
                · {user.spotlightPin.subtitle}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Bottom Row: Achievements + PNG Export & Online Status */}
      <div className="relative z-10 mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {equippedAchList.length > 0 ? (
            equippedAchList.map((ach) => (
              <span
                key={ach.id}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4af37]/30 bg-black/35 px-2 py-0.5 text-[10px] font-medium text-[#fde68a]"
              >
                <Award className="h-3 w-3 shrink-0" />
                <span className="max-w-[110px] truncate">{ach.title}</span>
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] text-white/45">
              <Sparkles className="h-3 w-3" />
              <span>{pattern.name}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-[10px] ${
              user.isOnline ? 'text-emerald-300' : 'text-neutral-400'
            }`}
          >
            {user.isOnline ? '● Online' : user.lastLoggedIn}
          </span>
          <button
            type="button"
            onClick={handleDownloadPng}
            title="Download Showcase Card as PNG"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/45 px-2 py-1 font-mono text-[10px] font-bold text-[#fde68a] transition-colors hover:border-[#d4af37] hover:bg-[#d4af37]/15 cursor-pointer"
          >
            {downloaded ? (
              <Check className="h-3 w-3 text-emerald-300" />
            ) : (
              <Download className="h-3 w-3" />
            )}
            <span>{downloading ? '...' : downloaded ? 'Saved' : 'PNG'}</span>
          </button>
        </div>
      </div>
      </motion.div>
    </div>
  );
}
