import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Castle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Home,
  Lock,
  LogOut,
  Menu,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AchievementDef,
  AdminAuditCategory,
  AdminAuditEntry,
  AdminAuditUndoPayload,
  AnonQuestionCategory,
  AnonymousQuestion,
  ArchivedNewspaperEdition,
  AuctionItem,
  AvatarFrameItem,
  CareerSpotlightPin,
  CertificateRecord,
  ChallengeClaimRequest,
  ClubPermission,
  ConnectStateBundle,
  DailyUserQuote,
  DqrUser,
  DuelConfig,
  DuelMatch,
  DuelParticipantProgress,
  DuelQuestion,
  GalleryPhoto,
  IntroSettings,
  LevelRange,
  LiveQuizConfig,
  LiveQuizShow,
  MainTab,
  NewspaperEdition,
  NewspaperReactionKey,
  PastWinnerRecord,
  ProfileAccentId,
  QuizRecord,
  RankDef,
  ReflexRecord,
  RivalHistoryEvent,
  RivalRecord,
  ShowcaseBannerDef,
  ShowcaseBannerId,
  ShowcasePatternId,
  ShowcaseStatKey,
  SoundtrackTrack,
  StreakBand,
  SystemChallenge,
  SystemConfig,
  SystemGuidanceItem,
  SystemMessage,
  SystemPrediction,
  Territory,
  TitleItem,
  UserQuoteReactionKey,
  UserQuoteTag,
  UserRole,
  UserWeeklyTracker,
  VerdictRecord,
  WrittenWorksheet,
} from './types';
import {
  buildUserSnapshot,
  countUserTerritories,
  formatRivalDate,
  parseQuestionsCount,
  resolveRank,
} from './utils/rivalHelpers';
import {
  createFreshWeeklySummary,
  createInitialWeeklyTracker,
  getWeekStartIso,
} from './utils/weeklyHelpers';
import { computeUserDethroneAlerts } from './utils/territoryHelpers';
import {
  buildTimeOfDayGreeting,
  buildYearEndLetterData,
  getLocalDayKey,
  isDecember31,
  TimeOfDayGreeting,
  YearlyUserRecord,
  YearEndLetterData,
} from './utils/yearEndHelpers';
import {
  computeAllDuelElos,
  DUEL_ACCEPT_WINDOW_MS,
  DUEL_REQUIRED_XP,
  selectDuelQuestions,
} from './utils/duelHelpers';
import { resolveQuizMvp } from './utils/cardExportHelpers';
import {
  INITIAL_DUEL_CONFIG,
  INITIAL_DUEL_QUESTIONS,
} from './data/duelBankSeed';
import {
  INITIAL_LIVE_QUIZ_CONFIG,
  INITIAL_LIVE_QUIZZES,
} from './data/liveQuizSeed';
import {
  INITIAL_AUCTIONS,
  INITIAL_BS_YEARS,
  INITIAL_CHALLENGES,
  INITIAL_GALLERY,
  INITIAL_GUIDANCE,
  INITIAL_INTRO_SETTINGS,
  INITIAL_NEWSPAPER,
  INITIAL_PAST_WINNERS,
  INITIAL_PREDICTIONS,
  INITIAL_QUIZZES,
  INITIAL_SYSTEM_CONFIG,
  INITIAL_SYSTEM_MESSAGES,
  INITIAL_TERRITORIES,
  INITIAL_USERS,
  INITIAL_VERDICTS,
} from './data/initialData';
import {
  DEFAULT_ACHIEVEMENTS,
  DEFAULT_LEVEL_RANGES,
  DEFAULT_RANKS,
  DEFAULT_STREAK_BANDS,
  FIFTY_TITLE_PRESETS,
  getXpCostForNextLevel,
} from './data/presets';
import { IntroductionPage } from './components/IntroductionPage';
import { HallOfFame } from './components/HallOfFame';
import { AscensionPath } from './components/AscensionPath';
import { TerritoriesPage } from './components/TerritoriesPage';
import { NewspaperPage } from './components/NewspaperPage';
import { SystemPage } from './components/SystemPage';
import { ExtraEnjoyPage, ExtraEnjoySubTab } from './components/ExtraEnjoyPage';
import { AdminPanel } from './components/AdminPanel';
import { LiveQuizPage } from './components/LiveQuizPage';
import { LiveQuizProjectorView } from './components/LiveQuizProjectorView';
import { LiveQuizPhoneBuzzer } from './components/LiveQuizPhoneBuzzer';
import { LiveQuizAudienceView } from './components/LiveQuizAudienceView';
import { DqrConnectPage } from './components/connect/DqrConnectPage';
import { CONNECT_STORE_KEY } from './lib/connectSupabase';
import {
  createInitialConnectState,
  getPendingAssignmentsCount,
  getTotalUnreadMessagesCount,
  syncGlobalCommunityParticipants,
} from './utils/connectHelpers';
import { LoginModal } from './components/LoginModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PWAUpdatePrompt } from './components/PWAUpdatePrompt';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastHost, ToastItem, ToastTone } from './components/ToastHost';
import { YearEndLetterModal } from './components/YearEndLetterModal';
import {
  CelebrationFanfareModal,
  FanfareEvent,
} from './components/CelebrationFanfareModal';
import { ClubThemeSwitcher } from './components/ClubThemeSwitcher';
import { liveQuizAudio } from './utils/liveQuizAudio';
import {
  canOpenAdminPanel,
  getRoleBadgeMeta,
  hasPermission,
  normalizeUserRole,
} from './utils/rbac';
import { redactPlaintextPin } from './utils/pinAuth';
import {
  CLUB_THEMES,
  ClubThemeContext,
  ClubThemeId,
  getTimeOfDayLighting,
  TimeLightingProfile,
} from './utils/clubTheme';
import {
  deleteLiveQuizFromSupabase,
  deleteQuizFromSupabase,
  deleteUserFromSupabase,
  flushSupabaseOfflineQueue,
  formatRelativeLastSeen,
  loadAllStoreFromSupabase,
  loadLiveQuizzesFromSupabase,
  loadQuizzesFromSupabase,
  loadSystemMessagesFromSupabase,
  loadTerritoriesFromSupabase,
  loadUsersFromSupabase,
  mapRowToDqrUser,
  markUserOfflineKeepalive,
  PRESENCE_STALE_MS,
  saveStoreToSupabase,
  supabase,
  syncLiveQuizzesToSupabase,
  syncQuizzesToSupabase,
  syncSystemMessagesToSupabase,
  syncTerritoriesToSupabase,
  syncUsersToSupabase,
  updateUserPresenceInSupabase,
  upsertQuizToSupabase,
  upsertSystemMessageToSupabase,
  upsertTerritoryToSupabase,
  upsertUserToSupabase,
} from './lib/supabase';

const FALLBACK_TERRITORY_ICONS: Record<
  string,
  { iconType: Territory['iconType']; customIconUrl: string | null }
> = Object.fromEntries(
  INITIAL_TERRITORIES.map((t) => [
    t.id,
    { iconType: t.iconType, customIconUrl: t.customIconUrl },
  ])
);

const STORAGE_KEYS = {
  intro: 'dqr_v2_intro',
  years: 'dqr_v2_years',
  quizzes: 'dqr_v2_quizzes',
  gallery: 'dqr_v2_gallery',
  users: 'dqr_v2_users',
  session: 'dqr_v2_session',
  ranks: 'dqr_v2_ranks',
  levels: 'dqr_v2_levels',
  streaks: 'dqr_v2_streaks',
  titles: 'dqr_v2_titles',
  auctions: 'dqr_v2_auctions',
  pastWinners: 'dqr_v2_past_winners',
  certificates: 'dqr_v2_certificates',
  territories: 'dqr_v2_territories',
  newspaper: 'dqr_v2_newspaper',
  newspaperArchive: 'dqr_v2_newspaper_archive',
  dismissedDethrones: 'dqr_v2_dismissed_dethrones',
  sysConfig: 'dqr_v2_sys_config',
  sysMsgs: 'dqr_v2_sys_msgs',
  predictions: 'dqr_v2_predictions',
  guidance: 'dqr_v2_guidance',
  challenges: 'dqr_v2_challenges',
  challengeClaims: 'dqr_v2_challenge_claims',
  verdicts: 'dqr_v2_verdicts',
  rivalries: 'dqr_v2_rivalries',
  weeklyTrackers: 'dqr_v2_weekly_trackers',
  anonQuestions: 'dqr_v2_anon_questions',
  userQuotes: 'dqr_v2_user_quotes',
  userMoods: 'dqr_v2_user_moods',
  userExtras: 'dqr_v2_user_extras',
  guestReaderId: 'dqr_v2_guest_id',
  yearlyRecords: 'dqr_v2_yearly_records',
  dailyCheckins: 'dqr_v2_daily_checkins',
  yearEndSeen: 'dqr_v2_yearend_seen',
  duelQuestions: 'dqr_v2_duel_questions',
  duelConfig: 'dqr_v2_duel_config',
  duelMatches: 'dqr_v2_duel_matches',
  liveQuizzes: 'dqr_v2_live_quizzes',
  liveQuizConfig: 'dqr_v2_live_quiz_config',
  liveQuizExtras: 'dqr_v2_live_quiz_extras',
  achievements: 'dqr_v2_achievements',
  writtenWorksheets: 'dqr_v2_written_worksheets',
  sessionLoginAt: 'dqr_v2_session_login_at',
  soundEnabled: 'dqr_v2_sound_enabled',
  soundVolume: 'dqr_v2_sound_volume',
  soundTrackIdx: 'dqr_v2_sound_track_idx',
  clubTheme: 'dqr_v2_club_theme',
  timeLighting: 'dqr_v2_time_lighting',
  connectState: CONNECT_STORE_KEY,
  reflexRecords: 'dqr_v2_reflex_records',
  adminAudit: 'dqr_v2_admin_audit',
  lastOtaNonce: 'dqr_v2_last_ota_nonce',
  dismissedOtaNonce: 'dqr_v2_dismissed_ota_nonce',
};

interface StoredLiveQuizExtras {
  launchPin?: string;
  subtitle?: string;
  typographyPreset?: string;
  eventCrestUrl?: string;
}

interface StoredUserExtras {
  pinHash?: string;
  role?: UserRole;
  customPermissions?: ClubPermission[];
  profileAccent?: ProfileAccentId | null;
  openForDuel?: boolean;
  duelStatusNote?: string;
  ownedFrameIds?: string[];
  equippedFrameId?: string | null;
  showcaseStats?: ShowcaseStatKey[];
  showcasePattern?: ShowcasePatternId;
  ownedBannerIds?: string[];
  equippedBannerId?: ShowcaseBannerId | null;
  mottoText?: string;
  spotlightPin?: CareerSpotlightPin | null;
  kickedAt?: number;
  lastSeenAt?: number;
}

