import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Award,
  Castle,
  Flame,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { DqrUser, QuizPosition, QuizRecord, Territory } from '../types';
import { useClubTheme } from '../utils/clubTheme';
import { compareDFirst } from '../data/initialData';

interface BentoStatsSparklinesProps {
  variant: 'home' | 'hall-of-fame';
  quizzes: QuizRecord[];
  users?: DqrUser[];
  territories?: Territory[];
  selectedYear?: string;
  onSelectHofSort?: (sortMode: 'points' | 'most-1st' | 'most-quizzes' | 'most-mvps') => void;
  onInspectQuiz?: (quiz: QuizRecord) => void;
  onNavigateHallOfFame?: () => void;
}

const POSITION_POINTS: Record<QuizPosition, number> = {
  '1st': 6,
  '2nd': 5,
  '3rd': 4,
  '4th': 3,
  '5th': 2,
  '6th': 1,
  'Not Qualified': 0,
};

interface SparkPoint {
  id: string;
  label: string;
  subLabel: string;
  value: number;
  quiz?: QuizRecord;
}

function getThemeStrokeColors(themeId: string, isLight: boolean) {
  switch (themeId) {
    case 'apple':
      return {
        primary: '#09090b',
        secondary: '#52525b',
        mutedFill: 'rgba(9, 9, 11, 0.08)',
        grid: 'rgba(0, 0, 0, 0.08)',
        gold: '#18181b',
        silver: '#71717a',
        bronze: '#a1a1aa',
        other: '#d4d4d8',
      };
    case 'chesscom':
      return {
        primary: '#81b64c',
        secondary: '#f0cb65',
        mutedFill: 'rgba(129, 182, 76, 0.18)',
        grid: 'rgba(255, 255, 255, 0.08)',
        gold: '#f0cb65',
        silver: '#cbd5e1',
        bronze: '#81b64c',
        other: '#57534e',
      };
    case 'parchment':
      return {
        primary: '#9f1d2c',
        secondary: '#92620f',
        mutedFill: 'rgba(159, 29, 44, 0.12)',
        grid: 'rgba(154, 107, 22, 0.14)',
        gold: '#b8861b',
        silver: '#64748b',
        bronze: '#9f1d2c',
        other: '#cbd5e1',
      };
    case 'emerald':
      return {
        primary: '#34d399',
        secondary: '#e2be69',
        mutedFill: 'rgba(52, 211, 153, 0.16)',
        grid: 'rgba(52, 211, 153, 0.12)',
        gold: '#e2be69',
        silver: '#cbd5e1',
        bronze: '#34d399',
        other: '#1e3a2f',
      };
    default:
      return {
        primary: isLight ? '#9f1d2c' : '#d4af37',
        secondary: isLight ? '#92620f' : '#38bdf8',
        mutedFill: isLight ? 'rgba(159, 29, 44, 0.12)' : 'rgba(212, 175, 55, 0.16)',
        grid: isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)',
        gold: '#f0cb65',
        silver: '#cbd5e1',
        bronze: '#d97706',
        other: '#3f3f46',
      };
  }
}

