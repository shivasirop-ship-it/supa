import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  DqrUser,
  DuelMatch,
  QuizRecord,
  RankDef,
  Territory,
} from '../types';
import { YearlyUserRecord } from '../utils/yearEndHelpers';
import { getProfileAccentMeta } from '../data/presets';

interface SeasonPassportSectionProps {
  currentUser: DqrUser;
  ranks: RankDef[];
  quizzes: QuizRecord[];
  territories: Territory[];
  bsYears: string[];
  duelMatches: DuelMatch[];
  yearlyRecords: Record<string, YearlyUserRecord>;
}

function userMatchesPlayer(user: DqrUser, playerName: string): boolean {
  const p = playerName.trim().toLowerCase();
  if (!p) return false;
  const full = user.fullName.trim().toLowerCase();
  const uname = user.username.trim().toLowerCase();
  const first = full.split(/\s+/)[0] || '';
  return p === full || p === uname || (first.length >= 3 && p === first);
}

interface VisaStampDef {
  id: string;
  label: string;
  sublabel: string;
  color: string;
  rotateDeg: number;
  shape: 'circle' | 'octagon';
}

export function SeasonPassportSection({
  currentUser,
  ranks,
  quizzes,
  territories,
  bsYears,
  duelMatches,
  yearlyRecords,
}: SeasonPassportSectionProps) {
  const currentRank =
    ranks.find((r) => r.id === currentUser.rankId) || ranks[ranks.length - 1];
  const [expandedYear, setExpandedYear] = useState<string | null>(
    () => bsYears[bsYears.length - 1] || null
  );

  const stats = useMemo(() => {
    const myQuizzes = quizzes.filter((q) =>
      q.players.some((p) => userMatchesPlayer(currentUser, p))
    );
    const firstPlaces = myQuizzes.filter((q) => q.position === '1st').length;
    const podiums = myQuizzes.filter((q) =>
      ['1st', '2nd', '3rd'].includes(q.position)
    ).length;

    const myTerritoriesNow = territories.filter(
      (t) => t.currentHolderUserId === currentUser.id
    );
    let totalCaptures = 0;
    let totalDefeats = 0;
    for (const t of territories) {
      for (const h of t.history) {
        if (h.holderUserId === currentUser.id) {
          totalCaptures += 1;
          if (h.result === 'Defeated') totalDefeats += 1;
        }
      }
    }

    const myDuels = duelMatches.filter(
      (m) =>
        m.status === 'completed' &&
        (m.challengerId === currentUser.id || m.opponentId === currentUser.id)
    );
    const duelWins = myDuels.filter((m) => m.winnerId === currentUser.id).length;
    const duelDraws = myDuels.filter((m) => m.winnerId === 'draw').length;
    const duelLosses = myDuels.length - duelWins - duelDraws;
    const duelWinRate =
      myDuels.length > 0 ? Math.round((duelWins / myDuels.length) * 100) : 0;

    const yearSet = new Set<string>(bsYears);
    for (const q of myQuizzes) {
      if (q.yearBS) yearSet.add(q.yearBS);
    }
    const orderedYears = Array.from(yearSet).sort(
      (a, b) => Number(b) - Number(a)
    );

    const seasonTimeline = orderedYears.map((yr) => {
      const yrQuizzes = myQuizzes.filter((q) => q.yearBS === yr);
      const wins = yrQuizzes.filter((q) => q.position === '1st').length;
      const top3 = yrQuizzes.filter((q) =>
        ['1st', '2nd', '3rd'].includes(q.position)
      ).length;
      const avgRating =
        yrQuizzes.length > 0
          ? (
              yrQuizzes.reduce(
                (acc, q) =>
                  acc +
                  (q.playerRatings?.[currentUser.fullName] ?? q.rating ?? 0),
                0
              ) / yrQuizzes.length
            ).toFixed(1)
          : '—';
      return {
        yearBS: yr,
        played: yrQuizzes.length,
        wins,
        top3,
        avgRating,
        quizzes: yrQuizzes,
      };
    });

    const currentYear = new Date().getFullYear();
    const annualRec = yearlyRecords[`${currentYear}:${currentUser.id}`];
    const startRank =
      (annualRec && ranks.find((r) => r.id === annualRec.startRankId)) ||
      currentRank;

    const questionsStudiedNum = Number(
      String(currentUser.reportCard?.totalQuestionsStudied || '0').replace(
        /[^\d]/g,
        ''
      )
    );

    return {
      totalQuizzes: myQuizzes.length,
      firstPlaces,
      podiums,
      heldTerritoriesCount: myTerritoriesNow.length,
      totalCaptures,
      totalDefeats,
      duelTotal: myDuels.length,
      duelWins,
      duelDraws,
      duelLosses,
      duelWinRate,
      seasonTimeline,
      startRankName: startRank?.name || currentRank?.name || 'Grade 4',
      startLevel: annualRec?.startLevel ?? currentUser.level,
      falls: annualRec?.fallsCount ?? totalDefeats,
      comebacks: annualRec?.comebacksCount ?? 0,
      questionsStudiedNum,
    };
  }, [
    bsYears,
    currentRank,
    currentUser,
    duelMatches,
    quizzes,
    ranks,
    territories,
    yearlyRecords,
  ]);

  const visaStamps = useMemo<VisaStampDef[]>(() => {
    const stamps: VisaStampDef[] = [
      {
        id: 'charter',
        label: 'DQR CHARTER',
        sublabel: `SINCE ${currentUser.createdAt.slice(0, 10).toUpperCase()}`,
        color: '#d4af37',
        rotateDeg: -5,
        shape: 'circle',
      },
    ];
    if (stats.firstPlaces > 0) {
      stamps.push({
        id: 'victor',
        label: 'GOLD VICTOR',
        sublabel: `${stats.firstPlaces} FIRST PLACE`,
        color: '#fbbf24',
        rotateDeg: 4,
        shape: 'octagon',
      });
    }
    if (stats.totalCaptures > 0) {
      stamps.push({
        id: 'conqueror',
        label: 'TERRITORY SEAL',
        sublabel: `${stats.totalCaptures} CAPTURED`,
        color: '#34d399',
        rotateDeg: -3,
        shape: 'circle',
      });
    }
    if (stats.duelWins > 0) {
      stamps.push({
        id: 'duelist',
        label: 'ARENA DUELIST',
        sublabel: `${stats.duelWins} VICTORIES`,
        color: '#60a5fa',
        rotateDeg: 6,
        shape: 'octagon',
      });
    }
    if (currentUser.streak >= 7) {
      stamps.push({
        id: 'streak',
        label: 'IRON CADENCE',
        sublabel: `${currentUser.streak}D STREAK`,
        color: '#f87171',
        rotateDeg: -4,
        shape: 'circle',
      });
    }
    if (stats.questionsStudiedNum >= 100) {
      stamps.push({
        id: 'scholar',
        label: 'ARCHIVIST',
        sublabel: `${stats.questionsStudiedNum} QS LOGGED`,
        color: '#c084fc',
        rotateDeg: 3,
        shape: 'octagon',
      });
    }
    return stamps;
  }, [currentUser.createdAt, currentUser.streak, stats]);

  const passportAccent = getProfileAccentMeta(currentUser.profileAccent);
  const passportSerial = `DQR-${currentUser.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase().padStart(6, '0')}`;
  const initials = currentUser.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const mrzUser = currentUser.username
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  const mrzName = currentUser.fullName
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, '<')
    .slice(0, 20);
  const mrzLine1 = `P<DQR${mrzName}<<${mrzUser}`.padEnd(44, '<').slice(0, 44);
  const mrzLine2 = `${passportSerial}<LV${String(currentUser.level).padStart(2, '0')}<XP${currentUser.xp}<STK${currentUser.streak}D`
    .padEnd(44, '<')
    .slice(0, 44);

  return (
    <div className="space-y-8">
      {/* 1. OFFICIAL DIPLOMATIC PASSPORT BIO-SPREAD */}
      <section
        aria-label="Season Passport Identity Page"
        className={`relative overflow-hidden rounded-3xl border bg-[#090a10] shadow-[0_24px_70px_rgba(0,0,0,0.65)] ${passportAccent.borderClass}`}
      >
        {/* Subtle Foil Corner Filigree + Top Gold Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 65% 55% at 88% 18%, ${passportAccent.primaryHex}18 0%, transparent 65%), radial-gradient(ellipse 50% 60% at 10% 85%, rgba(29, 78, 216, 0.1) 0%, transparent 70%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="h-[2px] w-full"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${passportAccent.primaryHex} 35%, #f8e6a0 50%, ${passportAccent.primaryHex} 65%, transparent 100%)`,
          }}
        />

        <div className="relative p-6 sm:p-9">
          {/* Passport Registry Header Line (Unboxed Editorial Metadata) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 text-xs text-neutral-400">
            <div className="flex flex-wrap items-center gap-2 font-mono tracking-wider uppercase">
              <span style={{ color: passportAccent.primaryHex }} className="font-semibold">
                Dijan Quiz Rankings
              </span>
              <span aria-hidden="true">·</span>
              <span>Official Season Passport</span>
            </div>
            <span className="font-mono tabular-nums tracking-widest text-neutral-300">
              No. {passportSerial}
            </span>
          </div>

          {/* Two-Column Bio Spread: Portrait + Credentials | Embossed Rank Seal */}
          <div className="mt-7 grid items-center gap-8 md:grid-cols-12">
            {/* Left: Portrait & Member Bio */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center md:col-span-8">
              <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-[#11131d]">
                {currentUser.photoUrl ? (
                  <img
                    src={currentUser.photoUrl}
                    alt={`${currentUser.fullName} Passport Portrait`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#161926] to-[#0a0b12]">
                    <span className="font-display text-2xl font-bold text-[#f8e6a0]">
                      {initials || 'DQ'}
                    </span>
                    <span className="mt-1 font-mono text-[9px] tracking-widest text-neutral-400 uppercase">
                      DQR
                    </span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#f8f5ec] sm:text-4xl [text-wrap:balance]">
                  {currentUser.fullName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-neutral-300 font-mono">
                  <span style={{ color: passportAccent.primaryHex }}>
                    @{currentUser.username}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Focus: {currentUser.favouriteTopic || 'General Knowledge'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Issued {currentUser.createdAt}</span>
                </div>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300">
                  Permanent competitive record across B.S. quiz seasons, territory
                  conquests, and head-to-head duels.
                </p>
              </div>
            </div>

            {/* Right: Diplomatic Rank Seal (Hairline separated, zero nested card) */}
            <div className="flex items-center gap-4 border-t border-white/10 pt-5 md:col-span-4 md:border-t-0 md:border-l md:pl-7 md:pt-0">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke={currentRank?.color || '#d4af37'}
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke={currentRank?.color || '#d4af37'}
                    strokeOpacity="0.8"
                    strokeWidth="1.2"
                  />
                </svg>
                <span
                  style={{ color: currentRank?.color || '#d4af37' }}
                  className="relative font-display text-3xl leading-none"
                >
                  {currentRank?.emblem || '✦'}
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
                  Current Standing
                </p>
                <p
                  style={{ color: currentRank?.color || '#fde68a' }}
                  className="mt-0.5 truncate font-display text-xl font-bold"
                >
                  {currentRank?.name}
                </p>
                <p className="mt-1 font-mono text-xs text-neutral-200 tabular-nums">
                  Level {currentUser.level} · {currentUser.xp.toLocaleString()} XP
                </p>
              </div>
            </div>
          </div>

          {/* Machine-Readable Zone (MRZ) */}
          <div className="mt-7 border-t border-white/10 pt-4 font-mono text-[11px] tracking-[0.16em] text-neutral-500 select-all overflow-x-auto no-scrollbar whitespace-nowrap">
            <p>{mrzLine1}</p>
            <p className="mt-0.5">{mrzLine2}</p>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED CAREER LEDGER STRIP (Single-Level Folio with Hairline Dividers) */}
      <section
        aria-label="Career Overview Metrics"
        className="rounded-3xl border border-white/12 bg-[#0c0d14] shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
      >
        <div className="grid divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-6">
            <p className="font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
              Quizzes Competed
            </p>
            <p className="mt-2.5 font-display text-4xl font-bold text-[#f8f5ec] tabular-nums">
              {stats.totalQuizzes}
            </p>
            <p className="mt-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              {stats.firstPlaces} Firsts · {stats.podiums} Podiums
            </p>
          </div>

          <div className="p-6 sm:border-l sm:border-white/10 lg:border-l-0">
            <p className="font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
              Territories Won
            </p>
            <p className="mt-2.5 font-display text-4xl font-bold text-[#f8f5ec] tabular-nums">
              {stats.totalCaptures}
            </p>
            <p className="mt-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              {stats.heldTerritoriesCount} Currently Held
            </p>
          </div>

          <div className="p-6">
            <p className="font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
              1v1 Duel Record
            </p>
            <p className="mt-2.5 font-display text-4xl font-bold text-[#f8f5ec] tabular-nums">
              {stats.duelWins}–{stats.duelLosses}
              {stats.duelDraws > 0 ? `–${stats.duelDraws}` : ''}
            </p>
            <p className="mt-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              {stats.duelTotal} Duels · {stats.duelWinRate}% Win Rate
            </p>
          </div>

          <div className="p-6 sm:border-l sm:border-white/10 lg:border-l-0">
            <p className="font-mono text-[11px] tracking-wider text-neutral-400 uppercase">
              Streak &amp; Resilience
            </p>
            <p className="mt-2.5 font-display text-4xl font-bold text-[#fde68a] tabular-nums">
              {currentUser.streak}d
            </p>
            <p className="mt-1.5 font-mono text-xs text-neutral-400 tabular-nums">
              {stats.falls} Falls · {stats.comebacks} Comebacks
            </p>
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC ARCHIVE SPREAD: ANNUAL PROGRESSION & STAMPS | B.S. VISA CHRONICLE */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Folio: Annual Ledger + Authentic Visa Stamps */}
        <section
          aria-label="Annual Progression and Earned Seals"
          className="rounded-3xl border border-white/12 bg-[#0c0d14] p-6 sm:p-7 lg:col-span-5"
        >
          <div className="border-b border-white/10 pb-3.5">
            <p className="font-mono text-xs tracking-wider text-[#d4af37] uppercase">
              Annual Progression
            </p>
          </div>

          <dl className="mt-2 divide-y divide-white/10 text-sm">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="font-mono text-xs text-neutral-400">Rank Trajectory</dt>
              <dd className="flex items-center gap-2 font-semibold tabular-nums">
                <span className="text-neutral-300">{stats.startRankName}</span>
                <span className="font-mono text-xs text-[#d4af37]">→</span>
                <span className="text-[#fde68a]">{currentRank?.name}</span>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="font-mono text-xs text-neutral-400">Level Growth</dt>
              <dd className="flex items-center gap-2 font-mono tabular-nums">
                <span className="text-neutral-300">Lv. {stats.startLevel}</span>
                <span className="text-xs text-[#d4af37]">→</span>
                <span className="font-bold text-emerald-300">
                  Lv. {currentUser.level}
                </span>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="font-mono text-xs text-neutral-400">Achievements</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {currentUser.achievementIds.length} Unlocked
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="font-mono text-xs text-neutral-400">Prestige Titles</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {currentUser.ownedTitleIds.length} Owned
              </dd>
            </div>
          </dl>

          {/* Inked & Embossed Visa Stamps */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs tracking-wider text-[#d4af37] uppercase">
                Passport Visa Stamps
              </p>
              <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
                {visaStamps.length} Endorsed
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-start gap-3.5">
              {visaStamps.map((stamp) => (
                <div
                  key={stamp.id}
                  style={{
                    transform: `rotate(${stamp.rotateDeg}deg)`,
                    borderColor: `${stamp.color}88`,
                    color: stamp.color,
                  }}
                  className={`flex h-24 w-24 flex-col items-center justify-center border-2 border-dashed bg-black/25 p-2 text-center select-none ${
                    stamp.shape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                  }`}
                >
                  <span className="font-mono text-[9px] font-bold tracking-widest uppercase leading-tight">
                    {stamp.label}
                  </span>
                  <span
                    className="my-1 h-[1px] w-10"
                    style={{ backgroundColor: `${stamp.color}66` }}
                  />
                  <span className="font-mono text-[8px] tracking-wider text-white/80 uppercase tabular-nums leading-tight">
                    {stamp.sublabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Folio: Interactive B.S. Season Visa Ledger */}
        <section
          aria-label="B.S. Season History"
          className="rounded-3xl border border-white/12 bg-[#0c0d14] p-6 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <p className="font-mono text-xs tracking-wider text-[#d4af37] uppercase">
              B.S. Season Chronicle
            </p>
            <span className="font-mono text-xs text-neutral-400 tabular-nums">
              {stats.seasonTimeline.length}{' '}
              {stats.seasonTimeline.length === 1 ? 'Season' : 'Seasons'} Tracked
            </span>
          </div>

          {stats.seasonTimeline.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-lg font-semibold text-white">
                No Season Quizzes Recorded Yet
              </p>
              <p className="mt-1.5 text-xs text-neutral-400">
                Your B.S. season milestones and match logs will appear here
                automatically.
              </p>
            </div>
          ) : (
            <div className="mt-2 divide-y divide-white/10">
              {stats.seasonTimeline.map((row) => {
                const isExpanded = expandedYear === row.yearBS;
                return (
                  <div key={row.yearBS} className="py-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedYear((prev) =>
                          prev === row.yearBS ? null : row.yearBS
                        )
                      }
                      aria-expanded={isExpanded}
                      className="flex w-full flex-wrap items-center justify-between gap-4 rounded-xl px-2 py-3 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="font-mono text-base font-bold text-[#fde68a] tabular-nums">
                          {row.yearBS}
                        </span>
                        <span className="h-4 w-[1px] bg-white/15" aria-hidden="true" />
                        <div>
                          <p className="font-display text-base font-bold text-white">
                            {row.yearBS} B.S. Season
                          </p>
                          <p className="font-mono text-xs text-neutral-400 tabular-nums">
                            {row.played} {row.played === 1 ? 'Quiz' : 'Quizzes'}{' '}
                            Competed
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 font-mono text-xs tabular-nums">
                        <div className="text-right">
                          <p className="text-[10px] text-neutral-500 uppercase">
                            1st Wins
                          </p>
                          <p className="font-bold text-[#fde68a]">{row.wins}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-neutral-500 uppercase">
                            Podiums
                          </p>
                          <p className="font-bold text-emerald-300">{row.top3}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-neutral-500 uppercase">
                            Avg Rating
                          </p>
                          <p className="font-bold text-sky-300">{row.avgRating}</p>
                        </div>
                        <span className="text-neutral-400">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="mt-1 mb-2 border-t border-white/5 pt-2.5 pl-3 sm:pl-16">
                        {row.quizzes.length === 0 ? (
                          <p className="py-1 font-mono text-xs text-neutral-500">
                            No quizzes logged under {row.yearBS} B.S. yet.
                          </p>
                        ) : (
                          <ul className="divide-y divide-white/5 text-xs">
                            {row.quizzes.map((qz) => {
                              const myRating =
                                qz.playerRatings?.[currentUser.fullName] ??
                                qz.rating;
                              return (
                                <li
                                  key={qz.id}
                                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                                >
                                  <span className="font-medium text-neutral-200">
                                    {qz.quizName}
                                  </span>
                                  <span className="font-mono text-neutral-400 tabular-nums">
                                    {qz.position} · Host: {qz.host} · Rating{' '}
                                    <span className="font-semibold text-[#fde68a]">
                                      {myRating}/10
                                    </span>
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Editorial Registry Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 font-mono text-xs text-neutral-400">
            <span>Authenticated DQR Member Registry</span>
            <span>Endorsed Season Record</span>
          </div>
        </section>
      </div>
    </div>
  );
}