function getOrCreateGuestReaderId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.guestReaderId);
    if (existing && existing.trim()) return existing;
    const created = `guest-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_KEYS.guestReaderId, created);
    return created;
  } catch {
    return 'guest-reader';
  }
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;

  const isProjectorMode = params?.get('projector') === 'live';
  const buzzerRoomCode = params?.get('buzzer')?.trim() || '';
  const partyWatchCode =
    params?.get('party')?.trim() ||
    params?.get('audience')?.trim() ||
    params?.get('watch')?.trim() ||
    '';

  if (isProjectorMode) {
    return (
      <MotionConfig reducedMotion="user">
        <LiveQuizProjectorView />
      </MotionConfig>
    );
  }

  if (buzzerRoomCode) {
    return (
      <MotionConfig reducedMotion="user">
        <LiveQuizPhoneBuzzer roomCode={buzzerRoomCode} />
      </MotionConfig>
    );
  }

  if (partyWatchCode) {
    return (
      <MotionConfig reducedMotion="user">
        <LiveQuizAudienceView
          initialPartyCode={partyWatchCode}
          onExit={() => {
            if (typeof window !== 'undefined') {
              window.location.search = '';
            }
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <MainDqrApp />
    </MotionConfig>
  );
}

function MainDqrApp() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [pendingTab, setPendingTab] = useState<MainTab | null>(null);
  const [pendingExtraSubTab, setPendingExtraSubTab] =
    useState<ExtraEnjoySubTab | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadStored<boolean>(STORAGE_KEYS.soundEnabled, false)
  );
  const [soundVolume, setSoundVolume] = useState<number>(() =>
    loadStored<number>(STORAGE_KEYS.soundVolume, 0.65)
  );
  const [soundTrackIdx, setSoundTrackIdx] = useState<number>(() =>
    loadStored<number>(STORAGE_KEYS.soundTrackIdx, 0)
  );
  const [clubThemeId, setClubThemeId] = useState<ClubThemeId>(() => {
    const stored = loadStored<string>(STORAGE_KEYS.clubTheme, 'obsidian');
    return stored === 'parchment' ||
      stored === 'emerald' ||
      stored === 'sovereign' ||
      stored === 'strategist' ||
      stored === 'atelier' ||
      stored === 'apple' ||
      stored === 'chesscom'
      ? stored
      : 'obsidian';
  });
  const activeTheme = CLUB_THEMES[clubThemeId];

  const [autoLightingEnabled, setAutoLightingEnabled] = useState<boolean>(() =>
    loadStored<boolean>(STORAGE_KEYS.timeLighting, true)
  );
  const [timeLighting, setTimeLighting] = useState<TimeLightingProfile>(() =>
    getTimeOfDayLighting()
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLighting(getTimeOfDayLighting());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.timeLighting,
        JSON.stringify(autoLightingEnabled)
      );
    } catch {
      // Ignore quota errors
    }
  }, [autoLightingEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clubTheme, JSON.stringify(clubThemeId));
    } catch {
      // Ignore quota errors
    }
    document.documentElement.dataset.clubTheme = clubThemeId;
    document.body.style.backgroundColor = activeTheme.bodyBgHex;
    document.body.style.color = activeTheme.bodyInkHex;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', activeTheme.metaThemeColor);
    }
  }, [clubThemeId, activeTheme]);

  const themeContextValue = useMemo(
    () => ({
      themeId: clubThemeId,
      theme: activeTheme,
      setThemeId: setClubThemeId,
      autoLightingEnabled,
      setAutoLightingEnabled,
      timeLighting,
    }),
    [clubThemeId, activeTheme, autoLightingEnabled, timeLighting]
  );

  const [soundPopoverOpen, setSoundPopoverOpen] = useState(false);
  const [navDotsOpen, setNavDotsOpen] = useState(false);
  const [hoveredDotTab, setHoveredDotTab] = useState<string | null>(null);
  const [audienceWatchCode, setAudienceWatchCode] = useState<string | null>(null);
  const [isTimedBattleActive, setIsTimedBattleActive] = useState(false);
  const [isLiveQuizStageActive, setIsLiveQuizStageActive] = useState(false);
  const [dismissedOtaNonce, setDismissedOtaNonce] = useState<number>(() =>
    loadStored<number>(STORAGE_KEYS.dismissedOtaNonce, -1)
  );
  const lastOtaNonceRef = useRef<number>(
    loadStored<number>(STORAGE_KEYS.lastOtaNonce, 0)
  );
  const otaBaselineReadyRef = useRef(false);
  const [fanfareEvent, setFanfareEvent] = useState<FanfareEvent | null>(null);
  const siteAudioRef = useRef<HTMLAudioElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const moreNavBtnRef = useRef<HTMLButtonElement | null>(null);
  const soundContainerRef = useRef<HTMLDivElement | null>(null);
  const navDotsContainerRef = useRef<HTMLDivElement | null>(null);
  const navTabRefs = useRef<Partial<Record<MainTab, HTMLButtonElement | null>>>({});
  const hydratingRef = useRef(false);
  const dailyAutoRanForDayRef = useRef<string | null>(null);
  const prevCelebrationRef = useRef<{
    userId: string;
    rankId: string;
    ownedTitleIds: string[];
  } | null>(null);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (message: string, tone: ToastTone = 'gold') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const [introSettings, setIntroSettings] = useState<IntroSettings>(() =>
    loadStored(STORAGE_KEYS.intro, INITIAL_INTRO_SETTINGS)
  );
  const [bsYears, setBsYears] = useState<string[]>(() =>
    loadStored(STORAGE_KEYS.years, INITIAL_BS_YEARS)
  );
  const [quizzes, setQuizzes] = useState<QuizRecord[]>(() =>
    loadStored(STORAGE_KEYS.quizzes, INITIAL_QUIZZES)
  );
  const [gallery, setGallery] = useState<GalleryPhoto[]>(() =>
    loadStored(STORAGE_KEYS.gallery, INITIAL_GALLERY)
  );
  const [users, setUsers] = useState<DqrUser[]>(() =>
    loadStored(STORAGE_KEYS.users, INITIAL_USERS)
  );
  // Logged out by default unless a verified session was stored
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadStored<string | null>(STORAGE_KEYS.session, null)
  );
  const [guestReaderId] = useState<string>(() => getOrCreateGuestReaderId());

  const [ranks, setRanks] = useState<RankDef[]>(() =>
    loadStored(STORAGE_KEYS.ranks, DEFAULT_RANKS)
  );
  const [levelRanges, setLevelRanges] = useState<LevelRange[]>(() =>
    loadStored(STORAGE_KEYS.levels, DEFAULT_LEVEL_RANGES)
  );
  const [streakBands, setStreakBands] = useState<StreakBand[]>(() =>
    loadStored(STORAGE_KEYS.streaks, DEFAULT_STREAK_BANDS)
  );
  const [titles, setTitles] = useState<TitleItem[]>(() =>
    loadStored(STORAGE_KEYS.titles, FIFTY_TITLE_PRESETS)
  );
  const [achievements, setAchievements] = useState<AchievementDef[]>(() =>
    loadStored(STORAGE_KEYS.achievements, DEFAULT_ACHIEVEMENTS)
  );
  const [writtenWorksheets, setWrittenWorksheets] = useState<WrittenWorksheet[]>(
    () => loadStored(STORAGE_KEYS.writtenWorksheets, [])
  );
  const [auctions, setAuctions] = useState<AuctionItem[]>(() =>
    loadStored(STORAGE_KEYS.auctions, INITIAL_AUCTIONS)
  );
  const [pastWinners, setPastWinners] = useState<PastWinnerRecord[]>(() =>
    loadStored(STORAGE_KEYS.pastWinners, INITIAL_PAST_WINNERS)
  );
  const [certificates, setCertificates] = useState<CertificateRecord[]>(() =>
    loadStored(STORAGE_KEYS.certificates, [])
  );
  const [territories, setTerritories] = useState<Territory[]>(() =>
    loadStored(STORAGE_KEYS.territories, INITIAL_TERRITORIES)
  );
  const [newspaper, setNewspaper] = useState<NewspaperEdition>(() =>
    loadStored(STORAGE_KEYS.newspaper, INITIAL_NEWSPAPER)
  );
  const [newspaperArchive, setNewspaperArchive] = useState<
    ArchivedNewspaperEdition[]
  >(() => loadStored(STORAGE_KEYS.newspaperArchive, []));
  const [dismissedDethroneIds, setDismissedDethroneIds] = useState<string[]>(
    () => loadStored(STORAGE_KEYS.dismissedDethrones, [])
  );
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(() =>
    loadStored(STORAGE_KEYS.sysConfig, INITIAL_SYSTEM_CONFIG)
  );
  const [systemMessages, setSystemMessages] = useState<SystemMessage[]>(() =>
    loadStored(STORAGE_KEYS.sysMsgs, INITIAL_SYSTEM_MESSAGES)
  );
  const [predictions, setPredictions] = useState<SystemPrediction[]>(() =>
    loadStored(STORAGE_KEYS.predictions, INITIAL_PREDICTIONS)
  );
  const [guidance, setGuidance] = useState<SystemGuidanceItem[]>(() =>
    loadStored(STORAGE_KEYS.guidance, INITIAL_GUIDANCE)
  );
  const [challenges, setChallenges] = useState<SystemChallenge[]>(() =>
    loadStored(STORAGE_KEYS.challenges, INITIAL_CHALLENGES)
  );
  const [challengeClaims, setChallengeClaims] = useState<ChallengeClaimRequest[]>(
    () => loadStored(STORAGE_KEYS.challengeClaims, [])
  );
  const [verdicts, setVerdicts] = useState<VerdictRecord[]>(() =>
    loadStored(STORAGE_KEYS.verdicts, INITIAL_VERDICTS)
  );
  const [rivalries, setRivalries] = useState<RivalRecord[]>(() =>
    loadStored(STORAGE_KEYS.rivalries, [])
  );
  const [weeklyTrackers, setWeeklyTrackers] = useState<
    Record<string, UserWeeklyTracker>
  >(() => loadStored(STORAGE_KEYS.weeklyTrackers, {}));
  const [anonQuestions, setAnonQuestions] = useState<AnonymousQuestion[]>(() =>
    loadStored(STORAGE_KEYS.anonQuestions, [])
  );
  const [userQuotes, setUserQuotes] = useState<DailyUserQuote[]>(() =>
    loadStored(STORAGE_KEYS.userQuotes, [])
  );
  const [yearlyRecords, setYearlyRecords] = useState<
    Record<string, YearlyUserRecord>
  >(() => loadStored(STORAGE_KEYS.yearlyRecords, {}));
  const [duelQuestions, setDuelQuestions] = useState<DuelQuestion[]>(() =>
    loadStored(STORAGE_KEYS.duelQuestions, INITIAL_DUEL_QUESTIONS)
  );
  const [duelConfig, setDuelConfig] = useState<DuelConfig>(() =>
    loadStored(STORAGE_KEYS.duelConfig, INITIAL_DUEL_CONFIG)
  );
  const [duelMatches, setDuelMatches] = useState<DuelMatch[]>(() =>
    loadStored(STORAGE_KEYS.duelMatches, [])
  );
  const [liveQuizzes, setLiveQuizzes] = useState<LiveQuizShow[]>(() =>
    loadStored(STORAGE_KEYS.liveQuizzes, INITIAL_LIVE_QUIZZES)
  );
  const [liveQuizConfig, setLiveQuizConfig] = useState<LiveQuizConfig>(() =>
    loadStored(STORAGE_KEYS.liveQuizConfig, INITIAL_LIVE_QUIZ_CONFIG)
  );
  const [connectState, setConnectState] = useState<ConnectStateBundle>(() =>
    syncGlobalCommunityParticipants(
      loadStored(
        STORAGE_KEYS.connectState,
        createInitialConnectState(INITIAL_USERS)
      ),
      INITIAL_USERS
    )
  );
  const [reflexRecords, setReflexRecords] = useState<ReflexRecord[]>(() =>
    loadStored(STORAGE_KEYS.reflexRecords, [])
  );
  const [adminAuditLogs, setAdminAuditLogs] = useState<AdminAuditEntry[]>(() =>
    loadStored(STORAGE_KEYS.adminAudit, [])
  );
  const [liveQuizUnlocked, setLiveQuizUnlocked] = useState(false);
  const [dailyGreeting, setDailyGreeting] = useState<{
    userId: string;
    greeting: TimeOfDayGreeting;
  } | null>(null);
  const [yearEndLetterData, setYearEndLetterData] =
    useState<YearEndLetterData | null>(null);
  const [yearEndLetterOpen, setYearEndLetterOpen] = useState(false);
  const [extraSubTab, setExtraSubTab] =
    useState<ExtraEnjoySubTab>('question-form');
  const [goodbyeUsername, setGoodbyeUsername] = useState<string | null>(null);
  const goodbyeTimerRef = useRef<number | null>(null);
  const [outbidAlerts, setOutbidAlerts] = useState<
    { auctionId: string; titleName: string; newBid: number; bidderName: string }[]
  >([]);
  const prevAuctionLeadersRef = useRef<
    Record<string, { highestBidderId: string | null; currentBid: number }>
  >({});

  const [cloudReady, setCloudReady] = useState(false);
  const cloudReadyRef = useRef(false);
  const cloudHydratedRef = useRef(false);
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [livePresenceIds, setLivePresenceIds] = useState<string[]>([]);
  const [presenceReady, setPresenceReady] = useState<boolean>(false);
  const [presenceTick, setPresenceTick] = useState<number>(() => Date.now());
  const usersRef = useRef(users);
  usersRef.current = users;
  const duelQuestionsRef = useRef(duelQuestions);
  duelQuestionsRef.current = duelQuestions;
  const duelConfigRef = useRef(duelConfig);
  duelConfigRef.current = duelConfig;
  const duelMatchesRef = useRef(duelMatches);
  duelMatchesRef.current = duelMatches;
  const userMoodsRef = useRef<Record<string, string | null>>(
    loadStored<Record<string, string | null>>(STORAGE_KEYS.userMoods, {})
  );
  const userExtrasRef = useRef<Record<string, StoredUserExtras>>(
    loadStored<Record<string, StoredUserExtras>>(STORAGE_KEYS.userExtras, {})
  );
  const quizzesRef = useRef(quizzes);
  quizzesRef.current = quizzes;
  const lastSyncedJsonRef = useRef<Record<string, string>>({});
  const lastSyncedUsersJsonRef = useRef<string>('');
  const lastSyncedQuizzesJsonRef = useRef<string>('');
  const lastSyncedTerritoriesJsonRef = useRef<string>('');
  const lastSyncedMessagesJsonRef = useRef<string>('');
  const lastSyncedLiveQuizzesJsonRef = useRef<string>('');
  const skipNextRivalDiffRef = useRef(false);
  const userWriteFenceRef = useRef<
    Record<
      string,
      {
        xp: number;
        level: number;
        streak: number;
        rankId: string;
        expiresAt: number;
      }
    >
  >({});
  const levelUpLockRef = useRef<Record<string, number>>({});
  const sessionLoginAtRef = useRef<number>(
    loadStored<number>(STORAGE_KEYS.sessionLoginAt, 0)
  );
  const prevRivalSnapshotRef = useRef<{
    users: Record<
      string,
      { xp: number; rankId: string; streak: number; questions: number }
    >;
    territoryCounts: Record<string, number>;
    challengeCompletions: Record<string, string[]>;
  } | null>(null);

  const applyRemoteStore = useCallback((remote: Record<string, unknown>) => {
    let anyDiff = false;
    const isChanged = (key: string): boolean => {
      if (!(key in remote) || remote[key] === undefined || remote[key] === null)
        return false;
      const serialized = JSON.stringify(remote[key]);
      if (lastSyncedJsonRef.current[key] === serialized) return false;
      lastSyncedJsonRef.current[key] = serialized;
      anyDiff = true;
      return true;
    };

    if (
      remote[STORAGE_KEYS.users] ||
      remote[STORAGE_KEYS.territories] ||
      remote[STORAGE_KEYS.challenges]
    ) {
      skipNextRivalDiffRef.current = true;
    }

    if (isChanged(STORAGE_KEYS.intro))
      setIntroSettings(remote[STORAGE_KEYS.intro] as IntroSettings);
    if (isChanged(STORAGE_KEYS.years))
      setBsYears(remote[STORAGE_KEYS.years] as string[]);
    if (isChanged(STORAGE_KEYS.quizzes)) {
      const nextQuizzes = remote[STORAGE_KEYS.quizzes] as QuizRecord[];
      lastSyncedQuizzesJsonRef.current =
        lastSyncedJsonRef.current[STORAGE_KEYS.quizzes];
      quizzesRef.current = nextQuizzes;
      setQuizzes(nextQuizzes);
    }
    if (isChanged(STORAGE_KEYS.gallery))
      setGallery(remote[STORAGE_KEYS.gallery] as GalleryPhoto[]);
    if (isChanged(STORAGE_KEYS.userMoods)) {
      const incomingMoods = remote[STORAGE_KEYS.userMoods] as Record<
        string,
        string | null
      >;
      userMoodsRef.current = { ...userMoodsRef.current, ...incomingMoods };
      try {
        localStorage.setItem(
          STORAGE_KEYS.userMoods,
          JSON.stringify(userMoodsRef.current)
        );
      } catch {
        // Ignore quota errors
      }
      if (!remote[STORAGE_KEYS.users]) {
        const patchedUsers = usersRef.current.map((u) =>
          u.id in incomingMoods ? { ...u, mood: incomingMoods[u.id] } : u
        );
        usersRef.current = patchedUsers;
        setUsers(patchedUsers);
      }
    }
    if (isChanged(STORAGE_KEYS.userExtras)) {
      const incomingExtras = remote[STORAGE_KEYS.userExtras] as Record<
        string,
        StoredUserExtras
      >;
      userExtrasRef.current = { ...userExtrasRef.current, ...incomingExtras };
      try {
        localStorage.setItem(
          STORAGE_KEYS.userExtras,
          JSON.stringify(userExtrasRef.current)
        );
      } catch {
        // Ignore quota errors
      }
      if (!remote[STORAGE_KEYS.users]) {
        const patchedUsers = usersRef.current.map((u) =>
          u.id in incomingExtras
            ? redactPlaintextPin({ ...u, ...incomingExtras[u.id] })
            : u
        );
        usersRef.current = patchedUsers;
        setUsers(patchedUsers);
      }
    }
    if (isChanged(STORAGE_KEYS.users)) {
      const nextUsers = (remote[STORAGE_KEYS.users] as DqrUser[]).map((u) => {
        let updated = u;
        if (updated.mood === undefined && updated.id in userMoodsRef.current) {
          updated = { ...updated, mood: userMoodsRef.current[updated.id] };
        }
        const extras = userExtrasRef.current[updated.id];
        if (extras) {
          updated = {
            ...updated,
            ...(updated.profileAccent === undefined &&
            extras.profileAccent !== undefined
              ? { profileAccent: extras.profileAccent }
              : {}),
            ...(updated.openForDuel === undefined &&
            extras.openForDuel !== undefined
              ? { openForDuel: extras.openForDuel }
              : {}),
            ...(updated.duelStatusNote === undefined &&
            extras.duelStatusNote !== undefined
              ? { duelStatusNote: extras.duelStatusNote }
              : {}),
            ...(updated.ownedFrameIds === undefined &&
            extras.ownedFrameIds !== undefined
              ? { ownedFrameIds: extras.ownedFrameIds }
              : {}),
            ...(updated.equippedFrameId === undefined &&
            extras.equippedFrameId !== undefined
              ? { equippedFrameId: extras.equippedFrameId }
              : {}),
            ...(updated.showcaseStats === undefined &&
            extras.showcaseStats !== undefined
              ? { showcaseStats: extras.showcaseStats }
              : {}),
            ...(updated.showcasePattern === undefined &&
            extras.showcasePattern !== undefined
              ? { showcasePattern: extras.showcasePattern }
              : {}),
            ...(updated.ownedBannerIds === undefined &&
            extras.ownedBannerIds !== undefined
              ? { ownedBannerIds: extras.ownedBannerIds }
              : {}),
            ...(updated.equippedBannerId === undefined &&
            extras.equippedBannerId !== undefined
              ? { equippedBannerId: extras.equippedBannerId }
              : {}),
            ...(updated.mottoText === undefined &&
            extras.mottoText !== undefined
              ? { mottoText: extras.mottoText }
              : {}),
            ...(updated.spotlightPin === undefined &&
            extras.spotlightPin !== undefined
              ? { spotlightPin: extras.spotlightPin }
              : {}),
            ...(updated.kickedAt === undefined &&
            extras.kickedAt !== undefined
              ? { kickedAt: extras.kickedAt }
              : {}),
            ...(updated.lastSeenAt === undefined &&
            extras.lastSeenAt !== undefined
              ? { lastSeenAt: extras.lastSeenAt }
              : {}),
            ...(updated.pinHash === undefined && extras.pinHash !== undefined
              ? { pinHash: extras.pinHash }
              : {}),
            ...(extras.role !== undefined ? { role: extras.role } : {}),
            ...(updated.customPermissions === undefined &&
            extras.customPermissions !== undefined
              ? { customPermissions: extras.customPermissions }
              : {}),
          };
        }
        const fence = userWriteFenceRef.current[updated.id];
        if (fence && Date.now() < fence.expiresAt) {
          const remoteMatched =
            updated.xp === fence.xp &&
            updated.level === fence.level &&
            updated.streak === fence.streak &&
            updated.rankId === fence.rankId;
          if (remoteMatched) {
            delete userWriteFenceRef.current[updated.id];
          } else {
            updated = {
              ...updated,
              xp: fence.xp,
              level: fence.level,
              streak: fence.streak,
              rankId: fence.rankId,
            };
          }
        }
        return redactPlaintextPin(updated);
      });
      lastSyncedUsersJsonRef.current =
        lastSyncedJsonRef.current[STORAGE_KEYS.users];
      usersRef.current = nextUsers;
      setUsers(nextUsers);
    }
    if (isChanged(STORAGE_KEYS.ranks))
      setRanks(remote[STORAGE_KEYS.ranks] as RankDef[]);
    if (isChanged(STORAGE_KEYS.levels))
      setLevelRanges(remote[STORAGE_KEYS.levels] as LevelRange[]);
    if (isChanged(STORAGE_KEYS.streaks))
      setStreakBands(remote[STORAGE_KEYS.streaks] as StreakBand[]);
    if (isChanged(STORAGE_KEYS.titles))
      setTitles(remote[STORAGE_KEYS.titles] as TitleItem[]);
    if (isChanged(STORAGE_KEYS.achievements))
      setAchievements(remote[STORAGE_KEYS.achievements] as AchievementDef[]);
    if (isChanged(STORAGE_KEYS.writtenWorksheets))
      setWrittenWorksheets(
        remote[STORAGE_KEYS.writtenWorksheets] as WrittenWorksheet[]
      );
    if (isChanged(STORAGE_KEYS.auctions))
      setAuctions(remote[STORAGE_KEYS.auctions] as AuctionItem[]);
    if (isChanged(STORAGE_KEYS.pastWinners))
      setPastWinners(remote[STORAGE_KEYS.pastWinners] as PastWinnerRecord[]);
    if (isChanged(STORAGE_KEYS.certificates))
      setCertificates(remote[STORAGE_KEYS.certificates] as CertificateRecord[]);
    if (isChanged(STORAGE_KEYS.territories)) {
      lastSyncedTerritoriesJsonRef.current =
        lastSyncedJsonRef.current[STORAGE_KEYS.territories];
      setTerritories(remote[STORAGE_KEYS.territories] as Territory[]);
    }
    if (isChanged(STORAGE_KEYS.newspaper))
      setNewspaper(remote[STORAGE_KEYS.newspaper] as NewspaperEdition);
    if (isChanged(STORAGE_KEYS.newspaperArchive))
      setNewspaperArchive(
        remote[STORAGE_KEYS.newspaperArchive] as ArchivedNewspaperEdition[]
      );
    if (isChanged(STORAGE_KEYS.sysConfig))
      setSystemConfig(remote[STORAGE_KEYS.sysConfig] as SystemConfig);
    if (isChanged(STORAGE_KEYS.sysMsgs)) {
      lastSyncedMessagesJsonRef.current =
        lastSyncedJsonRef.current[STORAGE_KEYS.sysMsgs];
      setSystemMessages(remote[STORAGE_KEYS.sysMsgs] as SystemMessage[]);
    }
    if (isChanged(STORAGE_KEYS.predictions))
      setPredictions(remote[STORAGE_KEYS.predictions] as SystemPrediction[]);
    if (isChanged(STORAGE_KEYS.guidance))
      setGuidance(remote[STORAGE_KEYS.guidance] as SystemGuidanceItem[]);
    if (isChanged(STORAGE_KEYS.challenges))
      setChallenges(remote[STORAGE_KEYS.challenges] as SystemChallenge[]);
    if (isChanged(STORAGE_KEYS.challengeClaims))
      setChallengeClaims(
        remote[STORAGE_KEYS.challengeClaims] as ChallengeClaimRequest[]
      );
    if (isChanged(STORAGE_KEYS.verdicts))
      setVerdicts(remote[STORAGE_KEYS.verdicts] as VerdictRecord[]);
    if (isChanged(STORAGE_KEYS.rivalries))
      setRivalries(remote[STORAGE_KEYS.rivalries] as RivalRecord[]);
    if (isChanged(STORAGE_KEYS.weeklyTrackers))
      setWeeklyTrackers(
        remote[STORAGE_KEYS.weeklyTrackers] as Record<string, UserWeeklyTracker>
      );
    if (isChanged(STORAGE_KEYS.anonQuestions))
      setAnonQuestions(
        remote[STORAGE_KEYS.anonQuestions] as AnonymousQuestion[]
      );
    if (isChanged(STORAGE_KEYS.userQuotes))
      setUserQuotes(remote[STORAGE_KEYS.userQuotes] as DailyUserQuote[]);
    if (isChanged(STORAGE_KEYS.yearlyRecords))
      setYearlyRecords(
        remote[STORAGE_KEYS.yearlyRecords] as Record<string, YearlyUserRecord>
      );
    if (isChanged(STORAGE_KEYS.duelQuestions)) {
      const nextBank = remote[STORAGE_KEYS.duelQuestions] as DuelQuestion[];
      duelQuestionsRef.current = nextBank;
      setDuelQuestions(nextBank);
    }
    if (isChanged(STORAGE_KEYS.duelConfig)) {
      const nextCfg = remote[STORAGE_KEYS.duelConfig] as DuelConfig;
      duelConfigRef.current = nextCfg;
      setDuelConfig(nextCfg);
    }
    if (isChanged(STORAGE_KEYS.duelMatches)) {
      const nextMatches = remote[STORAGE_KEYS.duelMatches] as DuelMatch[];
      duelMatchesRef.current = nextMatches;
      setDuelMatches(nextMatches);
    }
    if (isChanged(STORAGE_KEYS.liveQuizzes)) {
      setLiveQuizzes(remote[STORAGE_KEYS.liveQuizzes] as LiveQuizShow[]);
    }
    if (isChanged(STORAGE_KEYS.liveQuizConfig)) {
      setLiveQuizConfig(remote[STORAGE_KEYS.liveQuizConfig] as LiveQuizConfig);
    }
    if (isChanged(STORAGE_KEYS.connectState)) {
      const incomingConnect = remote[
        STORAGE_KEYS.connectState
      ] as ConnectStateBundle;
      setConnectState(
        syncGlobalCommunityParticipants(incomingConnect, usersRef.current)
      );
    }
    if (isChanged(STORAGE_KEYS.reflexRecords)) {
      setReflexRecords(remote[STORAGE_KEYS.reflexRecords] as ReflexRecord[]);
    }
    if (isChanged(STORAGE_KEYS.adminAudit)) {
      setAdminAuditLogs(remote[STORAGE_KEYS.adminAudit] as AdminAuditEntry[]);
    }

    if (!anyDiff) {
      skipNextRivalDiffRef.current = false;
    }
  }, []);

  const hydrateFromSupabase = useCallback(async (): Promise<boolean> => {
    if (!supabase) return false;
    if (hydratingRef.current) return false;
    hydratingRef.current = true;
    try {
    const [
      remote,
      tableUsers,
      tableQuizzes,
      tableTerritories,
      tableMessages,
      tableLiveQuizzes,
    ] = await Promise.all([
        loadAllStoreFromSupabase(),
        loadUsersFromSupabase(),
        loadQuizzesFromSupabase(),
        loadTerritoriesFromSupabase(),
        loadSystemMessagesFromSupabase(),
        loadLiveQuizzesFromSupabase(),
      ]);

    const merged: Record<string, unknown> = { ...remote };
    if (tableUsers && tableUsers.length > 0) {
      const moodById = new Map<string, string | null>(
        Object.entries(userMoodsRef.current)
      );
      const extrasById = new Map<string, StoredUserExtras>(
        Object.entries(userExtrasRef.current)
      );
      const mergeExtrasIntoMap = (uid: string, src: StoredUserExtras) => {
        const prev = extrasById.get(uid) || {};
        extrasById.set(uid, {
          ...prev,
          ...(src.profileAccent !== undefined
            ? { profileAccent: src.profileAccent }
            : {}),
          ...(src.openForDuel !== undefined
            ? { openForDuel: src.openForDuel }
            : {}),
          ...(src.duelStatusNote !== undefined
            ? { duelStatusNote: src.duelStatusNote }
            : {}),
          ...(src.ownedFrameIds !== undefined
            ? { ownedFrameIds: src.ownedFrameIds }
            : {}),
          ...(src.equippedFrameId !== undefined
            ? { equippedFrameId: src.equippedFrameId }
            : {}),
          ...(src.showcaseStats !== undefined
            ? { showcaseStats: src.showcaseStats }
            : {}),
          ...(src.showcasePattern !== undefined
            ? { showcasePattern: src.showcasePattern }
            : {}),
          ...(src.ownedBannerIds !== undefined
            ? { ownedBannerIds: src.ownedBannerIds }
            : {}),
          ...(src.equippedBannerId !== undefined
            ? { equippedBannerId: src.equippedBannerId }
            : {}),
          ...(src.mottoText !== undefined
            ? { mottoText: src.mottoText }
            : {}),
          ...(src.spotlightPin !== undefined
            ? { spotlightPin: src.spotlightPin }
            : {}),
          ...(src.kickedAt !== undefined ? { kickedAt: src.kickedAt } : {}),
          ...(src.lastSeenAt !== undefined
            ? { lastSeenAt: src.lastSeenAt }
            : {}),
          ...(src.pinHash !== undefined ? { pinHash: src.pinHash } : {}),
          ...(src.role !== undefined ? { role: src.role } : {}),
          ...(src.customPermissions !== undefined
            ? { customPermissions: src.customPermissions }
            : {}),
        });
      };
      for (const u of usersRef.current) {
        if (u.mood !== undefined) {
          moodById.set(u.id, u.mood ?? null);
        }
        if (
          u.profileAccent !== undefined ||
          u.openForDuel !== undefined ||
          u.duelStatusNote !== undefined ||
          u.ownedFrameIds !== undefined ||
          u.equippedFrameId !== undefined ||
          u.showcaseStats !== undefined ||
          u.showcasePattern !== undefined ||
          u.ownedBannerIds !== undefined ||
          u.equippedBannerId !== undefined ||
          u.mottoText !== undefined ||
          u.spotlightPin !== undefined ||
          u.kickedAt !== undefined ||
          u.lastSeenAt !== undefined ||
          u.pinHash !== undefined ||
          (u.role !== undefined && u.role !== 'member') ||
          (u.customPermissions !== undefined && u.customPermissions.length > 0)
        ) {
          mergeExtrasIntoMap(u.id, {
            profileAccent: u.profileAccent,
            openForDuel: u.openForDuel,
            duelStatusNote: u.duelStatusNote,
            ownedFrameIds: u.ownedFrameIds,
            equippedFrameId: u.equippedFrameId,
            showcaseStats: u.showcaseStats,
            showcasePattern: u.showcasePattern,
            ownedBannerIds: u.ownedBannerIds,
            equippedBannerId: u.equippedBannerId,
            mottoText: u.mottoText,
            spotlightPin: u.spotlightPin,
            kickedAt: u.kickedAt,
            lastSeenAt: u.lastSeenAt,
            ...(u.pinHash ? { pinHash: u.pinHash } : {}),
            ...(u.role && u.role !== 'member' ? { role: u.role } : {}),
            ...(u.customPermissions && u.customPermissions.length > 0
              ? { customPermissions: u.customPermissions }
              : {}),
          });
        }
      }
      if (Array.isArray(remote[STORAGE_KEYS.users])) {
        for (const u of remote[STORAGE_KEYS.users] as DqrUser[]) {
          if (u.mood !== undefined) {
            moodById.set(u.id, u.mood ?? null);
          }
          if (
            u.profileAccent !== undefined ||
            u.openForDuel !== undefined ||
            u.duelStatusNote !== undefined ||
            u.ownedFrameIds !== undefined ||
            u.equippedFrameId !== undefined ||
            u.showcaseStats !== undefined ||
            u.showcasePattern !== undefined ||
            u.ownedBannerIds !== undefined ||
            u.equippedBannerId !== undefined ||
            u.mottoText !== undefined ||
            u.spotlightPin !== undefined ||
            u.kickedAt !== undefined ||
            u.lastSeenAt !== undefined ||
            u.pinHash !== undefined ||
            (u.role !== undefined && u.role !== 'member') ||
            (u.customPermissions !== undefined && u.customPermissions.length > 0)
          ) {
            mergeExtrasIntoMap(u.id, {
              profileAccent: u.profileAccent,
              openForDuel: u.openForDuel,
              duelStatusNote: u.duelStatusNote,
              ownedFrameIds: u.ownedFrameIds,
              equippedFrameId: u.equippedFrameId,
              showcaseStats: u.showcaseStats,
              showcasePattern: u.showcasePattern,
              ownedBannerIds: u.ownedBannerIds,
              equippedBannerId: u.equippedBannerId,
              mottoText: u.mottoText,
              spotlightPin: u.spotlightPin,
              kickedAt: u.kickedAt,
              lastSeenAt: u.lastSeenAt,
              ...(u.pinHash ? { pinHash: u.pinHash } : {}),
              ...(u.role && u.role !== 'member' ? { role: u.role } : {}),
              ...(u.customPermissions && u.customPermissions.length > 0
                ? { customPermissions: u.customPermissions }
                : {}),
            });
          }
        }
      }
      const remoteMoods = remote[STORAGE_KEYS.userMoods] as
        | Record<string, string | null>
        | undefined;
      if (remoteMoods && typeof remoteMoods === 'object') {
        for (const [uid, moodVal] of Object.entries(remoteMoods)) {
          moodById.set(uid, moodVal ?? null);
        }
      }
      const remoteExtras = remote[STORAGE_KEYS.userExtras] as
        | Record<string, StoredUserExtras>
        | undefined;
      if (remoteExtras && typeof remoteExtras === 'object') {
        for (const [uid, exVal] of Object.entries(remoteExtras)) {
          if (exVal && typeof exVal === 'object') {
            mergeExtrasIntoMap(uid, exVal);
          }
        }
      }
      merged[STORAGE_KEYS.users] = tableUsers.map((u) => {
        const moodPatch = moodById.has(u.id)
          ? { mood: moodById.get(u.id) ?? null }
          : {};
        const extrasPatch = extrasById.get(u.id) || {};
        const remoteExtraRole =
          remoteExtras && typeof remoteExtras === 'object'
            ? remoteExtras[u.id]?.role
            : undefined;
        const resolvedRole =
          remoteExtraRole !== undefined
            ? remoteExtraRole
            : u.role && u.role !== 'member'
              ? u.role
              : extrasPatch.role ?? u.role;
        const resolvedPinHash = u.pinHash || extrasPatch.pinHash;
        const resolvedCustomPermissions =
          u.customPermissions && u.customPermissions.length > 0
            ? u.customPermissions
            : extrasPatch.customPermissions;
        return redactPlaintextPin({
          ...u,
          ...moodPatch,
          ...extrasPatch,
          role: resolvedRole,
          ...(resolvedPinHash ? { pinHash: resolvedPinHash } : {}),
          ...(resolvedCustomPermissions !== undefined
            ? { customPermissions: resolvedCustomPermissions }
            : {}),
        });
      });
    }
    if (tableQuizzes && tableQuizzes.length > 0) {
      const storeQuizzes = Array.isArray(remote[STORAGE_KEYS.quizzes])
        ? (remote[STORAGE_KEYS.quizzes] as QuizRecord[])
        : [];
      const ratingsById = new Map<string, Record<string, number>>();
      for (const q of quizzesRef.current) {
        if (q.playerRatings && Object.keys(q.playerRatings).length > 0) {
          ratingsById.set(q.id, q.playerRatings);
        }
      }
      for (const q of storeQuizzes) {
        if (q.playerRatings && Object.keys(q.playerRatings).length > 0) {
          ratingsById.set(q.id, q.playerRatings);
        }
      }
      merged[STORAGE_KEYS.quizzes] = tableQuizzes.map((q) => {
        const preservedRatings = ratingsById.get(q.id);
        return preservedRatings ? { ...q, playerRatings: preservedRatings } : q;
      });
    }
    if (tableTerritories && tableTerritories.length > 0) {
      merged[STORAGE_KEYS.territories] = tableTerritories;
    }
    if (tableMessages && tableMessages.length > 0) {
      merged[STORAGE_KEYS.sysMsgs] = tableMessages;
    }
    if (tableLiveQuizzes && tableLiveQuizzes.length > 0) {
      const storeLiveQuizzes = Array.isArray(remote[STORAGE_KEYS.liveQuizzes])
        ? (remote[STORAGE_KEYS.liveQuizzes] as LiveQuizShow[])
        : [];
      const liveExtrasMap = new Map<
        string,
        {
          launchPin?: string;
          subtitle?: string;
          typographyPreset?: string;
          eventCrestUrl?: string;
        }
      >();
      for (const q of liveQuizzes) {
        if (q.launchPin || q.subtitle || q.typographyPreset || q.eventCrestUrl) {
          liveExtrasMap.set(q.id, {
            launchPin: q.launchPin,
            subtitle: q.subtitle,
            typographyPreset: q.typographyPreset,
            eventCrestUrl: q.eventCrestUrl,
          });
        }
      }
      for (const q of storeLiveQuizzes) {
        if (q.launchPin || q.subtitle || q.typographyPreset || q.eventCrestUrl) {
          const prev = liveExtrasMap.get(q.id) || {};
          liveExtrasMap.set(q.id, {
            launchPin: q.launchPin || prev.launchPin,
            subtitle: q.subtitle || prev.subtitle,
            typographyPreset: q.typographyPreset || prev.typographyPreset,
            eventCrestUrl: q.eventCrestUrl || prev.eventCrestUrl,
          });
        }
      }
      merged[STORAGE_KEYS.liveQuizzes] = tableLiveQuizzes.map((q) => {
        const ex = liveExtrasMap.get(q.id);
        return {
          ...q,
          launchPin: q.launchPin || ex?.launchPin || '1111',
          subtitle: q.subtitle !== undefined && q.subtitle !== '' ? q.subtitle : (ex?.subtitle || q.subtitle),
          typographyPreset: q.typographyPreset || ex?.typographyPreset || 'royal-serif',
          eventCrestUrl: q.eventCrestUrl !== undefined && q.eventCrestUrl !== '' ? q.eventCrestUrl : (ex?.eventCrestUrl || q.eventCrestUrl),
        };
      });
    }

    const hasCloudData = Object.keys(merged).length > 0;
    if (hasCloudData) {
      applyRemoteStore(merged);
    }
    return hasCloudData || tableUsers !== null;
    } catch {
      return false;
    } finally {
      hydratingRef.current = false;
    }
  }, [applyRemoteStore]);

  const refreshUsersFromSupabase = useCallback(async (): Promise<DqrUser[]> => {
    const tableUsers = await loadUsersFromSupabase();
    if (tableUsers && tableUsers.length > 0) {
      const withExtras = tableUsers.map((u) => {
        const existing = usersRef.current.find((x) => x.id === u.id);
        const mood =
          u.id in userMoodsRef.current
            ? userMoodsRef.current[u.id]
            : existing?.mood;
        const storedExtras = userExtrasRef.current[u.id];
        const profileAccent =
          storedExtras?.profileAccent !== undefined
            ? storedExtras.profileAccent
            : existing?.profileAccent;
        const openForDuel =
          storedExtras?.openForDuel !== undefined
            ? storedExtras.openForDuel
            : existing?.openForDuel;
        const duelStatusNote =
          storedExtras?.duelStatusNote !== undefined
            ? storedExtras.duelStatusNote
            : existing?.duelStatusNote;
        const ownedFrameIds =
          u.ownedFrameIds !== undefined
            ? u.ownedFrameIds
            : storedExtras?.ownedFrameIds ?? existing?.ownedFrameIds;
        const equippedFrameId =
          u.equippedFrameId !== undefined
            ? u.equippedFrameId
            : storedExtras?.equippedFrameId ?? existing?.equippedFrameId;
        const showcaseStats =
          u.showcaseStats !== undefined
            ? u.showcaseStats
            : storedExtras?.showcaseStats ?? existing?.showcaseStats;
        const showcasePattern =
          u.showcasePattern !== undefined
            ? u.showcasePattern
            : storedExtras?.showcasePattern ?? existing?.showcasePattern;
        const ownedBannerIds =
          u.ownedBannerIds !== undefined
            ? u.ownedBannerIds
            : storedExtras?.ownedBannerIds ?? existing?.ownedBannerIds;
        const equippedBannerId =
          u.equippedBannerId !== undefined
            ? u.equippedBannerId
            : storedExtras?.equippedBannerId ?? existing?.equippedBannerId;
        const mottoText =
          u.mottoText !== undefined
            ? u.mottoText
            : storedExtras?.mottoText ?? existing?.mottoText;
        const spotlightPin =
          u.spotlightPin !== undefined
            ? u.spotlightPin
            : storedExtras?.spotlightPin ?? existing?.spotlightPin;
        const kickedAt =
          storedExtras?.kickedAt !== undefined
            ? storedExtras.kickedAt
            : existing?.kickedAt;
        const lastSeenAt =
          storedExtras?.lastSeenAt !== undefined
            ? storedExtras.lastSeenAt
            : existing?.lastSeenAt;
        const pinHash =
          u.pinHash !== undefined
            ? u.pinHash
            : storedExtras?.pinHash ?? existing?.pinHash;
        const role =
          storedExtras?.role !== undefined
            ? storedExtras.role
            : u.role || existing?.role || 'member';
        const customPermissions =
          u.customPermissions !== undefined
            ? u.customPermissions
            : storedExtras?.customPermissions ?? existing?.customPermissions;
        return redactPlaintextPin({
          ...u,
          role,
          ...(pinHash !== undefined ? { pinHash } : {}),
          ...(customPermissions !== undefined ? { customPermissions } : {}),
          ...(mood !== undefined ? { mood } : {}),
          ...(profileAccent !== undefined ? { profileAccent } : {}),
          ...(openForDuel !== undefined ? { openForDuel } : {}),
          ...(duelStatusNote !== undefined ? { duelStatusNote } : {}),
          ...(ownedFrameIds !== undefined ? { ownedFrameIds } : {}),
          ...(equippedFrameId !== undefined ? { equippedFrameId } : {}),
          ...(showcaseStats !== undefined ? { showcaseStats } : {}),
          ...(showcasePattern !== undefined ? { showcasePattern } : {}),
          ...(ownedBannerIds !== undefined ? { ownedBannerIds } : {}),
          ...(equippedBannerId !== undefined ? { equippedBannerId } : {}),
          ...(mottoText !== undefined ? { mottoText } : {}),
          ...(spotlightPin !== undefined ? { spotlightPin } : {}),
          ...(kickedAt !== undefined ? { kickedAt } : {}),
          ...(lastSeenAt !== undefined ? { lastSeenAt } : {}),
        });
      });
      applyRemoteStore({ [STORAGE_KEYS.users]: withExtras });
      return withExtras;
    }
    return usersRef.current;
  }, [applyRemoteStore]);

  const flushUsersNow = useCallback(
    async (nextUsers: DqrUser[], changedUser?: DqrUser) => {
      const sanitizedUsers = nextUsers.map((u) => redactPlaintextPin(u));
      const sanitizedChanged = changedUser
        ? redactPlaintextPin(changedUser)
        : undefined;

      if (sanitizedChanged) {
        userWriteFenceRef.current[sanitizedChanged.id] = {
          xp: sanitizedChanged.xp,
          level: sanitizedChanged.level,
          streak: sanitizedChanged.streak,
          rankId: sanitizedChanged.rankId,
          expiresAt: Date.now() + 12000,
        };
      }
      const serialized = JSON.stringify(sanitizedUsers);
      lastSyncedJsonRef.current[STORAGE_KEYS.users] = serialized;
      lastSyncedUsersJsonRef.current = serialized;
      try {
        localStorage.setItem(STORAGE_KEYS.users, serialized);
      } catch {
        // Ignore quota errors
      }
      if (!cloudReadyRef.current) return;
      await Promise.all([
        sanitizedChanged
          ? upsertUserToSupabase(sanitizedChanged)
          : syncUsersToSupabase(sanitizedUsers),
        saveStoreToSupabase(STORAGE_KEYS.users, sanitizedUsers),
      ]);
    },
    []
  );

  // Hydrate shared state from Supabase and attach live Realtime listeners (zero background polling)
  useEffect(() => {
    if (!supabase) {
      cloudHydratedRef.current = false;
      cloudReadyRef.current = false;
      setCloudReady(false);
      return;
    }

    let active = true;
    let lastResumeHydrateAt = 0;

    let retryTimer: number | null = null;
    (async () => {
      const ok = await hydrateFromSupabase();
      if (!active) return;
      if (ok) {
        cloudHydratedRef.current = true;
        cloudReadyRef.current = true;
        setCloudReady(true);
      } else {
        retryTimer = window.setTimeout(async () => {
          if (!active) return;
          const retryOk = await hydrateFromSupabase();
          if (!active) return;
          if (retryOk) {
            cloudHydratedRef.current = true;
          }
          cloudReadyRef.current = true;
          setCloudReady(true);
        }, 2000);
      }
    })();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastResumeHydrateAt >= 180_000) {
          lastResumeHydrateAt = now;
          void hydrateFromSupabase();
        }
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const channel = supabase
      .channel('dqr-global-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_app_store' },
        (payload) => {
          if (hydratingRef.current || payload.eventType === 'DELETE') return;
          const row = payload.new as { store_key?: string; payload?: unknown } | null;
          if (!row?.store_key || row.payload === undefined) return;
          const k = row.store_key;
          if (
            k === STORAGE_KEYS.users ||
            k === STORAGE_KEYS.quizzes ||
            k === STORAGE_KEYS.territories ||
            k === STORAGE_KEYS.sysMsgs ||
            k === STORAGE_KEYS.liveQuizzes
          ) {
            return;
          }
          applyRemoteStore({ [k]: row.payload });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_users' },
        (payload) => {
          if (hydratingRef.current) return;
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (!oldId) return;
            const nextList = usersRef.current.filter((u) => u.id !== oldId);
            applyRemoteStore({ [STORAGE_KEYS.users]: nextList });
            return;
          }
          const raw = payload.new as Record<string, unknown> | null;
          if (!raw?.id) return;
          const mappedRaw = mapRowToDqrUser(raw);
          const existingUser = usersRef.current.find((u) => u.id === mappedRaw.id);
          const storedExtras = userExtrasRef.current[mappedRaw.id];
          const preservedMood =
            mappedRaw.id in userMoodsRef.current
              ? userMoodsRef.current[mappedRaw.id]
              : existingUser?.mood;
          const preservedPinHash =
            mappedRaw.pinHash || storedExtras?.pinHash || existingUser?.pinHash;
          const mergedUser: DqrUser = redactPlaintextPin({
            ...mappedRaw,
            role:
              mappedRaw.role && mappedRaw.role !== 'member'
                ? mappedRaw.role
                : storedExtras?.role || existingUser?.role || mappedRaw.role,
            ...(preservedPinHash ? { pinHash: preservedPinHash } : {}),
            ...(preservedMood !== undefined ? { mood: preservedMood } : {}),
          });
          const nextList = existingUser
            ? usersRef.current.map((u) => (u.id === mergedUser.id ? mergedUser : u))
            : [...usersRef.current, mergedUser];
          applyRemoteStore({ [STORAGE_KEYS.users]: nextList });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_quizzes' },
        (payload) => {
          if (hydratingRef.current) return;
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (!oldId) return;
            applyRemoteStore({
              [STORAGE_KEYS.quizzes]: quizzesRef.current.filter((q) => q.id !== oldId),
            });
            return;
          }
          const row = payload.new as Record<string, unknown> | null;
          if (!row?.id) return;
          const incoming: QuizRecord = {
            id: String(row.id),
            quizName: String(row.quiz_name || ''),
            yearBS: String(row.year_bs || ''),
            position: String(row.position || 'QuizMaster') as QuizRecord['position'],
            host: String(row.host || ''),
            players: Array.isArray(row.players) ? (row.players as string[]) : [],
            teamCount: Number(row.team_count ?? 1),
            rating: Number(row.rating ?? 8),
            playerRatings:
              row.player_ratings && typeof row.player_ratings === 'object'
                ? (row.player_ratings as Record<string, number>)
                : undefined,
            mvpPlayer: row.mvp_player ? String(row.mvp_player) : undefined,
            extraNote: String(row.extra_note || ''),
            photos: Array.isArray(row.photos) ? (row.photos as string[]) : [],
            createdAt: Number(row.created_at ?? Date.now()),
          };
          const exists = quizzesRef.current.some((q) => q.id === incoming.id);
          const nextList = exists
            ? quizzesRef.current.map((q) => (q.id === incoming.id ? incoming : q))
            : [incoming, ...quizzesRef.current];
          nextList.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          applyRemoteStore({ [STORAGE_KEYS.quizzes]: nextList });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_territories' },
        (payload) => {
          if (hydratingRef.current || payload.eventType === 'DELETE') return;
          const row = payload.new as Record<string, unknown> | null;
          if (!row?.id) return;
          const fb = FALLBACK_TERRITORY_ICONS[String(row.id)];
          const incoming: Territory = {
            id: String(row.id),
            code: String(row.code || ''),
            name: String(row.name || ''),
            description: String(row.description || ''),
            iconType: (row.icon_type || fb?.iconType || 'citadel') as Territory['iconType'],
            customIconUrl: (row.custom_icon_url ?? fb?.customIconUrl ?? null) as string | null,
            durationMinutes: Number(row.duration_minutes ?? 10),
            currentHolderUserId: (row.current_holder_user_id ?? null) as string | null,
            currentHolderName: (row.current_holder_name ?? null) as string | null,
            highestScore: Number(row.highest_score ?? 0),
            wonOn: (row.won_on ?? null) as string | null,
            questions: Array.isArray(row.questions)
              ? (row.questions as Territory['questions'])
              : [],
            history: Array.isArray(row.history)
              ? (row.history as Territory['history'])
              : [],
            attemptedUserIds: Array.isArray(row.attempted_user_ids)
              ? (row.attempted_user_ids as string[])
              : [],
          };
          setTerritories((prev) => {
            const exists = prev.some((t) => t.id === incoming.id);
            const next = exists
              ? prev.map((t) => (t.id === incoming.id ? incoming : t))
              : [...prev, incoming];
            next.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
            const ser = JSON.stringify(next);
            lastSyncedJsonRef.current[STORAGE_KEYS.territories] = ser;
            lastSyncedTerritoriesJsonRef.current = ser;
            return next;
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_system_messages' },
        (payload) => {
          if (hydratingRef.current || payload.eventType === 'DELETE') return;
          const row = payload.new as Record<string, unknown> | null;
          if (!row?.id) return;
          const incoming: SystemMessage = {
            id: String(row.id),
            userId: String(row.user_id || ''),
            sender: row.sender === 'system' ? 'system' : 'user',
            text: String(row.text || ''),
            createdAt: Number(row.created_at ?? Date.now()),
            readByAdmin: Boolean(row.read_by_admin),
            readByUser: Boolean(row.read_by_user),
          };
          setSystemMessages((prev) => {
            const exists = prev.some((m) => m.id === incoming.id);
            const next = exists
              ? prev.map((m) => (m.id === incoming.id ? incoming : m))
              : [...prev, incoming];
            next.sort((a, b) => a.createdAt - b.createdAt);
            const ser = JSON.stringify(next);
            lastSyncedJsonRef.current[STORAGE_KEYS.sysMsgs] = ser;
            lastSyncedMessagesJsonRef.current = ser;
            return next;
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dqr_live_quizzes' },
        (payload) => {
          if (hydratingRef.current) return;
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (!oldId) return;
            setLiveQuizzes((prev) => prev.filter((q) => q.id !== oldId));
            return;
          }
          const row = payload.new as Record<string, unknown> | null;
          if (!row?.id) return;
          const incoming: LiveQuizShow = {
            id: String(row.id),
            name: String(row.name || 'Untitled Live Quiz'),
            usedCount: Number(row.used_count ?? 0),
            rounds: Array.isArray(row.rounds)
              ? (row.rounds as LiveQuizShow['rounds'])
              : [],
            createdAt: Number(row.created_at ?? Date.now()),
            updatedAt: Number(row.updated_at ?? Date.now()),
            launchPin: row.launch_pin ? String(row.launch_pin) : '1111',
            subtitle: row.subtitle ? String(row.subtitle) : undefined,
            typographyPreset: row.typography_preset
              ? (String(row.typography_preset) as LiveQuizShow['typographyPreset'])
              : undefined,
            eventCrestUrl: row.event_crest_url ? String(row.event_crest_url) : undefined,
          };
          setLiveQuizzes((prev) => {
            const exists = prev.some((q) => q.id === incoming.id);
            const next = exists
              ? prev.map((q) => (q.id === incoming.id ? incoming : q))
              : [incoming, ...prev];
            next.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            const ser = JSON.stringify(next);
            lastSyncedJsonRef.current[STORAGE_KEYS.liveQuizzes] = ser;
            lastSyncedLiveQuizzesJsonRef.current = ser;
            return next;
          });
        }
      )
      .subscribe();

    const handleOnlineFlush = () => {
      void flushSupabaseOfflineQueue().then((res) => {
        if (res.synced > 0) {
          pushToast(
            `Back online — synced ${res.synced} queued update${res.synced === 1 ? '' : 's'}.`,
            'gold'
          );
        }
        void hydrateFromSupabase();
      });
    };
    window.addEventListener('online', handleOnlineFlush);

    return () => {
      active = false;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      window.removeEventListener('online', handleOnlineFlush);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      void supabase?.removeChannel(channel);
    };
  }, [applyRemoteStore, hydrateFromSupabase]);

  // Flush any offline queued operations once Supabase is ready and online
  useEffect(() => {
    if (!cloudReady || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    void flushSupabaseOfflineQueue().then((res) => {
      if (res.synced > 0) {
        pushToast(
          `Synced ${res.synced} offline update${res.synced === 1 ? '' : 's'} to cloud.`,
          'gold'
        );
      }
    });
  }, [cloudReady]);

  // Apply Live OTA updates (CSS hotfixes, remote default theme, live push notifications) without file redeploy
  const remoteOta = systemConfig.remoteOta;
  useEffect(() => {
    const cssText = remoteOta?.customCss?.trim() || '';
    const styleId = 'dqr-remote-ota-css';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (cssText) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = cssText;
    } else if (styleEl) {
      styleEl.remove();
    }
    return () => {
      const existing = document.getElementById(styleId);
      if (!cssText && existing) existing.remove();
    };
  }, [remoteOta?.customCss]);

  useEffect(() => {
    if (!cloudReady) return;
    if (!otaBaselineReadyRef.current) {
      otaBaselineReadyRef.current = true;
      if (remoteOta) {
        const initialNonce = remoteOta.pushNonce || 0;
        if (initialNonce > lastOtaNonceRef.current) {
          lastOtaNonceRef.current = initialNonce;
          try {
            localStorage.setItem(
              STORAGE_KEYS.lastOtaNonce,
              JSON.stringify(initialNonce)
            );
          } catch {
            // Ignore storage errors
          }
        }
        if (
          remoteOta.defaultClubThemeId &&
          remoteOta.defaultClubThemeId in CLUB_THEMES &&
          !localStorage.getItem(STORAGE_KEYS.clubTheme)
        ) {
          setClubThemeId(remoteOta.defaultClubThemeId);
        }
      }
      return;
    }

    if (!remoteOta) return;
    const incomingNonce = remoteOta.pushNonce || 0;
    const prevNonce = lastOtaNonceRef.current || 0;

    if (incomingNonce > prevNonce) {
      lastOtaNonceRef.current = incomingNonce;
      try {
        localStorage.setItem(
          STORAGE_KEYS.lastOtaNonce,
          JSON.stringify(incomingNonce)
        );
      } catch {
        // Ignore storage errors
      }

      if (
        remoteOta.defaultClubThemeId &&
        remoteOta.defaultClubThemeId in CLUB_THEMES
      ) {
        const hasLocalChoice = Boolean(
          localStorage.getItem(STORAGE_KEYS.clubTheme)
        );
        if (remoteOta.forceThemeOverride || !hasLocalChoice) {
          setClubThemeId(remoteOta.defaultClubThemeId);
        }
      }

      void hydrateFromSupabase();
      pushToast(
        `Live update ${remoteOta.versionTag || ''} applied: ${
          remoteOta.releaseHeadline || 'Club synced automatically'
        }`,
        'emerald'
      );
    }
  }, [cloudReady, remoteOta, hydrateFromSupabase]);

  // Refresh latest users right when login dialog opens
  useEffect(() => {
    if (loginOpen && cloudReady) {
      void refreshUsersFromSupabase();
    }
  }, [loginOpen, cloudReady, refreshUsersFromSupabase]);

  // Persist to localStorage & sync changed slices to Supabase (debounced 1000ms)
  useEffect(() => {
    const entries: [string, unknown][] = [
      [STORAGE_KEYS.intro, introSettings],
      [STORAGE_KEYS.years, bsYears],
      [STORAGE_KEYS.quizzes, quizzes],
      [STORAGE_KEYS.gallery, gallery],
      [STORAGE_KEYS.users, users],
      [STORAGE_KEYS.ranks, ranks],
      [STORAGE_KEYS.levels, levelRanges],
      [STORAGE_KEYS.streaks, streakBands],
      [STORAGE_KEYS.titles, titles],
      [STORAGE_KEYS.auctions, auctions],
      [STORAGE_KEYS.pastWinners, pastWinners],
      [STORAGE_KEYS.certificates, certificates],
      [STORAGE_KEYS.territories, territories],
      [STORAGE_KEYS.newspaper, newspaper],
      [STORAGE_KEYS.newspaperArchive, newspaperArchive],
      [STORAGE_KEYS.sysConfig, systemConfig],
      [STORAGE_KEYS.sysMsgs, systemMessages],
      [STORAGE_KEYS.predictions, predictions],
      [STORAGE_KEYS.guidance, guidance],
      [STORAGE_KEYS.challenges, challenges],
      [STORAGE_KEYS.challengeClaims, challengeClaims],
      [STORAGE_KEYS.verdicts, verdicts],
      [STORAGE_KEYS.rivalries, rivalries],
      [STORAGE_KEYS.weeklyTrackers, weeklyTrackers],
      [STORAGE_KEYS.anonQuestions, anonQuestions],
      [STORAGE_KEYS.userQuotes, userQuotes],
      [STORAGE_KEYS.yearlyRecords, yearlyRecords],
      [STORAGE_KEYS.duelQuestions, duelQuestions],
      [STORAGE_KEYS.duelConfig, duelConfig],
      [STORAGE_KEYS.duelMatches, duelMatches],
      [STORAGE_KEYS.liveQuizzes, liveQuizzes],
      [STORAGE_KEYS.liveQuizConfig, liveQuizConfig],
      [STORAGE_KEYS.achievements, achievements],
      [STORAGE_KEYS.writtenWorksheets, writtenWorksheets],
      [STORAGE_KEYS.connectState, connectState],
      [STORAGE_KEYS.reflexRecords, reflexRecords],
      [STORAGE_KEYS.adminAudit, adminAuditLogs],
    ];

    try {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(currentUserId));
      localStorage.setItem(
        STORAGE_KEYS.dismissedDethrones,
        JSON.stringify(dismissedDethroneIds)
      );
      for (const [k, val] of entries) {
        localStorage.setItem(k, JSON.stringify(val));
      }
    } catch {
      // Ignore quota exceeded on large fallback assets
    }

    if (!cloudReady || !cloudHydratedRef.current) return;

    const timer = setTimeout(() => {
      for (const [k, val] of entries) {
        const serialized = JSON.stringify(val);
        if (lastSyncedJsonRef.current[k] !== serialized) {
          lastSyncedJsonRef.current[k] = serialized;
          void saveStoreToSupabase(k, val);
        }
      }

      const serializedUsers = JSON.stringify(users);
      if (lastSyncedUsersJsonRef.current !== serializedUsers) {
        lastSyncedUsersJsonRef.current = serializedUsers;
        void syncUsersToSupabase(users);
      }

      const serializedQuizzes = JSON.stringify(quizzes);
      if (lastSyncedQuizzesJsonRef.current !== serializedQuizzes) {
        lastSyncedQuizzesJsonRef.current = serializedQuizzes;
        void syncQuizzesToSupabase(quizzes);
      }

      const serializedTerritories = JSON.stringify(territories);
      if (lastSyncedTerritoriesJsonRef.current !== serializedTerritories) {
        lastSyncedTerritoriesJsonRef.current = serializedTerritories;
        void syncTerritoriesToSupabase(territories);
      }

      const serializedMessages = JSON.stringify(systemMessages);
      if (lastSyncedMessagesJsonRef.current !== serializedMessages) {
        lastSyncedMessagesJsonRef.current = serializedMessages;
        void syncSystemMessagesToSupabase(systemMessages);
      }

      const serializedLiveQuizzes = JSON.stringify(liveQuizzes);
      if (lastSyncedLiveQuizzesJsonRef.current !== serializedLiveQuizzes) {
        lastSyncedLiveQuizzesJsonRef.current = serializedLiveQuizzes;
        void syncLiveQuizzesToSupabase(liveQuizzes);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    cloudReady,
    introSettings,
    bsYears,
    quizzes,
    gallery,
    users,
    currentUserId,
    ranks,
    levelRanges,
    streakBands,
    titles,
    achievements,
    writtenWorksheets,
    auctions,
    pastWinners,
    certificates,
    territories,
    newspaper,
    newspaperArchive,
    dismissedDethroneIds,
    systemConfig,
    systemMessages,
    predictions,
    guidance,
    challenges,
    challengeClaims,
    verdicts,
    rivalries,
    weeklyTrackers,
    anonQuestions,
    userQuotes,
    yearlyRecords,
    duelQuestions,
    duelConfig,
    duelMatches,
    liveQuizzes,
    liveQuizConfig,
    connectState,
    reflexRecords,
    adminAuditLogs,
  ]);

  // Track changes in XP earned (gains only), territories, streak, questions, rank, and completed challenges for active rivalries
  useEffect(() => {
    const nextUsersSnap: Record<
      string,
      { xp: number; rankId: string; streak: number; questions: number }
    > = {};
    const nextTerrCounts: Record<string, number> = {};
    for (const u of users) {
      nextUsersSnap[u.id] = {
        xp: u.xp,
        rankId: u.rankId,
        streak: u.streak,
        questions: parseQuestionsCount(u.reportCard?.totalQuestionsStudied),
      };
      nextTerrCounts[u.id] = countUserTerritories(u.id, territories);
    }

    const nextChalSnap: Record<string, string[]> = {};
    for (const c of challenges) {
      nextChalSnap[c.id] = [...c.completedByUserIds];
    }

    const currentSnap = {
      users: nextUsersSnap,
      territoryCounts: nextTerrCounts,
      challengeCompletions: nextChalSnap,
    };

    const isInitialOrHydration =
      !prevRivalSnapshotRef.current || skipNextRivalDiffRef.current;
    const prevSnap = prevRivalSnapshotRef.current;
    prevRivalSnapshotRef.current = currentSnap;
    if (skipNextRivalDiffRef.current) {
      skipNextRivalDiffRef.current = false;
    }

    // Update weekly trackers (ensure baseline, handle week rollover, and accumulate weekly gains)
    const currentWeekIso = getWeekStartIso(new Date());
    setWeeklyTrackers((prevTrackers) => {
      let changed = false;
      const nextTrackers: Record<string, UserWeeklyTracker> = { ...prevTrackers };

      for (const u of users) {
        const nextU = nextUsersSnap[u.id];
        const nextTerr = nextTerrCounts[u.id] ?? 0;
        const existing = nextTrackers[u.id];

        if (!existing) {
          nextTrackers[u.id] = createInitialWeeklyTracker(u, territories);
          changed = true;
          continue;
        }

        if (existing.activeWeek.weekStartIso !== currentWeekIso) {
          const archivedWeek = {
            ...existing.activeWeek,
            dismissedEndOfWeek: false,
          };
          nextTrackers[u.id] = {
            activeWeek: createFreshWeeklySummary(u, territories, currentWeekIso),
            completedWeeks: [archivedWeek, ...existing.completedWeeks].slice(0, 12),
          };
          changed = true;
          continue;
        }

        if (!isInitialOrHydration && prevSnap) {
          const prevU = prevSnap.users[u.id];
          const prevTerr = prevSnap.territoryCounts[u.id] ?? 0;
          const xpGain = prevU && nextU.xp > prevU.xp ? nextU.xp - prevU.xp : 0;
          const terrGain = nextTerr > prevTerr ? nextTerr - prevTerr : 0;

          if (
            xpGain > 0 ||
            terrGain > 0 ||
            existing.activeWeek.currentQuestions !== nextU.questions ||
            existing.activeWeek.currentStreak !== nextU.streak ||
            existing.activeWeek.currentTerritories !== nextTerr
          ) {
            nextTrackers[u.id] = {
              ...existing,
              activeWeek: {
                ...existing.activeWeek,
                xpEarned: existing.activeWeek.xpEarned + xpGain,
                currentQuestions: nextU.questions,
                currentStreak: nextU.streak,
                territoriesAcquired:
                  existing.activeWeek.territoriesAcquired + terrGain,
                currentTerritories: nextTerr,
              },
            };
            changed = true;
          }
        }
      }

      return changed ? nextTrackers : prevTrackers;
    });

    if (isInitialOrHydration || !prevSnap) {
      return;
    }

    const now = Date.now();
    const dateLabel = formatRivalDate(now);

    setRivalries((prevRivalries) => {
      let anyUpdated = false;
      const updated = prevRivalries.map((r) => {
        if (r.status !== 'active') return r;

        let nextReqEarned = r.requesterEarnedXp;
        let nextRecEarned = r.recipientEarnedXp;
        const newEvents: RivalHistoryEvent[] = [];

        const participants = [
          { id: r.requesterId, isRequester: true },
          { id: r.recipientId, isRequester: false },
        ];

        for (const part of participants) {
          const prevU = prevSnap.users[part.id];
          const nextU = nextUsersSnap[part.id];
          const userObj = users.find((u) => u.id === part.id);
          if (!prevU || !nextU || !userObj) continue;

          if (nextU.xp > prevU.xp) {
            const gained = nextU.xp - prevU.xp;
            if (part.isRequester) nextReqEarned += gained;
            else nextRecEarned += gained;
            newEvents.push({
              id: `rve-xp-${now}-${part.id}-${Math.random().toString(36).slice(2, 5)}`,
              timestamp: now,
              dateLabel,
              type: 'xp',
              actorUserId: part.id,
              title: `@${userObj.username} earned +${gained.toLocaleString()} XP`,
              detail: `${userObj.fullName} added +${gained.toLocaleString()} XP since the rivalry began.`,
            });
          }

          if (nextU.rankId !== prevU.rankId) {
            const oldRank = resolveRank(ranks, prevU.rankId)?.name || prevU.rankId;
            const newRank = resolveRank(ranks, nextU.rankId)?.name || nextU.rankId;
            newEvents.push({
              id: `rve-rk-${now}-${part.id}`,
              timestamp: now,
              dateLabel,
              type: 'rank',
              actorUserId: part.id,
              title: `@${userObj.username} rank updated to ${newRank}`,
              detail: `Progressed from ${oldRank} to ${newRank}.`,
            });
          }

          if (nextU.streak !== prevU.streak) {
            newEvents.push({
              id: `rve-st-${now}-${part.id}`,
              timestamp: now,
              dateLabel,
              type: 'streak',
              actorUserId: part.id,
              title: `@${userObj.username} streak reached ${nextU.streak} days`,
              detail:
                nextU.streak > prevU.streak
                  ? `Consistency climbed from ${prevU.streak} to ${nextU.streak} days.`
                  : `Streak adjusted from ${prevU.streak} to ${nextU.streak} days.`,
            });
          }

          if (nextU.questions !== prevU.questions) {
            newEvents.push({
              id: `rve-qs-${now}-${part.id}`,
              timestamp: now,
              dateLabel,
              type: 'questions',
              actorUserId: part.id,
              title: `@${userObj.username} updated Questions Completed`,
              detail: `Report Card count changed from ${prevU.questions.toLocaleString()} to ${nextU.questions.toLocaleString()} questions.`,
            });
          }

          const prevTerr = prevSnap.territoryCounts[part.id] ?? 0;
          const nextTerr = nextTerrCounts[part.id] ?? 0;
          if (nextTerr !== prevTerr) {
            newEvents.push({
              id: `rve-tr-${now}-${part.id}`,
              timestamp: now,
              dateLabel,
              type: 'territory',
              actorUserId: part.id,
              title:
                nextTerr > prevTerr
                  ? `@${userObj.username} acquired a Territory`
                  : `@${userObj.username} territory standing shifted`,
              detail: `Territories held moved from ${prevTerr} to ${nextTerr}.`,
            });
          }

          for (const chl of challenges) {
            const wasDone = (prevSnap.challengeCompletions[chl.id] || []).includes(
              part.id
            );
            const isDone = chl.completedByUserIds.includes(part.id);
            if (!wasDone && isDone) {
              newEvents.push({
                id: `rve-ch-${now}-${part.id}-${chl.id}`,
                timestamp: now,
                dateLabel,
                type: 'challenge',
                actorUserId: part.id,
                title: `@${userObj.username} completed “${chl.title}”`,
                detail: `Verified System Challenge (+${chl.rewardXp.toLocaleString()} XP reward).`,
              });
            }
          }
        }

        if (
          newEvents.length === 0 &&
          nextReqEarned === r.requesterEarnedXp &&
          nextRecEarned === r.recipientEarnedXp
        ) {
          return r;
        }

        anyUpdated = true;
        return {
          ...r,
          requesterEarnedXp: nextReqEarned,
          recipientEarnedXp: nextRecEarned,
          history: [...newEvents, ...r.history].slice(0, 100),
        };
      });

      return anyUpdated ? updated : prevRivalries;
    });
  }, [users, territories, challenges, ranks]);

  // Track browser network connectivity (online / offline events)
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Periodic clock tick so relative Last Seen labels & stale fallback timers stay current
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPresenceTick(Date.now());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // Global Supabase Realtime Presence (zero DB heartbeat writes) for multi-device Online/Offline tracking
  useEffect(() => {
    if (!cloudReady || !supabase) {
      setLivePresenceIds([]);
      setPresenceReady(false);
      return;
    }

    const channel = supabase.channel('dqr-global-presence', {
      config: {
        presence: { key: currentUserId || `guest-${Math.random().toString(36).slice(2, 8)}` },
      },
    });

    const syncOnlineIds = () => {
      const state = channel.presenceState<{ userId?: string; isOnline?: boolean }>();
      const ids = new Set<string>();
      for (const metas of Object.values(state)) {
        const latest = Array.isArray(metas) ? metas[0] : undefined;
        if (latest?.isOnline && latest.userId) {
          ids.add(latest.userId);
        }
      }
      setLivePresenceIds(Array.from(ids));
      setPresenceReady(true);
    };

    channel
      .on('presence', { event: 'sync' }, syncOnlineIds)
      .on('presence', { event: 'join' }, syncOnlineIds)
      .on('presence', { event: 'leave' }, syncOnlineIds)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && currentUserId && browserOnline) {
          void channel.track({ userId: currentUserId, isOnline: true });
        }
      });

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [cloudReady, currentUserId, browserOnline]);

  // Write presence to dqr_users only on login/network/tab-resume (>3m cooldown) & unload keepalive
  useEffect(() => {
    if (!currentUserId || !cloudReady) return;
    let lastResumeMarkAt = 0;

    const markPresence = (onlineState: boolean) => {
      if (!navigator.onLine && onlineState) return;
      const now = Date.now();
      const prevExtra = userExtrasRef.current[currentUserId] || {};
      const nextExtrasMap = {
        ...userExtrasRef.current,
        [currentUserId]: { ...prevExtra, lastSeenAt: now },
      };
      userExtrasRef.current = nextExtrasMap;
      const serializedExtras = JSON.stringify(nextExtrasMap);
      lastSyncedJsonRef.current[STORAGE_KEYS.userExtras] = serializedExtras;
      try {
        localStorage.setItem(STORAGE_KEYS.userExtras, serializedExtras);
      } catch {
        // Ignore quota errors
      }

      const existing = usersRef.current.find((u) => u.id === currentUserId);
      if (existing) {
        const updatedUser: DqrUser = {
          ...existing,
          isOnline: onlineState,
          lastLoggedIn: onlineState ? 'Online now' : formatRelativeLastSeen(now),
          lastSeenAt: now,
        };
        const nextUsers = usersRef.current.map((u) =>
          u.id === currentUserId ? updatedUser : u
        );
        const serializedUsers = JSON.stringify(nextUsers);
        lastSyncedJsonRef.current[STORAGE_KEYS.users] = serializedUsers;
        lastSyncedUsersJsonRef.current = serializedUsers;
        usersRef.current = nextUsers;
        setUsers(nextUsers);
      }

      if (cloudReadyRef.current) {
        void updateUserPresenceInSupabase(
          currentUserId,
          onlineState,
          onlineState ? 'Online now' : formatRelativeLastSeen(now)
        );
      }
    };

    const handleMarkOfflineUnload = () => {
      const now = Date.now();
      markUserOfflineKeepalive(currentUserId, formatRelativeLastSeen(now));
    };

    const handleVisibilityResume = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        const now = Date.now();
        if (now - lastResumeMarkAt >= 180_000) {
          lastResumeMarkAt = now;
          markPresence(true);
        }
      }
    };

    markPresence(browserOnline);

    window.addEventListener('pagehide', handleMarkOfflineUnload);
    window.addEventListener('beforeunload', handleMarkOfflineUnload);
    document.addEventListener('visibilitychange', handleVisibilityResume);

    return () => {
      window.removeEventListener('pagehide', handleMarkOfflineUnload);
      window.removeEventListener('beforeunload', handleMarkOfflineUnload);
      document.removeEventListener('visibilitychange', handleVisibilityResume);
    };
  }, [currentUserId, browserOnline, cloudReady]);

  const livePresenceSet = useMemo(
    () => new Set(livePresenceIds),
    [livePresenceIds]
  );

  const effectiveUsers = useMemo(() => {
    const now = presenceTick;
    return users.map((u) => {
      const isSelf = Boolean(currentUserId && u.id === currentUserId);
      const lastSeen =
        u.lastSeenAt ?? userExtrasRef.current[u.id]?.lastSeenAt ?? 0;
      const hasFreshHeartbeat =
        lastSeen > 0 && now - lastSeen < PRESENCE_STALE_MS;

      let computedOnline = false;
      if (isSelf) {
        computedOnline = browserOnline;
      } else if (browserOnline) {
        if (presenceReady) {
          const justLoggedIn = lastSeen > 0 && now - lastSeen < 8000;
          computedOnline =
            livePresenceSet.has(u.id) || (Boolean(u.isOnline) && justLoggedIn);
        } else {
          computedOnline = Boolean(u.isOnline) && hasFreshHeartbeat;
        }
      }

      const computedLastSeen = computedOnline
        ? 'Online now'
        : lastSeen > 0
          ? formatRelativeLastSeen(lastSeen)
          : u.lastLoggedIn && u.lastLoggedIn !== 'Online now'
            ? u.lastLoggedIn
            : 'Offline';

      if (
        u.isOnline === computedOnline &&
        u.lastLoggedIn === computedLastSeen
      ) {
        return u;
      }
      return {
        ...u,
        isOnline: computedOnline,
        lastLoggedIn: computedLastSeen,
      };
    });
  }, [
    users,
    currentUserId,
    browserOnline,
    presenceReady,
    livePresenceSet,
    presenceTick,
  ]);

  const currentUser = currentUserId
    ? effectiveUsers.find((u) => u.id === currentUserId) || null
    : null;
  const isLoggedIn = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';
  const canAccessAdmin = canOpenAdminPanel(currentUser);
  const canBypassHiddenTabs =
    isAdmin || hasPermission(currentUser, 'ota.bypass_hidden_tabs');

  useEffect(() => {
    const hidden = remoteOta?.hiddenTabs || [];
    if (
      !canBypassHiddenTabs &&
      activeTab !== 'home' &&
      activeTab !== 'admin' &&
      hidden.includes(activeTab)
    ) {
      setActiveTab('home');
    }
  }, [remoteOta?.hiddenTabs, canBypassHiddenTabs, activeTab]);

  const dethroneAlerts = currentUser
    ? computeUserDethroneAlerts(
        currentUser.id,
        territories,
        dismissedDethroneIds
      )
    : [];

  const handleDismissDethroneAlert = (eventId: string) => {
    setDismissedDethroneIds((prev) =>
      prev.includes(eventId) ? prev : [...prev, eventId]
    );
  };

  const unreadSystemReplies = currentUser
    ? systemMessages.filter(
        (m) => m.userId === currentUser.id && m.sender === 'system' && !m.readByUser
      ).length
    : 0;
  const incomingRivalRequests = currentUser
    ? rivalries.filter(
        (r) => r.status === 'pending' && r.recipientId === currentUser.id
      ).length
    : 0;
  const pendingChallengeClaimsCount = challengeClaims.filter(
    (cl) => cl.status === 'pending'
  ).length;
  const unclaimedChallenges = currentUser
    ? challenges.filter(
        (c) =>
          (c.targetUserId === 'all' || c.targetUserId === currentUser.id) &&
          !c.completedByUserIds.includes(currentUser.id) &&
          !challengeClaims.some(
            (cl) =>
              cl.challengeId === c.id &&
              cl.userId === currentUser.id &&
              cl.status === 'pending'
          )
      ).length
    : 0;
  const incomingDuelRequests = currentUser
    ? duelMatches.filter(
        (m) =>
          m.status === 'pending' &&
          m.opponentId === currentUser.id &&
          Date.now() < m.expiresAt
      ).length
    : 0;
  const systemAlertCount =
    unreadSystemReplies +
    incomingRivalRequests +
    unclaimedChallenges +
    incomingDuelRequests;

  const canLevelUp = currentUser
    ? currentUser.xp >= getXpCostForNextLevel(currentUser.level, levelRanges)
    : false;

  // Track yearly rank/level/fall/comeback stats for the December 31 Year-End Letter
  useEffect(() => {
    const year = new Date().getFullYear();
    const rankOrderById = new Map(ranks.map((r) => [r.id, r.order]));
    setYearlyRecords((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const u of users) {
        const key = `${year}:${u.id}`;
        const existing = next[key];
        if (!existing) {
          next[key] = {
            year,
            startRankId: u.rankId,
            startLevel: u.level,
            fallsCount: 0,
            comebacksCount: 0,
            lastStreak: u.streak,
            lastRankId: u.rankId,
            pendingComeback: false,
          };
          changed = true;
          continue;
        }
        const prevOrder = rankOrderById.get(existing.lastRankId) ?? 99;
        const currOrder = rankOrderById.get(u.rankId) ?? 99;
        const rankDropped = currOrder > prevOrder;
        const streakDropped =
          existing.lastStreak >= 2 && u.streak < existing.lastStreak;
        const rankImproved = currOrder < prevOrder;
        const streakRecovered = u.streak > existing.lastStreak;

        let fallsCount = existing.fallsCount;
        let comebacksCount = existing.comebacksCount;
        let pendingComeback = existing.pendingComeback;

        if (rankDropped || streakDropped) {
          fallsCount += 1;
          pendingComeback = true;
        } else if (pendingComeback && (rankImproved || streakRecovered)) {
          comebacksCount += 1;
          pendingComeback = false;
        }

        if (
          fallsCount !== existing.fallsCount ||
          comebacksCount !== existing.comebacksCount ||
          pendingComeback !== existing.pendingComeback ||
          u.streak !== existing.lastStreak ||
          u.rankId !== existing.lastRankId
        ) {
          next[key] = {
            ...existing,
            fallsCount,
            comebacksCount,
            pendingComeback,
            lastStreak: u.streak,
            lastRankId: u.rankId,
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [users, ranks]);

  // Show Year-End Letter on December 31 if user refreshes while already signed in and hasn't dismissed today
  useEffect(() => {
    if (!currentUser || !isDecember31()) return;
    const yearKey = `${new Date().getFullYear()}:${currentUser.id}`;
    const seenMap = loadStored<Record<string, boolean>>(
      STORAGE_KEYS.yearEndSeen,
      {}
    );
    if (seenMap[yearKey]) return;
    setYearEndLetterData(
      buildYearEndLetterData(
        currentUser,
        quizzes,
        territories,
        ranks,
        bsYears,
        yearlyRecords,
        systemConfig.yearEndConfig
      )
    );
    setYearEndLetterOpen(true);
  }, [currentUser, quizzes, territories, ranks, bsYears, yearlyRecords, systemConfig.yearEndConfig]);

  // Rank-up & Title Unlock Fanfare Watcher (fires for real promotions & newly unlocked titles)
  useEffect(() => {
    if (!currentUser) {
      prevCelebrationRef.current = null;
      return;
    }
    if (hydratingRef.current) return;

    const prev = prevCelebrationRef.current;
    if (!prev || prev.userId !== currentUser.id) {
      prevCelebrationRef.current = {
        userId: currentUser.id,
        rankId: currentUser.rankId,
        ownedTitleIds: [...currentUser.ownedTitleIds],
      };
      return;
    }

    if (prev.rankId !== currentUser.rankId) {
      const oldRank = resolveRank(ranks, prev.rankId);
      const newRank = resolveRank(ranks, currentUser.rankId);
      if (oldRank && newRank && newRank.order < oldRank.order) {
        setFanfareEvent({
          kind: 'rank-up',
          rank: newRank,
          previousRankName: oldRank.name,
        });
      }
    } else {
      const newlyAddedTitleId = currentUser.ownedTitleIds.find(
        (tid) => !prev.ownedTitleIds.includes(tid)
      );
      if (newlyAddedTitleId) {
        const unlockedTitle = titles.find((t) => t.id === newlyAddedTitleId);
        if (unlockedTitle) {
          const fromAuction = auctions.some(
            (a) =>
              a.title.id === newlyAddedTitleId &&
              a.highestBidderId === currentUser.id
          );
          setFanfareEvent({
            kind: 'title-unlock',
            title: unlockedTitle,
            source: fromAuction
              ? 'auction'
              : unlockedTitle.isShopItem
                ? 'shop'
                : 'admin',
          });
        }
      }
    }

    prevCelebrationRef.current = {
      userId: currentUser.id,
      rankId: currentUser.rankId,
      ownedTitleIds: [...currentUser.ownedTitleIds],
    };
  }, [currentUser, ranks, titles, auctions]);

  // Daily Automation Day Rollover Tracker (Streak, XP & Questions Studied only unlock after daily question completion)
  useEffect(() => {
    if (!cloudReady || hydratingRef.current || !currentUser || users.length === 0) {
      return;
    }
    const todayKey = getLocalDayKey();
    if (dailyAutoRanForDayRef.current === todayKey) return;

    const autoCfg = systemConfig.dailyAutomation;
    dailyAutoRanForDayRef.current = todayKey;

    if (!autoCfg || autoCfg.lastAutoStreakDay !== todayKey) {
      setSystemConfig((prev) => ({
        ...prev,
        dailyAutomation: {
          autoStreakEnabled: prev.dailyAutomation?.autoStreakEnabled ?? true,
          freezeAllStreaks: prev.dailyAutomation?.freezeAllStreaks ?? false,
          freezeAllXp: prev.dailyAutomation?.freezeAllXp ?? false,
          freezeAllQuestions: prev.dailyAutomation?.freezeAllQuestions ?? false,
          lastAutoStreakDay: todayKey,
          perUserRules: prev.dailyAutomation?.perUserRules ?? {},
        },
      }));
    }
  }, [cloudReady, currentUser, users.length, systemConfig.dailyAutomation]);

  // Enforce Admin remote session kick: immediately terminate session & prompt re-login
  useEffect(() => {
    if (!currentUser) return;
    if (
      typeof currentUser.kickedAt === 'number' &&
      currentUser.kickedAt > sessionLoginAtRef.current
    ) {
      setCurrentUserId(null);
      setLiveQuizUnlocked(false);
      setPendingTab(null);
      setDailyGreeting(null);
      setYearEndLetterOpen(false);
      setActiveTab('home');
      setLoginOpen(true);
      pushToast(
        'Your session was terminated by Administration. Please sign in again.',
        'rose'
      );
    }
  }, [currentUser]);

  // Feature Upgrade 1: Auto-Milestone Achievement Engine
  useEffect(() => {
    if (hydratingRef.current || !cloudHydratedRef.current) return;
    const ruleAchs = achievements.filter(
      (a) => a.autoRule && a.autoRule.threshold > 0
    );
    if (ruleAchs.length === 0) return;

    const pendingPatches: { userId: string; addedIds: string[] }[] = [];
    for (const u of users) {
      const toAdd: string[] = [];
      for (const ach of ruleAchs) {
        if (!ach.autoRule || u.achievementIds.includes(ach.id)) continue;
        const val =
          ach.autoRule.metric === 'streak'
            ? u.streak
            : ach.autoRule.metric === 'level'
              ? u.level
              : ach.autoRule.metric === 'xp'
                ? u.xp
                : parseQuestionsCount(u.reportCard?.totalQuestionsStudied);
        if (val >= ach.autoRule.threshold) {
          toAdd.push(ach.id);
        }
      }
      if (toAdd.length > 0) {
        pendingPatches.push({ userId: u.id, addedIds: toAdd });
      }
    }

    if (pendingPatches.length === 0) return;
    const patchMap = new Map(pendingPatches.map((p) => [p.userId, p.addedIds]));
    const nextUsers = usersRef.current.map((u) => {
      const addIds = patchMap.get(u.id);
      if (!addIds) return u;
      return {
        ...u,
        achievementIds: [...new Set([...u.achievementIds, ...addIds])],
      };
    });
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    void flushUsersNow(nextUsers);

    if (currentUserId && patchMap.has(currentUserId)) {
      const unlockedFirst = achievements.find(
        (a) => a.id === patchMap.get(currentUserId)?.[0]
      );
      if (unlockedFirst) {
        pushToast(
          `Milestone Unlocked: ${unlockedFirst.icon} ${unlockedFirst.title}!`,
          'gold'
        );
      }
    }
  }, [users, achievements, currentUserId, flushUsersNow]);

  // Ensure non-admins / logged-out users cannot remain on gated tabs
  useEffect(() => {
    const loginRequiredTabs: MainTab[] = [
      'ascension',
      'territories',
      'system',
      'extra-enjoy',
      'connect',
    ];
    if (
      !isLoggedIn &&
      (loginRequiredTabs.includes(activeTab) || activeTab === 'admin')
    ) {
      setActiveTab('home');
    } else if (activeTab === 'admin' && !canAccessAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, isLoggedIn, canAccessAdmin]);

  const navigateTo = (tab: MainTab) => {
    setMobileMenuOpen(false);
    setSoundPopoverOpen(false);
    setNavDotsOpen(false);
    setAudienceWatchCode(null);
    const loginRequiredTabs: MainTab[] = [
      'ascension',
      'territories',
      'system',
      'extra-enjoy',
      'connect',
    ];
    if (loginRequiredTabs.includes(tab) && !isLoggedIn) {
      setPendingTab(tab);
      setLoginOpen(true);
      return;
    }
    if (tab === 'admin' && !canAccessAdmin) {
      if (!isLoggedIn) {
        setPendingTab(tab);
        setLoginOpen(true);
      }
      return;
    }
    if (tab === 'extra-enjoy') {
      setExtraSubTab('question-form');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = navTabRefs.current[activeTab];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab]);

  useEffect(() => {
    if (!goodbyeUsername) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (goodbyeTimerRef.current !== null) {
          window.clearTimeout(goodbyeTimerRef.current);
          goodbyeTimerRef.current = null;
        }
        setGoodbyeUsername(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goodbyeUsername]);

  useEffect(() => {
    return () => {
      liveQuizAudio.stopSiteAmbientPad();
      if (goodbyeTimerRef.current !== null) {
        window.clearTimeout(goodbyeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!soundPopoverOpen && !navDotsOpen && !mobileMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        soundPopoverOpen &&
        soundContainerRef.current &&
        !soundContainerRef.current.contains(e.target as Node)
      ) {
        setSoundPopoverOpen(false);
      }
      if (
        navDotsOpen &&
        navDotsContainerRef.current &&
        !navDotsContainerRef.current.contains(e.target as Node)
      ) {
        setNavDotsOpen(false);
      }
      if (
        mobileMenuOpen &&
        headerRef.current &&
        !headerRef.current.contains(e.target as Node) &&
        !moreNavBtnRef.current?.contains(e.target as Node)
      ) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSoundPopoverOpen(false);
        setNavDotsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [soundPopoverOpen, navDotsOpen, mobileMenuOpen]);

  const handleLogout = () => {
    const departingName = currentUser
      ? currentUser.username || currentUser.fullName
      : null;
    if (currentUser) {
      const now = Date.now();
      handleUpdateUserAny(currentUser.id, {
        isOnline: false,
        openForDuel: false,
        lastLoggedIn: formatRelativeLastSeen(now),
        lastSeenAt: 0,
      });
    }
    try {
      localStorage.setItem(STORAGE_KEYS.session, 'null');
      localStorage.removeItem(STORAGE_KEYS.sessionLoginAt);
    } catch {
      // Ignore storage errors
    }
    setCurrentUserId(null);
    setLiveQuizUnlocked(false);
    setAudienceWatchCode(null);
    setPendingTab(null);
    setMobileMenuOpen(false);
    setSoundPopoverOpen(false);
    setNavDotsOpen(false);
    setLoginOpen(false);
    setDailyGreeting(null);
    setYearEndLetterOpen(false);
    if (
      activeTab === 'ascension' ||
      activeTab === 'territories' ||
      activeTab === 'system' ||
      activeTab === 'extra-enjoy' ||
      activeTab === 'connect' ||
      activeTab === 'admin'
    ) {
      setActiveTab('home');
    }
    if (departingName) {
      setGoodbyeUsername(departingName);
      if (goodbyeTimerRef.current !== null) {
        window.clearTimeout(goodbyeTimerRef.current);
      }
      goodbyeTimerRef.current = window.setTimeout(() => {
        setGoodbyeUsername(null);
        goodbyeTimerRef.current = null;
      }, 5600);
    }
    pushToast('Signed out of DQR.', 'gold');
  };

  /* ---- HANDLERS ---- */
  const handleSaveQuiz = (quiz: QuizRecord) => {
    setQuizzes((prev) => {
      const exists = prev.some((q) => q.id === quiz.id);
      return exists
        ? prev.map((q) => (q.id === quiz.id ? quiz : q))
        : [quiz, ...prev];
    });
    if (cloudReadyRef.current) {
      void upsertQuizToSupabase(quiz);
    }
    pushToast('Quiz record saved & synced.', 'gold');
  };

  const handleRemovePlayerFromQuiz = (quizId: string, playerName: string) => {
    setQuizzes((prev) =>
      prev.map((q) => {
        if (q.id !== quizId) return q;
        const targetLower = playerName.trim().toLowerCase();
        const nextRatings = q.playerRatings ? { ...q.playerRatings } : undefined;
        if (nextRatings) {
          for (const key of Object.keys(nextRatings)) {
            if (key.trim().toLowerCase() === targetLower) {
              delete nextRatings[key];
            }
          }
        }
        return {
          ...q,
          players: q.players.filter((p) => p !== playerName),
          ...(nextRatings ? { playerRatings: nextRatings } : {}),
        };
      })
    );
  };

  const handleUpdateUserAny = (userId: string, patch: Partial<DqrUser>) => {
    if ('mood' in patch) {
      const nextMoods = {
        ...userMoodsRef.current,
        [userId]: patch.mood ?? null,
      };
      userMoodsRef.current = nextMoods;
      const serializedMoods = JSON.stringify(nextMoods);
      lastSyncedJsonRef.current[STORAGE_KEYS.userMoods] = serializedMoods;
      try {
        localStorage.setItem(STORAGE_KEYS.userMoods, serializedMoods);
      } catch {
        // Ignore quota errors
      }
      if (cloudReadyRef.current) {
        void saveStoreToSupabase(STORAGE_KEYS.userMoods, nextMoods);
      }
    }
    if (
      'pinHash' in patch ||
      'role' in patch ||
      'customPermissions' in patch ||
      'profileAccent' in patch ||
      'openForDuel' in patch ||
      'duelStatusNote' in patch ||
      'ownedFrameIds' in patch ||
      'equippedFrameId' in patch ||
      'showcaseStats' in patch ||
      'showcasePattern' in patch ||
      'ownedBannerIds' in patch ||
      'equippedBannerId' in patch ||
      'mottoText' in patch ||
      'spotlightPin' in patch ||
      'kickedAt' in patch ||
      'lastSeenAt' in patch
    ) {
      const prevExtras = userExtrasRef.current[userId] || {};
      const nextExtrasEntry: StoredUserExtras = {
        ...prevExtras,
        ...('pinHash' in patch ? { pinHash: patch.pinHash } : {}),
        ...('role' in patch ? { role: patch.role } : {}),
        ...('customPermissions' in patch
          ? { customPermissions: patch.customPermissions }
          : {}),
        ...('profileAccent' in patch
          ? { profileAccent: patch.profileAccent ?? null }
          : {}),
        ...('openForDuel' in patch
          ? { openForDuel: Boolean(patch.openForDuel) }
          : {}),
        ...('duelStatusNote' in patch
          ? { duelStatusNote: patch.duelStatusNote ?? '' }
          : {}),
        ...('ownedFrameIds' in patch
          ? { ownedFrameIds: patch.ownedFrameIds ?? [] }
          : {}),
        ...('equippedFrameId' in patch
          ? { equippedFrameId: patch.equippedFrameId ?? null }
          : {}),
        ...('showcaseStats' in patch
          ? { showcaseStats: patch.showcaseStats }
          : {}),
        ...('showcasePattern' in patch
          ? { showcasePattern: patch.showcasePattern }
          : {}),
        ...('ownedBannerIds' in patch
          ? { ownedBannerIds: patch.ownedBannerIds ?? [] }
          : {}),
        ...('equippedBannerId' in patch
          ? { equippedBannerId: patch.equippedBannerId ?? null }
          : {}),
        ...('mottoText' in patch
          ? { mottoText: (patch.mottoText ?? '').slice(0, 60) }
          : {}),
        ...('spotlightPin' in patch
          ? { spotlightPin: patch.spotlightPin ?? null }
          : {}),
        ...('kickedAt' in patch ? { kickedAt: patch.kickedAt } : {}),
        ...('lastSeenAt' in patch ? { lastSeenAt: patch.lastSeenAt } : {}),
      };
      const nextExtrasMap = {
        ...userExtrasRef.current,
        [userId]: nextExtrasEntry,
      };
      userExtrasRef.current = nextExtrasMap;
      const serializedExtras = JSON.stringify(nextExtrasMap);
      lastSyncedJsonRef.current[STORAGE_KEYS.userExtras] = serializedExtras;
      try {
        localStorage.setItem(STORAGE_KEYS.userExtras, serializedExtras);
      } catch {
        // Ignore quota errors
      }
      if (cloudReadyRef.current) {
        void saveStoreToSupabase(STORAGE_KEYS.userExtras, nextExtrasMap);
      }
    }
    let changedUser: DqrUser | undefined;
    const nextUsers = usersRef.current.map((u) => {
      if (u.id !== userId) return u;
      changedUser = { ...u, ...patch };
      return changedUser;
    });
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    void flushUsersNow(nextUsers, changedUser);
  };

  const handleKickUserSession = (userId: string) => {
    const target = usersRef.current.find((u) => u.id === userId);
    if (!target) return;
    const kickedAt = Date.now();
    handleUpdateUserAny(userId, {
      kickedAt,
      isOnline: false,
      openForDuel: false,
      lastLoggedIn: formatRelativeLastSeen(kickedAt),
      lastSeenAt: 0,
    });
    pushToast(
      `Session kicked for @${target.username}. They must log in again.`,
      'gold'
    );
  };

  const handleCreateUser = (
    newUser: Omit<DqrUser, 'id' | 'createdAt'>
  ): string | null => {
    if (
      usersRef.current.some(
        (u) => u.username.toLowerCase() === newUser.username.toLowerCase()
      )
    ) {
      return `Username "${newUser.username}" already exists.`;
    }
    const created: DqrUser = redactPlaintextPin({
      ...newUser,
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    const nextExtrasMap = {
      ...userExtrasRef.current,
      [created.id]: {
        ...(userExtrasRef.current[created.id] || {}),
        ...(created.pinHash ? { pinHash: created.pinHash } : {}),
        role: created.role,
        ...(created.customPermissions
          ? { customPermissions: created.customPermissions }
          : {}),
      },
    };
    userExtrasRef.current = nextExtrasMap;
    const serializedExtras = JSON.stringify(nextExtrasMap);
    lastSyncedJsonRef.current[STORAGE_KEYS.userExtras] = serializedExtras;
    try {
      localStorage.setItem(STORAGE_KEYS.userExtras, serializedExtras);
    } catch {
      // Ignore quota errors
    }
    if (cloudReadyRef.current) {
      void saveStoreToSupabase(STORAGE_KEYS.userExtras, nextExtrasMap);
    }
    const nextUsers = [...usersRef.current, created];
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    void flushUsersNow(nextUsers, created);
    pushToast(`Account @${created.username} created & synced.`, 'gold');
    return null;
  };

  /* ---- ADMIN AUDIT TRAIL & 1-CLICK UNDO ROLLBACK ---- */
  const recordAdminAudit = (params: {
    category: AdminAuditCategory;
    actionLabel: string;
    summary: string;
    targetLabel?: string;
    reversible: boolean;
    undoPayload: AdminAuditUndoPayload;
  }) => {
    if (!currentUser) return;
    const entry: AdminAuditEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      actorUserId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: normalizeUserRole(currentUser.role),
      category: params.category,
      actionLabel: params.actionLabel,
      summary: params.summary,
      targetLabel: params.targetLabel,
      reversible: params.reversible,
      undoPayload: params.undoPayload,
    };
    setAdminAuditLogs((prev) => [entry, ...prev].slice(0, 150));
  };

  const sanitizeUserAuditSnapshot = (u: DqrUser): DqrUser => ({
    ...u,
    pin: '',
    pinHash: undefined,
  });

  const handleAdminCreateUser = (
    newUser: Omit<DqrUser, 'id' | 'createdAt'>
  ): string | null => {
    const err = handleCreateUser(newUser);
    if (err) return err;
    const created = usersRef.current.find(
      (u) => u.username.toLowerCase() === newUser.username.toLowerCase()
    );
    if (created) {
      recordAdminAudit({
        category: 'users',
        actionLabel: 'Created Account',
        summary: `Created account @${created.username} (${created.fullName}) as ${getRoleBadgeMeta(created.role).label}.`,
        targetLabel: `@${created.username}`,
        reversible: true,
        undoPayload: { kind: 'user-create', userId: created.id },
      });
    }
    return null;
  };

  const handleAdminUpdateUserAny = (
    userId: string,
    patch: Partial<DqrUser>
  ) => {
    const target = usersRef.current.find((u) => u.id === userId);
    if (!target) {
      handleUpdateUserAny(userId, patch);
      return;
    }

    const patchKeys = Object.keys(patch) as (keyof DqrUser)[];
    const isPresenceOnly = patchKeys.every((k) =>
      ['isOnline', 'lastLoggedIn', 'lastSeenAt', 'announcementChecked'].includes(
        String(k)
      )
    );
    if (isPresenceOnly || patchKeys.length === 0) {
      handleUpdateUserAny(userId, patch);
      return;
    }

    if ('pinHash' in patch || 'pin' in patch) {
      handleUpdateUserAny(userId, patch);
      recordAdminAudit({
        category: 'users',
        actionLabel: 'PIN Reset',
        summary: `Reset account PIN for @${target.username} (credentials redacted).`,
        targetLabel: `@${target.username}`,
        reversible: false,
        undoPayload: { kind: 'pin-reset', userId: target.id },
      });
      return;
    }

    const prevPatch: Partial<DqrUser> = {};
    const changes: string[] = [];
    for (const key of patchKeys) {
      if (key === 'pin' || key === 'pinHash') continue;
      (prevPatch as Record<string, unknown>)[key] = target[key];
      if (key === 'role') {
        changes.push(
          `Role: ${getRoleBadgeMeta(target.role).shortLabel} -> ${getRoleBadgeMeta(patch.role).shortLabel}`
        );
      } else if (key === 'xp') {
        changes.push(`XP: ${target.xp} -> ${patch.xp}`);
      } else if (key === 'level') {
        changes.push(`Level: ${target.level} -> ${patch.level}`);
      } else if (key === 'rankId') {
        changes.push(`Rank updated`);
      } else if (key === 'streak') {
        changes.push(`Streak: ${target.streak} -> ${patch.streak}`);
      } else if (key === 'customPermissions') {
        changes.push(`Permissions updated`);
      } else if (key === 'announcement') {
        changes.push(`Notice updated`);
      } else if (key === 'reportCard') {
        changes.push(`Report Card updated`);
      } else if (key === 'ownedTitleIds' || key === 'equippedTitleId') {
        changes.push(`Title updated`);
      } else if (key === 'achievementIds' || key === 'equippedAchievementIds') {
        changes.push(`Achievements updated`);
      } else {
        changes.push(String(key));
      }
    }

    handleUpdateUserAny(userId, patch);

    if (changes.length > 0) {
      recordAdminAudit({
        category: 'users',
        actionLabel: 'Updated Member',
        summary: `Updated @${target.username}: ${changes.slice(0, 4).join(', ')}${changes.length > 4 ? ` (+${changes.length - 4})` : ''}.`,
        targetLabel: `@${target.username}`,
        reversible: true,
        undoPayload: { kind: 'user-update', userId: target.id, prevPatch },
      });
    }
  };

  const handleAdminDeleteUser = (uid: string) => {
    const target = usersRef.current.find((u) => u.id === uid);
    const nextUsers = usersRef.current.filter((u) => u.id !== uid);
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    void flushUsersNow(nextUsers);
    void deleteUserFromSupabase(uid);
    if (target) {
      recordAdminAudit({
        category: 'users',
        actionLabel: 'Deleted Account',
        summary: `Deleted account @${target.username} (${target.fullName}).`,
        targetLabel: `@${target.username}`,
        reversible: true,
        undoPayload: {
          kind: 'user-delete',
          snapshot: sanitizeUserAuditSnapshot(target),
        },
      });
    }
    pushToast('User account deleted.', 'gold');
  };

  const handleAdminKickUser = (uid: string) => {
    const target = usersRef.current.find((u) => u.id === uid);
    handleKickUserSession(uid);
    if (target) {
      recordAdminAudit({
        category: 'users',
        actionLabel: 'Session Kicked',
        summary: `Terminated active session for @${target.username}.`,
        targetLabel: `@${target.username}`,
        reversible: false,
        undoPayload: { kind: 'non-reversible' },
      });
    }
  };

  const handleAdminSaveQuiz = (quiz: QuizRecord) => {
    const prevQuiz = quizzes.find((q) => q.id === quiz.id) || null;
    handleSaveQuiz(quiz);
    recordAdminAudit({
      category: 'quizzes',
      actionLabel: prevQuiz ? 'Edited Quiz' : 'Added Quiz',
      summary: prevQuiz
        ? `Updated quiz "${quiz.quizName}" (${quiz.yearBS} B.S., ${quiz.position}).`
        : `Recorded quiz "${quiz.quizName}" (${quiz.yearBS} B.S., ${quiz.position}).`,
      targetLabel: quiz.quizName,
      reversible: true,
      undoPayload: { kind: 'quiz-save', quizId: quiz.id, prevQuiz },
    });
  };

  const handleAdminDeleteQuiz = (id: string) => {
    const prevQuiz = quizzes.find((q) => q.id === id) || null;
    setQuizzes((p) => p.filter((q) => q.id !== id));
    void deleteQuizFromSupabase(id);
    if (prevQuiz) {
      recordAdminAudit({
        category: 'quizzes',
        actionLabel: 'Deleted Quiz',
        summary: `Removed quiz "${prevQuiz.quizName}" (${prevQuiz.yearBS} B.S.).`,
        targetLabel: prevQuiz.quizName,
        reversible: true,
        undoPayload: { kind: 'quiz-delete', snapshot: prevQuiz },
      });
    }
    pushToast('Quiz record deleted.', 'gold');
  };

  const handleAdminReviewChallengeClaim = (
    claimId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string
  ) => {
    const targetClaim = challengeClaims.find((cl) => cl.id === claimId);
    if (!targetClaim || targetClaim.status !== 'pending') return;
    const chl = challenges.find((c) => c.id === targetClaim.challengeId);
    const targetUser = usersRef.current.find((u) => u.id === targetClaim.userId);
    const prevClaim = { ...targetClaim };
    const prevChallengeCompletedBy = chl ? [...chl.completedByUserIds] : null;
    const prevUserXp = targetUser ? targetUser.xp : null;

    handleReviewChallengeClaim(claimId, decision, adminNote);

    recordAdminAudit({
      category: 'challenges',
      actionLabel: decision === 'approved' ? 'Approved Claim' : 'Rejected Claim',
      summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} claim for "${chl?.title || targetClaim.challengeId}" by ${targetUser?.fullName || targetClaim.userId}.`,
      targetLabel: chl?.title || 'Challenge Claim',
      reversible: true,
      undoPayload: {
        kind: 'challenge-claim-review',
        claimId,
        prevClaim,
        prevChallengeCompletedBy,
        challengeId: targetClaim.challengeId,
        targetUserId: targetClaim.userId,
        prevUserXp,
      },
    });
  };

  const handleAdminSaveTerritories = (nextTerritories: Territory[]) => {
    const prevTerritories = territories;
    setTerritories(nextTerritories);
    recordAdminAudit({
      category: 'territories',
      actionLabel: 'Updated Territories',
      summary: `Saved territory citadel configuration (${nextTerritories.length} realms).`,
      targetLabel: 'Territories',
      reversible: true,
      undoPayload: { kind: 'territories-save', prevTerritories },
    });
  };

  const handleUndoAdminAudit = (entryId: string) => {
    if (!currentUser || !hasPermission(currentUser, 'admin.users')) {
      pushToast('Insufficient permissions to roll back admin actions.', 'rose');
      return;
    }
    const entry = adminAuditLogs.find((e) => e.id === entryId);
    if (!entry || entry.revertedAt || !entry.reversible) {
      pushToast('This action cannot be rolled back.', 'rose');
      return;
    }

    const isCallerFullAdmin = normalizeUserRole(currentUser.role) === 'admin';
    const payload = entry.undoPayload;

    if (payload.kind === 'user-update') {
      const target = usersRef.current.find((u) => u.id === payload.userId);
      if (
        !isCallerFullAdmin &&
        (normalizeUserRole(target?.role) === 'admin' ||
          payload.prevPatch.role === 'admin')
      ) {
        pushToast('Only a Club Commander can undo actions affecting an Admin.', 'rose');
        return;
      }
      if (!target) {
        pushToast('Target user no longer exists.', 'rose');
        return;
      }
      handleUpdateUserAny(payload.userId, payload.prevPatch);
    } else if (payload.kind === 'user-create') {
      const target = usersRef.current.find((u) => u.id === payload.userId);
      if (!isCallerFullAdmin && normalizeUserRole(target?.role) === 'admin') {
        pushToast('Only a Club Commander can remove an Admin account.', 'rose');
        return;
      }
      const nextUsers = usersRef.current.filter((u) => u.id !== payload.userId);
      usersRef.current = nextUsers;
      setUsers(nextUsers);
      void flushUsersNow(nextUsers);
      void deleteUserFromSupabase(payload.userId);
    } else if (payload.kind === 'user-delete') {
      if (
        !isCallerFullAdmin &&
        normalizeUserRole(payload.snapshot.role) === 'admin'
      ) {
        pushToast('Only a Club Commander can restore an Admin account.', 'rose');
        return;
      }
      const alreadyExists = usersRef.current.some(
        (u) =>
          u.id === payload.snapshot.id ||
          u.username.toLowerCase() === payload.snapshot.username.toLowerCase()
      );
      if (alreadyExists) {
        pushToast('Cannot restore: an account with that ID or username already exists.', 'rose');
        return;
      }
      const restored = redactPlaintextPin(payload.snapshot);
      const nextUsers = [...usersRef.current, restored];
      usersRef.current = nextUsers;
      setUsers(nextUsers);
      void flushUsersNow(nextUsers, restored);
    } else if (payload.kind === 'quiz-save') {
      if (payload.prevQuiz) {
        handleSaveQuiz(payload.prevQuiz);
      } else {
        setQuizzes((prev) => prev.filter((q) => q.id !== payload.quizId));
        void deleteQuizFromSupabase(payload.quizId);
      }
    } else if (payload.kind === 'quiz-delete') {
      handleSaveQuiz(payload.snapshot);
    } else if (payload.kind === 'challenge-claim-review') {
      setChallengeClaims((prev) =>
        prev.map((cl) => (cl.id === payload.claimId ? payload.prevClaim : cl))
      );
      if (payload.prevChallengeCompletedBy) {
        setChallenges((prev) =>
          prev.map((c) =>
            c.id === payload.challengeId
              ? { ...c, completedByUserIds: payload.prevChallengeCompletedBy! }
              : c
          )
        );
      }
      if (payload.prevUserXp !== null) {
        handleUpdateUserAny(payload.targetUserId, { xp: payload.prevUserXp });
      }
    } else if (payload.kind === 'territories-save') {
      setTerritories(payload.prevTerritories);
    } else {
      pushToast('This entry is informational and cannot be reverted.', 'rose');
      return;
    }

    setAdminAuditLogs((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? {
              ...item,
              revertedAt: Date.now(),
              revertedByUserId: currentUser.id,
              revertedByName: currentUser.fullName,
            }
          : item
      )
    );
    pushToast(`Rolled back: ${entry.actionLabel}.`, 'emerald');
  };

  const handleLevelUp = (userId: string, xpCost: number) => {
    const now = Date.now();
    if ((levelUpLockRef.current[userId] || 0) > now) return;
    const u = usersRef.current.find((x) => x.id === userId);
    if (!u || u.xp < xpCost) return;
    levelUpLockRef.current[userId] = now + 450;
    let updatedUser: DqrUser | undefined;
    const nextUsers = usersRef.current.map((item) => {
      if (item.id === userId && item.xp >= xpCost) {
        updatedUser = {
          ...item,
          xp: item.xp - xpCost,
          level: item.level + 1,
        };
        return updatedUser;
      }
      return item;
    });
    if (!updatedUser) return;
    userWriteFenceRef.current[userId] = {
      xp: updatedUser.xp,
      level: updatedUser.level,
      streak: updatedUser.streak,
      rankId: updatedUser.rankId,
      expiresAt: now + 12000,
    };
    usersRef.current = nextUsers;
    setUsers(nextUsers);
    void flushUsersNow(nextUsers, updatedUser);
    pushToast(`Level up complete! Reached Level ${updatedUser.level}.`, 'gold');
  };

  const handleBuyTitle = (userId: string, title: TitleItem): string | null => {
    const u = users.find((x) => x.id === userId);
    if (!u) return 'User not found.';
    if (u.ownedTitleIds.includes(title.id)) return 'Already owned.';
    if (u.xp < title.priceXp) return 'Not enough XP.';
    handleUpdateUserAny(userId, {
      xp: u.xp - title.priceXp,
      ownedTitleIds: [...u.ownedTitleIds, title.id],
      equippedTitleId: title.id,
    });
    pushToast(`Unlocked title: ${title.name}`, 'gold');
    return null;
  };

  const handleBuyAvatarFrame = (
    userId: string,
    frame: AvatarFrameItem
  ): string | null => {
    const u = users.find((x) => x.id === userId);
    if (!u) return 'User not found.';
    const owned = u.ownedFrameIds || [];
    if (owned.includes(frame.id)) return 'Frame already unlocked.';
    if (u.xp < frame.priceXp) return 'Not enough XP.';
    handleUpdateUserAny(userId, {
      xp: u.xp - frame.priceXp,
      ownedFrameIds: [...owned, frame.id],
      equippedFrameId: frame.id,
    });
    if (currentUser?.id === userId) {
      setFanfareEvent({ kind: 'frame-unlock', frame });
    }
    pushToast(`Unlocked Avatar Frame: ${frame.name}`, 'gold');
    return null;
  };

  const handleEquipAvatarFrame = (userId: string, frameId: string | null) => {
    handleUpdateUserAny(userId, { equippedFrameId: frameId });
    pushToast(
      frameId ? 'Avatar frame equipped.' : 'Avatar frame unequipped.',
      'gold'
    );
  };

  const handleBuyShowcaseBanner = (
    userId: string,
    banner: ShowcaseBannerDef
  ): string | null => {
    const u = usersRef.current.find((x) => x.id === userId);
    if (!u) return 'User not found.';
    const owned = u.ownedBannerIds || [];
    if (owned.includes(banner.id) || banner.priceXp === 0) {
      handleUpdateUserAny(userId, {
        ownedBannerIds: owned.includes(banner.id) ? owned : [...owned, banner.id],
        equippedBannerId: banner.id,
      });
      pushToast(`Equipped Showcase Banner: ${banner.name}`, 'gold');
      return null;
    }
    if (u.xp < banner.priceXp) return 'Not enough XP.';
    handleUpdateUserAny(userId, {
      xp: u.xp - banner.priceXp,
      ownedBannerIds: [...owned, banner.id],
      equippedBannerId: banner.id,
    });
    pushToast(`Unlocked Showcase Banner: ${banner.name}`, 'gold');
    return null;
  };

  const handleToggleEquipAchievement = (userId: string, achId: string) => {
    const u = users.find((x) => x.id === userId);
    if (!u) return;
    const exists = u.equippedAchievementIds.includes(achId);
    let next: string[];
    if (exists) {
      next = u.equippedAchievementIds.filter((id) => id !== achId);
    } else {
      next = [...u.equippedAchievementIds, achId].slice(-2); // max 2 equipped
    }
    handleUpdateUserAny(userId, { equippedAchievementIds: next });
  };

  const handlePlaceBid = (
    auctionId: string,
    userId: string,
    amount: number
  ): string | null => {
    const u = users.find((x) => x.id === userId);
    const auc = auctions.find((a) => a.id === auctionId);
    if (!u || !auc) return 'Auction unavailable.';
    if (auc.settled || auc.endsAt <= Date.now()) return 'Auction has ended.';
    const minReq =
      auc.highestBidderId === null ? auc.startingBid : auc.currentBid + 1;
    if (amount < minReq) return `Bid must be at least ${minReq} XP.`;
    if (u.xp < amount) return 'Insufficient XP balance.';

    setAuctions((prev) =>
      prev.map((a) =>
        a.id === auctionId
          ? {
              ...a,
              currentBid: amount,
              highestBidderId: u.id,
              highestBidderName: u.fullName,
              endsAt: a.endsAt + 10_000, // +10 seconds on every new bid
              bids: [
                ...a.bids,
                {
                  userId: u.id,
                  username: u.username,
                  fullName: u.fullName,
                  amount,
                  timestamp: Date.now(),
                },
              ],
            }
          : a
      )
    );
    pushToast(`Placed ${amount} XP bid!`, 'gold');
    return null;
  };

  const handleSettleAuction = (auctionId: string) => {
    const auc = auctions.find((a) => a.id === auctionId);
    if (!auc || auc.settled || !auc.highestBidderId) return;
    const winner = users.find((u) => u.id === auc.highestBidderId);
    if (!winner) return;

    // Add title to catalog if not already there
    if (!titles.some((t) => t.id === auc.title.id)) {
      setTitles((prev) => [auc.title, ...prev]);
    }
    handleUpdateUserAny(winner.id, {
      xp: Math.max(0, winner.xp - auc.currentBid),
      ownedTitleIds: Array.from(
        new Set([...winner.ownedTitleIds, auc.title.id])
      ),
      equippedTitleId: auc.title.id,
    });
    setAuctions((prev) =>
      prev.map((a) => (a.id === auctionId ? { ...a, settled: true } : a))
    );
    pushToast(
      `Auction settled: "${auc.title.name}" awarded to ${winner.fullName} for ${auc.currentBid.toLocaleString()} XP!`,
      'gold'
    );
  };

  const handleSettleAuctionRef = useRef(handleSettleAuction);
  handleSettleAuctionRef.current = handleSettleAuction;

  // Live 1s Auction Auto-Settle watcher
  const hasUnsettledAuctions = auctions.some((a) => !a.settled);
  useEffect(() => {
    if (!hasUnsettledAuctions) return;
    const settleExpired = () => {
      const nowMs = Date.now();
      const expired = auctions.filter((a) => !a.settled && a.endsAt <= nowMs);
      if (expired.length === 0) return;
      const zeroBidIds: string[] = [];
      for (const auc of expired) {
        if (auc.highestBidderId) {
          handleSettleAuctionRef.current(auc.id);
        } else {
          zeroBidIds.push(auc.id);
        }
      }
      if (zeroBidIds.length > 0) {
        setAuctions((prev) =>
          prev.map((a) =>
            zeroBidIds.includes(a.id) ? { ...a, settled: true } : a
          )
        );
      }
    };
    settleExpired();
    const id = window.setInterval(settleExpired, 1000);
    return () => window.clearInterval(id);
  }, [auctions, hasUnsettledAuctions]);

  // Clear outbid alerts when user changes
  useEffect(() => {
    setOutbidAlerts([]);
  }, [currentUserId]);

  // Outbid watcher: notify logged-in user when someone overtakes their top bid
  useEffect(() => {
    const prevMap = prevAuctionLeadersRef.current;
    const nextMap: Record<
      string,
      { highestBidderId: string | null; currentBid: number }
    > = {};

    for (const auc of auctions) {
      nextMap[auc.id] = {
        highestBidderId: auc.highestBidderId,
        currentBid: auc.currentBid,
      };
      const prevLeader = prevMap[auc.id];
      if (
        !hydratingRef.current &&
        currentUserId &&
        prevLeader &&
        prevLeader.highestBidderId === currentUserId &&
        auc.highestBidderId &&
        auc.highestBidderId !== currentUserId &&
        !auc.settled
      ) {
        const bidderName = auc.highestBidderName || 'Another contender';
        pushToast(
          `Outbid on "${auc.title.name}" by ${bidderName} (${auc.currentBid.toLocaleString()} XP)!`,
          'rose'
        );
        setOutbidAlerts((prev) => [
          {
            auctionId: auc.id,
            titleName: auc.title.name,
            newBid: auc.currentBid,
            bidderName,
          },
          ...prev.filter((x) => x.auctionId !== auc.id),
        ]);
      } else if (auc.settled || auc.highestBidderId === currentUserId) {
        setOutbidAlerts((prev) =>
          prev.some((x) => x.auctionId === auc.id)
            ? prev.filter((x) => x.auctionId !== auc.id)
            : prev
        );
      }
    }
    prevAuctionLeadersRef.current = nextMap;
  }, [auctions, currentUserId]);

  const handleSubmitTerritoryAttempt = (
    territoryId: string,
    userId: string,
    score: number,
    completionSeconds?: number
  ): {
    tookOver: boolean;
    message: string;
    submittedAtLabel?: string;
    completionSeconds?: number;
  } => {
    const ter = territories.find((t) => t.id === territoryId);
    const challenger = users.find((u) => u.id === userId);
    if (!ter || !challenger) {
      return { tookOver: false, message: 'Territory unavailable.' };
    }

    const tookOver = score > ter.highestScore;
    const nowTs = Date.now();
    const nowDate = new Date(nowTs);
    const submittedAtLabel = `${nowDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    })}, ${nowDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

    const nextAttempted = Array.from(
      new Set([...ter.attemptedUserIds, userId])
    );
    const updatedTer: Territory = !tookOver
      ? { ...ter, attemptedUserIds: nextAttempted }
      : {
          ...ter,
          currentHolderUserId: challenger.id,
          currentHolderName: challenger.fullName,
          highestScore: score,
          wonOn: submittedAtLabel,
          attemptedUserIds: nextAttempted,
          history: [
            {
              id: `th-${nowTs}`,
              holderUserId: challenger.id,
              holderName: challenger.fullName,
              score,
              totalQuestions: ter.questions.length,
              dateLabel: submittedAtLabel,
              submittedAt: nowTs,
              completionSeconds,
              result: 'Current' as const,
            },
            ...ter.history.map((h) => ({
              ...h,
              result: 'Defeated' as const,
            })),
          ].slice(0, 10),
        };

    setTerritories((prev) =>
      prev.map((t) => (t.id === territoryId ? updatedTer : t))
    );

    if (cloudReadyRef.current) {
      void upsertTerritoryToSupabase(updatedTer);
    }

    if (tookOver) {
      pushToast(`Captured ${ter.name}!`, 'gold');
    } else {
      pushToast('Territory attempt recorded.', 'blue');
    }

    return tookOver
      ? {
          tookOver: true,
          message: `You defeated the previous score (${ter.highestScore}/${ter.questions.length}) and seized ${ter.name}! (+100 Power)`,
          submittedAtLabel,
          completionSeconds,
        }
      : {
          tookOver: false,
          message: `${ter.currentHolderName || 'The holder'} keeps control (${ter.highestScore}/${ter.questions.length}). Strictly higher score is required.`,
          submittedAtLabel,
          completionSeconds,
        };
  };

  const handleSendSystemMessage = (userId: string, text: string) => {
    const newMsg: SystemMessage = {
      id: `smsg-${Date.now()}`,
      userId,
      sender: 'user',
      text,
      createdAt: Date.now(),
      readByAdmin: false,
      readByUser: true,
    };
    setSystemMessages((prev) => [...prev, newMsg]);
    if (cloudReadyRef.current) {
      void upsertSystemMessageToSupabase(newMsg);
    }
    pushToast('Message transmitted to System.', 'blue');
  };

  const handleAdminReplyMessage = (userId: string, text: string) => {
    const replyMsg: SystemMessage = {
      id: `smsg-${Date.now()}`,
      userId,
      sender: 'system',
      text,
      createdAt: Date.now(),
      readByAdmin: true,
      readByUser: false,
    };
    setSystemMessages((prev) => [
      ...prev.map((m) =>
        m.userId === userId ? { ...m, readByAdmin: true } : m
      ),
      replyMsg,
    ]);
    if (cloudReadyRef.current) {
      void upsertSystemMessageToSupabase(replyMsg);
    }
  };

  const handleMarkMessagesRead = (userId: string) => {
    setSystemMessages((prev) =>
      prev.map((m) =>
        m.userId === userId && m.sender === 'system'
          ? { ...m, readByUser: true }
          : m
      )
    );
  };

  const handleClaimChallenge = (
    challengeId: string,
    userId: string,
    note?: string
  ) => {
    const chl = challenges.find((c) => c.id === challengeId);
    const u = usersRef.current.find((x) => x.id === userId);
    if (!chl || !u || chl.completedByUserIds.includes(userId)) return;

    const alreadyPending = challengeClaims.some(
      (cl) =>
        cl.challengeId === challengeId &&
        cl.userId === userId &&
        cl.status === 'pending'
    );
    if (alreadyPending) {
      pushToast('Claim is already pending Admin verification.', 'blue');
      return;
    }

    const request: ChallengeClaimRequest = {
      id: `claim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      challengeId,
      userId,
      submittedAt: Date.now(),
      note: note?.trim() || undefined,
      status: 'pending',
    };
    setChallengeClaims((prev) => [request, ...prev]);
    pushToast(
      `Claim submitted for “${chl.title}”. Awaiting Admin verification.`,
      'blue'
    );
  };

  const handleReviewChallengeClaim = (
    claimId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string
  ) => {
    const targetClaim = challengeClaims.find((cl) => cl.id === claimId);
    if (!targetClaim || targetClaim.status !== 'pending') return;

    const chl = challenges.find((c) => c.id === targetClaim.challengeId);
    const targetUser = usersRef.current.find((u) => u.id === targetClaim.userId);

    setChallengeClaims((prev) =>
      prev.map((cl) =>
        cl.id === claimId
          ? {
              ...cl,
              status: decision,
              reviewedAt: Date.now(),
              reviewedByUserId: currentUser?.id,
              adminNote: adminNote?.trim() || undefined,
            }
          : cl
      )
    );

    if (decision === 'approved') {
      if (chl && !chl.completedByUserIds.includes(targetClaim.userId)) {
        setChallenges((prev) =>
          prev.map((c) =>
            c.id === chl.id
              ? {
                  ...c,
                  completedByUserIds: c.completedByUserIds.includes(
                    targetClaim.userId
                  )
                    ? c.completedByUserIds
                    : [...c.completedByUserIds, targetClaim.userId],
                }
              : c
          )
        );
      }
      if (targetUser && chl) {
        handleUpdateUserAny(targetUser.id, {
          xp: targetUser.xp + chl.rewardXp,
        });
        pushToast(
          `Verified ${targetUser.fullName} · Awarded +${chl.rewardXp} XP.`,
          'emerald'
        );
      } else {
        pushToast('Challenge claim approved.', 'emerald');
      }
    } else {
      pushToast(
        `Claim rejected${targetUser ? ` for ${targetUser.fullName}` : ''}.`,
        'gold'
      );
    }
  };

  /* ---- RIVAL HANDLERS ---- */
  const handleSendRivalRequest = (
    requesterId: string,
    recipientId: string,
    wagerXp = 0
  ): string | null => {
    if (requesterId === recipientId) {
      return 'You cannot select yourself as a rival.';
    }
    const target = users.find((u) => u.id === recipientId);
    if (!target) return 'Selected user could not be found.';

    const safeWager = [0, 100, 250, 500].includes(Number(wagerXp))
      ? Number(wagerXp)
      : 0;
    const requester = usersRef.current.find((u) => u.id === requesterId);
    if (safeWager > 0 && (!requester || requester.xp < safeWager)) {
      return `You need at least ${safeWager} XP available to stake this rivalry wager.`;
    }

    const existingActive = rivalries.find(
      (r) =>
        r.status === 'active' &&
        ((r.requesterId === requesterId && r.recipientId === recipientId) ||
          (r.requesterId === recipientId && r.recipientId === requesterId))
    );
    if (existingActive) {
      return `You already have an active rivalry with @${target.username}.`;
    }

    const existingPending = rivalries.find(
      (r) =>
        r.status === 'pending' &&
        ((r.requesterId === requesterId && r.recipientId === recipientId) ||
          (r.requesterId === recipientId && r.recipientId === requesterId))
    );
    if (existingPending) {
      return existingPending.requesterId === requesterId
        ? `A rival request to @${target.username} is already pending.`
        : `@${target.username} already sent you a pending request — accept it in Incoming Requests.`;
    }

    const created: RivalRecord = {
      id: `rv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      requesterId,
      recipientId,
      status: 'pending',
      createdAt: Date.now(),
      startedAt: null,
      endedAt: null,
      requesterEarnedXp: 0,
      recipientEarnedXp: 0,
      wagerXp: safeWager,
      history: [],
    };
    setRivalries((prev) => [created, ...prev]);
    pushToast(
      safeWager > 0
        ? `Rival request sent to @${target.username} (${safeWager} XP wager).`
        : `Rival request sent to @${target.username}.`,
      'blue'
    );
    return null;
  };

  const handleRespondRivalRequest = (rivalryId: string, accept: boolean) => {
    const targetRivalry = rivalries.find((r) => r.id === rivalryId);
    if (!targetRivalry || targetRivalry.status !== 'pending') return;

    const now = Date.now();
    const dateLabel = formatRivalDate(now);

    if (!accept) {
      setRivalries((prev) =>
        prev.map((r) =>
          r.id === rivalryId ? { ...r, status: 'declined', endedAt: now } : r
        )
      );
      pushToast('Rival request declined.', 'blue');
      return;
    }

    const reqUser = users.find((u) => u.id === targetRivalry.requesterId);
    const recUser = users.find((u) => u.id === targetRivalry.recipientId);
    if (!reqUser || !recUser) return;

    setRivalries((prev) =>
      prev.map((r) => {
        if (r.id === rivalryId) {
          return {
            ...r,
            status: 'active',
            startedAt: now,
            endedAt: null,
            requesterEarnedXp: 0,
            recipientEarnedXp: 0,
            baselineStats: {
              requester: buildUserSnapshot(reqUser, territories, 0),
              recipient: buildUserSnapshot(recUser, territories, 0),
            },
            history: [
              {
                id: `rve-start-${now}`,
                timestamp: now,
                dateLabel,
                type: 'started',
                title: `Friendly rivalry started: @${reqUser.username} vs @${recUser.username}`,
                detail:
                  'XP earned tracker starts at 0 XP for both competitors today. Both rivals are ready to grow.',
              },
            ],
          };
        }

        // Conclude any prior active rivalry involving either participant cleanly
        if (
          r.status === 'active' &&
          (r.requesterId === reqUser.id ||
            r.recipientId === reqUser.id ||
            r.requesterId === recUser.id ||
            r.recipientId === recUser.id)
        ) {
          const oldReq = users.find((u) => u.id === r.requesterId);
          const oldRec = users.find((u) => u.id === r.recipientId);
          return {
            ...r,
            status: 'ended',
            endedAt: now,
            finalStats:
              oldReq && oldRec
                ? {
                    requester: buildUserSnapshot(
                      oldReq,
                      territories,
                      r.requesterEarnedXp
                    ),
                    recipient: buildUserSnapshot(
                      oldRec,
                      territories,
                      r.recipientEarnedXp
                    ),
                  }
                : r.finalStats,
            history: [
              {
                id: `rve-end-${now}-${r.id}`,
                timestamp: now,
                dateLabel,
                type: 'ended',
                title: 'Rivalry concluded for a new matchup',
                detail:
                  'A new friendly rivalry was accepted. Both rivals carried strong progress forward.',
              },
              ...r.history,
            ],
          };
        }

        return r;
      })
    );
    pushToast('Friendly rivalry started!', 'emerald');
  };

  const handleCancelRivalRequest = (rivalryId: string) => {
    setRivalries((prev) =>
      prev.map((r) =>
        r.id === rivalryId && r.status === 'pending'
          ? { ...r, status: 'cancelled', endedAt: Date.now() }
          : r
      )
    );
    pushToast('Rival request cancelled.', 'blue');
  };

  const handleEndRivalry = (rivalryId: string, endedByUserId: string) => {
    const now = Date.now();
    const dateLabel = formatRivalDate(now);
    const actor = usersRef.current.find((u) => u.id === endedByUserId);
    const targetRivalry = rivalries.find(
      (r) => r.id === rivalryId && r.status === 'active'
    );

    let wagerNote = '';
    if (targetRivalry && (targetRivalry.wagerXp || 0) > 0) {
      const reqEarned = targetRivalry.requesterEarnedXp || 0;
      const recEarned = targetRivalry.recipientEarnedXp || 0;
      const diff = Math.abs(reqEarned - recEarned);
      const reqUser = usersRef.current.find(
        (u) => u.id === targetRivalry.requesterId
      );
      const recUser = usersRef.current.find(
        (u) => u.id === targetRivalry.recipientId
      );
      if (diff >= 50 && reqUser && recUser) {
        const winner = reqEarned > recEarned ? reqUser : recUser;
        const loser = reqEarned > recEarned ? recUser : reqUser;
        const transfer = Math.min(
          targetRivalry.wagerXp || 0,
          Math.max(0, loser.xp)
        );
        if (transfer > 0) {
          handleUpdateUserAny(winner.id, { xp: winner.xp + transfer });
          handleUpdateUserAny(loser.id, { xp: Math.max(0, loser.xp - transfer) });
          wagerNote = ` Wager settled: @${winner.username} won ${transfer} XP from @${loser.username}.`;
          pushToast(
            `Rivalry Wager: @${winner.username} claimed ${transfer} XP!`,
            'gold'
          );
        } else {
          wagerNote = ' Wager settled at 0 XP (no loser balance).';
        }
      } else {
        wagerNote = ` Wager of ${targetRivalry.wagerXp} XP voided (lead under 50 XP minimum).`;
      }
    }

    setRivalries((prev) =>
      prev.map((r) => {
        if (r.id !== rivalryId || r.status !== 'active') return r;
        const reqUser = usersRef.current.find((u) => u.id === r.requesterId);
        const recUser = usersRef.current.find((u) => u.id === r.recipientId);
        return {
          ...r,
          status: 'ended',
          endedAt: now,
          finalStats:
            reqUser && recUser
              ? {
                  requester: buildUserSnapshot(
                    reqUser,
                    territories,
                    r.requesterEarnedXp
                  ),
                  recipient: buildUserSnapshot(
                    recUser,
                    territories,
                    r.recipientEarnedXp
                  ),
                }
              : r.finalStats,
          history: [
            {
              id: `rve-end-${now}`,
              timestamp: now,
              dateLabel,
              type: 'ended',
              actorUserId: endedByUserId,
              title: actor
                ? `@${actor.username} concluded this rivalry`
                : 'Rivalry concluded',
              detail: `Full comparison stats and timeline remain saved in Past Rivalries.${wagerNote}`,
            },
            ...r.history,
          ],
        };
      })
    );
    pushToast('Rivalry concluded and saved to history.', 'blue');
  };

  /* ---- 1V1 DUEL ARENA HANDLERS ---- */
  const pushDuelSyncNow = useCallback(
    (
      nextMatches?: DuelMatch[],
      nextQuestions?: DuelQuestion[],
      nextConfig?: DuelConfig
    ) => {
      if (nextMatches) {
        const ser = JSON.stringify(nextMatches);
        lastSyncedJsonRef.current[STORAGE_KEYS.duelMatches] = ser;
        try {
          localStorage.setItem(STORAGE_KEYS.duelMatches, ser);
        } catch {
          // Ignore quota issues
        }
        if (cloudReadyRef.current) {
          void saveStoreToSupabase(STORAGE_KEYS.duelMatches, nextMatches);
        }
      }
      if (nextQuestions) {
        const serQ = JSON.stringify(nextQuestions);
        lastSyncedJsonRef.current[STORAGE_KEYS.duelQuestions] = serQ;
        try {
          localStorage.setItem(STORAGE_KEYS.duelQuestions, serQ);
        } catch {
          // Ignore quota issues
        }
        if (cloudReadyRef.current) {
          void saveStoreToSupabase(STORAGE_KEYS.duelQuestions, nextQuestions);
        }
      }
      if (nextConfig && cloudReadyRef.current) {
        const serC = JSON.stringify(nextConfig);
        lastSyncedJsonRef.current[STORAGE_KEYS.duelConfig] = serC;
        void saveStoreToSupabase(STORAGE_KEYS.duelConfig, nextConfig);
      }
    },
    []
  );

  const settleCompletedDuelMatch = useCallback(
    (match: DuelMatch): DuelMatch => {
      if (match.status !== 'active' || match.winnerId !== null) return match;
      const now = Date.now();
      const maxMatchMs =
        match.questionIds.length * match.secondsPerQuestion * 1000;

      const cProg: DuelParticipantProgress = match.challengerProgress.submitted
        ? match.challengerProgress
        : {
            ...match.challengerProgress,
            submitted: true,
            submittedAt: now,
            totalTimeMs: Math.max(match.challengerProgress.totalTimeMs, maxMatchMs),
          };
      const oProg: DuelParticipantProgress = match.opponentProgress.submitted
        ? match.opponentProgress
        : {
            ...match.opponentProgress,
            submitted: true,
            submittedAt: now,
            totalTimeMs: Math.max(match.opponentProgress.totalTimeMs, maxMatchMs),
          };

      let winnerId: string | 'draw' = 'draw';
      if (cProg.correctCount !== oProg.correctCount) {
        winnerId =
          cProg.correctCount > oProg.correctCount
            ? match.challengerId
            : match.opponentId;
      } else if (cProg.totalTimeMs !== oProg.totalTimeMs) {
        winnerId =
          cProg.totalTimeMs < oProg.totalTimeMs
            ? match.challengerId
            : match.opponentId;
      } else {
        winnerId = 'draw';
      }

      const wager = match.wagerXp ?? duelConfigRef.current.wagerXp ?? 1000;
      const xpTransferred = winnerId === 'draw' ? 0 : wager;

      if (winnerId !== 'draw' && xpTransferred > 0) {
        const loserId =
          winnerId === match.challengerId
            ? match.opponentId
            : match.challengerId;
        const nextUsers = usersRef.current.map((u) => {
          if (u.id === winnerId) return { ...u, xp: u.xp + xpTransferred };
          if (u.id === loserId)
            return { ...u, xp: Math.max(0, u.xp - xpTransferred) };
          return u;
        });
        usersRef.current = nextUsers;
        setUsers(nextUsers);
        void flushUsersNow(nextUsers);
      }

      return {
        ...match,
        challengerProgress: cProg,
        opponentProgress: oProg,
        status: 'completed',
        winnerId,
        xpTransferred,
        settledAt: now,
      };
    },
    [flushUsersNow]
  );

  // Expire pending 1-minute duel requests & auto-settle abandoned/timed-out duels
  useEffect(() => {
    const hasOpen = duelMatches.some(
      (m) => m.status === 'pending' || m.status === 'active'
    );
    if (!hasOpen) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      let changed = false;
      const next = duelMatchesRef.current.map((m) => {
        if (m.status === 'pending' && now >= m.expiresAt) {
          changed = true;
          return { ...m, status: 'expired' as const };
        }
        if (m.status === 'active' && m.startedAt) {
          const deadline =
            m.startedAt +
            m.questionIds.length * m.secondsPerQuestion * 1000 +
            3500;
          const bothDone =
            m.challengerProgress.submitted && m.opponentProgress.submitted;
          const myId = currentUserId;
          const iAlreadySubmitted =
            (m.challengerId === myId && m.challengerProgress.submitted) ||
            (m.opponentId === myId && m.opponentProgress.submitted);
          const neitherSubmittedOwner =
            !m.challengerProgress.submitted &&
            !m.opponentProgress.submitted &&
            m.challengerId === myId;
          if (bothDone || (now >= deadline && (iAlreadySubmitted || neitherSubmittedOwner))) {
            changed = true;
            return settleCompletedDuelMatch(m);
          }
        }
        return m;
      });

      if (changed) {
        duelMatchesRef.current = next;
        setDuelMatches(next);
        pushDuelSyncNow(next);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [duelMatches, currentUserId, pushDuelSyncNow, settleCompletedDuelMatch]);

  const handleSendDuelRequest = (
    opponentId: string,
    topic: string
  ): string | null => {
    if (!currentUser) return 'You must be logged in to send a 1v1 challenge.';
    if (opponentId === currentUser.id) {
      return 'You cannot challenge yourself.';
    }
    const opponent = usersRef.current.find((u) => u.id === opponentId);
    if (!opponent) return 'Selected opponent could not be found.';

    if (currentUser.xp < DUEL_REQUIRED_XP) {
      return `You need at least ${DUEL_REQUIRED_XP.toLocaleString()} XP to enter a 1v1 Duel.`;
    }
    if (opponent.xp < DUEL_REQUIRED_XP) {
      return `@${opponent.username} currently has ${opponent.xp.toLocaleString()} XP and needs at least ${DUEL_REQUIRED_XP.toLocaleString()} XP to duel.`;
    }

    const now = Date.now();
    const busyMatch = duelMatchesRef.current.find(
      (m) =>
        (m.status === 'active' || (m.status === 'pending' && now < m.expiresAt)) &&
        (m.challengerId === currentUser.id ||
          m.opponentId === currentUser.id ||
          m.challengerId === opponentId ||
          m.opponentId === opponentId)
    );
    if (busyMatch) {
      return 'One of you already has an active or pending 1v1 challenge.';
    }

    const previewPool = selectDuelQuestions(
      duelQuestionsRef.current,
      topic,
      currentUser.id,
      opponent.id
    );
    if (previewPool.length === 0) {
      return `No approved active questions found in "${topic}" yet.`;
    }

    const emptyProgress = (uid: string): DuelParticipantProgress => ({
      userId: uid,
      currentIndex: 0,
      answers: {},
      questionTimesMs: {},
      correctCount: 0,
      totalTimeMs: 0,
      submitted: false,
      submittedAt: null,
    });

    const newMatch: DuelMatch = {
      id: `duel-${now}-${Math.random().toString(36).slice(2, 7)}`,
      topic,
      challengerId: currentUser.id,
      opponentId: opponent.id,
      status: 'pending',
      createdAt: now,
      expiresAt: now + DUEL_ACCEPT_WINDOW_MS,
      startedAt: null,
      secondsPerQuestion: duelConfigRef.current.secondsPerQuestion,
      wagerXp: duelConfigRef.current.wagerXp,
      questionIds: [],
      challengerProgress: emptyProgress(currentUser.id),
      opponentProgress: emptyProgress(opponent.id),
      winnerId: null,
      xpTransferred: 0,
      settledAt: null,
    };

    const nextMatches = [newMatch, ...duelMatchesRef.current];
    duelMatchesRef.current = nextMatches;
    setDuelMatches(nextMatches);
    pushDuelSyncNow(nextMatches);
    pushToast(
      `1v1 challenge sent to @${opponent.username} (${topic}). 60s to accept.`,
      'gold'
    );
    return null;
  };

  const handleRespondDuelRequest = (matchId: string, accept: boolean) => {
    const match = duelMatchesRef.current.find((m) => m.id === matchId);
    if (!match || match.status !== 'pending') return;

    const now = Date.now();
    if (now >= match.expiresAt) {
      const nextExpired = duelMatchesRef.current.map((m) =>
        m.id === matchId ? { ...m, status: 'expired' as const } : m
      );
      duelMatchesRef.current = nextExpired;
      setDuelMatches(nextExpired);
      pushDuelSyncNow(nextExpired);
      pushToast('This 1v1 challenge expired after 1 minute.', 'gold');
      return;
    }

    if (!accept) {
      const nextDeclined = duelMatchesRef.current.map((m) =>
        m.id === matchId ? { ...m, status: 'declined' as const } : m
      );
      duelMatchesRef.current = nextDeclined;
      setDuelMatches(nextDeclined);
      pushDuelSyncNow(nextDeclined);
      pushToast('1v1 challenge declined.', 'blue');
      return;
    }

    const challenger = usersRef.current.find((u) => u.id === match.challengerId);
    const opponent = usersRef.current.find((u) => u.id === match.opponentId);
    if (
      !challenger ||
      !opponent ||
      challenger.xp < DUEL_REQUIRED_XP ||
      opponent.xp < DUEL_REQUIRED_XP
    ) {
      const nextCancelled = duelMatchesRef.current.map((m) =>
        m.id === matchId ? { ...m, status: 'cancelled' as const } : m
      );
      duelMatchesRef.current = nextCancelled;
      setDuelMatches(nextCancelled);
      pushDuelSyncNow(nextCancelled);
      pushToast('Both challengers must hold at least 1,000 XP to start.', 'gold');
      return;
    }

    const selected = selectDuelQuestions(
      duelQuestionsRef.current,
      match.topic,
      match.challengerId,
      match.opponentId
    );
    if (selected.length === 0) {
      pushToast(`No approved questions available for ${match.topic}.`, 'gold');
      return;
    }

    const selectedIds = selected.map((q) => q.id);
    const selectedSet = new Set(selectedIds);
    const nextQuestions = duelQuestionsRef.current.map((q) => {
      if (!selectedSet.has(q.id)) return q;
      const mergedSeen = Array.from(
        new Set([...q.recentlySeenBy, match.challengerId, match.opponentId])
      ).slice(-12);
      return {
        ...q,
        timesUsed: q.timesUsed + 1,
        lastUsedAt: now,
        recentlySeenBy: mergedSeen,
      };
    });

    const resetProgress = (uid: string): DuelParticipantProgress => ({
      userId: uid,
      currentIndex: 0,
      answers: {},
      questionTimesMs: {},
      correctCount: 0,
      totalTimeMs: 0,
      submitted: false,
      submittedAt: null,
    });

    const nextMatches = duelMatchesRef.current.map((m) =>
      m.id === matchId
        ? {
            ...m,
            status: 'active' as const,
            startedAt: now,
            secondsPerQuestion: duelConfigRef.current.secondsPerQuestion,
            wagerXp: duelConfigRef.current.wagerXp,
            questionIds: selectedIds,
            challengerProgress: resetProgress(match.challengerId),
            opponentProgress: resetProgress(match.opponentId),
          }
        : m
    );

    duelQuestionsRef.current = nextQuestions;
    duelMatchesRef.current = nextMatches;
    setDuelQuestions(nextQuestions);
    setDuelMatches(nextMatches);
    pushDuelSyncNow(nextMatches, nextQuestions);
    pushToast(`1v1 Duel started! Topic: ${match.topic}`, 'emerald');
  };

  const handleCancelDuelRequest = (matchId: string) => {
    const nextMatches = duelMatchesRef.current.map((m) =>
      m.id === matchId && m.status === 'pending'
        ? { ...m, status: 'cancelled' as const }
        : m
    );
    duelMatchesRef.current = nextMatches;
    setDuelMatches(nextMatches);
    pushDuelSyncNow(nextMatches);
    pushToast('1v1 request cancelled.', 'blue');
  };

  const handleUpdateDuelProgress = (
    matchId: string,
    userId: string,
    progress: DuelParticipantProgress
  ) => {
    let settledMatch: DuelMatch | null = null;
    const nextMatches = duelMatchesRef.current.map((m) => {
      if (m.id !== matchId || m.status !== 'active') return m;
      const updated: DuelMatch =
        m.challengerId === userId
          ? { ...m, challengerProgress: progress }
          : m.opponentId === userId
            ? { ...m, opponentProgress: progress }
            : m;
      if (
        updated.challengerProgress.submitted &&
        updated.opponentProgress.submitted
      ) {
        settledMatch = settleCompletedDuelMatch(updated);
        return settledMatch;
      }
      return updated;
    });

    duelMatchesRef.current = nextMatches;
    setDuelMatches(nextMatches);
    pushDuelSyncNow(nextMatches);

    if (settledMatch) {
      const sm = settledMatch as DuelMatch;
      if (sm.winnerId === 'draw') {
        pushToast('1v1 Duel ended in a Draw! 0 XP transferred.', 'gold');
      } else if (sm.winnerId === currentUser?.id) {
        pushToast(
          `Victory in 1v1 Duel! +${sm.xpTransferred.toLocaleString()} XP claimed.`,
          'emerald'
        );
      } else if (
        sm.challengerId === currentUser?.id ||
        sm.opponentId === currentUser?.id
      ) {
        pushToast(
          `1v1 Duel settled. ${sm.xpTransferred.toLocaleString()} XP transferred.`,
          'blue'
        );
      }
    }
  };

  const handleFlagDuelQuestion = (questionId: string, reason: string) => {
    const trimmed = reason.trim() || 'Reported incorrect by player';
    const nextQuestions = duelQuestionsRef.current.map((q) => {
      if (q.id !== questionId) return q;
      const nextBy =
        currentUser?.id && !(q.flaggedByUserIds || []).includes(currentUser.id)
          ? [...(q.flaggedByUserIds || []), currentUser.id]
          : q.flaggedByUserIds || [];
      return {
        ...q,
        flaggedCount: q.flaggedCount + 1,
        flaggedReasons: [...(q.flaggedReasons || []), trimmed].slice(-10),
        flaggedByUserIds: nextBy,
      };
    });
    duelQuestionsRef.current = nextQuestions;
    setDuelQuestions(nextQuestions);
    pushDuelSyncNow(undefined, nextQuestions);
    pushToast('Question flagged for Admin review.', 'blue');
  };

  const handleAskAnonQuestion = (
    questionText: string,
    category: AnonQuestionCategory
  ) => {
    const entry: AnonymousQuestion = {
      id: `aq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      question: questionText,
      category,
      createdAt: Date.now(),
      adminReply: null,
      repliedAt: null,
      upvotes: 0,
      pinned: false,
    };
    setAnonQuestions((prev) => [entry, ...prev]);
    pushToast('Anonymous question posted to the public board.', 'gold');
  };

  const handleReplyAnonQuestion = (id: string, reply: string) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setAnonQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? { ...q, adminReply: reply, repliedAt: Date.now() }
          : q
      )
    );
    pushToast('Staff reply published.', 'gold');
  };

  const handleTogglePinAnonQuestion = (id: string) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setAnonQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, pinned: !q.pinned } : q))
    );
  };

  const handleDeleteAnonQuestion = (id: string) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setAnonQuestions((prev) => prev.filter((q) => q.id !== id));
    pushToast('Question removed from board.', 'gold');
  };

  const handleToggleUpvoteAnonQuestion = (id: string, delta: 1 | -1) => {
    setAnonQuestions((prev) =>
      prev.map((q) =>
        q.id === id ? { ...q, upvotes: Math.max(0, q.upvotes + delta) } : q
      )
    );
  };

  const handleSubmitUserQuote = (
    text: string,
    tag: UserQuoteTag = 'General'
  ) => {
    const entry: DailyUserQuote = {
      id: `uq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      tag,
      createdAt: Date.now(),
      status: 'pending',
      featured: false,
      reactions: { needed: 0, inspiring: 0, wise: 0 },
      reactedBy: {},
    };
    setUserQuotes((prev) => [entry, ...prev]);
    pushToast('Anonymous quote sent for admin verification.', 'gold');
  };

  const handleReactUserQuote = (id: string, key: UserQuoteReactionKey) => {
    if (!currentUser) return;
    const uid = currentUser.id;
    setUserQuotes((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const currentBy = q.reactedBy || {};
        const userList = currentBy[uid] || [];
        const hasReacted = userList.includes(key);
        const nextUserList = hasReacted
          ? userList.filter((k) => k !== key)
          : [...userList, key];
        const prevCounts = q.reactions || { needed: 0, inspiring: 0, wise: 0 };
        const nextCount = Math.max(
          0,
          (prevCounts[key] || 0) + (hasReacted ? -1 : 1)
        );
        return {
          ...q,
          reactions: {
            ...prevCounts,
            [key]: nextCount,
          },
          reactedBy: {
            ...currentBy,
            [uid]: nextUserList,
          },
        };
      })
    );
  };

  const handleVerifyUserQuote = (
    id: string,
    decision: 'approved' | 'rejected',
    featureToday?: boolean
  ) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setUserQuotes((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          return {
            ...q,
            status: decision,
            reviewedAt: Date.now(),
            featured: decision === 'approved' ? Boolean(featureToday) : false,
          };
        }
        return decision === 'approved' && featureToday
          ? { ...q, featured: false }
          : q;
      })
    );
    pushToast(
      decision === 'approved'
        ? featureToday
          ? 'Quote verified & featured on the Intro page.'
          : 'Quote verified and published.'
        : 'Quote marked as declined.',
      decision === 'approved' ? 'emerald' : 'gold'
    );
  };

  const handleToggleFeatureUserQuote = (id: string) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setUserQuotes((prev) => {
      const target = prev.find((q) => q.id === id);
      if (!target || target.status !== 'approved') return prev;
      const nextFeatured = !target.featured;
      return prev.map((q) =>
        q.id === id
          ? { ...q, featured: nextFeatured }
          : nextFeatured
            ? { ...q, featured: false }
            : q
      );
    });
    pushToast('Intro daily quote selection updated.', 'gold');
  };

  const handleDeleteUserQuote = (id: string) => {
    if (!isAdmin && !hasPermission(currentUser, 'community.moderate')) return;
    setUserQuotes((prev) => prev.filter((q) => q.id !== id));
    pushToast('User quote deleted.', 'gold');
  };

  const handleSaveReflexRecord = (
    incoming: Omit<ReflexRecord, 'userId' | 'updatedAt' | 'sessionsCompleted'>
  ) => {
    if (!currentUser) return;
    const now = Date.now();
    let isNewBest = false;
    setReflexRecords((prev) => {
      const idx = prev.findIndex(
        (r) => r.userId === currentUser.id && r.mode === incoming.mode
      );
      if (idx === -1) {
        isNewBest = true;
        return [
          ...prev,
          {
            userId: currentUser.id,
            mode: incoming.mode,
            bestMs: incoming.bestMs,
            avgMs: incoming.avgMs,
            accuracyPct: incoming.accuracyPct,
            sessionsCompleted: 1,
            updatedAt: now,
          },
        ];
      }
      const existing = prev[idx];
      const beatAvg = incoming.avgMs < existing.avgMs;
      const beatHit = incoming.bestMs < existing.bestMs;
      isNewBest = beatAvg || beatHit;
      const updated: ReflexRecord = {
        ...existing,
        bestMs: Math.min(existing.bestMs, incoming.bestMs),
        avgMs: beatAvg ? incoming.avgMs : existing.avgMs,
        accuracyPct: beatAvg ? incoming.accuracyPct : existing.accuracyPct,
        sessionsCompleted: (existing.sessionsCompleted || 0) + 1,
        updatedAt: now,
      };
      return prev.map((r, i) => (i === idx ? updated : r));
    });
    if (isNewBest) {
      pushToast(
        `New personal best in ${incoming.mode} buzzer drill: ${incoming.avgMs}ms avg!`,
        'emerald'
      );
    }
  };

  const newspaperActorId = currentUser?.id || guestReaderId;

  const applyReactionToEdition = <T extends NewspaperEdition>(
    ed: T,
    key: NewspaperReactionKey
  ): T => {
    const reactedBy = ed.reactedBy || {};
    const prevMine = reactedBy[newspaperActorId] || [];
    const already = prevMine.includes(key);
    const nextMine = already
      ? prevMine.filter((k) => k !== key)
      : [...prevMine, key];
    const prevCounts = ed.reactions || { applaud: 0, hype: 0, insightful: 0 };
    return {
      ...ed,
      reactions: {
        ...prevCounts,
        [key]: Math.max(0, (prevCounts[key] || 0) + (already ? -1 : 1)),
      },
      reactedBy: {
        ...reactedBy,
        [newspaperActorId]: nextMine,
      },
    };
  };

  const applyPollVoteToEdition = <T extends NewspaperEdition>(
    ed: T,
    optionIndex: number
  ): T => {
    if (!ed.poll || optionIndex < 0 || optionIndex >= ed.poll.options.length) {
      return ed;
    }
    const prevVotedBy = ed.poll.votedBy || {};
    const prevIdx =
      newspaperActorId in prevVotedBy ? prevVotedBy[newspaperActorId] : null;
    if (prevIdx === optionIndex) return ed;
    const nextVotes = { ...(ed.poll.votes || {}) };
    if (prevIdx !== null && prevIdx !== undefined) {
      const prevKey = String(prevIdx);
      nextVotes[prevKey] = Math.max(0, (nextVotes[prevKey] || 0) - 1);
    }
    const nextKey = String(optionIndex);
    nextVotes[nextKey] = (nextVotes[nextKey] || 0) + 1;
    return {
      ...ed,
      poll: {
        ...ed.poll,
        votes: nextVotes,
        votedBy: {
          ...prevVotedBy,
          [newspaperActorId]: optionIndex,
        },
      },
    };
  };

  const handleReactNewspaper = (
    editionId: string | 'live',
    key: NewspaperReactionKey
  ) => {
    if (editionId === 'live') {
      setNewspaper((prev) => applyReactionToEdition(prev, key));
    } else {
      setNewspaperArchive((prev) =>
        prev.map((ed) =>
          ed.id === editionId ? applyReactionToEdition(ed, key) : ed
        )
      );
    }
  };

  const handleVoteNewspaperPoll = (
    editionId: string | 'live',
    optionIndex: number
  ) => {
    if (editionId === 'live') {
      setNewspaper((prev) => applyPollVoteToEdition(prev, optionIndex));
    } else {
      setNewspaperArchive((prev) =>
        prev.map((ed) =>
          ed.id === editionId ? applyPollVoteToEdition(ed, optionIndex) : ed
        )
      );
    }
    pushToast('Chronicle poll vote recorded.', 'emerald');
  };

  const unansweredAnonCount = anonQuestions.filter((q) => !q.adminReply).length;
  const pendingUserQuotesCount = userQuotes.filter(
    (q) => q.status === 'pending'
  ).length;
  const extraEnjoyAdminAlerts = unansweredAnonCount + pendingUserQuotesCount;
  const canManageConnectAssignments = hasPermission(
    currentUser,
    'connect.manage_assignments'
  );
  const canModerateCommunity =
    isAdmin || hasPermission(currentUser, 'community.moderate');
  const canManageSystemClaims = hasPermission(currentUser, 'admin.system');
  const adminClaimsBadgeCount = canManageSystemClaims
    ? pendingChallengeClaimsCount
    : 0;

  const connectAlertCount = currentUser
    ? getTotalUnreadMessagesCount(connectState, currentUser.id) +
      getPendingAssignmentsCount(
        connectState.assignments,
        currentUser.id,
        canManageConnectAssignments
      )
    : 0;

  const rawNavItems: {
    id: MainTab;
    label: string;
    requiresAuth?: boolean;
    badgeCount?: number;
    pulseTone?: 'violet' | 'rose' | 'blue';
  }[] = [
    { id: 'home', label: 'Home' },
    { id: 'hall-of-fame', label: 'Hall of Fame' },
    {
      id: 'ascension',
      label: 'Ascension',
      requiresAuth: true,
      pulseTone: canLevelUp ? 'violet' : undefined,
    },
    {
      id: 'territories',
      label: 'Territories',
      requiresAuth: true,
      badgeCount: dethroneAlerts.length,
      pulseTone: dethroneAlerts.length > 0 ? 'rose' : undefined,
    },
    { id: 'newspaper', label: 'Newspaper' },
    {
      id: 'system',
      label: 'System',
      requiresAuth: true,
      badgeCount: systemAlertCount,
      pulseTone: systemAlertCount > 0 ? 'blue' : undefined,
    },
    {
      id: 'extra-enjoy',
      label: 'Community',
      requiresAuth: true,
      badgeCount: canModerateCommunity ? extraEnjoyAdminAlerts : 0,
      pulseTone:
        canModerateCommunity && extraEnjoyAdminAlerts > 0 ? 'blue' : undefined,
    },
    {
      id: 'live-quiz',
      label: 'Live Arena',
    },
    {
      id: 'connect',
      label: 'DQR CONNECT',
      requiresAuth: true,
      badgeCount: connectAlertCount,
      pulseTone: connectAlertCount > 0 ? 'blue' : undefined,
    },
    ...(canAccessAdmin
      ? [
          {
            id: 'admin' as MainTab,
            label: 'Admin',
            badgeCount: adminClaimsBadgeCount,
            pulseTone:
              adminClaimsBadgeCount > 0 ? ('blue' as const) : undefined,
          },
        ]
      : []),
  ];

  const hiddenOtaTabs = new Set(remoteOta?.hiddenTabs || []);
  const navItems = rawNavItems.filter(
    (item) =>
      item.id === 'home' ||
      item.id === 'admin' ||
      canBypassHiddenTabs ||
      !hiddenOtaTabs.has(item.id)
  );

  const playlistTracks: SoundtrackTrack[] =
    introSettings.sitePlaylist && introSettings.sitePlaylist.length > 0
      ? introSettings.sitePlaylist
      : introSettings.siteAudioUrl
        ? [
            {
              id: 'primary',
              title: introSettings.siteAudioTitle || 'DQR Soundtrack',
              url: introSettings.siteAudioUrl,
            },
          ]
        : [];
  const safeTrackIdx =
    playlistTracks.length > 0 ? soundTrackIdx % playlistTracks.length : 0;
  const activeTrack = playlistTracks[safeTrackIdx] || null;
  const duckAudioNow =
    isTimedBattleActive && (introSettings.soundDuckDuringTimed ?? true);
  const effectiveAudioVolume = duckAudioNow
    ? Math.min(0.14, soundVolume * 0.25)
    : soundVolume;

  useEffect(() => {
    if (activeTab !== 'territories' && activeTab !== 'system') {
      setIsTimedBattleActive(false);
    }
    if (activeTab !== 'live-quiz') {
      setIsLiveQuizStageActive(false);
    }
  }, [activeTab]);

  useEffect(() => {
    const audio = siteAudioRef.current;
    if (!audio) return;
    if (activeTrack?.url) {
      audio.load();
    }
  }, [activeTrack?.url]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.soundEnabled, JSON.stringify(soundEnabled));
      localStorage.setItem(STORAGE_KEYS.soundVolume, JSON.stringify(soundVolume));
      localStorage.setItem(STORAGE_KEYS.soundTrackIdx, JSON.stringify(safeTrackIdx));
    } catch {
      // Ignore quota errors
    }
  }, [soundEnabled, soundVolume, safeTrackIdx]);

  useEffect(() => {
    const audio = siteAudioRef.current;
    let cleanupGesture: (() => void) | null = null;

    const attachAutoplayUnlock = (fn: () => void) => {
      const unlock = () => {
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        fn();
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
      cleanupGesture = () => {
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
    };

    if (soundEnabled && activeTrack?.url && audio) {
      liveQuizAudio.stopSiteAmbientPad();
      audio.volume = Math.max(0, Math.min(1, effectiveAudioVolume));
      void audio.play().catch(() => {
        attachAutoplayUnlock(() => {
          liveQuizAudio.warmUp();
          void audio.play().catch(() => {
            liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
          });
        });
      });
    } else if (soundEnabled && !activeTrack?.url) {
      audio?.pause();
      liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
      attachAutoplayUnlock(() => {
        liveQuizAudio.warmUp();
        liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
      });
    } else {
      audio?.pause();
      liveQuizAudio.stopSiteAmbientPad();
    }

    return () => {
      cleanupGesture?.();
    };
  }, [soundEnabled, safeTrackIdx, effectiveAudioVolume, activeTrack?.url]);

  const handleToggleSiteSound = () => {
    liveQuizAudio.warmUp();
    const next = !soundEnabled;
    setSoundEnabled(next);
    const audio = siteAudioRef.current;
    if (next && activeTrack?.url && audio) {
      liveQuizAudio.stopSiteAmbientPad();
      audio.volume = Math.max(0, Math.min(1, effectiveAudioVolume));
      void audio
        .play()
        .then(() => {
          pushToast(`Playing: ${activeTrack.title}`, 'gold');
        })
        .catch(() => {
          liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
          pushToast(
            'Started built-in club ambiance (track blocked by browser).',
            'gold'
          );
        });
    } else if (next && !activeTrack?.url) {
      liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
      pushToast(
        'Playing built-in DQR Ambient Lounge — Admin can upload custom MP3s anytime.',
        'gold'
      );
    } else if (!next) {
      audio?.pause();
      liveQuizAudio.stopSiteAmbientPad();
      pushToast('Site sound muted.', 'gold');
    }
  };

  const handleSelectTrackIndex = (nextIdx: number) => {
    if (playlistTracks.length === 0) return;
    liveQuizAudio.warmUp();
    const wrapped =
      ((nextIdx % playlistTracks.length) + playlistTracks.length) %
      playlistTracks.length;
    setSoundTrackIdx(wrapped);
    if (!soundEnabled) {
      setSoundEnabled(true);
    }
  };

  const newspaperTickerItems = useMemo(() => {
    const items: string[] = [];
    if (newspaper.headline) {
      items.push(
        `${newspaper.volumeLabel || 'CHRONICLE'}: ${newspaper.headline}`
      );
    }
    const sortedQuizzes = [...quizzes].sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    const latestQuiz = sortedQuizzes[0];
    if (latestQuiz) {
      const mvp = resolveQuizMvp(latestQuiz);
      items.push(
        `LATEST QUIZ: ${latestQuiz.quizName} (${latestQuiz.yearBS} BS) · Place: ${latestQuiz.position}${mvp ? ` · MVP: ${mvp}` : ''}`
      );
    }
    const topXpUser = [...users].sort((a, b) => b.xp - a.xp)[0];
    if (topXpUser) {
      items.push(
        `XP LEADER: @${topXpUser.username} (${topXpUser.xp.toLocaleString()} XP · Lv.${topXpUser.level})`
      );
    }
    const topStreakUser = [...users].sort((a, b) => b.streak - a.streak)[0];
    if (topStreakUser && topStreakUser.streak > 0) {
      items.push(
        `HOT STREAK: @${topStreakUser.username} (${topStreakUser.streak} days)`
      );
    }
    const terCounts: Record<string, number> = {};
    for (const t of territories) {
      if (t.currentHolderUserId) {
        terCounts[t.currentHolderUserId] =
          (terCounts[t.currentHolderUserId] || 0) + 1;
      }
    }
    const topTerEntry = Object.entries(terCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];
    if (topTerEntry) {
      const sov = users.find((u) => u.id === topTerEntry[0]);
      if (sov) {
        items.push(
          `TERRITORY SOVEREIGN: @${sov.username} (${topTerEntry[1]} territory holds)`
        );
      }
    }
    const eloResult = computeAllDuelElos(duelMatches, users);
    const topDuelist = eloResult.leaderboard.find((p) => p.duelsPlayed > 0);
    if (topDuelist) {
      const duelistUser = users.find((u) => u.id === topDuelist.userId);
      if (duelistUser) {
        items.push(
          `1V1 ARENA #1: @${duelistUser.username} (${topDuelist.overallElo} Elo · ${topDuelist.wins}W-${topDuelist.losses}L)`
        );
      }
    }
    return items;
  }, [
    newspaper.headline,
    newspaper.volumeLabel,
    quizzes,
    users,
    territories,
    duelMatches,
  ]);

  if (audienceWatchCode !== null) {
    return (
      <ClubThemeContext.Provider value={themeContextValue}>
        <LiveQuizAudienceView
          initialPartyCode={audienceWatchCode}
          onExit={() => setAudienceWatchCode(null)}
        />
        <OfflineIndicator />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </ClubThemeContext.Provider>
    );
  }

  return (
    <ClubThemeContext.Provider value={themeContextValue}>
    <div className={`relative ${activeTheme.shellClass}`}>
      {/* Dynamic Time-of-Day Club Lighting Atmospheric Glow Layer */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[1] transition-opacity duration-1000 ${
          autoLightingEnabled ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: activeTheme.isLight
            ? timeLighting.overlayGradientLight
            : timeLighting.overlayGradientDark,
        }}
      />
      <audio
        ref={siteAudioRef}
        src={activeTrack?.url || undefined}
        loop={playlistTracks.length <= 1}
        onEnded={() => {
          if (playlistTracks.length > 1) {
            setSoundTrackIdx((prev) => (prev + 1) % playlistTracks.length);
          }
        }}
        onError={() => {
          if (soundEnabled) {
            liveQuizAudio.startSiteAmbientPad(effectiveAudioVolume);
            pushToast('Track unavailable — playing built-in DQR Ambient Lounge.', 'gold');
          }
        }}
        preload="metadata"
      />
      {/* TOP NAVIGATION BAR */}
      <header ref={headerRef} className={activeTheme.headerClass}>
        <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between gap-2.5 px-3 sm:px-5">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`font-display text-xl font-bold tracking-[0.14em] transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-2xl ${activeTheme.brandClass}`}
          >
            DQR
          </button>

          {/* Navigation Links (Inner w-max prevents left/right flex-center clipping, while Admin stays pinned outside overflow) */}
          <div className="hidden flex-1 min-w-0 items-center gap-1.5 md:flex">
            <nav
              aria-label="Primary Navigation"
              className="flex-1 min-w-0 overflow-x-auto no-scrollbar px-1"
            >
              <div className="mx-auto flex w-max items-center gap-2.5 xl:gap-3.5">
                {navItems
                  .filter((item) => item.id !== 'admin')
                  .map((item) => {
                    const isActive = activeTab === item.id;
                    const locked = Boolean(item.requiresAuth && !isLoggedIn);
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          navTabRefs.current[item.id] = el;
                        }}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`relative inline-flex items-center gap-1 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer xl:text-[13px] ${
                          isActive
                            ? activeTheme.navActiveClass
                            : activeTheme.navInactiveClass
                        }`}
                      >
                        {locked && <Lock className="h-3 w-3 opacity-70" />}
                        <span>{item.label}</span>
                        {item.pulseTone && !locked && (
                          <span
                            className="relative flex h-2 w-2 items-center justify-center"
                            title={
                              item.id === 'ascension'
                                ? 'Ready to Level Up!'
                                : item.id === 'territories'
                                  ? `${dethroneAlerts.length} Territory Alert(s)`
                                  : item.id === 'connect'
                                    ? `${connectAlertCount} DQR Connect Notification(s)`
                                    : `${systemAlertCount} System Notification(s)`
                            }
                          >
                            <span
                              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                                item.pulseTone === 'rose'
                                  ? 'bg-rose-400'
                                  : item.pulseTone === 'violet'
                                    ? 'bg-violet-400'
                                    : 'bg-sky-400'
                              }`}
                            />
                            <span
                              className={`relative inline-flex h-2 w-2 rounded-full ${
                                item.pulseTone === 'rose'
                                  ? 'bg-rose-400'
                                  : item.pulseTone === 'violet'
                                    ? 'bg-violet-300'
                                    : 'bg-sky-400'
                              }`}
                            />
                          </span>
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="dqr-nav-underline"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full ${activeTheme.navUnderlineClass}`}
                          />
                        )}
                      </button>
                    );
                  })}
              </div>
            </nav>

            {/* Always-Visible Pinned Admin Tab (never clipped in horizontal scroll) */}
            {canAccessAdmin && (
              <button
                ref={(el) => {
                  navTabRefs.current['admin'] = el;
                }}
                type="button"
                onClick={() => navigateTo('admin')}
                title="Open Admin Control Panel"
                className={`relative inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all duration-200 hover:-translate-y-px whitespace-nowrap cursor-pointer ${
                  activeTab === 'admin'
                    ? activeTheme.switcherSelectedClass
                    : activeTheme.badgeClass
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Admin</span>
                {adminClaimsBadgeCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 font-mono text-[9px] font-extrabold text-white">
                    {adminClaimsBadgeCount}
                  </span>
                )}
              </button>
            )}

            {/* Quick Dots Menu Button (•••) for instant 1-click access to all tabs */}
            <div ref={navDotsContainerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setNavDotsOpen((v) => !v)}
                title="All Tabs Quick Menu"
                aria-label="Open quick tab switcher"
                className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition-colors cursor-pointer ${
                  navDotsOpen
                    ? activeTheme.soundBtnOnClass
                    : activeTheme.soundBtnOffClass
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {navDotsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className={`absolute right-0 top-11 z-[66] w-56 rounded-2xl p-2 text-left backdrop-blur-md ${activeTheme.popoverClass}`}
                  >
                    <p className={`px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider uppercase ${activeTheme.accentTextClass}`}>
                      Quick Tab Switcher
                    </p>
                    <div className="mt-1 space-y-0.5">
                      {navItems.map((item) => {
                        const isActive = activeTab === item.id;
                        const locked = Boolean(item.requiresAuth && !isLoggedIn);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => navigateTo(item.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? activeTheme.switcherSelectedClass
                                : 'opacity-85 hover:bg-current/10 hover:opacity-100'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2 truncate">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  isActive
                                    ? activeTheme.dotActiveClass
                                    : item.id === 'admin'
                                      ? activeTheme.dotAdminClass
                                      : 'bg-current opacity-35'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              {locked && <Lock className="h-3 w-3 opacity-60" />}
                              {typeof item.badgeCount === 'number' &&
                                item.badgeCount > 0 &&
                                !locked && (
                                  <span className="rounded-full bg-sky-500/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                    {item.badgeCount}
                                  </span>
                                )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Auth, Theme & Soundtrack Mini-Player Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <ClubThemeSwitcher />
            </div>
            <div ref={soundContainerRef} className="relative flex items-center">
              <div
                className={`inline-flex items-center overflow-hidden rounded-lg border transition-colors ${
                  soundEnabled
                    ? activeTheme.soundBtnOnClass
                    : activeTheme.soundBtnOffClass
                }`}
              >
                <button
                  type="button"
                  onClick={handleToggleSiteSound}
                  title={
                    activeTrack
                      ? `${soundEnabled ? 'Mute' : 'Play'} ${activeTrack.title}`
                      : 'Toggle DQR Ambient Lounge / Site Sound'
                  }
                  aria-label={soundEnabled ? 'Turn site sound off' : 'Turn site sound on'}
                  className="inline-flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold hover:opacity-100 whitespace-nowrap cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden 2xl:inline max-w-[90px] truncate">
                    {soundEnabled && activeTrack
                      ? activeTrack.title
                      : soundEnabled
                        ? 'Ambient On'
                        : 'Sound Off'}
                  </span>
                  {duckAudioNow && soundEnabled && (
                    <span className="hidden sm:inline rounded bg-[#E63946]/25 px-1 py-0.5 font-mono text-[9px] text-[#FCA5A5]">
                      DUCKED
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSoundPopoverOpen((v) => !v)}
                  title="Open Soundtrack & Volume Mixer"
                  aria-label="Open Soundtrack Mixer"
                  className="min-h-[38px] border-l border-current/15 px-2.5 py-1.5 hover:bg-black/10 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>

              <AnimatePresence>
                {soundPopoverOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className={`absolute right-0 top-12 z-[65] w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl p-4 text-left backdrop-blur-md ${activeTheme.popoverClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider uppercase ${activeTheme.accentTextClass}`}>
                        <Music className="h-3.5 w-3.5" />
                        <span>Soundtrack Mixer</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSoundPopoverOpen(false)}
                        className="rounded p-1 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className={`mt-2.5 rounded-xl border p-2.5 ${activeTheme.cardAltClass}`}>
                      <p className="truncate text-xs font-semibold">
                        {activeTrack ? activeTrack.title : 'DQR Built-in Ambient Lounge'}
                      </p>
                      <p className={`mt-0.5 text-[10px] ${activeTheme.mutedTextClass}`}>
                        {duckAudioNow
                          ? 'Timed battle active — softened automatically'
                          : playlistTracks.length > 0
                            ? `Track ${safeTrackIdx + 1} of ${playlistTracks.length}`
                            : 'Playing warm lounge chords until Admin uploads MP3s'}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={playlistTracks.length <= 1}
                            onClick={() => handleSelectTrackIndex(safeTrackIdx - 1)}
                            className="rounded-lg border border-current/15 bg-current/5 p-1.5 opacity-80 hover:opacity-100 disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleToggleSiteSound}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${activeTheme.loginBtnClass}`}
                          >
                            {soundEnabled ? (
                              <>
                                <Pause className="h-3 w-3" />
                                <span>Mute</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                <span>Play</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={playlistTracks.length <= 1}
                            onClick={() => handleSelectTrackIndex(safeTrackIdx + 1)}
                            className="rounded-lg border border-current/15 bg-current/5 p-1.5 opacity-80 hover:opacity-100 disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className={`font-mono text-[11px] font-bold ${activeTheme.accentTextClass}`}>
                          {Math.round(soundVolume * 100)}%
                        </span>
                      </div>

                      <div className="mt-2.5">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(soundVolume * 100)}
                          onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
                          aria-label="Soundtrack volume"
                          style={{ accentColor: activeTheme.id === 'apple' ? '#000000' : activeTheme.id === 'chesscom' ? '#81b64c' : '#E63946' }}
                          className="h-1.5 w-full cursor-pointer"
                        />
                      </div>
                    </div>

                    {playlistTracks.length > 0 && (
                      <div className="mt-2.5 max-h-36 space-y-1 overflow-y-auto pr-1">
                        {playlistTracks.map((trk, idx) => {
                          const isCurrent = idx === safeTrackIdx;
                          return (
                            <button
                              key={trk.id}
                              type="button"
                              onClick={() => handleSelectTrackIndex(idx)}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                                isCurrent
                                  ? `${activeTheme.switcherSelectedClass} font-semibold`
                                  : 'border-transparent opacity-80 hover:opacity-100'
                              }`}
                            >
                              <span className="truncate">
                                {idx + 1}. {trk.title}
                              </span>
                              {isCurrent && soundEnabled && (
                                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeTheme.dotActiveClass}`} />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            {currentUser ? (
              <>
                <span className={`hidden rounded-lg border px-2 py-1 text-xs font-medium xl:inline-block max-w-[160px] truncate whitespace-nowrap ${activeTheme.userChipClass}`}>
                  {currentUser.fullName} · {getRoleBadgeMeta(currentUser.role).shortLabel}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={`Logout (${currentUser.fullName})`}
                  title={`Logout (${currentUser.fullName})`}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${activeTheme.logoutBtnClass}`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingTab(null);
                  setLoginOpen(true);
                }}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer sm:px-4 ${activeTheme.loginBtnClass}`}
              >
                Login
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border p-2 md:hidden cursor-pointer ${activeTheme.soundBtnOffClass}`}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className={`max-h-[calc(100dvh-4.25rem)] overflow-y-auto overscroll-contain px-4 py-3 pb-6 md:hidden ${activeTheme.mobileDrawerClass}`}>
            <nav className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const locked = Boolean(item.requiresAuth && !isLoggedIn);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      activeTab === item.id
                        ? activeTheme.mobileDrawerActiveClass
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      {locked && <Lock className="h-3 w-3 shrink-0 opacity-70" />}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.pulseTone && !locked && (
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          item.pulseTone === 'rose'
                            ? 'bg-rose-400'
                            : item.pulseTone === 'violet'
                              ? 'bg-violet-300'
                              : 'bg-sky-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="mt-3 border-t border-current/10 pt-3">
              <ClubThemeSwitcher compact />
            </div>
            <div className="mt-2.5 border-t border-current/10 pt-2.5 sm:hidden">
              <PWAInstallButton compact />
            </div>
          </div>
        )}
        {/* Interactive Tab Switcher Dots Bar (1-click instant switching across every page including Admin) */}
        <div className="hidden items-center justify-center gap-3 border-t border-current/10 px-4 py-1.5 md:flex">
          <div className="flex items-center gap-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const locked = Boolean(item.requiresAuth && !isLoggedIn);
              return (
                <button
                  key={`dot-${item.id}`}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  onMouseEnter={() => setHoveredDotTab(item.label)}
                  onMouseLeave={() => setHoveredDotTab(null)}
                  title={`${item.label}${locked ? ' (Login Required)' : ''}`}
                  aria-label={`Switch to ${item.label}`}
                  className="group relative flex items-center justify-center p-1 cursor-pointer"
                >
                  <motion.span
                    animate={{
                      width: isActive ? 22 : 8,
                      scale: isActive ? 1 : 0.95,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={`block h-2 rounded-full transition-colors ${
                      isActive
                        ? item.id === 'admin'
                          ? activeTheme.dotAdminClass
                          : activeTheme.dotActiveClass
                        : item.id === 'admin'
                          ? `${activeTheme.dotAdminClass} opacity-55 group-hover:opacity-100`
                          : 'bg-current opacity-25 group-hover:opacity-75'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          <span className={`min-w-[84px] font-mono text-[10px] font-semibold tracking-wider uppercase ${activeTheme.mutedTextClass}`}>
            {hoveredDotTab ||
              navItems.find((i) => i.id === activeTab)?.label ||
              'Home'}
          </span>
        </div>

        {/* Smooth Top Navigation Progress Hairline on Tab Switch */}
        <motion.div
          key={`nav-hairline-${activeTab}`}
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0.95 }}
          animate={{ scaleX: 1, opacity: [0.95, 1, 0] }}
          transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: 'left' }}
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${activeTheme.headerHairlineClass}`}
        />
      </header>

      {/* LIVE CLOUD OTA BANNER (Pushable Without Redeploying Files) */}
      {remoteOta?.showBanner &&
        remoteOta.releaseHeadline &&
        dismissedOtaNonce !== (remoteOta.pushNonce || 0) && (
          <div
            className={`relative z-20 border-b px-4 py-2.5 text-xs ${
              remoteOta.bannerTone === 'emerald'
                ? activeTheme.isLight
                  ? 'border-emerald-600/35 bg-emerald-500/15 text-emerald-950'
                  : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-100'
                : remoteOta.bannerTone === 'amber'
                  ? activeTheme.isLight
                    ? 'border-amber-600/35 bg-amber-500/15 text-amber-950'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-100'
                  : remoteOta.bannerTone === 'rose'
                    ? activeTheme.isLight
                      ? 'border-rose-600/35 bg-rose-500/15 text-rose-950'
                      : 'border-rose-500/35 bg-rose-500/15 text-rose-100'
                    : `${activeTheme.sectionDividerClass} ${activeTheme.panelAltClass}`
            }`}
          >
            <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${activeTheme.badgeClass}`}>
                  {remoteOta.releaseBadge || remoteOta.versionTag || 'LIVE'}
                </span>
                <span className="font-semibold">
                  {remoteOta.releaseHeadline}
                </span>
                {remoteOta.releaseMessage && (
                  <span className="opacity-80">
                    — {remoteOta.releaseMessage}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const nonce = remoteOta.pushNonce || 0;
                  setDismissedOtaNonce(nonce);
                  try {
                    localStorage.setItem(
                      STORAGE_KEYS.dismissedOtaNonce,
                      JSON.stringify(nonce)
                    );
                  } catch {
                    // Ignore quota errors
                  }
                }}
                aria-label="Dismiss live update banner"
                className="shrink-0 rounded-lg p-1 opacity-70 hover:bg-current/10 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* ACTIVE PAGE */}
      <main className="pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0 dqr-surface-adapt">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.3, 1] }}
        >
        {activeTab === 'home' && (
          <IntroductionPage
            settings={introSettings}
            isLoggedIn={isLoggedIn}
            onGetStarted={() => {
              if (isLoggedIn) navigateTo('hall-of-fame');
              else {
                setPendingTab('ascension');
                setLoginOpen(true);
              }
            }}
            onGoHallOfFame={() => navigateTo('hall-of-fame')}
            latestNewspaper={newspaper}
            onGoNewspaper={() => navigateTo('newspaper')}
            quizzes={quizzes}
            users={effectiveUsers}
            territories={territories}
          />
        )}

        {activeTab === 'hall-of-fame' && (
          <div className={activeTheme.arenaFrameClass}>
            <HallOfFame
              bsYears={bsYears}
              quizzes={quizzes}
              gallery={gallery}
              users={effectiveUsers}
              pastWinners={pastWinners}
              ranks={ranks}
            />
          </div>
        )}

        {activeTab === 'ascension' && currentUser && (
          <div className={activeTheme.arenaFrameClass}>
          <AscensionPath
            currentUser={currentUser}
            users={effectiveUsers}
            ranks={ranks}
            levelRanges={levelRanges}
            streakBands={streakBands}
            titles={titles}
            achievements={achievements}
            auctions={auctions}
            pastWinners={pastWinners}
            certificates={certificates}
            weeklyTracker={
              weeklyTrackers[currentUser.id] ||
              createInitialWeeklyTracker(currentUser, territories)
            }
            onDismissWeeklySummary={(uid, weekStartIso) => {
              setWeeklyTrackers((prev) => {
                const existing = prev[uid];
                if (!existing) return prev;
                return {
                  ...prev,
                  [uid]: {
                    activeWeek:
                      existing.activeWeek.weekStartIso === weekStartIso
                        ? { ...existing.activeWeek, dismissedEndOfWeek: true }
                        : existing.activeWeek,
                    completedWeeks: existing.completedWeeks.map((cw) =>
                      cw.weekStartIso === weekStartIso
                        ? { ...cw, dismissedEndOfWeek: true }
                        : cw
                    ),
                  },
                };
              });
            }}
            onLevelUp={handleLevelUp}
            onAcknowledgeAnnouncement={(uid) =>
              handleUpdateUserAny(uid, { announcementChecked: true })
            }
            onBuyTitle={handleBuyTitle}
            onEquipTitle={(uid, tid) =>
              handleUpdateUserAny(uid, { equippedTitleId: tid })
            }
            onBuyAvatarFrame={handleBuyAvatarFrame}
            onEquipAvatarFrame={handleEquipAvatarFrame}
            onBuyShowcaseBanner={handleBuyShowcaseBanner}
            onToggleEquipAchievement={handleToggleEquipAchievement}
            onUpdateProfile={(uid, patch) => handleUpdateUserAny(uid, patch)}
            onPlaceBid={handlePlaceBid}
            onSettleAuction={handleSettleAuction}
            dethroneAlerts={dethroneAlerts}
            onDismissDethroneAlert={handleDismissDethroneAlert}
            outbidAlerts={outbidAlerts}
            onDismissOutbidAlert={(auctionId) =>
              setOutbidAlerts((prev) =>
                prev.filter((a) => a.auctionId !== auctionId)
              )
            }
            onOpenTerritories={() => navigateTo('territories')}
            dailyGreeting={
              dailyGreeting?.userId === currentUser.id
                ? dailyGreeting.greeting
                : null
            }
            onDismissDailyGreeting={() => setDailyGreeting(null)}
            quizzes={quizzes}
            territories={territories}
            bsYears={bsYears}
            duelMatches={duelMatches}
            yearlyRecords={yearlyRecords}
          />
          </div>
        )}

        {activeTab === 'territories' && currentUser && (
          <TerritoriesPage
            currentUser={currentUser}
            users={effectiveUsers}
            territories={territories}
            dethroneAlerts={dethroneAlerts}
            onDismissDethroneAlert={handleDismissDethroneAlert}
            onTimedSessionChange={setIsTimedBattleActive}
            onSubmitAttempt={handleSubmitTerritoryAttempt}
          />
        )}

        {activeTab === 'newspaper' && (
          <NewspaperPage
            edition={newspaper}
            archive={newspaperArchive}
            tickerItems={newspaperTickerItems}
            currentUserId={newspaperActorId}
            onReactEdition={handleReactNewspaper}
            onVotePoll={handleVoteNewspaperPoll}
          />
        )}

        {activeTab === 'system' && currentUser && (
          <div className={activeTheme.arenaFrameClass}>
          <SystemPage
            currentUser={currentUser}
            users={effectiveUsers}
            ranks={ranks}
            config={systemConfig}
            messages={systemMessages}
            predictions={predictions}
            guidance={guidance}
            challenges={challenges}
            challengeClaims={challengeClaims}
            verdict={verdicts.find((v) => v.userId === currentUser.id)}
            quizzes={quizzes}
            territories={territories}
            rivalries={rivalries}
            weeklyTrackers={weeklyTrackers}
            onSendMessage={handleSendSystemMessage}
            onMarkMessagesRead={handleMarkMessagesRead}
            onClaimChallenge={handleClaimChallenge}
            onSendRivalRequest={handleSendRivalRequest}
            onRespondRivalRequest={handleRespondRivalRequest}
            onCancelRivalRequest={handleCancelRivalRequest}
            onEndRivalry={handleEndRivalry}
            duelConfig={duelConfig}
            duelQuestions={duelQuestions}
            duelMatches={duelMatches}
            onSendDuelRequest={handleSendDuelRequest}
            onRespondDuelRequest={handleRespondDuelRequest}
            onCancelDuelRequest={handleCancelDuelRequest}
            onUpdateDuelProgress={handleUpdateDuelProgress}
            onFlagDuelQuestion={handleFlagDuelQuestion}
            onTimedSessionChange={setIsTimedBattleActive}
            onToggleOpenForDuel={(open, note) => {
              handleUpdateUserAny(currentUser.id, {
                openForDuel: open,
                duelStatusNote: (
                  note ??
                  currentUser.duelStatusNote ??
                  ''
                ).slice(0, 36),
              });
              pushToast(
                open
                  ? 'You are now marked ⚡ Open for 1v1 Duels!'
                  : '1v1 duel status turned off.',
                open ? 'emerald' : 'gold'
              );
            }}
          />
          </div>
        )}

        {activeTab === 'extra-enjoy' && isLoggedIn && (
          <div className={activeTheme.arenaFrameClass}>
          <ExtraEnjoyPage
            questions={anonQuestions}
            userQuotes={userQuotes}
            isAdmin={isAdmin || hasPermission(currentUser, 'community.moderate')}
            currentUserId={currentUser?.id || ''}
            initialSubTab={extraSubTab}
            onAskQuestion={handleAskAnonQuestion}
            onReplyQuestion={handleReplyAnonQuestion}
            onTogglePinQuestion={handleTogglePinAnonQuestion}
            onDeleteQuestion={handleDeleteAnonQuestion}
            onToggleUpvoteQuestion={handleToggleUpvoteAnonQuestion}
            onSubmitUserQuote={handleSubmitUserQuote}
            onVerifyUserQuote={handleVerifyUserQuote}
            onToggleFeatureUserQuote={handleToggleFeatureUserQuote}
            onDeleteUserQuote={handleDeleteUserQuote}
            onReactUserQuote={handleReactUserQuote}
            users={effectiveUsers}
            reflexRecords={reflexRecords}
            onSaveReflexRecord={handleSaveReflexRecord}
          />
          </div>
        )}

        {activeTab === 'live-quiz' && (
          <div className={activeTheme.arenaFrameClass}>
          <LiveQuizPage
            quizzes={liveQuizzes}
            config={liveQuizConfig}
            unlocked={liveQuizUnlocked}
            onUnlock={() => setLiveQuizUnlocked(true)}
            onLock={() => setLiveQuizUnlocked(false)}
            onStageActiveChange={setIsLiveQuizStageActive}
            onOpenAudienceWatch={(code) => setAudienceWatchCode(code ?? '')}
            onOpenReflexTrainer={() => {
              if (!isLoggedIn) {
                setPendingTab('extra-enjoy');
                setPendingExtraSubTab('reflex-trainer');
                setLoginOpen(true);
                return;
              }
              setExtraSubTab('reflex-trainer');
              setActiveTab('extra-enjoy');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLaunchQuiz={(quizId) => {
              setLiveQuizzes((prev) =>
                prev.map((q) =>
                  q.id === quizId
                    ? { ...q, usedCount: q.usedCount + 1, updatedAt: Date.now() }
                    : q
                )
              );
            }}
          />
          </div>
        )}

        {activeTab === 'connect' && currentUser && (
          <DqrConnectPage
            currentUser={currentUser}
            users={effectiveUsers}
            systemConfig={systemConfig}
            connectState={connectState}
            onUpdateConnectState={setConnectState}
            onUpdateUserAny={handleUpdateUserAny}
            onToast={pushToast}
          />
        )}

        {activeTab === 'admin' && canAccessAdmin && currentUser && (
          <div className={activeTheme.arenaFrameClass}>
          <AdminPanel
            currentUser={currentUser}
            introSettings={introSettings}
            onUpdateIntro={setIntroSettings}
            bsYears={bsYears}
            onAddBsYear={(y) => setBsYears((p) => [...p, y].sort())}
            onDeleteBsYear={(y) =>
              setBsYears((p) => p.filter((x) => x !== y))
            }
            quizzes={quizzes}
            onSaveQuiz={handleAdminSaveQuiz}
            onDeleteQuiz={handleAdminDeleteQuiz}
            onRemovePlayerFromQuiz={handleRemovePlayerFromQuiz}
            gallery={gallery}
            onAddGalleryPhoto={(ph) => setGallery((p) => [ph, ...p])}
            onDeleteGalleryPhoto={(id) =>
              setGallery((p) => p.filter((g) => g.id !== id))
            }
            users={effectiveUsers}
            onCreateUser={handleAdminCreateUser}
            onUpdateUserAny={handleAdminUpdateUserAny}
            onDeleteUser={handleAdminDeleteUser}
            ranks={ranks}
            onSaveRanks={setRanks}
            levelRanges={levelRanges}
            onSaveLevelRanges={setLevelRanges}
            streakBands={streakBands}
            onSaveStreakBands={setStreakBands}
            titles={titles}
            onAddTitle={(t) => setTitles((p) => [t, ...p])}
            achievements={achievements}
            onSaveAchievements={setAchievements}
            onKickUser={handleAdminKickUser}
            writtenWorksheets={writtenWorksheets}
            onSaveWrittenWorksheets={setWrittenWorksheets}
            auctions={auctions}
            onCreateAuction={(a) => setAuctions((p) => [a, ...p])}
            onSettleAuction={handleSettleAuction}
            pastWinners={pastWinners}
            onAddPastWinner={(pw) => setPastWinners((p) => [pw, ...p])}
            onDeletePastWinner={(id) =>
              setPastWinners((p) => p.filter((x) => x.id !== id))
            }
            certificates={certificates}
            onSaveCertificates={setCertificates}
            territories={territories}
            onSaveTerritories={handleAdminSaveTerritories}
            newspaper={newspaper}
            onSaveNewspaper={setNewspaper}
            newspaperArchive={newspaperArchive}
            onSaveNewspaperArchive={setNewspaperArchive}
            systemConfig={systemConfig}
            onSaveSystemConfig={setSystemConfig}
            yearlyRecords={yearlyRecords}
            systemMessages={systemMessages}
            onAdminReplyMessage={handleAdminReplyMessage}
            predictions={predictions}
            onSavePredictions={setPredictions}
            guidance={guidance}
            onSaveGuidance={setGuidance}
            challenges={challenges}
            onSaveChallenges={setChallenges}
            challengeClaims={challengeClaims}
            onReviewChallengeClaim={handleAdminReviewChallengeClaim}
            adminAuditLogs={adminAuditLogs}
            onUndoAdminAudit={handleUndoAdminAudit}
            verdicts={verdicts}
            onSaveVerdicts={setVerdicts}
            duelQuestions={duelQuestions}
            duelConfig={duelConfig}
            duelMatches={duelMatches}
            onSaveDuelQuestions={(next) => {
              duelQuestionsRef.current = next;
              setDuelQuestions(next);
              pushDuelSyncNow(undefined, next);
            }}
            onSaveDuelConfig={(next) => {
              duelConfigRef.current = next;
              setDuelConfig(next);
              pushDuelSyncNow(undefined, undefined, next);
            }}
            liveQuizzes={liveQuizzes}
            liveQuizConfig={liveQuizConfig}
            onSaveLiveQuizzes={setLiveQuizzes}
            onSaveLiveQuizConfig={setLiveQuizConfig}
            onDeleteLiveQuizRecord={(quizId) => {
              void deleteLiveQuizFromSupabase(quizId);
            }}
          />
          </div>
        )}
          </motion.div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR (PWA App Feel) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className={`fixed inset-x-0 bottom-0 z-40 px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden ${activeTheme.mobileBarClass}`}
      >
        <div className="mx-auto grid max-w-md grid-flow-col auto-cols-fr items-center gap-1">
          {(
            [
              { id: 'home', label: 'Home', Icon: Home },
              {
                id: 'ascension',
                label: 'Ascension',
                Icon: Sparkles,
                locked: !isLoggedIn,
                dotClass: canLevelUp ? 'bg-violet-400' : undefined,
              },
              {
                id: 'territories',
                label: 'Territories',
                Icon: Castle,
                locked: !isLoggedIn,
                dotClass:
                  dethroneAlerts.length > 0 ? 'bg-rose-400' : undefined,
              },
              {
                id: 'system',
                label: 'System',
                Icon: Compass,
                locked: !isLoggedIn,
                dotClass: systemAlertCount > 0 ? 'bg-sky-400' : undefined,
              },
            ] as {
              id: MainTab;
              label: string;
              Icon: typeof Home;
              locked?: boolean;
              dotClass?: string;
            }[]
          )
            .filter(
              ({ id }) =>
                id === 'home' || canBypassHiddenTabs || !hiddenOtaTabs.has(id)
            )
            .map(({ id, label, Icon, locked, dotClass }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? activeTheme.mobileNavActiveClass
                    : activeTheme.mobileNavInactiveClass
                }`}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {locked && (
                    <Lock className="absolute -top-1 -right-2 h-2.5 w-2.5 opacity-75" />
                  )}
                  {dotClass && !locked && (
                    <span
                      className={`absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full ${dotClass}`}
                    />
                  )}
                </span>
                <span className="w-full truncate text-center leading-tight">{label}</span>
              </button>
            );
          })}

          <button
            ref={moreNavBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              mobileMenuOpen ||
              activeTab === 'hall-of-fame' ||
              activeTab === 'newspaper' ||
              activeTab === 'extra-enjoy' ||
              activeTab === 'connect' ||
              activeTab === 'admin'
                ? activeTheme.mobileNavActiveClass
                : activeTheme.mobileNavInactiveClass
            }`}
          >
            <Menu className="h-4 w-4" />
            <span className="leading-tight">More</span>
          </button>
        </div>
      </nav>

      <LoginModal
        open={loginOpen}
        users={users}
        onRefreshUsers={refreshUsersFromSupabase}
        onSyncMatchedUser={(matchedUser) => {
          const cleanMatched = redactPlaintextPin(matchedUser);
          const nextExtrasMap = {
            ...userExtrasRef.current,
            [cleanMatched.id]: {
              ...(userExtrasRef.current[cleanMatched.id] || {}),
              ...(cleanMatched.pinHash ? { pinHash: cleanMatched.pinHash } : {}),
              role: cleanMatched.role,
              ...(cleanMatched.customPermissions
                ? { customPermissions: cleanMatched.customPermissions }
                : {}),
            },
          };
          userExtrasRef.current = nextExtrasMap;
          const serializedExtras = JSON.stringify(nextExtrasMap);
          lastSyncedJsonRef.current[STORAGE_KEYS.userExtras] = serializedExtras;
          try {
            localStorage.setItem(STORAGE_KEYS.userExtras, serializedExtras);
          } catch {
            // Ignore quota errors
          }
          const exists = usersRef.current.some((u) => u.id === cleanMatched.id);
          const nextUsers = exists
            ? usersRef.current.map((u) =>
                u.id === cleanMatched.id ? cleanMatched : u
              )
            : [...usersRef.current, cleanMatched];
          usersRef.current = nextUsers;
          setUsers(nextUsers);
          try {
            localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(nextUsers));
          } catch {
            // Ignore quota errors
          }
        }}
        onClose={() => {
          setLoginOpen(false);
          setPendingTab(null);
          setPendingExtraSubTab(null);
        }}
        onSuccess={(user) => {
          const loginTs = Date.now();
          sessionLoginAtRef.current = loginTs;
          try {
            localStorage.setItem(
              STORAGE_KEYS.sessionLoginAt,
              JSON.stringify(loginTs)
            );
          } catch {
            // Ignore quota errors
          }
          setCurrentUserId(user.id);
          handleUpdateUserAny(user.id, {
            isOnline: true,
            lastLoggedIn: 'Online now',
            lastSeenAt: loginTs,
          });
          setLoginOpen(false);
          pushToast(`Welcome back, ${user.fullName}.`, 'gold');

          // First Login of the Day greeting (shown for 10s in Dashboard)
          const todayKey = getLocalDayKey();
          const checkins = loadStored<Record<string, string>>(
            STORAGE_KEYS.dailyCheckins,
            {}
          );
          if (checkins[user.id] !== todayKey) {
            try {
              localStorage.setItem(
                STORAGE_KEYS.dailyCheckins,
                JSON.stringify({ ...checkins, [user.id]: todayKey })
              );
            } catch {
              // Ignore storage quota issues
            }
            setDailyGreeting({
              userId: user.id,
              greeting: buildTimeOfDayGreeting(user),
            });
          }

          // December 31 Personalized Year-End Letter (shown upon login)
          if (isDecember31()) {
            setYearEndLetterData(
              buildYearEndLetterData(
                user,
                quizzes,
                territories,
                ranks,
                bsYears,
                yearlyRecords,
                systemConfig.yearEndConfig
              )
            );
            setYearEndLetterOpen(true);
          }

          if (pendingTab) {
            if (pendingTab === 'admin' && !canOpenAdminPanel(user)) {
              setActiveTab('home');
            } else {
              if (pendingTab === 'extra-enjoy' && pendingExtraSubTab) {
                setExtraSubTab(pendingExtraSubTab);
              }
              setActiveTab(pendingTab);
            }
            setPendingTab(null);
            setPendingExtraSubTab(null);
          }
        }}
      />

      <YearEndLetterModal
        open={yearEndLetterOpen}
        data={yearEndLetterData}
        config={systemConfig.yearEndConfig}
        userId={currentUser?.id}
        onClose={() => {
          setYearEndLetterOpen(false);
          if (currentUser && isDecember31()) {
            const yearKey = `${new Date().getFullYear()}:${currentUser.id}`;
            const seenMap = loadStored<Record<string, boolean>>(
              STORAGE_KEYS.yearEndSeen,
              {}
            );
            try {
              localStorage.setItem(
                STORAGE_KEYS.yearEndSeen,
                JSON.stringify({ ...seenMap, [yearKey]: true })
              );
            } catch {
              // Ignore storage errors
            }
          }
        }}
      />

      <AnimatePresence>
        {goodbyeUsername && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            onClick={() => setGoodbyeUsername(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black px-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ delay: 0.48, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl text-center"
            >
              <div className="mb-5 flex items-center justify-center gap-3 text-2xl">
                <span>🌙</span>
                <span>✨</span>
                <span>🏰</span>
              </div>

              <p className="font-mono text-[11px] tracking-[0.3em] text-white/55 uppercase">
                Farewell · Dijan Quiz Rankings
              </p>

              <h2 className="mt-5 font-display text-3xl leading-snug font-semibold tracking-tight text-white sm:text-4xl">
                Rest well, {goodbyeUsername}.
              </h2>
              <p className="mt-2 font-display text-xl font-normal text-white/90 sm:text-2xl">
                The territories will still be here. ⚔️
              </p>

              <div className="mx-auto mt-7 h-px w-24 bg-white/25" />

              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.05, duration: 0.45 }}
                onClick={() => setGoodbyeUsername(null)}
                className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-2 text-xs font-medium tracking-wider text-white/85 uppercase transition-colors hover:border-white/60 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <span>Continue</span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CelebrationFanfareModal
        event={fanfareEvent}
        userPhotoUrl={currentUser?.photoUrl}
        userFullName={currentUser?.fullName || 'Member'}
        onClose={() => setFanfareEvent(null)}
        onEquipUnlocked={
          fanfareEvent && currentUser && fanfareEvent.kind !== 'rank-up'
            ? () => {
                if (fanfareEvent.kind === 'title-unlock') {
                  handleUpdateUserAny(currentUser.id, {
                    equippedTitleId: fanfareEvent.title.id,
                  });
                  pushToast(`Equipped: ${fanfareEvent.title.name}`, 'gold');
                } else if (fanfareEvent.kind === 'frame-unlock') {
                  handleEquipAvatarFrame(currentUser.id, fanfareEvent.frame.id);
                }
              }
            : undefined
        }
      />

      <PWAUpdatePrompt
        suppressAutoReload={
          isTimedBattleActive ||
          isLiveQuizStageActive ||
          audienceWatchCode !== null
        }
      />
      <OfflineIndicator />
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
    </ClubThemeContext.Provider>
  );
}
