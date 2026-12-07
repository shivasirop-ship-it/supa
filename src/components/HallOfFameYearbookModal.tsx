import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  Flame,
  Image as ImageIcon,
  Layers,
  Palette,
  Printer,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DqrUser,
  GalleryPhoto,
  PastWinnerRecord,
  QuizRecord,
  RankDef,
} from '../types';
import {
  compareDFirst,
  computeStandings,
  POSITION_POINTS,
} from '../data/initialData';
import {
  computeQuizMvpStreaks,
  downloadSeasonYearbookPng,
  resolveQuizMvp,
} from '../utils/cardExportHelpers';
import {
  YEARBOOK_ANTHEM_LIST,
  YEARBOOK_ANTHEM_PRESETS,
  yearbookAnthemAudio,
  YearbookAnthemPresetId,
} from '../utils/yearbookAnthemAudio';

const ANTHEM_STORAGE_KEY = 'dqr_v2_yearbook_anthems';

function loadAnthemOverrides(): Record<string, YearbookAnthemPresetId> {
  try {
    const raw = localStorage.getItem(ANTHEM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function matchUserByName(users: DqrUser[], name: string): DqrUser | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  return users.find((u) => {
    const full = u.fullName.trim().toLowerCase();
    const uname = u.username.trim().toLowerCase();
    const first = full.split(/\s+/)[0] || '';
    return full === q || uname === q || (first.length >= 3 && first === q);
  });
}

interface HonoreeSpreadData {
  id: string;
  honoreeKey: string;
  kind: 'champion' | 'inductee';
  navLabel: string;
  kicker: string;
  name: string;
  honorTitle: string;
  citation: string;
  photoUrl: string | null;
  rankName?: string;
  rankEmblem?: string;
  defaultPresetId: YearbookAnthemPresetId;
  metrics: Array<{ label: string; value: string | number }>;
  dossier: Array<{ label: string; value: string }>;
}

type YearbookPage =
  | {
      id: string;
      kind: 'cover';
      navLabel: string;
    }
  | {
      id: string;
      kind: 'honoree';
      navLabel: string;
      honoree: HonoreeSpreadData;
    }
  | {
      id: string;
      kind: 'standings';
      navLabel: string;
    }
  | {
      id: string;
      kind: 'archive';
      navLabel: string;
    };

interface HallOfFameYearbookModalProps {
  bsYears: string[];
  quizzes: QuizRecord[];
  gallery: GalleryPhoto[];
  users?: DqrUser[];
  pastWinners?: PastWinnerRecord[];
  ranks?: RankDef[];
  initialYear: string;
  onClose: () => void;
}

export function HallOfFameYearbookModal({
  bsYears,
  quizzes,
  gallery,
  users = [],
  pastWinners = [],
  ranks = [],
  initialYear,
  onClose,
}: HallOfFameYearbookModalProps) {
  const [selectedYear, setSelectedYear] = useState<string>(initialYear || 'all');
  const [viewMode, setViewMode] = useState<'flipbook' | 'sheet'>('flipbook');
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [flipDir, setFlipDir] = useState<1 | -1>(1);
  const [chimeMuted, setChimeMuted] = useState<boolean>(false);
  const [chimeNonce, setChimeNonce] = useState<number>(0);
  const [customizerOpen, setCustomizerOpen] = useState<boolean>(false);
  const [anthemOverrides, setAnthemOverrides] = useState<
    Record<string, YearbookAnthemPresetId>
  >(() => loadAnthemOverrides());
  const [exportingPng, setExportingPng] = useState(false);
  const [exportedOnce, setExportedOnce] = useState(false);

  const yearbook = useMemo(() => {
    const normalized = selectedYear.trim();
    const scopedQuizzes = (
      normalized === 'all'
        ? quizzes
        : quizzes.filter((q) => (q.yearBS || '').trim() === normalized)
    )
      .slice()
      .sort(
        (a, b) =>
          (a.yearBS || '').trim().localeCompare((b.yearBS || '').trim()) ||
          (a.createdAt || 0) - (b.createdAt || 0)
      );

    const first = scopedQuizzes.filter((q) => q.position === '1st').length;
    const second = scopedQuizzes.filter((q) => q.position === '2nd').length;
    const third = scopedQuizzes.filter((q) => q.position === '3rd').length;
    const fourth = scopedQuizzes.filter((q) => q.position === '4th').length;
    const fifth = scopedQuizzes.filter((q) => q.position === '5th').length;
    const sixth = scopedQuizzes.filter((q) => q.position === '6th').length;
    const nq = scopedQuizzes.filter((q) => q.position === 'Not Qualified').length;
    const qualified = scopedQuizzes.length - nq;
    const podiums = first + second + third;
    const qualRate =
      scopedQuizzes.length > 0
        ? Math.round((qualified / scopedQuizzes.length) * 100)
        : 0;
    const podiumRate =
      scopedQuizzes.length > 0
        ? Math.round((podiums / scopedQuizzes.length) * 100)
        : 0;

    // Standings with +3 awards matching HallOfFame logic
    const baseStandings = computeStandings(scopedQuizzes, 'all', 'points');
    const bonusMap = new Map<string, number>();
    const grant = (player: string) =>
      bonusMap.set(player, (bonusMap.get(player) || 0) + 3);

    const goldTop = [...baseStandings.filter((r) => r.first > 0)].sort(
      (a, b) => b.first - a.first || b.points - a.points
    );
    const goldWinners =
      goldTop[0] != null
        ? goldTop.filter(
            (r) => r.first === goldTop[0].first && r.points === goldTop[0].points
          )
        : [];
    const qualTop = [...baseStandings.filter((r) => r.qualified > 0)].sort(
      (a, b) => b.qualified - a.qualified || b.points - a.points
    );
    const qualWinners =
      qualTop[0] != null
        ? qualTop.filter(
            (r) =>
              r.qualified === qualTop[0].qualified &&
              r.points === qualTop[0].points
          )
        : [];
    const podTop = [
      ...baseStandings.filter((r) => r.first + r.second + r.third > 0),
    ].sort(
      (a, b) =>
        b.first + b.second + b.third - (a.first + a.second + a.third) ||
        b.points - a.points
    );
    const podWinners =
      podTop[0] != null
        ? podTop.filter(
            (r) =>
              r.first + r.second + r.third ===
                podTop[0].first + podTop[0].second + podTop[0].third &&
              r.points === podTop[0].points
          )
        : [];
    const mvpTop = [...baseStandings.filter((r) => (r.mvps || 0) > 0)].sort(
      (a, b) => (b.mvps || 0) - (a.mvps || 0) || b.points - a.points
    );
    const mvpWinners =
      mvpTop[0] != null
        ? mvpTop.filter(
            (r) =>
              (r.mvps || 0) === (mvpTop[0].mvps || 0) &&
              r.points === mvpTop[0].points
          )
        : [];

    if (normalized !== 'all') {
      goldWinners.forEach((w) => grant(w.player));
      qualWinners.forEach((w) => grant(w.player));
      podWinners.forEach((w) => grant(w.player));
      mvpWinners.forEach((w) => grant(w.player));
    }

    const mvpStreaks = computeQuizMvpStreaks(scopedQuizzes);

    const rankedStandings = baseStandings
      .map((row) => ({
        ...row,
        points: row.points + (bonusMap.get(row.player) || 0),
      }))
      .sort(
        (a, b) =>
          b.points - a.points ||
          a.earliestDate - b.earliestDate ||
          compareDFirst(a.player, b.player)
      )
      .map((row, idx) => {
        const mInfo = mvpStreaks[row.player.trim().toLowerCase()];
        return {
          rank: idx + 1,
          player: row.player,
          points: row.points,
          first: row.first,
          second: row.second,
          third: row.third,
          mvps: row.mvps || 0,
          totalQuizzes: row.totalQuizzes,
          qualRate:
            row.totalQuizzes > 0
              ? Math.round((row.qualified / row.totalQuizzes) * 100)
              : 0,
          isTripleCrown: Boolean(mInfo?.isTripleCrown),
          bestStreak: mInfo?.bestMvpStreak || 0,
        };
      });

    // Squad Synergy top pairings
    const duoMap = new Map<
      string,
      {
        pair: string;
        shared: number;
        wins: number;
        podiums: number;
        qualified: number;
        points: number;
      }
    >();
    for (const q of scopedQuizzes) {
      const mates = Array.from(
        new Set(q.players.map((p) => p.trim()).filter(Boolean))
      );
      if (mates.length < 2) continue;
      const isWin = q.position === '1st';
      const isPod =
        q.position === '1st' || q.position === '2nd' || q.position === '3rd';
      const isQual = q.position !== 'Not Qualified';
      const pts = POSITION_POINTS[q.position] ?? 0;
      for (let i = 0; i < mates.length; i++) {
        for (let j = i + 1; j < mates.length; j++) {
          const [a, b] = [mates[i], mates[j]].sort((x, y) => x.localeCompare(y));
          const key = `${a.toLowerCase()}__${b.toLowerCase()}`;
          const cur = duoMap.get(key) || {
            pair: `${a} & ${b}`,
            shared: 0,
            wins: 0,
            podiums: 0,
            qualified: 0,
            points: 0,
          };
          cur.shared += 1;
          if (isWin) cur.wins += 1;
          if (isPod) cur.podiums += 1;
          if (isQual) cur.qualified += 1;
          cur.points += pts;
          duoMap.set(key, cur);
        }
      }
    }
    const topSynergies = Array.from(duoMap.values())
      .map((d) => ({
        ...d,
        qualRate: d.shared > 0 ? Math.round((d.qualified / d.shared) * 100) : 0,
      }))
      .sort(
        (a, b) =>
          b.podiums - a.podiums ||
          b.wins - a.wins ||
          b.points - a.points ||
          b.shared - a.shared
      )
      .slice(0, 6);

    const highlights = scopedQuizzes
      .slice()
      .sort(
        (a, b) =>
          (POSITION_POINTS[b.position] ?? 0) - (POSITION_POINTS[a.position] ?? 0) ||
          (b.rating || 0) - (a.rating || 0)
      )
      .map((q) => ({
        id: q.id,
        quizName: q.quizName,
        yearBS: q.yearBS,
        position: q.position,
        host: q.host,
        players: q.players,
        mvp: resolveQuizMvp(q),
        rating: q.rating || 0,
      }));

    // Gallery photos matching season
    const photoMap = new Map<string, { url: string; caption: string }>();
    for (const g of gallery) {
      if (normalized !== 'all' && (g.yearBS || '').trim() !== normalized) continue;
      if (g.imageUrl && !photoMap.has(g.imageUrl)) {
        photoMap.set(g.imageUrl, {
          url: g.imageUrl,
          caption: `${g.quizName} (${g.yearBS})`,
        });
      }
    }
    for (const q of scopedQuizzes) {
      for (const u of q.photos || []) {
        if (u && !photoMap.has(u)) {
          photoMap.set(u, { url: u, caption: `${q.quizName} (${q.yearBS})` });
        }
      }
    }

    const tripleCrownHolders = rankedStandings.filter((r) => r.isTripleCrown);

    return {
      seasonLabel:
        normalized === 'all' ? 'All-Time Chronicle' : `${normalized} B.S.`,
      fileSlug: normalized === 'all' ? 'All-Time' : normalized,
      totals: {
        quizzes: scopedQuizzes.length,
        first,
        second,
        third,
        fourth,
        fifth,
        sixth,
        nq,
        qualified,
        qualRate,
        podiumRate,
      },
      awards: {
        goldSovereign:
          goldWinners.length > 0
            ? goldWinners.map((w) => w.player).join(', ')
            : '—',
        clutchQualifier:
          qualWinners.length > 0
            ? qualWinners.map((w) => w.player).join(', ')
            : '—',
        podiumRegularity:
          podWinners.length > 0
            ? podWinners.map((w) => w.player).join(', ')
            : '—',
        mvpLeader:
          mvpWinners.length > 0
            ? mvpWinners.map((w) => w.player).join(', ')
            : '—',
      },
      goldWinners,
      mvpWinners,
      rankedStandings,
      tripleCrownHolders,
      topSynergies,
      highlights,
      photos: Array.from(photoMap.values()).slice(0, 6),
    };
  }, [selectedYear, quizzes, gallery]);

  // Build Champion & Hall of Fame Inductee highlight spreads
  const honoreeSpreads = useMemo<HonoreeSpreadData[]>(() => {
    const spreads: HonoreeSpreadData[] = [];
    const seenChampionNames = new Set<string>();

    const buildStandingHonoree = (
      row: (typeof yearbook.rankedStandings)[number],
      kicker: string,
      honorTitle: string,
      citation: string,
      defaultPresetId: YearbookAnthemPresetId
    ): HonoreeSpreadData => {
      const matchedUser = matchUserByName(users, row.player);
      const userRank = matchedUser
        ? ranks.find((r) => r.id === matchedUser.rankId)
        : undefined;
      const firstName = row.player.trim().split(/\s+/)[0] || row.player;
      return {
        id: `champ-${selectedYear}-${row.player.toLowerCase().replace(/\s+/g, '-')}`,
        honoreeKey: `champ:${row.player.trim().toLowerCase()}`,
        kind: 'champion',
        navLabel: firstName,
        kicker,
        name: row.player,
        honorTitle,
        citation,
        photoUrl: matchedUser?.photoUrl || null,
        rankName: userRank?.name,
        rankEmblem: userRank?.emblem,
        defaultPresetId,
        metrics: [
          { label: 'Season Points', value: row.points },
          { label: '1st Finishes', value: row.first },
          { label: 'Quiz MVPs', value: row.mvps },
        ],
        dossier: [
          { label: 'Standing', value: `#${row.rank} Overall` },
          { label: 'Quizzes Competed', value: `${row.totalQuizzes} Events` },
          { label: 'Qualification Rate', value: `${row.qualRate}%` },
          {
            label: 'Podium Count',
            value: `${row.first + row.second + row.third} Top-3 Finishes`,
          },
        ],
      };
    };

    // 1. Season Grand Champion (#1 Ranked Standings)
    if (yearbook.rankedStandings[0]) {
      const champ = yearbook.rankedStandings[0];
      seenChampionNames.add(champ.player.trim().toLowerCase());
      const badges: string[] = ['Season Standings Champion'];
      if (
        yearbook.goldWinners.some(
          (g) => g.player.trim().toLowerCase() === champ.player.trim().toLowerCase()
        )
      ) {
        badges.push('Gold Sovereign');
      }
      if (champ.isTripleCrown) badges.push('Triple Crown Laureate');
      spreads.push(
        buildStandingHonoree(
          champ,
          `Season Champion · ${yearbook.seasonLabel}`,
          badges.join(' · '),
          `Commanded the ${yearbook.seasonLabel} ledger with ${champ.points} total points across ${champ.totalQuizzes} appearances, setting the benchmark for district scholarship and podium composure.`,
          'imperial-gold'
        )
      );
    }

    // 2. Gold Sovereign (if distinct from #1 Champion)
    yearbook.goldWinners.forEach((gw) => {
      const key = gw.player.trim().toLowerCase();
      if (seenChampionNames.has(key)) return;
      const standingRow =
        yearbook.rankedStandings.find(
          (r) => r.player.trim().toLowerCase() === key
        ) || null;
      if (!standingRow) return;
      seenChampionNames.add(key);
      spreads.push(
        buildStandingHonoree(
          standingRow,
          `Gold Sovereign · ${yearbook.seasonLabel}`,
          'Most 1st-Place District Victories',
          `Claimed the Gold Sovereign distinction with ${gw.first} championship victories, converting decisive moments into permanent gold honors.`,
          'crimson-sovereign'
        )
      );
    });

    // 3. Quiz MVP Leader (if distinct)
    yearbook.mvpWinners.forEach((mw) => {
      const key = mw.player.trim().toLowerCase();
      if (seenChampionNames.has(key)) return;
      const standingRow =
        yearbook.rankedStandings.find(
          (r) => r.player.trim().toLowerCase() === key
        ) || null;
      if (!standingRow) return;
      seenChampionNames.add(key);
      spreads.push(
        buildStandingHonoree(
          standingRow,
          `Quiz MVP Leader · ${yearbook.seasonLabel}`,
          'Highest Most Valuable Player Honors',
          `Voted Quiz MVP ${mw.mvps || 0} times across the ${yearbook.seasonLabel} schedule for clutch answers and decisive leadership under pressure.`,
          'sapphire-crown'
        )
      );
    });

    // 4. Triple Crown Holders (if distinct)
    yearbook.tripleCrownHolders.forEach((tc) => {
      const key = tc.player.trim().toLowerCase();
      if (seenChampionNames.has(key)) return;
      seenChampionNames.add(key);
      spreads.push(
        buildStandingHonoree(
          tc,
          `Triple Crown Laureate · ${yearbook.seasonLabel}`,
          'Sustained MVP Dominance',
          `Inscribed among Triple Crown laureates after achieving ${tc.mvps} Quiz MVPs and a peak ${tc.bestStreak}x streak.`,
          'violet-ascension'
        )
      );
    });

    // 5. Hall of Fame Inductees (from PastWinnerRecord)
    const inducteePresets: YearbookAnthemPresetId[] = [
      'bronze-atelier',
      'emerald-lyceum',
      'crimson-sovereign',
      'violet-ascension',
      'imperial-gold',
      'sapphire-crown',
    ];
    pastWinners.forEach((pw, idx) => {
      const member = users.find((u) => u.id === pw.userId);
      const displayName = member?.fullName || 'Distinguished Inductee';
      const firstName = displayName.trim().split(/\s+/)[0] || displayName;
      const memberRank = member
        ? ranks.find((r) => r.id === member.rankId)
        : undefined;
      spreads.push({
        id: `inductee-${pw.id}`,
        honoreeKey: `inductee:${pw.id}`,
        kind: 'inductee',
        navLabel: `${firstName} (HoF)`,
        kicker: 'Hall of Fame Inductee · Permanent Honor',
        name: displayName,
        honorTitle: pw.wonText,
        citation: pw.reason,
        photoUrl: member?.photoUrl || null,
        rankName: memberRank?.name,
        rankEmblem: memberRank?.emblem,
        defaultPresetId: inducteePresets[idx % inducteePresets.length],
        metrics: [
          {
            label: 'Level',
            value: member ? `Lv.${member.level}` : 'Honored',
          },
          {
            label: 'XP',
            value: member ? member.xp.toLocaleString() : '—',
          },
          {
            label: 'Streak',
            value: member ? `${member.streak}d` : '—',
          },
        ],
        dossier: [
          { label: 'Induction Title', value: pw.wonText },
          { label: 'Awarded Distinction', value: pw.prizeGot },
          {
            label: 'Ascension Tier',
            value: memberRank ? `${memberRank.emblem} ${memberRank.name}` : 'Hall of Fame Laureate',
          },
          {
            label: 'Archive Status',
            value: 'Permanent Yearbook Folio',
          },
        ],
      });
    });

    return spreads;
  }, [yearbook, users, pastWinners, ranks, selectedYear]);

  const pages = useMemo<YearbookPage[]>(() => {
    const list: YearbookPage[] = [
      { id: 'cover', kind: 'cover', navLabel: 'Chronicle' },
      ...honoreeSpreads.map((h) => ({
        id: h.id,
        kind: 'honoree' as const,
        navLabel: h.navLabel,
        honoree: h,
      })),
      { id: 'standings', kind: 'standings', navLabel: 'Standings' },
      { id: 'archive', kind: 'archive', navLabel: 'Memories' },
    ];
    return list;
  }, [honoreeSpreads]);

  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const currentPage = pages[safePageIdx] || pages[0];

  const getPresetForHonoree = useCallback(
    (h: HonoreeSpreadData) => {
      const overrideId = anthemOverrides[h.honoreeKey];
      return (
        YEARBOOK_ANTHEM_PRESETS[overrideId || h.defaultPresetId] ||
        YEARBOOK_ANTHEM_PRESETS['imperial-gold']
      );
    },
    [anthemOverrides]
  );

  // Play entrance chime & trigger aura whenever flipping to a Champion or Hall of Fame Inductee page
  useEffect(() => {
    setCustomizerOpen(false);
    if (viewMode !== 'flipbook') {
      yearbookAnthemAudio.stopChime();
      return;
    }
    if (currentPage.kind === 'honoree') {
      const preset = getPresetForHonoree(currentPage.honoree);
      setChimeNonce((n) => n + 1);
      if (!chimeMuted) {
        yearbookAnthemAudio.playEntranceChime(preset.id);
      }
    } else {
      yearbookAnthemAudio.stopChime();
    }
  }, [currentPage.id, currentPage.kind, viewMode, chimeMuted, getPresetForHonoree]);

  // Stop chime on unmount
  useEffect(() => {
    return () => {
      yearbookAnthemAudio.stopChime();
    };
  }, []);

  const goToPage = useCallback(
    (nextIndex: number) => {
      const bounded = Math.max(0, Math.min(pages.length - 1, nextIndex));
      setFlipDir(bounded >= safePageIdx ? 1 : -1);
      setPageIdx(bounded);
    },
    [pages.length, safePageIdx]
  );

  // Keyboard page navigation inside flipbook
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (viewMode !== 'flipbook') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(safePageIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(safePageIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, viewMode, goToPage, safePageIdx]);

  const handleSelectAnthemPreset = (
    honoree: HonoreeSpreadData,
    presetId: YearbookAnthemPresetId
  ) => {
    setAnthemOverrides((prev) => {
      const next = { ...prev, [honoree.honoreeKey]: presetId };
      try {
        localStorage.setItem(ANTHEM_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
    setChimeNonce((n) => n + 1);
    if (!chimeMuted) {
      yearbookAnthemAudio.playEntranceChime(presetId);
    }
  };

  const handleReplayChime = (honoree: HonoreeSpreadData) => {
    const preset = getPresetForHonoree(honoree);
    setChimeMuted(false);
    setChimeNonce((n) => n + 1);
    yearbookAnthemAudio.playEntranceChime(preset.id);
  };

  const handleDownloadPng = async () => {
    setExportingPng(true);
    setExportedOnce(false);
    const ok = await downloadSeasonYearbookPng({
      seasonLabel: yearbook.seasonLabel,
      fileSlug: yearbook.fileSlug,
      totals: yearbook.totals,
      standingsTop: yearbook.rankedStandings,
      awards: yearbook.awards,
      topSynergies: yearbook.topSynergies,
      highlights: yearbook.highlights,
      photoUrls: yearbook.photos.map((p) => p.url),
    });
    setExportingPng(false);
    if (ok) {
      setExportedOnce(true);
      window.setTimeout(() => setExportedOnce(false), 3000);
    }
  };

  const activeHonoreePreset =
    currentPage.kind === 'honoree'
      ? getPresetForHonoree(currentPage.honoree)
      : null;

  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-black/82 p-4 backdrop-blur-sm sm:p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.25 }}
        style={
          viewMode === 'flipbook' && activeHonoreePreset
            ? {
                borderColor: `${activeHonoreePreset.primaryHex}88`,
                boxShadow: `0 30px 90px rgba(0,0,0,0.78), 0 0 65px ${activeHonoreePreset.primaryHex}33`,
              }
            : undefined
        }
        className="dqr-yearbook-print-root relative my-auto w-full max-w-5xl rounded-2xl border border-[#d4af37]/60 bg-[#fbf8f0] p-6 text-[#171411] shadow-[0_30px_90px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-500 sm:p-10"
      >
        {/* Top Action Bar (Hidden in Print) */}
        <div className="dqr-yearbook-no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#8a6d1c]/25 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-[#7c5812] uppercase">
              <BookOpen className="h-4 w-4" />
              <span>Season Yearbook</span>
            </span>
            <select
              aria-label="Select Yearbook Season"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setPageIdx(0);
              }}
              className="rounded-lg border border-[#8a6d1c]/40 bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#171411] outline-none focus:border-[#7c5812] cursor-pointer"
            >
              <option value="all">All B.S. Years</option>
              {bsYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr} B.S. Season
                </option>
              ))}
            </select>

            <div className="inline-flex items-center rounded-lg border border-[#8a6d1c]/30 bg-[#f3ede0] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('flipbook')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'flipbook'
                    ? 'bg-white text-[#171411] shadow-xs'
                    : 'text-[#575046] hover:text-[#171411]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Interactive Folio</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'sheet'
                    ? 'bg-white text-[#171411] shadow-xs'
                    : 'text-[#575046] hover:text-[#171411]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Full Sheet</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !chimeMuted;
                setChimeMuted(next);
                if (next) yearbookAnthemAudio.stopChime();
                else if (currentPage.kind === 'honoree') {
                  const preset = getPresetForHonoree(currentPage.honoree);
                  yearbookAnthemAudio.playEntranceChime(preset.id);
                }
              }}
              aria-label={
                chimeMuted ? 'Enable entrance chimes' : 'Mute entrance chimes'
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chimeMuted
                  ? 'border-[#171411]/20 bg-white text-[#575046]'
                  : 'border-[#8a6d1c]/45 bg-[#fef8e6] text-[#6e4c0b]'
              }`}
            >
              {chimeMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span>{chimeMuted ? 'Chimes Muted' : 'Anthem Chimes'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#171411]/25 bg-white px-3.5 py-2 text-xs font-bold text-[#171411] transition-colors hover:bg-[#171411] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exportingPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8a6510] to-[#b8891f] px-4 py-2 text-xs font-extrabold text-white transition-all hover:brightness-110 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {exportingPng
                  ? 'Rendering PNG...'
                  : exportedOnce
                    ? 'Downloaded PNG!'
                    : 'Download PNG'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Yearbook"
              className="rounded-lg border border-black/15 p-2 text-[#171411]/70 transition-colors hover:bg-black/10 hover:text-black cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ================= INTERACTIVE FLIPBOOK VIEW ================= */}
        {viewMode === 'flipbook' && (
          <div className="print:hidden">
            {/* Folio Spread Stage */}
            <div className="relative min-h-[460px]">
              <AnimatePresence mode="wait" custom={flipDir}>
                <motion.div
                  key={currentPage.id}
                  custom={flipDir}
                  initial={{ opacity: 0, x: flipDir * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: flipDir * -24 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* PAGE 1: CHRONICLE COVER & HONOR ROLL INDEX */}
                  {currentPage.kind === 'cover' && (
                    <div>
                      <header className="border-b-2 border-[#171411] pb-6 text-center">
                        <p className="font-mono text-[11px] font-bold tracking-[0.26em] text-[#8A1C1C] uppercase">
                          District Quiz Royale · Official Permanent Academic Record
                        </p>
                        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#171411] [text-wrap:balance] sm:text-5xl">
                          {yearbook.seasonLabel} Yearbook
                        </h2>
                        <div className="mt-5 grid grid-cols-3 divide-x divide-[#171411]/12 border-y border-[#171411]/15 bg-white/70 sm:grid-cols-6">
                          {[
                            { label: 'Quizzes', value: yearbook.totals.quizzes },
                            { label: '1st Gold', value: yearbook.totals.first },
                            { label: '2nd Silver', value: yearbook.totals.second },
                            { label: '3rd Bronze', value: yearbook.totals.third },
                            { label: 'Qual Rate', value: `${yearbook.totals.qualRate}%` },
                            { label: 'Podium %', value: `${yearbook.totals.podiumRate}%` },
                          ].map((stat) => (
                            <div key={stat.label} className="px-2 py-3 text-center">
                              <p className="font-mono text-[10px] font-bold tracking-wider text-[#575046] uppercase">
                                {stat.label}
                              </p>
                              <p className="mt-0.5 font-mono text-lg font-extrabold text-[#171411] tabular-nums">
                                {stat.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </header>

                      {/* Two-Column Editorial Index */}
                      <section className="mt-7 grid gap-8 md:grid-cols-2">
                        <div>
                          <div className="flex items-center justify-between border-b border-[#171411]/15 pb-2.5">
                            <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#8A1C1C] uppercase">
                              <Award className="h-4 w-4" />
                              <span>Season Honor Roll</span>
                            </h3>
                            <span className="font-mono text-[11px] text-[#575046]">
                              {yearbook.seasonLabel}
                            </span>
                          </div>
                          <dl className="mt-3 divide-y divide-[#171411]/10 text-xs sm:text-sm">
                            <div className="flex items-center justify-between gap-2 py-2.5">
                              <dt className="font-mono text-[11px] font-bold text-[#575046]">
                                GOLD SOVEREIGN
                              </dt>
                              <dd className="font-display font-bold text-[#171411]">
                                {yearbook.awards.goldSovereign}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-2 py-2.5">
                              <dt className="font-mono text-[11px] font-bold text-[#575046]">
                                CLUTCH QUALIFIER
                              </dt>
                              <dd className="font-display font-bold text-[#171411]">
                                {yearbook.awards.clutchQualifier}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-2 py-2.5">
                              <dt className="font-mono text-[11px] font-bold text-[#575046]">
                                PODIUM REGULARITY
                              </dt>
                              <dd className="font-display font-bold text-[#171411]">
                                {yearbook.awards.podiumRegularity}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-2 py-2.5">
                              <dt className="font-mono text-[11px] font-bold text-[#575046]">
                                QUIZ MVP LEADER
                              </dt>
                              <dd className="font-display font-bold text-[#8A1C1C]">
                                {yearbook.awards.mvpLeader}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div>
                          <div className="flex items-center justify-between border-b border-[#171411]/15 pb-2.5">
                            <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#7c5812] uppercase">
                              <Crown className="h-4 w-4" />
                              <span>Champion &amp; Inductee Anthems</span>
                            </h3>
                            <span className="font-mono text-[11px] text-[#575046]">
                              Flip to trigger chime
                            </span>
                          </div>

                          {honoreeSpreads.length === 0 ? (
                            <p className="py-6 text-sm text-[#575046]">
                              No champions or Hall of Fame inductees recorded yet for this season.
                            </p>
                          ) : (
                            <ul className="mt-3 divide-y divide-[#171411]/10">
                              {honoreeSpreads.map((h, i) => {
                                const preset = getPresetForHonoree(h);
                                return (
                                  <li
                                    key={h.id}
                                    className="flex items-center justify-between gap-3 py-2.5"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate font-display text-sm font-bold text-[#171411]">
                                        {h.name}
                                      </p>
                                      <p className="truncate text-xs text-[#575046]">
                                        {h.honorTitle} · {preset.name}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => goToPage(i + 1)}
                                      style={{
                                        borderColor: `${preset.primaryHex}55`,
                                        color: preset.inkHex,
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[#171411] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <span>Open Spread</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </section>
                    </div>
                  )}

                  {/* CHAMPION & HALL OF FAME INDUCTEE ANTHEM SPREAD */}
                  {currentPage.kind === 'honoree' &&
                    (() => {
                      const h = currentPage.honoree;
                      const preset = getPresetForHonoree(h);
                      const initials = h.name
                        .split(/\s+/)
                        .map((part) => part.charAt(0))
                        .slice(0, 2)
                        .join('')
                        .toUpperCase();

                      return (
                        <div
                          style={{
                            borderColor: `${preset.primaryHex}45`,
                            backgroundColor: '#fcfaf3',
                          }}
                          className="relative overflow-hidden rounded-2xl border p-6 sm:p-9"
                        >
                          {/* Persistent Signature Accent Aura */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{ background: preset.auraGradient }}
                          />

                          {/* Entrance Chime Radial Shimmer Wave */}
                          <motion.div
                            key={`aura-wave-${h.id}-${chimeNonce}`}
                            aria-hidden="true"
                            initial={{ opacity: 0.65, scale: 0.85 }}
                            animate={{ opacity: 0, scale: 1.25 }}
                            transition={{ duration: 1.5, ease: 'easeOut' }}
                            style={{
                              background: `radial-gradient(circle at 30% 40%, ${preset.secondaryHex}55, transparent 62%)`,
                            }}
                            className="pointer-events-none absolute inset-0"
                          />

                          {/* Top Anthem Folio Ribbon */}
                          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#171411]/12 pb-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#575046]">
                              <span
                                style={{ color: preset.inkHex }}
                                className="font-mono font-bold tracking-wider uppercase"
                              >
                                {h.kicker}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">
                                {preset.chimeLabel} ({preset.name})
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleReplayChime(h)}
                                style={{
                                  borderColor: `${preset.primaryHex}55`,
                                  color: preset.inkHex,
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border bg-white/90 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Replay Chime</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCustomizerOpen((v) => !v)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#171411]/20 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#171411] transition-colors hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Palette className="h-3.5 w-3.5" />
                                <span>Customize Aura</span>
                              </button>
                            </div>
                          </div>

                          {/* Optional Inline Aura & Chime Selector */}
                          {customizerOpen && (
                            <div className="relative z-10 mt-4 border-b border-[#171411]/12 pb-4">
                              <p className="mb-2 font-mono text-[11px] font-bold tracking-wider text-[#575046] uppercase">
                                Signature Entrance Aura &amp; Chime for {h.name}
                              </p>
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                                {YEARBOOK_ANTHEM_LIST.map((opt) => {
                                  const selected = opt.id === preset.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() =>
                                        handleSelectAnthemPreset(h, opt.id)
                                      }
                                      style={{
                                        borderColor: selected
                                          ? opt.primaryHex
                                          : 'rgba(23,20,17,0.14)',
                                        backgroundColor: selected
                                          ? opt.surfaceTint
                                          : 'rgba(255,255,255,0.85)',
                                      }}
                                      className="flex flex-col items-start gap-1 rounded-lg border px-2.5 py-2 text-left transition-colors hover:bg-white cursor-pointer"
                                    >
                                      <span className="flex items-center gap-1.5">
                                        <span
                                          style={{
                                            background: `linear-gradient(135deg, ${opt.primaryHex}, ${opt.secondaryHex})`,
                                          }}
                                          className="h-2.5 w-2.5 rounded-full shrink-0"
                                        />
                                        <span className="text-xs font-bold text-[#171411] truncate">
                                          {opt.name}
                                        </span>
                                      </span>
                                      <span className="text-[10px] text-[#575046] truncate w-full">
                                        {opt.chimeLabel}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Two-Column Museum Folio Composition */}
                          <div className="relative z-10 mt-7 grid items-start gap-8 lg:grid-cols-12">
                            {/* Left Column: Portrait Frame + Dossier Ledger */}
                            <div className="lg:col-span-5">
                              <div className="flex flex-col items-center sm:items-start">
                                <div
                                  style={{
                                    borderColor: preset.primaryHex,
                                    boxShadow: `0 18px 44px -10px ${preset.primaryHex}45`,
                                  }}
                                  className="relative aspect-[4/4] w-48 overflow-hidden rounded-2xl border-2 bg-[#1a1612] sm:w-56"
                                >
                                  {h.photoUrl ? (
                                    <img
                                      src={h.photoUrl}
                                      alt={h.name}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        background: `linear-gradient(145deg, #1b1713 0%, ${preset.primaryHex}55 100%)`,
                                      }}
                                      className="flex h-full w-full flex-col items-center justify-center text-[#fbf8f0]"
                                    >
                                      <span className="font-display text-5xl font-bold tracking-tight">
                                        {initials || 'DQ'}
                                      </span>
                                      {h.rankEmblem && (
                                        <span className="mt-1 text-lg opacity-85">
                                          {h.rankEmblem}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <dl className="mt-6 w-full divide-y divide-[#171411]/12 border-t border-b border-[#171411]/12 text-xs">
                                  {h.dossier.map((item) => (
                                    <div
                                      key={item.label}
                                      className="flex items-baseline justify-between gap-3 py-2.5"
                                    >
                                      <dt className="font-mono text-[10.5px] font-semibold tracking-wider text-[#575046] uppercase">
                                        {item.label}
                                      </dt>
                                      <dd className="text-right font-semibold text-[#171411] tabular-nums">
                                        {item.value}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              </div>
                            </div>

                            {/* Right Column: Typographic Spotlight, Pull Quote & 3-Column Metrics */}
                            <div className="lg:col-span-7">
                              <p
                                style={{ color: preset.inkHex }}
                                className="font-mono text-xs font-bold tracking-[0.18em] uppercase"
                              >
                                {h.kind === 'champion'
                                  ? 'Signature Champion Spread'
                                  : 'Hall of Fame Archival Induction'}
                              </p>

                              <h3 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#171411] [text-wrap:balance] sm:text-5xl">
                                {h.name}
                              </h3>

                              <p className="mt-2 text-base font-semibold text-[#3f382e]">
                                {h.honorTitle}
                                {h.rankName && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span style={{ color: preset.inkHex }}>
                                      {h.rankEmblem ? `${h.rankEmblem} ` : ''}
                                      {h.rankName}
                                    </span>
                                  </>
                                )}
                              </p>

                              <blockquote className="mt-6 border-y border-[#171411]/15 py-5 font-display text-lg leading-relaxed italic text-[#29231c] sm:text-xl">
                                &ldquo;{h.citation}&rdquo;
                              </blockquote>

                              <div className="mt-7 grid grid-cols-3 divide-x divide-[#171411]/15 border border-[#171411]/15 bg-white/80">
                                {h.metrics.map((m) => (
                                  <div key={m.label} className="px-3 py-4 text-center">
                                    <p className="font-mono text-[10.5px] font-bold tracking-wider text-[#575046] uppercase">
                                      {m.label}
                                    </p>
                                    <p
                                      style={{ color: preset.inkHex }}
                                      className="mt-1 font-mono text-xl font-extrabold tabular-nums sm:text-2xl"
                                    >
                                      {m.value}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  {/* STANDINGS & SQUAD SYNERGIES PAGE */}
                  {currentPage.kind === 'standings' && (
                    <div className="space-y-6">
                      <div className="border-b border-[#171411]/15 pb-3">
                        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#8A1C1C] uppercase">
                          {yearbook.seasonLabel}
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-bold text-[#171411]">
                          Championship Leaderboard &amp; Squad Synergies
                        </h3>
                      </div>

                      <div className="grid gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-8">
                          <h4 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
                            <Trophy className="h-4 w-4 text-[#8a6510]" />
                            <span>
                              Standings ({yearbook.rankedStandings.length})
                            </span>
                          </h4>
                          {yearbook.rankedStandings.length === 0 ? (
                            <p className="mt-3 text-sm text-[#575046]">
                              No leaderboard entries for this season.
                            </p>
                          ) : (
                            <div className="mt-3 overflow-x-auto border border-[#171411]/15 bg-white/85">
                              <table className="w-full border-collapse text-left text-xs tabular-nums">
                                <thead>
                                  <tr className="border-b border-[#171411]/20 font-mono text-[10px] tracking-wider text-[#575046] uppercase">
                                    <th className="py-2.5 pl-3 pr-2">Rank</th>
                                    <th className="py-2.5 px-2">Player</th>
                                    <th className="py-2.5 px-2 text-center">1st</th>
                                    <th className="py-2.5 px-2 text-center">2nd</th>
                                    <th className="py-2.5 px-2 text-center">3rd</th>
                                    <th className="py-2.5 px-2 text-center">Qual %</th>
                                    <th className="py-2.5 px-2 text-center">MVPs</th>
                                    <th className="py-2.5 pl-2 pr-3 text-right">Points</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-black/10">
                                  {yearbook.rankedStandings
                                    .slice(0, 12)
                                    .map((row) => (
                                      <tr key={row.player}>
                                        <td className="py-2 pl-3 pr-2 font-mono font-bold text-[#8a6510]">
                                          #{row.rank}
                                        </td>
                                        <td className="py-2 px-2 font-semibold text-[#171411]">
                                          <span>{row.player}</span>
                                          {row.isTripleCrown && (
                                            <span className="ml-1.5 font-mono text-[10px] font-bold text-[#8a6510]">
                                              3x Crown
                                            </span>
                                          )}
                                          {row.bestStreak >= 2 && (
                                            <span className="ml-1.5 inline-flex items-center font-mono text-[10px] font-bold text-[#8A1C1C]">
                                              <Flame className="mr-0.5 inline h-3 w-3" />
                                              {row.bestStreak}x
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono font-bold">
                                          {row.first}
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono">
                                          {row.second}
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono">
                                          {row.third}
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono">
                                          {row.qualRate}%
                                        </td>
                                        <td className="py-2 px-2 text-center font-mono font-bold text-[#8A1C1C]">
                                          {row.mvps}
                                        </td>
                                        <td className="py-2 pl-2 pr-3 text-right font-mono font-extrabold text-[#171411]">
                                          {row.points}
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        <div className="lg:col-span-4">
                          <h4 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#7c5812] uppercase">
                            <Users className="h-4 w-4" />
                            <span>Top Squad Synergies</span>
                          </h4>
                          <ul className="mt-3 divide-y divide-black/10 border border-[#171411]/15 bg-white/85 px-3 text-xs">
                            {yearbook.topSynergies.slice(0, 5).map((syn) => (
                              <li
                                key={syn.pair}
                                className="flex items-center justify-between gap-2 py-2.5"
                              >
                                <span className="font-semibold text-[#171411]">
                                  {syn.pair}
                                </span>
                                <span className="font-mono text-[11px] text-[#575046] tabular-nums">
                                  {syn.podiums} Top-3 · {syn.wins}W
                                </span>
                              </li>
                            ))}
                            {yearbook.topSynergies.length === 0 && (
                              <li className="py-4 text-[#575046]">
                                No shared team records yet.
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* EXTERNAL QUIZ LOG & PHOTO MEMORIES PAGE */}
                  {currentPage.kind === 'archive' && (
                    <div className="space-y-6">
                      <div className="border-b border-[#171411]/15 pb-3">
                        <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#8A1C1C] uppercase">
                          {yearbook.seasonLabel}
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-bold text-[#171411]">
                          Competition Chronicle &amp; Photo Memories
                        </h3>
                      </div>

                      {yearbook.highlights.length > 0 && (
                        <div>
                          <h4 className="font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
                            External Quiz Log ({yearbook.highlights.length} Competitions)
                          </h4>
                          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                            {yearbook.highlights.slice(0, 8).map((qz) => (
                              <div
                                key={qz.id}
                                className="border border-[#171411]/15 bg-white/85 px-3.5 py-2.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-display font-bold text-[#171411]">
                                    {qz.quizName}
                                  </span>
                                  <span className="shrink-0 font-mono text-[11px] font-bold text-[#8A1C1C]">
                                    {qz.position}
                                  </span>
                                </div>
                                <p className="mt-0.5 font-mono text-[10.5px] text-[#575046]">
                                  {qz.yearBS} B.S. · {qz.host} · {qz.rating}/10
                                  {qz.mvp ? ` · MVP: ${qz.mvp}` : ''}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {yearbook.photos.length > 0 ? (
                        <div>
                          <h4 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
                            <ImageIcon className="h-4 w-4 text-[#8a6510]" />
                            <span>Season Photo Memories</span>
                          </h4>
                          <div className="mt-3 grid gap-4 sm:grid-cols-3">
                            {yearbook.photos.slice(0, 3).map((ph, idx) => (
                              <figure
                                key={ph.url}
                                className="overflow-hidden border border-[#8a6d1c]/35 bg-white"
                              >
                                <div className="aspect-[4/3] w-full overflow-hidden bg-black/10">
                                  <img
                                    src={ph.url}
                                    alt={ph.caption}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                                <figcaption className="truncate px-2.5 py-2 font-display text-xs italic text-[#575046]">
                                  Fig. {idx + 1} — {ph.caption}
                                </figcaption>
                              </figure>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="py-4 text-sm text-[#575046]">
                          No gallery photographs attached to this season yet.
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Folio Page-Turn Bar */}
            <nav
              aria-label="Yearbook pages"
              className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#171411]/15 pt-4"
            >
              <button
                type="button"
                onClick={() => goToPage(safePageIdx - 1)}
                disabled={safePageIdx === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#171411]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#171411] transition-colors hover:bg-[#171411] hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Page</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {pages.map((pg, idx) => {
                  const active = idx === safePageIdx;
                  const preset =
                    pg.kind === 'honoree'
                      ? getPresetForHonoree(pg.honoree)
                      : null;
                  return (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => goToPage(idx)}
                      style={
                        active && preset
                          ? {
                              backgroundColor: preset.primaryHex,
                              borderColor: preset.primaryHex,
                              color: '#ffffff',
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? preset
                            ? ''
                            : 'border-[#171411] bg-[#171411] text-white'
                          : 'border-[#171411]/15 bg-white text-[#575046] hover:border-[#171411]/40 hover:text-[#171411]'
                      }`}
                    >
                      <span className="tabular-nums opacity-70">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{pg.navLabel}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => goToPage(safePageIdx + 1)}
                disabled={safePageIdx >= pages.length - 1}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#171411]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#171411] transition-colors hover:bg-[#171411] hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Next Page</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          </div>
        )}

        {/* ================= FULL SHEET & PRINTABLE VIEW ================= */}
        <div className={viewMode === 'sheet' ? 'block' : 'hidden print:block'}>
          {/* Masthead */}
          <header className="border-b-2 border-[#171411] pb-5 text-center">
            <p className="font-mono text-[11px] font-bold tracking-[0.26em] text-[#8A1C1C] uppercase">
              District Quiz Royale · Official Permanent Academic Record
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#171411] sm:text-5xl">
              {yearbook.seasonLabel} Yearbook
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {[
                { label: 'Quizzes', value: yearbook.totals.quizzes },
                { label: '1st Gold', value: yearbook.totals.first },
                { label: '2nd Silver', value: yearbook.totals.second },
                { label: '3rd Bronze', value: yearbook.totals.third },
                { label: 'Qual Rate', value: `${yearbook.totals.qualRate}%` },
                { label: 'Podium %', value: `${yearbook.totals.podiumRate}%` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[#171411]/15 bg-white/80 px-2 py-2.5 text-center"
                >
                  <p className="font-mono text-[10px] font-bold tracking-wider text-[#575046] uppercase">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold text-[#171411] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </header>

          {/* Honor Roll & Triple Crowns */}
          <section className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#8a6d1c]/35 bg-white/75 p-4">
              <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#8A1C1C] uppercase">
                <Award className="h-4 w-4" />
                <span>Season Honor Roll</span>
              </h3>
              <dl className="mt-3 space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-1.5">
                  <dt className="font-mono text-[11px] font-bold text-[#575046]">
                    GOLD SOVEREIGN
                  </dt>
                  <dd className="font-display font-bold text-[#171411]">
                    {yearbook.awards.goldSovereign}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-1.5">
                  <dt className="font-mono text-[11px] font-bold text-[#575046]">
                    CLUTCH QUALIFIER
                  </dt>
                  <dd className="font-display font-bold text-[#171411]">
                    {yearbook.awards.clutchQualifier}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-1.5">
                  <dt className="font-mono text-[11px] font-bold text-[#575046]">
                    PODIUM REGULARITY
                  </dt>
                  <dd className="font-display font-bold text-[#171411]">
                    {yearbook.awards.podiumRegularity}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="font-mono text-[11px] font-bold text-[#575046]">
                    QUIZ MVP LEADER
                  </dt>
                  <dd className="font-display font-bold text-[#8A1C1C]">
                    {yearbook.awards.mvpLeader}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-[#8a6d1c]/35 bg-white/75 p-4">
              <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#7c5812] uppercase">
                <Users className="h-4 w-4" />
                <span>Top Squad Synergies &amp; Triple Crowns</span>
              </h3>
              {yearbook.tripleCrownHolders.length > 0 && (
                <p className="mt-2.5 rounded-lg border border-[#d4af37]/50 bg-[#fef8e2] px-3 py-1.5 font-mono text-xs font-bold text-[#6e4c0b]">
                  <Crown className="mr-1.5 inline h-3.5 w-3.5" />
                  Triple Crown:{' '}
                  {yearbook.tripleCrownHolders.map((t) => t.player).join(', ')}
                </p>
              )}
              <ul className="mt-3 space-y-1.5 text-xs">
                {yearbook.topSynergies.slice(0, 4).map((syn) => (
                  <li
                    key={syn.pair}
                    className="flex items-center justify-between gap-2 border-b border-black/10 pb-1 last:border-b-0"
                  >
                    <span className="font-semibold text-[#171411]">
                      {syn.pair}
                    </span>
                    <span className="font-mono text-[11px] text-[#575046] tabular-nums">
                      {syn.podiums} Top-3 · {syn.wins}W · {syn.qualRate}% Qual
                    </span>
                  </li>
                ))}
                {yearbook.topSynergies.length === 0 && (
                  <li className="text-[#575046]">No shared team records yet.</li>
                )}
              </ul>
            </div>
          </section>

          {/* Hall of Fame & Champion Summary Row for Print */}
          {honoreeSpreads.length > 0 && (
            <section className="mt-6 rounded-xl border border-[#8a6d1c]/35 bg-white/85 p-4">
              <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#8A1C1C] uppercase">
                <Crown className="h-4 w-4" />
                <span>Season Champions &amp; Hall of Fame Inductees</span>
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {honoreeSpreads.map((h) => (
                  <div
                    key={h.id}
                    className="border border-[#171411]/12 bg-[#fbf8f0] p-3 text-xs"
                  >
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#7c5812] uppercase">
                      {h.kicker}
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold text-[#171411]">
                      {h.name} — {h.honorTitle}
                    </p>
                    <p className="mt-1 italic text-[#575046]">{h.citation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Full Standings Table */}
          <section className="mt-6 rounded-xl border border-[#171411]/20 bg-white/85 p-4">
            <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
              <Trophy className="h-4 w-4 text-[#8a6510]" />
              <span>
                Championship Leaderboard ({yearbook.rankedStandings.length})
              </span>
            </h3>
            {yearbook.rankedStandings.length === 0 ? (
              <p className="mt-3 text-sm text-[#575046]">
                No leaderboard entries for this season.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b-2 border-[#171411]/25 font-mono text-[10px] tracking-wider text-[#575046] uppercase">
                      <th className="py-2 pr-2">Rank</th>
                      <th className="py-2 px-2">Player</th>
                      <th className="py-2 px-2 text-center">1st</th>
                      <th className="py-2 px-2 text-center">2nd</th>
                      <th className="py-2 px-2 text-center">3rd</th>
                      <th className="py-2 px-2 text-center">Qual %</th>
                      <th className="py-2 px-2 text-center">MVPs</th>
                      <th className="py-2 pl-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {yearbook.rankedStandings.slice(0, 12).map((row) => (
                      <tr key={row.player}>
                        <td className="py-2 pr-2 font-mono font-bold text-[#8a6510]">
                          #{row.rank}
                        </td>
                        <td className="py-2 px-2 font-semibold text-[#171411]">
                          <span>{row.player}</span>
                          {row.isTripleCrown && (
                            <span className="ml-1.5 font-mono text-[10px] font-bold text-[#8a6510]">
                              3x
                            </span>
                          )}
                          {row.bestStreak >= 2 && (
                            <span className="ml-1.5 inline-flex items-center font-mono text-[10px] font-bold text-[#8A1C1C]">
                              <Flame className="mr-0.5 inline h-3 w-3" />
                              {row.bestStreak}x
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold">
                          {row.first}
                        </td>
                        <td className="py-2 px-2 text-center font-mono">
                          {row.second}
                        </td>
                        <td className="py-2 px-2 text-center font-mono">
                          {row.third}
                        </td>
                        <td className="py-2 px-2 text-center font-mono">
                          {row.qualRate}%
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-[#8A1C1C]">
                          {row.mvps}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono font-extrabold text-[#171411]">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* External Quiz Highlights */}
          {yearbook.highlights.length > 0 && (
            <section className="mt-6 rounded-xl border border-[#171411]/20 bg-white/85 p-4">
              <h3 className="font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
                External Quiz Log ({yearbook.highlights.length} Competitions)
              </h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {yearbook.highlights.slice(0, 8).map((qz) => (
                  <div
                    key={qz.id}
                    className="rounded-lg border border-black/10 bg-[#fbf8f0] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-[#171411]">
                        {qz.quizName}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#8A1C1C]">
                        {qz.position}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[#575046]">
                      {qz.yearBS} B.S. · {qz.host} · {qz.rating}/10
                      {qz.mvp ? ` · MVP: ${qz.mvp}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Yearbook Gallery Photos */}
          {yearbook.photos.length > 0 && (
            <section className="mt-6">
              <h3 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#171411] uppercase">
                <ImageIcon className="h-4 w-4 text-[#8a6510]" />
                <span>Season Photo Memories</span>
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {yearbook.photos.slice(0, 3).map((ph) => (
                  <figure
                    key={ph.url}
                    className="overflow-hidden rounded-xl border border-[#8a6d1c]/35 bg-white"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-black/10">
                      <img
                        src={ph.url}
                        alt={ph.caption}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <figcaption className="truncate px-2.5 py-1.5 font-mono text-[10px] text-[#575046]">
                      {ph.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>
      </motion.div>
    </div>
  );
}