function InteractiveSparkline({
  points,
  stroke,
  fill,
  gridColor,
  unit = '',
  height = 88,
  minZero = false,
  onSelectPoint,
}: {
  points: SparkPoint[];
  stroke: string;
  fill: string;
  gridColor: string;
  unit?: string;
  height?: number;
  minZero?: boolean;
  onSelectPoint?: (point: SparkPoint) => void;
}) {
  const { theme } = useClubTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div
        style={{ height }}
        className={`flex items-center justify-center rounded-xl border border-dashed font-mono text-[11px] ${theme.sectionDividerClass} ${theme.mutedTextClass}`}
      >
        No data recorded yet
      </div>
    );
  }

  const width = 340;
  const padX = 10;
  const padY = 12;
  const values = points.map((p) => p.value);
  const rawMin = minZero ? 0 : Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin || 1;

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * (width - padX * 2);
    const norm = (pt.value - rawMin) / span;
    const y = height - padY - norm * (height - padY * 2);
    return { x, y, pt, i };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const activePoint =
    hoveredIdx !== null && coords[hoveredIdx]
      ? coords[hoveredIdx]
      : coords[coords.length - 1];

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[88px] w-full overflow-visible"
          role="img"
          aria-label="Performance trend sparkline"
        >
          {/* Baseline & Midline */}
          <line
            x1={padX}
            y1={height - padY}
            x2={width - padX}
            y2={height - padY}
            stroke={gridColor}
            strokeDasharray="3 3"
          />
          <line
            x1={padX}
            y1={height / 2}
            x2={width - padX}
            y2={height / 2}
            stroke={gridColor}
            strokeDasharray="3 3"
          />

          {areaPath && <path d={areaPath} fill={fill} />}

          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={stroke}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Active Vertical Guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padY / 2}
              x2={activePoint.x}
              y2={height - padY}
              stroke={stroke}
              strokeOpacity={0.35}
              strokeDasharray="2 2"
            />
          )}

          {/* Interactive Hit Targets */}
          {coords.map((c) => {
            const isActive = activePoint?.i === c.i;
            return (
              <g key={c.pt.id}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isActive ? 4.5 : 2.5}
                  fill={isActive ? stroke : theme.bodyBgHex}
                  stroke={stroke}
                  strokeWidth={isActive ? 2 : 1.5}
                />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={14}
                  fill="transparent"
                  className={onSelectPoint ? 'cursor-pointer' : 'cursor-crosshair'}
                  onMouseEnter={() => setHoveredIdx(c.i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(c.i)}
                  onClick={() => onSelectPoint?.(c.pt)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className={`flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
          <span className="truncate">
            <strong className={theme.headingClass}>{activePoint.pt.label}</strong>
            {activePoint.pt.subLabel ? ` · ${activePoint.pt.subLabel}` : ''}
          </span>
          <span className={`shrink-0 font-bold ${theme.accentTextClass}`}>
            {activePoint.pt.value}
            {unit}
          </span>
        </div>
      )}
    </div>
  );
}

export function BentoStatsSparklines({
  variant,
  quizzes,
  users = [],
  territories = [],
  selectedYear = 'all',
  onSelectHofSort,
  onInspectQuiz,
  onNavigateHallOfFame,
}: BentoStatsSparklinesProps) {
  const { theme } = useClubTheme();
  const palette = useMemo(
    () => getThemeStrokeColors(theme.id, theme.isLight),
    [theme.id, theme.isLight]
  );

  const scopedQuizzes = useMemo(() => {
    const base =
      selectedYear === 'all'
        ? quizzes
        : quizzes.filter((q) => (q.yearBS || '').trim() === selectedYear.trim());
    return [...base].sort((a, b) => a.createdAt - b.createdAt);
  }, [quizzes, selectedYear]);

  const metrics = useMemo(() => {
    const total = scopedQuizzes.length;
    const firsts = scopedQuizzes.filter((q) => q.position === '1st').length;
    const seconds = scopedQuizzes.filter((q) => q.position === '2nd').length;
    const thirds = scopedQuizzes.filter((q) => q.position === '3rd').length;
    const podiums = firsts + seconds + thirds;
    const qualified = scopedQuizzes.filter(
      (q) => q.position !== 'Not Qualified'
    ).length;

    const podiumRate = total > 0 ? Math.round((podiums / total) * 100) : 0;
    const qualRate = total > 0 ? Math.round((qualified / total) * 100) : 0;

    const avgRating =
      total > 0
        ? Math.round(
            (scopedQuizzes.reduce((s, q) => s + (q.rating || 0), 0) / total) *
              10
          ) / 10
        : 0;

    // Rating delta: last half vs first half
    const splitIdx = Math.max(1, Math.floor(total / 2));
    const earlySlice = scopedQuizzes.slice(0, splitIdx);
    const lateSlice = scopedQuizzes.slice(splitIdx);
    const earlyAvg =
      earlySlice.length > 0
        ? earlySlice.reduce((s, q) => s + (q.rating || 0), 0) / earlySlice.length
        : avgRating;
    const lateAvg =
      lateSlice.length > 0
        ? lateSlice.reduce((s, q) => s + (q.rating || 0), 0) / lateSlice.length
        : avgRating;
    const ratingDelta = Math.round((lateAvg - earlyAvg) * 10) / 10;

    const ratingSparkPoints: SparkPoint[] = scopedQuizzes.slice(-14).map((q) => ({
      id: q.id,
      label: q.quizName,
      subLabel: `${q.yearBS} · ${q.position}`,
      value: Math.round((q.rating || 0) * 10) / 10,
      quiz: q,
    }));

    // Cumulative points curve for HoF
    let runningPts = 0;
    const cumulativePointsCurve: SparkPoint[] = scopedQuizzes.map((q) => {
      runningPts += POSITION_POINTS[q.position] ?? 0;
      return {
        id: q.id,
        label: q.quizName,
        subLabel: `${q.yearBS} · ${q.position}`,
        value: runningPts,
        quiz: q,
      };
    });

    const avgTeamCount =
      total > 0
        ? Math.round(
            (scopedQuizzes.reduce((s, q) => s + (q.teamCount || 0), 0) / total) *
              10
          ) / 10
        : 0;

    const teamFieldBars = scopedQuizzes.slice(-10).map((q) => ({
      id: q.id,
      name: q.quizName,
      year: q.yearBS,
      teams: q.teamCount || 0,
      quiz: q,
    }));

    // Member XP & Streaks for Home
    const members = users
      .filter((u) => u.role !== 'admin')
      .sort((a, b) => b.xp - a.xp || compareDFirst(a.fullName, b.fullName));
    const totalXp = members.reduce((s, m) => s + (m.xp || 0), 0);
    const totalStreak = members.reduce((s, m) => s + (m.streak || 0), 0);
    const maxXp = Math.max(1, ...members.map((m) => m.xp || 0));

    // Territories for Home
    const heldTerritories = territories.filter((t) =>
      Boolean(t.currentHolderUserId)
    );
    const topScoreTerritory = [...territories].sort(
      (a, b) => (b.highestScore || 0) - (a.highestScore || 0)
    )[0];

    return {
      total,
      firsts,
      seconds,
      thirds,
      podiums,
      otherCount: Math.max(0, total - podiums),
      podiumRate,
      qualRate,
      avgRating,
      ratingDelta,
      ratingSparkPoints,
      cumulativePointsCurve,
      totalPlacementPoints: runningPts,
      avgTeamCount,
      teamFieldBars,
      members,
      totalXp,
      totalStreak,
      maxXp,
      heldTerritories,
      topScoreTerritory,
    };
  }, [scopedQuizzes, users, territories]);

  const cardInteractiveClass = `rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 ${theme.cardClass}`;

  if (variant === 'home') {
    return (
      <section
        aria-label="Live Club Metrics"
        className={`border-b px-5 py-12 sm:px-8 ${theme.sectionDividerClass}`}
      >
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={`font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
                Club Telemetry · Real Archive Data
              </p>
              <h2 className={`mt-1 font-display text-2xl font-bold sm:text-3xl ${theme.headingClass}`}>
                Performance Pulse
              </h2>
            </div>
            {onNavigateHallOfFame && (
              <button
                type="button"
                onClick={onNavigateHallOfFame}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Full Standings</span>
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
            {/* Tile 1 (Span 6): Quiz Rating Sparkline */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35 }}
              className={`${cardInteractiveClass} lg:col-span-6`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.mutedTextClass}`}>
                    District Quiz Rating Curve ({metrics.total} Events)
                  </span>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className={`font-mono text-3xl font-extrabold tabular-nums ${theme.headingClass}`}>
                      {metrics.avgRating}
                      <span className={`text-sm font-semibold ${theme.mutedTextClass}`}>
                        /10
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                        metrics.ratingDelta >= 0
                          ? theme.id === 'apple'
                            ? 'text-neutral-900'
                            : 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {metrics.ratingDelta >= 0 ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" />
                      )}
                      {metrics.ratingDelta >= 0 ? '+' : ''}
                      {metrics.ratingDelta} recent trend
                    </span>
                  </div>
                </div>
                <Activity className={`h-4 w-4 shrink-0 ${theme.accentTextClass}`} />
              </div>

              <div className="mt-3">
                <InteractiveSparkline
                  points={metrics.ratingSparkPoints}
                  stroke={palette.primary}
                  fill={palette.mutedFill}
                  gridColor={palette.grid}
                  unit="/10"
                  onSelectPoint={(pt) => {
                    if (pt.quiz && onInspectQuiz) onInspectQuiz(pt.quiz);
                  }}
                />
              </div>
            </motion.div>

            {/* Tile 2 (Span 3): Podium & Qualification Distribution */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className={`${cardInteractiveClass} flex flex-col justify-between lg:col-span-3`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.mutedTextClass}`}>
                    Podium Rate
                  </span>
                  <Award className={`h-4 w-4 ${theme.accentTextClass}`} />
                </div>
                <p className={`mt-1 font-mono text-3xl font-extrabold tabular-nums ${theme.headingClass}`}>
                  {metrics.podiumRate}%
                </p>
                <p className={`mt-1 font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
                  {metrics.podiums} top-3 finishes · {metrics.qualRate}% qualified
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-current/10">
                  {metrics.total > 0 && (
                    <>
                      <div
                        style={{
                          width: `${(metrics.firsts / metrics.total) * 100}%`,
                          backgroundColor: palette.gold,
                        }}
                        title={`1st: ${metrics.firsts}`}
                      />
                      <div
                        style={{
                          width: `${(metrics.seconds / metrics.total) * 100}%`,
                          backgroundColor: palette.silver,
                        }}
                        title={`2nd: ${metrics.seconds}`}
                      />
                      <div
                        style={{
                          width: `${(metrics.thirds / metrics.total) * 100}%`,
                          backgroundColor: palette.bronze,
                        }}
                        title={`3rd: ${metrics.thirds}`}
                      />
                      <div
                        style={{
                          width: `${(metrics.otherCount / metrics.total) * 100}%`,
                          backgroundColor: palette.other,
                        }}
                        title={`Other: ${metrics.otherCount}`}
                      />
                    </>
                  )}
                </div>
                <div className={`grid grid-cols-3 gap-1 font-mono text-[10px] tabular-nums ${theme.mutedTextClass}`}>
                  <span>1st: {metrics.firsts}</span>
                  <span>2nd: {metrics.seconds}</span>
                  <span>3rd: {metrics.thirds}</span>
                </div>
              </div>
            </motion.div>

            {/* Tile 3 (Span 3): Member Momentum & Territories */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className={`${cardInteractiveClass} flex flex-col justify-between lg:col-span-3`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] font-bold tracking-wider uppercase ${theme.mutedTextClass}`}>
                    Squad Momentum
                  </span>
                  <Flame className={`h-4 w-4 ${theme.accentTextClass}`} />
                </div>
                <p className={`mt-1 font-mono text-2xl font-extrabold tabular-nums ${theme.headingClass}`}>
                  {metrics.totalXp.toLocaleString()} XP
                </p>
                <p className={`mt-0.5 font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
                  {metrics.totalStreak}d combined streak · {metrics.heldTerritories.length}/{territories.length} forts held
                </p>
              </div>

              <div className="mt-4 space-y-1.5">
                {metrics.members.slice(0, 4).map((m) => (
                  <div key={m.id} className="space-y-0.5">
                    <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                      <span className={`truncate font-semibold ${theme.bodyTextClass}`}>
                        {m.fullName.split(' ')[0]}
                      </span>
                      <span className={theme.mutedTextClass}>
                        {m.xp.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-current/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(8, Math.round((m.xp / metrics.maxXp) * 100))}%`,
                          backgroundColor: palette.primary,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {metrics.members.length === 0 && (
                  <div className={`flex items-center gap-1.5 font-mono text-[11px] ${theme.mutedTextClass}`}>
                    <Castle className="h-3.5 w-3.5" />
                    <span>No member scores recorded yet</span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    );
  }

  // HALL OF FAME BENTO STRIP
  const maxFieldTeams = Math.max(
    1,
    ...metrics.teamFieldBars.map((b) => b.teams)
  );

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-12">
      {/* Cumulative Points Sparkline (Span 6) */}
      <div className={`rounded-2xl border p-4 sm:p-5 lg:col-span-6 ${theme.panelAltClass}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.mutedTextClass}`}>
              Cumulative Placement Points ·{' '}
              {selectedYear === 'all' ? 'All-Time' : `${selectedYear} B.S.`}
            </span>
            <div className="mt-1 flex items-baseline gap-2.5">
              <p className={`font-mono text-2xl font-extrabold tabular-nums ${theme.headingClass}`}>
                {metrics.totalPlacementPoints} pts
              </p>
              <span className={`font-mono text-xs tabular-nums ${theme.mutedTextClass}`}>
                across {metrics.total} quiz{metrics.total === 1 ? '' : 'zes'}
              </span>
            </div>
          </div>

          {onSelectHofSort && (
            <button
              type="button"
              onClick={() => onSelectHofSort('points')}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
            >
              Sort: Points
            </button>
          )}
        </div>

        <div className="mt-3">
          <InteractiveSparkline
            points={metrics.cumulativePointsCurve}
            stroke={palette.primary}
            fill={palette.mutedFill}
            gridColor={palette.grid}
            unit=" pts"
            minZero
            onSelectPoint={(pt) => {
              if (pt.quiz && onInspectQuiz) onInspectQuiz(pt.quiz);
            }}
          />
        </div>
      </div>

      {/* Podium Ratio & Breakdown (Span 3) */}
      <div className={`flex flex-col justify-between rounded-2xl border p-4 sm:p-5 lg:col-span-3 ${theme.panelAltClass}`}>
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.mutedTextClass}`}>
              Podium &amp; Qual Rate
            </span>
            {onSelectHofSort && (
              <button
                type="button"
                onClick={() => onSelectHofSort('most-1st')}
                className={`font-mono text-[10px] font-bold underline-offset-4 hover:underline cursor-pointer ${theme.accentTextClass}`}
              >
                Top Gold →
              </button>
            )}
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className={`font-mono text-2xl font-extrabold tabular-nums ${theme.headingClass}`}>
              {metrics.podiumRate}%
            </span>
            <span className={`font-mono text-xs tabular-nums ${theme.mutedTextClass}`}>
              · {metrics.qualRate}% Qual
            </span>
          </div>
          <p className={`mt-1 font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
            {metrics.firsts} Gold · {metrics.seconds} Silver · {metrics.thirds} Bronze
          </p>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-current/10">
            {metrics.total > 0 && (
              <>
                <div
                  style={{
                    width: `${(metrics.firsts / metrics.total) * 100}%`,
                    backgroundColor: palette.gold,
                  }}
                />
                <div
                  style={{
                    width: `${(metrics.seconds / metrics.total) * 100}%`,
                    backgroundColor: palette.silver,
                  }}
                />
                <div
                  style={{
                    width: `${(metrics.thirds / metrics.total) * 100}%`,
                    backgroundColor: palette.bronze,
                  }}
                />
                <div
                  style={{
                    width: `${(metrics.otherCount / metrics.total) * 100}%`,
                    backgroundColor: palette.other,
                  }}
                />
              </>
            )}
          </div>
          <div className={`flex justify-between font-mono text-[10px] tabular-nums ${theme.mutedTextClass}`}>
            <span>Avg Rating: {metrics.avgRating}/10</span>
            <span>
              {metrics.ratingDelta >= 0 ? '+' : ''}
              {metrics.ratingDelta}
            </span>
          </div>
        </div>
      </div>

      {/* Tournament Field Scale Mini Bars (Span 3) */}
      <div className={`flex flex-col justify-between rounded-2xl border p-4 sm:p-5 lg:col-span-3 ${theme.panelAltClass}`}>
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.mutedTextClass}`}>
              Field Scale (Last 10)
            </span>
            {onSelectHofSort && (
              <button
                type="button"
                onClick={() => onSelectHofSort('most-quizzes')}
                className={`font-mono text-[10px] font-bold underline-offset-4 hover:underline cursor-pointer ${theme.accentTextClass}`}
              >
                Played →
              </button>
            )}
          </div>
          <p className={`mt-1.5 font-mono text-2xl font-extrabold tabular-nums ${theme.headingClass}`}>
            {metrics.avgTeamCount}{' '}
            <span className={`text-xs font-normal ${theme.mutedTextClass}`}>
              teams/quiz
            </span>
          </p>
        </div>

        <div className="mt-4">
          {metrics.teamFieldBars.length === 0 ? (
            <p className={`font-mono text-[11px] ${theme.mutedTextClass}`}>
              No quizzes in range
            </p>
          ) : (
            <div className="flex h-16 items-end gap-1.5">
              {metrics.teamFieldBars.map((bar) => {
                const hPct = Math.max(
                  14,
                  Math.round((bar.teams / maxFieldTeams) * 100)
                );
                return (
                  <button
                    key={bar.id}
                    type="button"
                    onClick={() => onInspectQuiz?.(bar.quiz)}
                    title={`${bar.name} (${bar.year}): ${bar.teams} teams`}
                    className="group flex flex-1 flex-col items-center justify-end gap-1 cursor-pointer h-full"
                  >
                    <span
                      className="w-full rounded-t transition-opacity group-hover:opacity-100 opacity-85"
                      style={{
                        height: `${hPct}%`,
                        backgroundColor: palette.primary,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}
          <p className={`mt-1.5 font-mono text-[10px] ${theme.mutedTextClass}`}>
            Tap any bar to inspect quiz sheet
          </p>
        </div>
      </div>
    </div>
  );
}
