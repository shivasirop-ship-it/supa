import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Database,
  Edit3,
  Flame,
  Gavel,
  ImagePlus,
  KeyRound,
  LogOut,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AchievementAutoRule,
  AchievementDef,
  AdminAuditCategory,
  AdminAuditEntry,
  AdminSubTab,
  ArchivedNewspaperEdition,
  AuctionItem,
  CertificateRecord,
  ChallengeClaimRequest,
  ClubPermission,
  ConfidenceLevel,
  DailyAutomationConfig,
  DailyUserAutomationRule,
  DqrUser,
  DuelConfig,
  DuelMatch,
  DuelQuestion,
  GalleryPhoto,
  IntroSettings,
  LevelRange,
  LiveQuizConfig,
  LiveQuizShow,
  NewspaperEdition,
  PastWinnerRecord,
  QuizPosition,
  QuizRecord,
  RankDef,
  SoundtrackTrack,
  StreakBand,
  SystemChallenge,
  SystemConfig,
  SystemGuidanceItem,
  SystemMessage,
  SystemPrediction,
  SystemPredictionCategory,
  Territory,
  TerritoryQuestion,
  TitleAnimationType,
  TitleItem,
  UserRole,
  VerdictClassification,
  VerdictRecord,
  WrittenWorksheet,
} from '../types';
import { POSITION_OPTIONS } from '../data/initialData';
import { COLOR_WHEEL_PRESETS, FIFTY_TITLE_PRESETS } from '../data/presets';
import { FounderGoldenSilhouette } from './Crowns';
import { TitleBadge } from './TitleBadge';
import { AdminCertificateStudio } from './AdminCertificateStudio';
import { AdminDuelQuestionManager } from './AdminDuelQuestionManager';
import { AdminLiveQuizManager } from './AdminLiveQuizManager';
import { AdminWrittenWorksheetStudio } from './AdminWrittenWorksheetStudio';
import { AdminYearEndEditor } from './AdminYearEndEditor';
import { AdminLiveUpdatesPanel } from './AdminLiveUpdatesPanel';
import { ScrollableTabStrip } from './ScrollableTabStrip';
import { isSupabaseConfigured, SUPABASE_URL, uploadDqrAudio, uploadDqrMedia } from '../lib/supabase';
import {
  ALL_USER_ROLES,
  CLUB_PERMISSION_GROUPS,
  ROLE_DEFINITIONS,
  getPermittedAdminTabs,
  hasPermission,
  normalizeUserRole,
} from '../utils/rbac';
import {
  generateRandomPin,
  hashPin,
  isHashedPin,
  validatePinFormat,
} from '../utils/pinAuth';
import { resolveQuizMvp } from '../utils/cardExportHelpers';
import {
  getLocalDayKey,
  parseReportQuestionsStudied,
  YearlyUserRecord,
} from '../utils/yearEndHelpers';
import { useClubTheme } from '../utils/clubTheme';
import { RoleCrestBadge } from './MemberIdentityBadges';

interface AdminPanelProps {
  currentUser: DqrUser;
  introSettings: IntroSettings;
  onUpdateIntro: (next: IntroSettings) => void;
  bsYears: string[];
  onAddBsYear: (year: string) => void;
  onDeleteBsYear: (year: string) => void;
  quizzes: QuizRecord[];
  onSaveQuiz: (quiz: QuizRecord) => void;
  onDeleteQuiz: (id: string) => void;
  onRemovePlayerFromQuiz: (quizId: string, playerName: string) => void;
  gallery: GalleryPhoto[];
  onAddGalleryPhoto: (photo: GalleryPhoto) => void;
  onDeleteGalleryPhoto: (id: string) => void;
  users: DqrUser[];
  onCreateUser: (user: Omit<DqrUser, 'id' | 'createdAt'>) => string | null;
  onUpdateUserAny: (userId: string, patch: Partial<DqrUser>) => void;
  onDeleteUser: (userId: string) => void;
  ranks: RankDef[];
  onSaveRanks: (ranks: RankDef[]) => void;
  levelRanges: LevelRange[];
  onSaveLevelRanges: (ranges: LevelRange[]) => void;
  streakBands: StreakBand[];
  onSaveStreakBands: (bands: StreakBand[]) => void;
  titles: TitleItem[];
  onAddTitle: (title: TitleItem) => void;
  achievements: AchievementDef[];
  onSaveAchievements?: (next: AchievementDef[]) => void;
  onKickUser?: (userId: string) => void;
  writtenWorksheets?: WrittenWorksheet[];
  onSaveWrittenWorksheets?: (next: WrittenWorksheet[]) => void;
  auctions: AuctionItem[];
  onCreateAuction: (auc: AuctionItem) => void;
  onSettleAuction: (aucId: string) => void;
  pastWinners: PastWinnerRecord[];
  onAddPastWinner: (pw: PastWinnerRecord) => void;
  onDeletePastWinner: (id: string) => void;
  certificates: CertificateRecord[];
  onSaveCertificates: (next: CertificateRecord[]) => void;
  territories: Territory[];
  onSaveTerritories: (next: Territory[]) => void;
  newspaper: NewspaperEdition;
  onSaveNewspaper: (next: NewspaperEdition) => void;
  newspaperArchive: ArchivedNewspaperEdition[];
  onSaveNewspaperArchive: (next: ArchivedNewspaperEdition[]) => void;
  systemConfig: SystemConfig;
  onSaveSystemConfig: (next: SystemConfig) => void;
  systemMessages: SystemMessage[];
  onAdminReplyMessage: (userId: string, text: string) => void;
  predictions: SystemPrediction[];
  onSavePredictions: (next: SystemPrediction[]) => void;
  guidance: SystemGuidanceItem[];
  onSaveGuidance: (next: SystemGuidanceItem[]) => void;
  challenges: SystemChallenge[];
  onSaveChallenges: (next: SystemChallenge[]) => void;
  challengeClaims: ChallengeClaimRequest[];
  onReviewChallengeClaim: (
    claimId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string
  ) => void;
  verdicts: VerdictRecord[];
  onSaveVerdicts: (next: VerdictRecord[]) => void;
  duelQuestions: DuelQuestion[];
  duelConfig: DuelConfig;
  duelMatches?: DuelMatch[];
  onSaveDuelQuestions: (next: DuelQuestion[]) => void;
  onSaveDuelConfig: (next: DuelConfig) => void;
  liveQuizzes: LiveQuizShow[];
  liveQuizConfig: LiveQuizConfig;
  onSaveLiveQuizzes: (next: LiveQuizShow[]) => void;
  onSaveLiveQuizConfig: (next: LiveQuizConfig) => void;
  onDeleteLiveQuizRecord?: (quizId: string) => void;
  yearlyRecords: Record<string, YearlyUserRecord>;
  adminAuditLogs?: AdminAuditEntry[];
  onUndoAdminAudit?: (entryId: string) => void;
}

export function AdminPanel(props: AdminPanelProps) {
  const {
    currentUser,
    introSettings,
    onUpdateIntro,
    bsYears,
    onAddBsYear,
    onDeleteBsYear,
    quizzes,
    onSaveQuiz,
    onDeleteQuiz,
    onRemovePlayerFromQuiz,
    gallery,
    onAddGalleryPhoto,
    onDeleteGalleryPhoto,
    users,
    onCreateUser,
    onUpdateUserAny,
    onDeleteUser,
    ranks,
    onSaveRanks,
    levelRanges,
    onSaveLevelRanges,
    streakBands,
    onSaveStreakBands,
    titles,
    onAddTitle,
    achievements,
    onSaveAchievements,
    onKickUser,
    writtenWorksheets = [],
    onSaveWrittenWorksheets,
    auctions,
    onCreateAuction,
    onSettleAuction,
    pastWinners,
    onAddPastWinner,
    onDeletePastWinner,
    certificates,
    onSaveCertificates,
    territories,
    onSaveTerritories,
    newspaper,
    onSaveNewspaper,
    newspaperArchive,
    onSaveNewspaperArchive,
    systemConfig,
    onSaveSystemConfig,
    systemMessages,
    onAdminReplyMessage,
    predictions,
    onSavePredictions,
    guidance,
    onSaveGuidance,
    challenges,
    onSaveChallenges,
    challengeClaims,
    onReviewChallengeClaim,
    verdicts,
    onSaveVerdicts,
    duelQuestions,
    duelConfig,
    duelMatches = [],
    onSaveDuelQuestions,
    onSaveDuelConfig,
    liveQuizzes,
    liveQuizConfig,
    onSaveLiveQuizzes,
    onSaveLiveQuizConfig,
    onDeleteLiveQuizRecord,
    yearlyRecords,
    adminAuditLogs = [],
    onUndoAdminAudit,
  } = props;

  const { theme } = useClubTheme();
  const permittedTabs = useMemo(
    () => getPermittedAdminTabs(currentUser),
    [currentUser]
  );
  const [adminTab, setAdminTab] = useState<AdminSubTab>(() => {
    const list = getPermittedAdminTabs(currentUser);
    return list[0] || 'hall-of-fame';
  });

  useEffect(() => {
    if (!permittedTabs.includes(adminTab) && permittedTabs.length > 0) {
      setAdminTab(permittedTabs[0]);
    }
  }, [permittedTabs, adminTab]);

  const [toast, setToast] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [showSupabaseHelp, setShowSupabaseHelp] = useState(false);
  const [adminNow, setAdminNow] = useState(() => Date.now());
  const hasOpenAuctions = auctions.some((a) => !a.settled);
  useEffect(() => {
    if (!hasOpenAuctions) return;
    const id = window.setInterval(() => setAdminNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasOpenAuctions]);

  const toastTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 3500);
  };

  /* ---- 1. INTRODUCTION STATE ---- */
  const [introForm, setIntroForm] = useState<IntroSettings>(introSettings);
  const introDirtyRef = useRef(false);
  useEffect(() => {
    if (!introDirtyRef.current) {
      setIntroForm(introSettings);
    }
  }, [introSettings]);

  const handleFounderFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingMedia(true);
    try {
      const url = await uploadDqrMedia(file, 'founder');
      const next = { ...introForm, founderPhotoUrl: url };
      introDirtyRef.current = false;
      setIntroForm(next);
      onUpdateIntro(next);
      showToast('Founder photo uploaded and saved immediately.');
    } catch {
      showToast('Failed to process founder photo. Try a JPG or PNG image.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackUrl, setNewTrackUrl] = useState('');

  const normalizedPlaylist: SoundtrackTrack[] = (() => {
    const existing = introForm.sitePlaylist || [];
    if (existing.length > 0) return existing;
    if (introForm.siteAudioUrl) {
      return [
        {
          id: 'trk-primary',
          title: introForm.siteAudioTitle?.trim() || 'DQR Theme',
          url: introForm.siteAudioUrl,
        },
      ];
    }
    return [];
  })();

  const savePlaylist = (tracks: SoundtrackTrack[], duck?: boolean) => {
    const primary = tracks[0] || null;
    const next: IntroSettings = {
      ...introForm,
      sitePlaylist: tracks,
      siteAudioUrl: primary ? primary.url : null,
      siteAudioTitle: primary ? primary.title : '',
      soundDuckDuringTimed:
        duck !== undefined ? duck : introForm.soundDuckDuringTimed ?? true,
    };
    introDirtyRef.current = false;
    setIntroForm(next);
    onUpdateIntro(next);
  };

  const handleSiteAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAudio(true);
    try {
      const url = await uploadDqrAudio(file, 'soundtrack');
      const defaultTitle =
        newTrackTitle.trim() || file.name.replace(/\.[^/.]+$/, '');
      const nextTrack: SoundtrackTrack = {
        id: `trk-${Date.now()}`,
        title: defaultTitle,
        url,
      };
      const updated = [...normalizedPlaylist, nextTrack];
      savePlaylist(updated);
      setNewTrackTitle('');
      setNewTrackUrl('');
      showToast(`Added "${defaultTitle}" to site soundtrack playlist.`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Failed to upload audio file. Try an MP3/M4A under 3.5 MB or paste a URL.'
      );
    } finally {
      setUploadingAudio(false);
    }
  };

  /* ---- 2. HALL OF FAME STATE ---- */
  const [hofAdminSub, setHofAdminSub] = useState<'quizzes' | 'years' | 'gallery'>('quizzes');
  const [newYear, setNewYear] = useState('');
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [quizName, setQuizName] = useState('');
  const [quizYear, setQuizYear] = useState(bsYears[bsYears.length - 1] || '2082');
  const [quizPosition, setQuizPosition] = useState<QuizPosition>('1st');
  const [quizHost, setQuizHost] = useState('');
  const [quizPlayersLines, setQuizPlayersLines] = useState(''); // LINE SEPARATED!
  const [quizTeams, setQuizTeams] = useState('20');
  const [quizRating, setQuizRating] = useState('9');
  const [quizPlayerRatings, setQuizPlayerRatings] = useState<Record<string, string>>({});
  const [quizMvpPlayer, setQuizMvpPlayer] = useState<string>('');
  const [quizNote, setQuizNote] = useState('');
  const [quizPhotoUrl, setQuizPhotoUrl] = useState('');
  const [quizPhotos, setQuizPhotos] = useState<string[]>([]);

  const [galQuizName, setGalQuizName] = useState('');
  const [galYear, setGalYear] = useState(bsYears[bsYears.length - 1] || '2082');
  const [galHost, setGalHost] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galImageUrl, setGalImageUrl] = useState('');

  /* ---- 3. ASCENSION PATH STATE ---- */
  const [ascAdminSub, setAscAdminSub] = useState<
    | 'user-stats'
    | 'ranks'
    | 'levels'
    | 'streaks'
    | 'titles'
    | 'auctions'
    | 'certificates'
    | 'achievements'
  >('user-stats');
  const [targetUserId, setTargetUserId] = useState(users[0]?.id || '');
  const targetUser = users.find((u) => u.id === targetUserId) || users[0];

  // Buffered User Stats & Report Card Draft (prevents 6s Supabase polling / keystroke overwrites)
  const [userStatsDraft, setUserStatsDraft] = useState({
    xp: String(targetUser?.xp ?? 0),
    level: String(targetUser?.level ?? 1),
    streak: String(targetUser?.streak ?? 0),
    rankId: targetUser?.rankId || '',
    tagline: targetUser?.tagline || '',
    announcement: targetUser?.announcement || '',
    grade: targetUser?.reportCard?.grade || '',
    presentation: targetUser?.reportCard?.presentation || '',
    totalQuestionsStudied: targetUser?.reportCard?.totalQuestionsStudied || '',
    remarks: targetUser?.reportCard?.remarks || '',
  });
  const lastSyncedUserIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!targetUser) return;
    if (lastSyncedUserIdRef.current !== targetUser.id) {
      lastSyncedUserIdRef.current = targetUser.id;
      setUserStatsDraft({
        xp: String(targetUser.xp),
        level: String(targetUser.level),
        streak: String(targetUser.streak),
        rankId: targetUser.rankId,
        tagline: targetUser.tagline,
        announcement: targetUser.announcement,
        grade: targetUser.reportCard.grade,
        presentation: targetUser.reportCard.presentation,
        totalQuestionsStudied: targetUser.reportCard.totalQuestionsStudied,
        remarks: targetUser.reportCard.remarks,
      });
      return;
    }
    setUserStatsDraft((prev) => {
      const nextXp = String(targetUser.xp);
      const nextLevel = String(targetUser.level);
      const nextStreak = String(targetUser.streak);
      const nextQuestions = targetUser.reportCard.totalQuestionsStudied;
      if (
        prev.xp === nextXp &&
        prev.level === nextLevel &&
        prev.streak === nextStreak &&
        prev.totalQuestionsStudied === nextQuestions
      ) {
        return prev;
      }
      return {
        ...prev,
        xp: nextXp,
        level: nextLevel,
        streak: nextStreak,
        totalQuestionsStudied: nextQuestions,
      };
    });
  }, [
    targetUser?.id,
    targetUser?.xp,
    targetUser?.level,
    targetUser?.streak,
    targetUser?.reportCard?.totalQuestionsStudied,
  ]);

  // Buffered Streak Bands Draft
  const [streakBandsDraft, setStreakBandsDraft] = useState<StreakBand[]>(streakBands);
  const streakBandsDirtyRef = useRef(false);
  useEffect(() => {
    if (!streakBandsDirtyRef.current) {
      setStreakBandsDraft(streakBands);
    }
  }, [streakBands]);

  // Title studio state
  const [tName, setTName] = useState('Eclipse Sovereign');
  const [tBg, setTBg] = useState('#1E0B36');
  const [tText, setTText] = useState('#FDE68A');
  const [tBorder, setTBorder] = useState('#9333EA');
  const [tAnim, setTAnim] = useState<TitleAnimationType>('shimmer');
  const [tShop, setTShop] = useState(true);
  const [tPrice, setTPrice] = useState('500');
  const [tDesc, setTDesc] = useState('Forged in the Ascension Title Studio.');
  const [giftTitleId, setGiftTitleId] = useState(titles[0]?.id || '');

  // Auction creator state
  const [aucTitleName, setAucTitleName] = useState('Imperial Midnight Monarch');
  const [aucStartBid, setAucStartBid] = useState('500');
  const [aucHours, setAucHours] = useState('24');

  // Past winner creator state
  const [pwUserId, setPwUserId] = useState(users[0]?.id || '');
  const [pwWon, setPwWon] = useState('');
  const [pwPrize, setPwPrize] = useState('');
  const [pwReason, setPwReason] = useState('');

  // Level range creator state
  const [lrStart, setLrStart] = useState('1');
  const [lrEnd, setLrEnd] = useState('5');
  const [lrTag, setLrTag] = useState('Recruit');
  const [lrColor, setLrColor] = useState('#CBD5E1');
  const [lrBg, setLrBg] = useState('#1E293B');
  const [lrBase, setLrBase] = useState('500');
  const [lrGrowth, setLrGrowth] = useState('10');

  // Rank creator state
  const [rkName, setRkName] = useState('');
  const [rkEmblem, setRkEmblem] = useState('✦');
  const [rkColor, setRkColor] = useState('#C084FC');

  // Achievement Studio state
  const [achEditId, setAchEditId] = useState<string | null>(null);
  const [achTitle, setAchTitle] = useState('');
  const [achDesc, setAchDesc] = useState('');
  const [achIcon, setAchIcon] = useState('🏆');
  const [achColor, setAchColor] = useState('#FDE68A');
  const [achRarity, setAchRarity] = useState<'common' | 'rare' | 'epic' | 'legendary'>('rare');
  const [achAutoEnabled, setAchAutoEnabled] = useState(false);
  const [achAutoMetric, setAchAutoMetric] = useState<AchievementAutoRule['metric']>('xp');
  const [achAutoThreshold, setAchAutoThreshold] = useState('1000');
  const [assignAchId, setAssignAchId] = useState(achievements[0]?.id || '');

  /* ---- 4. TERRITORIES STATE ---- */
  const [terAdminSub, setTerAdminSub] = useState<'manage' | 'questions' | 'cooldowns'>('manage');
  const [selectedTerId, setSelectedTerId] = useState(territories[0]?.id || '');
  const activeTer = territories.find((t) => t.id === selectedTerId) || territories[0];
  const [newTerName, setNewTerName] = useState('');
  const [newTerCode, setNewTerCode] = useState('TERRITORY #04');
  const [newTerDesc, setNewTerDesc] = useState('');
  const [newTerDuration, setNewTerDuration] = useState('10');

  // New question state
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState('0');

  /* ---- 5. NEWSPAPER STATE ---- */
  const [newsForm, setNewsForm] = useState<NewspaperEdition>(newspaper);
  const [newsPollQuestion, setNewsPollQuestion] = useState(
    newspaper.poll?.question || ''
  );
  const [newsPollOptionsText, setNewsPollOptionsText] = useState(
    (newspaper.poll?.options || []).join('\n')
  );
  const newsDirtyRef = useRef(false);
  useEffect(() => {
    if (!newsDirtyRef.current) {
      setNewsForm(newspaper);
      setNewsPollQuestion(newspaper.poll?.question || '');
      setNewsPollOptionsText((newspaper.poll?.options || []).join('\n'));
    }
  }, [newspaper]);

  /* ---- 6. SYSTEM STATE ---- */
  const [sysAdminSub, setSysAdminSub] = useState<
    'inbox' | 'predictions' | 'guidance' | 'challenges' | 'verifications' | 'verdict'
  >('inbox');
  const [chatUserId, setChatUserId] = useState(users[1]?.id || users[0]?.id || '');
  const [adminReply, setAdminReply] = useState('');
  const [claimAdminNotes, setClaimAdminNotes] = useState<Record<string, string>>({});

  // Prediction creator
  const [predTitle, setPredTitle] = useState('');
  const [predCat, setPredCat] = useState<SystemPredictionCategory>('Rank Projection');
  const [predConf, setPredConf] = useState<ConfidenceLevel>('MODERATE CONFIDENCE');
  const [predTarget, setPredTarget] = useState('all');
  const [predPreview, setPredPreview] = useState('');
  const [predFull, setPredFull] = useState('');
  const [predExpires, setPredExpires] = useState('');

  // Guidance creator (strictly unique per user) + buffered draft fields
  const [guiTitle, setGuiTitle] = useState('');
  const [guiAction, setGuiAction] = useState('');
  const [guiExplain, setGuiExplain] = useState('');
  const [guiPriority, setGuiPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [guiTarget, setGuiTarget] = useState(users[1]?.id || users[0]?.id || '');
  const [guiAdviceDraft, setGuiAdviceDraft] = useState(
    systemConfig.perUserGuidance?.[users[1]?.id || users[0]?.id || '']?.strategicAdvice || ''
  );
  const [guiObjectiveDraft, setGuiObjectiveDraft] = useState(
    systemConfig.perUserGuidance?.[users[1]?.id || users[0]?.id || '']?.nextObjective || ''
  );
  const [guiDirectiveDraft, setGuiDirectiveDraft] = useState(
    systemConfig.globalAnnouncement || ''
  );
  useEffect(() => {
    const prof = systemConfig.perUserGuidance?.[guiTarget];
    setGuiAdviceDraft(prof?.strategicAdvice || '');
    setGuiObjectiveDraft(prof?.nextObjective || '');
  }, [guiTarget]);
  useEffect(() => {
    setGuiDirectiveDraft(systemConfig.globalAnnouncement || '');
  }, [sysAdminSub]);

  // Challenge creator (user-based OR global)
  const [chlTitle, setChlTitle] = useState('');
  const [chlDesc, setChlDesc] = useState('');
  const [chlReq, setChlReq] = useState('');
  const [chlReward, setChlReward] = useState('300');
  const [chlDeadline, setChlDeadline] = useState('2026-12-31');
  const [chlTarget, setChlTarget] = useState<string>('all');
  const [chlCat, setChlCat] = useState<'Individual' | 'Competitive' | 'Territorial'>('Competitive');
  const [chlDiff, setChlDiff] = useState<'D-Rank' | 'B-Rank' | 'A-Rank' | 'S-Rank'>('A-Rank');

  // System Verdict state
  const [verdictTarget, setVerdictTarget] = useState(users[1]?.id || users[0]?.id || '');
  const [verdictClass, setVerdictClass] =
    useState<VerdictClassification>('THE CONTENDER');
  const [verdictDesc, setVerdictDesc] = useState('');
  const [verdictStrength, setVerdictStrength] = useState('');
  const [verdictWeakness, setVerdictWeakness] = useState('');
  const [verdictPerf, setVerdictPerf] = useState('');
  const [verdictTendency, setVerdictTendency] = useState('');

  /* ---- 7. USERS STATE ---- */
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('member');
  const [newCustomPermissions, setNewCustomPermissions] = useState<ClubPermission[]>([]);
  const [creatingUser, setCreatingUser] = useState(false);
  const [userError, setUserError] = useState('');
  const [temporaryPinBanner, setTemporaryPinBanner] = useState<{
    username: string;
    pin: string;
    note?: string;
  } | null>(null);
  const [editingUserPermsId, setEditingUserPermsId] = useState<string | null>(null);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<
    'all' | AdminAuditCategory
  >('all');

  /* ---- HANDLERS ---- */
  const parsedQuizPlayersList = quizPlayersLines
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const handleQuizSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedPlayers = parsedQuizPlayersList;

    if (!quizName.trim() || !quizHost.trim() || parsedPlayers.length === 0) {
      showToast('Quiz Name, Host, and at least 1 line-separated Player are required.');
      return;
    }

    const overallRating = Math.min(
      10,
      Math.max(1, Math.round((Number(quizRating) || 8) * 10) / 10)
    );

    const cleanedPlayerRatings: Record<string, number> = {};
    for (const player of parsedPlayers) {
      const rawVal = quizPlayerRatings[player];
      const numVal =
        rawVal !== undefined && rawVal.trim() !== ''
          ? Number(rawVal)
          : overallRating;
      const clamped = Math.min(
        10,
        Math.max(1, Math.round((Number.isFinite(numVal) ? numVal : overallRating) * 10) / 10)
      );
      cleanedPlayerRatings[player] = clamped;
    }

    const resolvedExplicitMvp =
      quizMvpPlayer.trim() &&
      parsedPlayers.some(
        (p) => p.toLowerCase() === quizMvpPlayer.trim().toLowerCase()
      )
        ? parsedPlayers.find(
            (p) => p.toLowerCase() === quizMvpPlayer.trim().toLowerCase()
          ) || null
        : null;

    onSaveQuiz({
      id: editingQuizId || `qz-${Date.now()}`,
      quizName: quizName.trim(),
      yearBS: quizYear,
      position: quizPosition,
      host: quizHost.trim(),
      players: parsedPlayers,
      teamCount: Math.max(1, Number(quizTeams) || 1),
      rating: overallRating,
      playerRatings: cleanedPlayerRatings,
      mvpPlayer: resolvedExplicitMvp,
      extraNote: quizNote.trim(),
      photos: quizPhotos,
      createdAt: editingQuizId
        ? quizzes.find((q) => q.id === editingQuizId)?.createdAt || Date.now()
        : Date.now(),
    });
    showToast(editingQuizId ? 'Quiz updated.' : 'Quiz published.');
    setEditingQuizId(null);
    setQuizName('');
    setQuizHost('');
    setQuizPlayersLines('');
    setQuizPlayerRatings({});
    setQuizMvpPlayer('');
    setQuizRating('9');
    setQuizNote('');
    setQuizPhotos([]);
  };

  const startEditQuiz = (q: QuizRecord) => {
    setEditingQuizId(q.id);
    setQuizName(q.quizName);
    setQuizYear(q.yearBS);
    setQuizPosition(q.position);
    setQuizHost(q.host);
    setQuizPlayersLines(q.players.join('\n'));
    setQuizTeams(String(q.teamCount));
    setQuizRating(String(q.rating));
    const loadedRatings: Record<string, string> = {};
    for (const pl of q.players) {
      const exact = q.playerRatings?.[pl];
      if (typeof exact === 'number' && !Number.isNaN(exact)) {
        loadedRatings[pl] = String(exact);
      } else if (q.playerRatings) {
        const lowerKey = pl.trim().toLowerCase();
        const found = Object.entries(q.playerRatings).find(
          ([k]) => k.trim().toLowerCase() === lowerKey
        );
        loadedRatings[pl] = found ? String(found[1]) : String(q.rating);
      } else {
        loadedRatings[pl] = String(q.rating);
      }
    }
    setQuizPlayerRatings(loadedRatings);
    setQuizMvpPlayer(q.mvpPlayer || '');
    setQuizNote(q.extraNote);
    setQuizPhotos(q.photos);
  };

  const previewTitle: TitleItem = {
    id: 'preview',
    name: tName || 'Title Preview',
    bgColor: tBg,
    textColor: tText,
    borderColor: tBorder,
    animation: tAnim,
    isShopItem: tShop,
    priceXp: Number(tPrice) || 0,
    description: tDesc,
  };

  const pendingClaimsCount = challengeClaims.filter(
    (c) => c.status === 'pending'
  ).length;
  const duelAttentionCount = duelQuestions.filter(
    (q) => q.status === 'pending' || q.flaggedCount > 0
  ).length;

  const allTabs: { id: AdminSubTab; label: string; badge?: number }[] = [
    { id: 'introduction', label: 'Introduction' },
    { id: 'hall-of-fame', label: 'Hall of Fame' },
    { id: 'ascension', label: 'Ascension Path' },
    { id: 'territories', label: 'Territories' },
    { id: 'newspaper', label: 'Newspaper' },
    { id: 'year-end', label: 'Year-End Letter' },
    { id: 'system', label: 'System', badge: pendingClaimsCount },
    { id: 'duel-bank', label: '1v1 Question Manager', badge: duelAttentionCount },
    { id: 'live-quiz', label: 'Live Quiz Studio', badge: liveQuizzes.length },
    { id: 'written-round', label: 'Written Round', badge: writtenWorksheets.length },
    { id: 'live-updates', label: 'Live Updates' },
    { id: 'users', label: 'Users & Roles' },
    {
      id: 'audit-log',
      label: 'Audit & Undo',
      badge: adminAuditLogs.filter((a) => a.reversible && !a.revertedAt).length,
    },
  ];

  const mainTabs = allTabs.filter((t) => permittedTabs.includes(t.id));

  return (
    <div
      className={`${theme.pageShellClass} px-5 py-10 sm:px-8 ${
        theme.id === 'chesscom' ? 'dqr-chess-board-subtle' : ''
      }`}
    >
      <div className="mx-auto max-w-6xl">
        {/* Admin Header & Tab Strip */}
        <div className={`border-b pb-6 ${theme.sectionDividerClass}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className={`font-mono text-xs tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
                Control Center · {currentUser.fullName}
              </p>
              <h1 className={`mt-1.5 font-display text-3xl font-bold sm:text-4xl ${theme.headingClass}`}>
                DQR Admin Studio
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setShowSupabaseHelp((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all hover:-translate-y-px cursor-pointer ${theme.secondaryCtaClass}`}
            >
              <Database className="h-3.5 w-3.5" />
              <span>Supabase Cloud &amp; Schema</span>
            </button>
          </div>

          {showSupabaseHelp && (
            <div className={`mt-4 rounded-2xl border p-4 text-xs ${theme.panelClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`font-mono ${theme.accentTextClass}`}>
                  Supabase URL: <span className={`font-bold ${theme.headingClass}`}>{SUPABASE_URL}</span> · Key: {isSupabaseConfigured ? 'Configured' : 'Missing VITE_SUPABASE_ANON_KEY'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(SUPABASE_URL);
                    showToast('Supabase project URL copied.');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${theme.badgeClass}`}
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy URL</span>
                </button>
              </div>
              <p className={`mt-2 ${theme.mutedTextClass}`}>
                Cloud sync runs on Supabase PostgreSQL, Realtime, and Storage (<code className="text-white/90">supabase/schema.sql</code>, <code className="text-white/90">pin_hash_rbac_migration.sql</code>, <code className="text-white/90">connect_migration.sql</code>) with polling disabled to preserve free-tier limits.
              </p>
            </div>
          )}

          <ScrollableTabStrip
            fadeFromClass={theme.tabFadeFromClass}
            className={`mt-6 ${theme.tabStripClass}`}
            innerClassName="flex flex-nowrap gap-1.5 md:flex-wrap"
            ariaLabel="Admin Panel Sections"
          >
            {mainTabs.map((t) => {
              const active = adminTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdminTab(t.id)}
                  className={`relative inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer sm:text-sm ${
                    active ? theme.tabActiveTextClass : theme.tabInactiveTextClass
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-subtab-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className={`absolute inset-0 rounded-xl ${theme.tabPillActiveClass}`}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <span>{t.label}</span>
                    {typeof t.badge === 'number' && t.badge > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-white/20 text-current'
                            : 'bg-[#3988FF]/25 text-[#83B9FF]'
                        }`}
                      >
                        {t.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </ScrollableTabStrip>
        </div>

        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${theme.badgeClass}`}
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}

        {/* ================= 1. INTRODUCTION ADMIN ================= */}
        {adminTab === 'introduction' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              introDirtyRef.current = false;
              onUpdateIntro(introForm);
              showToast('Introduction updated.');
            }}
            className="mt-8 grid gap-7 lg:grid-cols-12"
          >
            <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5">
              <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                Founder Portrait
              </h2>
              <div className="mt-4 aspect-[4/5] overflow-hidden rounded-xl border border-[#d4af37]/30 bg-[#08080a]">
                {introForm.founderPhotoUrl ? (
                  <img
                    src={introForm.founderPhotoUrl}
                    alt="Founder"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FounderGoldenSilhouette />
                )}
              </div>
              <div className="mt-4 space-y-2.5">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#1a160c] py-2.5 text-xs font-semibold text-[#f5dc82] hover:border-[#f0cb65]">
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadingMedia ? 'Uploading Photo...' : 'Upload Founder Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingMedia}
                    onChange={handleFounderFileUpload}
                    className="hidden"
                  />
                </label>
                {introForm.founderPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...introForm, founderPhotoUrl: null };
                      setIntroForm(next);
                      onUpdateIntro(next);
                      showToast('Reverted to Golden Silhouette.');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 py-2 text-xs text-neutral-300 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Use Golden Silhouette</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7">
              <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                Origin & Mission Copy
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  value={introForm.founderName}
                  onChange={(e) => {
                    introDirtyRef.current = true;
                    setIntroForm((p) => ({ ...p, founderName: e.target.value }));
                  }}
                  placeholder="Founder Name"
                  className="rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  value={introForm.establishedDate}
                  onChange={(e) => {
                    introDirtyRef.current = true;
                    setIntroForm((p) => ({
                      ...p,
                      establishedDate: e.target.value,
                    }));
                  }}
                  placeholder="Established Date"
                  className="rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <input
                value={introForm.aboutHeadline}
                onChange={(e) => {
                  introDirtyRef.current = true;
                  setIntroForm((p) => ({ ...p, aboutHeadline: e.target.value }));
                }}
                placeholder="Headline"
                className="w-full rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2.5 text-sm text-white"
              />
              <textarea
                rows={4}
                value={introForm.aboutText}
                onChange={(e) => {
                  introDirtyRef.current = true;
                  setIntroForm((p) => ({ ...p, aboutText: e.target.value }));
                }}
                className="w-full rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2.5 text-sm text-white"
              />
              <input
                value={introForm.missionLine}
                onChange={(e) => {
                  introDirtyRef.current = true;
                  setIntroForm((p) => ({ ...p, missionLine: e.target.value }));
                }}
                className="w-full rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#d4af37] px-6 py-2.5 text-xs font-bold text-[#08080a] cursor-pointer"
              >
                Save Introduction
              </button>
            </div>

            {/* Site Soundtrack / Multi-Track Playlist Builder */}
            <div className="space-y-5 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-12">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#f8e6a0]">
                    <Music className="h-5 w-5 text-[#d4af37]" />
                    <span>Site Soundtrack Playlist ({normalizedPlaylist.length} Tracks)</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Upload multiple audio tracks or add URLs. Visitors can switch tracks, control volume, and auto-soften during timed 1v1 Duels &amp; Territory battles.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#151410] px-3.5 py-2 text-xs font-semibold text-neutral-200">
                  <input
                    type="checkbox"
                    checked={introForm.soundDuckDuringTimed ?? true}
                    onChange={(e) => savePlaylist(normalizedPlaylist, e.target.checked)}
                    className="accent-[#d4af37]"
                  />
                  <span>Auto-soften during timed battles</span>
                </label>
              </div>

              {/* Add Track Controls */}
              <div className="grid gap-3 rounded-xl border border-white/10 bg-[#151410] p-4 md:grid-cols-12">
                <div className="md:col-span-3">
                  <label className="mb-1 block text-[11px] text-neutral-400">
                    New Track Title
                  </label>
                  <input
                    value={newTrackTitle}
                    onChange={(e) => setNewTrackTitle(e.target.value)}
                    placeholder="e.g. Midnight Focus"
                    className="w-full rounded-xl border border-white/15 bg-[#100f0c] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] text-neutral-400">
                    Audio URL (or upload file →)
                  </label>
                  <input
                    value={newTrackUrl}
                    onChange={(e) => setNewTrackUrl(e.target.value)}
                    placeholder="https://...mp3"
                    className="w-full rounded-xl border border-white/15 bg-[#100f0c] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="flex items-end gap-2 md:col-span-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTrackUrl.trim()) {
                        showToast('Paste an audio URL or upload a track file.');
                        return;
                      }
                      const nextTrack: SoundtrackTrack = {
                        id: `trk-${Date.now()}`,
                        title: newTrackTitle.trim() || `Track ${normalizedPlaylist.length + 1}`,
                        url: newTrackUrl.trim(),
                      };
                      savePlaylist([...normalizedPlaylist, nextTrack]);
                      setNewTrackTitle('');
                      setNewTrackUrl('');
                      showToast(`Added "${nextTrack.title}" to playlist.`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] px-3.5 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add URL</span>
                  </button>

                  <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d4af37]/45 bg-[#1a160c] px-3.5 py-2 text-xs font-semibold text-[#f5dc82] hover:border-[#f0cb65]">
                    <Upload className="h-4 w-4" />
                    <span>{uploadingAudio ? 'Uploading...' : 'Upload Audio File'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      disabled={uploadingAudio}
                      onChange={handleSiteAudioUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Track List */}
              {normalizedPlaylist.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 bg-[#151410] p-5 text-center text-xs text-neutral-400">
                  No soundtrack tracks yet. Upload an audio file or add a URL above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {normalizedPlaylist.map((trk, idx) => (
                    <div
                      key={trk.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#151410] p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#d4af37]">
                          #{idx + 1}
                        </span>
                        <input
                          value={trk.title}
                          onChange={(e) => {
                            const updated = normalizedPlaylist.map((t) =>
                              t.id === trk.id ? { ...t, title: e.target.value } : t
                            );
                            savePlaylist(updated);
                          }}
                          className="min-w-[140px] flex-1 rounded-lg border border-white/10 bg-[#100f0c] px-2.5 py-1.5 text-xs font-semibold text-white"
                        />
                      </div>

                      <audio controls src={trk.url} className="h-8 max-w-[230px]" />

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const copy = [...normalizedPlaylist];
                            [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                            savePlaylist(copy);
                          }}
                          title="Move up"
                          className="rounded-lg border border-white/15 p-1.5 text-neutral-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === normalizedPlaylist.length - 1}
                          onClick={() => {
                            const copy = [...normalizedPlaylist];
                            [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                            savePlaylist(copy);
                          }}
                          title="Move down"
                          className="rounded-lg border border-white/15 p-1.5 text-neutral-300 disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            savePlaylist(
                              normalizedPlaylist.filter((t) => t.id !== trk.id)
                            );
                            showToast(`Removed "${trk.title}".`);
                          }}
                          title="Delete track"
                          className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        )}

        {/* ================= 2. HALL OF FAME ADMIN (INNER TABS) ================= */}
        {adminTab === 'hall-of-fame' && (
          <div className="mt-7 space-y-6">
            <div className="inline-flex rounded-xl border border-white/15 bg-[#12100c] p-1">
              {(
                [
                  { id: 'quizzes', label: 'Quizzes & Players' },
                  { id: 'years', label: 'B.S. Years' },
                  { id: 'gallery', label: 'Gallery Photos' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setHofAdminSub(sub.id)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                    hofAdminSub === sub.id
                      ? 'bg-[#d4af37] text-[#08080a]'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {hofAdminSub === 'quizzes' && (
              <div className="grid gap-7 lg:grid-cols-12">
                <form
                  onSubmit={handleQuizSubmit}
                  className="space-y-3.5 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                      {editingQuizId ? 'Edit Quiz' : 'Create Quiz Record'}
                    </h2>
                    {editingQuizId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuizId(null);
                          setQuizName('');
                          setQuizHost('');
                          setQuizPlayersLines('');
                          setQuizPlayerRatings({});
                          setQuizMvpPlayer('');
                          setQuizRating('9');
                          setQuizNote('');
                          setQuizPhotos([]);
                        }}
                        className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <input
                    required
                    value={quizName}
                    onChange={(e) => setQuizName(e.target.value)}
                    placeholder="Quiz Name *"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2 text-sm text-white"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={quizYear}
                      onChange={(e) => setQuizYear(e.target.value)}
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                    >
                      {bsYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr} B.S.
                        </option>
                      ))}
                    </select>

                    <select
                      value={quizPosition}
                      onChange={(e) =>
                        setQuizPosition(e.target.value as QuizPosition)
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      {POSITION_OPTIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                  </div>

                  <input
                    required
                    value={quizHost}
                    onChange={(e) => setQuizHost(e.target.value)}
                    placeholder="Host / Organizer *"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2 text-sm text-white"
                  />

                  <div>
                    <label className="block text-xs font-medium text-[#f5dc82]">
                      Players (One per line — line separated) *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={quizPlayersLines}
                      onChange={(e) => setQuizPlayersLines(e.target.value)}
                      placeholder={'Dijan Bhattarai\nAarav Sharma\nSujata Adhikari'}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2 font-sans text-sm text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-300">
                        Total Teams
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={quizTeams}
                        onChange={(e) => setQuizTeams(e.target.value)}
                        placeholder="Teams"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-neutral-300">
                        Overall Quiz Rating (1–10)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        step="0.1"
                        value={quizRating}
                        onChange={(e) => setQuizRating(e.target.value)}
                        placeholder="Rating 1-10"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                      />
                    </div>
                  </div>

                  {parsedQuizPlayersList.length > 0 && (
                    <div className="rounded-xl border border-[#d4af37]/25 bg-[#15120b] p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#f5dc82]">
                          Individual Player Ratings (1–10)
                        </span>
                        <span className="font-mono text-[10px] text-neutral-400">
                          Defaults to {quizRating || '9'}/10
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {parsedQuizPlayersList.map((player) => (
                          <div
                            key={player}
                            className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5"
                          >
                            <span className="truncate text-xs font-medium text-neutral-100">
                              {player}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              step="0.1"
                              aria-label={`Rating for ${player}`}
                              value={quizPlayerRatings[player] ?? ''}
                              placeholder={quizRating || '9'}
                              onChange={(e) =>
                                setQuizPlayerRatings((prev) => ({
                                  ...prev,
                                  [player]: e.target.value,
                                }))
                              }
                              className="w-16 shrink-0 rounded-md border border-[#d4af37]/35 bg-[#16140f] px-2 py-1 text-right font-mono text-xs font-bold text-[#f8e6a0] focus:border-[#d4af37] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 border-t border-[#d4af37]/20 pt-3">
                        <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#f8e6a0]">
                          <Crown className="h-3.5 w-3.5 text-[#fde047]" />
                          <span>Quiz MVP Override (Default: Auto Highest Rated)</span>
                        </label>
                        <select
                          value={quizMvpPlayer}
                          onChange={(e) => setQuizMvpPlayer(e.target.value)}
                          className="w-full rounded-xl border border-[#d4af37]/35 bg-[#100f0c] px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                        >
                          <option value="">Auto (Highest Rated Player)</option>
                          {parsedQuizPlayersList.map((player) => (
                            <option key={player} value={player}>
                              {player}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={quizNote}
                    onChange={(e) => setQuizNote(e.target.value)}
                    placeholder="Extra note..."
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2 text-sm text-white"
                  />

                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={quizPhotoUrl}
                        onChange={(e) => setQuizPhotoUrl(e.target.value)}
                        placeholder="Attach photo URL..."
                        className="flex-1 rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (quizPhotoUrl.trim()) {
                            setQuizPhotos((p) => [...p, quizPhotoUrl.trim()]);
                            setQuizPhotoUrl('');
                          }
                        }}
                        className="rounded-xl border border-[#d4af37]/40 px-3 py-2 text-xs text-[#f5dc82] cursor-pointer"
                      >
                        Add URL
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#1a160c] px-3 py-2 text-xs text-[#f5dc82]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            try {
                              const url = await uploadDqrMedia(f, 'quizzes');
                              setQuizPhotos((p) => [...p, url]);
                              showToast('Quiz photo attached.');
                            } catch {
                              showToast('Failed to process quiz image.');
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {quizPhotos.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {quizPhotos.map((src, idx) => (
                          <div
                            key={`${src}-${idx}`}
                            className="relative h-12 w-16 overflow-hidden rounded-lg border border-white/15"
                          >
                            <img
                              src={src}
                              alt="Quiz attachment"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setQuizPhotos((p) =>
                                  p.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute right-0.5 top-0.5 rounded bg-black/75 px-1 text-[10px] text-red-300 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{editingQuizId ? 'Update Quiz' : 'Publish Quiz'}</span>
                  </button>
                </form>

                {/* Quiz & Individual Player Removal List */}
                <div className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Manage Quizzes & Players ({quizzes.length})
                  </h2>
                  <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
                    {quizzes.map((q) => {
                      const effectiveMvp = resolveQuizMvp(q);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-white/10 bg-[#16140f] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-[11px] text-[#d4af37]">
                                {q.yearBS} B.S. · {q.position} · {q.host}
                              </p>
                              <h3 className="font-display text-base font-bold text-white">
                                {q.quizName}
                              </h3>
                              {effectiveMvp && (
                                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#fde047]">
                                  <Crown className="h-3 w-3" />
                                  <span>
                                    MVP: {effectiveMvp} ({q.mvpPlayer ? 'Manual' : 'Auto'})
                                  </span>
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {q.players.length > 0 && (
                                <select
                                  aria-label={`MVP for ${q.quizName}`}
                                  value={q.mvpPlayer || ''}
                                  onChange={(e) => {
                                    onSaveQuiz({
                                      ...q,
                                      mvpPlayer: e.target.value || null,
                                    });
                                    showToast(
                                      e.target.value
                                        ? `Set ${e.target.value} as MVP of ${q.quizName}.`
                                        : `Reset ${q.quizName} MVP to Auto (Highest Rated).`
                                    );
                                  }}
                                  className="rounded-lg border border-[#d4af37]/30 bg-[#100f0c] px-2 py-1 text-[11px] text-[#fde68a]"
                                >
                                  <option value="">MVP: Auto</option>
                                  {q.players.map((p) => (
                                    <option key={p} value={p}>
                                      MVP: {p}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => startEditQuiz(q)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#d4af37]/30 px-2.5 py-1 text-xs text-[#f5dc82] cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteQuiz(q.id);
                                  showToast('Quiz deleted.');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1 text-xs text-red-300 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Delete Quiz</span>
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {q.players.map((pl) => {
                              const pRate =
                                q.playerRatings?.[pl] ??
                                (q.playerRatings
                                  ? Object.entries(q.playerRatings).find(
                                      ([k]) =>
                                        k.trim().toLowerCase() === pl.trim().toLowerCase()
                                    )?.[1]
                                  : undefined) ??
                                q.rating;
                              const isMvp =
                                effectiveMvp &&
                                pl.trim().toLowerCase() === effectiveMvp.toLowerCase();
                              return (
                                <span
                                  key={pl}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                                    isMvp
                                      ? 'border-[#fde047]/60 bg-[#d4af37]/15 text-[#fde68a]'
                                      : 'border-white/15 bg-black/40 text-neutral-200'
                                  }`}
                                >
                                  {isMvp && <Crown className="h-3 w-3 text-[#fde047]" />}
                                  <span>{pl}</span>
                                  <span className="rounded bg-[#d4af37]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f5dc82]">
                                    {pRate}/10
                                  </span>
                                  <button
                                    type="button"
                                    title={`Remove ${pl}`}
                                    onClick={() => {
                                      onRemovePlayerFromQuiz(q.id, pl);
                                      showToast(`Removed ${pl} from ${q.quizName}`);
                                    }}
                                    className="text-red-300 hover:text-red-100 cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {hofAdminSub === 'years' && (
              <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Bikram Sambat Year Buttons
                </h2>
                <p className="mt-1 text-xs text-neutral-400">
                  Adding a year immediately generates a new year button in
                  External Wins.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!/^\d{4}$/.test(newYear)) {
                      showToast('Enter a 4-digit B.S. year.');
                      return;
                    }
                    if (!bsYears.includes(newYear)) {
                      onAddBsYear(newYear);
                      setNewYear('');
                      showToast(`Added ${newYear} B.S. button.`);
                    }
                  }}
                  className="mt-4 flex gap-2"
                >
                  <input
                    maxLength={4}
                    value={newYear}
                    onChange={(e) =>
                      setNewYear(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="2083"
                    className="w-32 rounded-xl border border-[#d4af37]/35 bg-[#17150f] px-3 py-2 font-mono text-sm text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Add Year Button</span>
                  </button>
                </form>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {bsYears.map((yr) => (
                    <div
                      key={yr}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/30 bg-[#17140d] px-3.5 py-2 font-mono text-sm text-[#f8e6a0]"
                    >
                      <span>{yr} B.S.</span>
                      <button
                        type="button"
                        onClick={() => onDeleteBsYear(yr)}
                        className="text-red-300 hover:text-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hofAdminSub === 'gallery' && (
              <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Gallery Manager
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!galQuizName || !galImageUrl) return;
                    onAddGalleryPhoto({
                      id: `gal-${Date.now()}`,
                      quizName: galQuizName,
                      yearBS: galYear,
                      host: galHost || 'District Organizer',
                      caption: galCaption || galQuizName,
                      imageUrl: galImageUrl,
                    });
                    setGalQuizName('');
                    setGalCaption('');
                    setGalImageUrl('');
                    showToast('Gallery photo added.');
                  }}
                  className="mt-4 space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      required
                      value={galQuizName}
                      onChange={(e) => setGalQuizName(e.target.value)}
                      placeholder="Quiz Name *"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2.5 text-xs text-white outline-none focus:border-[#d4af37]"
                    />
                    <select
                      value={galYear}
                      onChange={(e) => setGalYear(e.target.value)}
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-[#d4af37]"
                    >
                      {bsYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr} B.S.
                        </option>
                      ))}
                    </select>
                    <input
                      value={galHost}
                      onChange={(e) => setGalHost(e.target.value)}
                      placeholder="Host"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2.5 text-xs text-white outline-none focus:border-[#d4af37]"
                    />
                    <input
                      value={galCaption}
                      onChange={(e) => setGalCaption(e.target.value)}
                      placeholder="Caption"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2.5 text-xs text-white outline-none focus:border-[#d4af37]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#16140f]/80 p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {galImageUrl && (
                        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#d4af37]/35 bg-black/75 p-1 flex items-center justify-center">
                          <img
                            src={galImageUrl}
                            alt="Gallery preview"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10">
                        <ImagePlus className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>
                          {galImageUrl ? 'Replace Photo' : 'Upload Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            try {
                              const url = await uploadDqrMedia(f, 'gallery');
                              setGalImageUrl(url);
                              showToast('Gallery photo ready to add.');
                            } catch {
                              showToast('Failed to process gallery image.');
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      {galImageUrl && (
                        <button
                          type="button"
                          onClick={() => setGalImageUrl('')}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={!galQuizName.trim() || !galImageUrl}
                      className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#f0c94f] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      Add Photo to Gallery
                    </button>
                  </div>
                </form>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {gallery.map((g) => (
                    <div
                      key={g.id}
                      className="relative overflow-hidden rounded-xl border border-white/10 bg-[#16140f]"
                    >
                      <img
                        src={g.imageUrl}
                        alt={g.caption}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="p-2.5 text-xs">
                        <p className="font-mono text-[10px] text-[#d4af37]">
                          {g.yearBS} B.S. · {g.quizName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteGalleryPhoto(g.id)}
                        className="absolute right-2 top-2 rounded bg-black/75 p-1.5 text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= 3. ASCENSION PATH ADMIN (INNER TABS) ================= */}
        {adminTab === 'ascension' && (
          <div className="mt-7 space-y-6">
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/15 bg-[#12100c] p-1">
              {(
                [
                  { id: 'user-stats', label: 'User Stats & Report Card' },
                  { id: 'ranks', label: 'Ranks' },
                  { id: 'levels', label: 'Level Ranges' },
                  { id: 'streaks', label: 'Streak Bands' },
                  { id: 'titles', label: 'Title Studio & Gift' },
                  { id: 'auctions', label: 'Auctions & Past Winners' },
                  { id: 'certificates', label: 'Certificates & Seals' },
                  { id: 'achievements', label: 'Achievements Studio' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setAscAdminSub(sub.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    ascAdminSub === sub.id
                      ? 'bg-[#9333ea] text-white'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* User Stats, Streak, Tagline, Announcement, Achievements & Report Card */}
            {ascAdminSub === 'user-stats' && targetUser && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                      Edit User Variables
                    </h2>
                    <select
                      value={targetUser.id}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      className="rounded-xl border border-[#d4af37]/40 bg-[#17150f] px-3 py-1.5 text-xs text-white"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName} (@{u.username})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] text-neutral-400">XP</label>
                      <input
                        type="number"
                        value={userStatsDraft.xp}
                        onChange={(e) =>
                          setUserStatsDraft((d) => ({
                            ...d,
                            xp: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-400">
                        Level
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={userStatsDraft.level}
                        onChange={(e) =>
                          setUserStatsDraft((d) => ({
                            ...d,
                            level: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-neutral-400">
                        Streak (Days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={userStatsDraft.streak}
                        onChange={(e) =>
                          setUserStatsDraft((d) => ({
                            ...d,
                            streak: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-neutral-400">Rank</label>
                    <select
                      value={userStatsDraft.rankId}
                      onChange={(e) =>
                        setUserStatsDraft((d) => ({
                          ...d,
                          rankId: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                    >
                      {ranks.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.emblem} {r.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-neutral-400">
                      Custom Tagline
                    </label>
                    <input
                      value={userStatsDraft.tagline}
                      onChange={(e) =>
                        setUserStatsDraft((d) => ({
                          ...d,
                          tagline: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-neutral-400">
                      Announcement (triggers unchecked alert)
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        value={userStatsDraft.announcement}
                        onChange={(e) =>
                          setUserStatsDraft((d) => ({
                            ...d,
                            announcement: e.target.value,
                          }))
                        }
                        className="flex-1 rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const announcementChanged =
                        userStatsDraft.announcement !== targetUser.announcement;
                      onUpdateUserAny(targetUser.id, {
                        xp: Math.max(0, Number(userStatsDraft.xp) || 0),
                        level: Math.max(1, Number(userStatsDraft.level) || 1),
                        streak: Math.max(0, Number(userStatsDraft.streak) || 0),
                        rankId: userStatsDraft.rankId || targetUser.rankId,
                        tagline: userStatsDraft.tagline,
                        announcement: userStatsDraft.announcement,
                        announcementChecked: announcementChanged
                          ? false
                          : targetUser.announcementChecked,
                      });
                      showToast(`Saved stats for ${targetUser.fullName}.`);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#f0cb65] cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save User Stats &amp; Announcement</span>
                  </button>

                  <div>
                    <label className="text-[11px] text-neutral-400">
                      Grant / Revoke Achievements
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {achievements.map((ach) => {
                        const has = targetUser.achievementIds.includes(ach.id);
                        return (
                          <button
                            key={ach.id}
                            type="button"
                            onClick={() => {
                              const nextIds = has
                                ? targetUser.achievementIds.filter(
                                    (id) => id !== ach.id
                                  )
                                : [...targetUser.achievementIds, ach.id];
                              onUpdateUserAny(targetUser.id, {
                                achievementIds: nextIds,
                              });
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-xs cursor-pointer ${
                              has
                                ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#fde68a]'
                                : 'border-white/15 text-neutral-400'
                            }`}
                          >
                            {ach.icon} {ach.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Report Card Photo & Fields */}
                <div className="space-y-3.5 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Report Card Manager ({targetUser.fullName})
                  </h2>

                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#1a160c] px-4 py-2 text-xs font-semibold text-[#f5dc82]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Report Card Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (!f) return;
                          try {
                            const url = await uploadDqrMedia(f, 'report-cards');
                            onUpdateUserAny(targetUser.id, {
                              reportCard: {
                                ...targetUser.reportCard,
                                imageUrl: url,
                              },
                            });
                            showToast('Report card photo updated.');
                          } catch {
                            showToast('Failed to upload report card image.');
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <input
                    value={userStatsDraft.grade}
                    onChange={(e) =>
                      setUserStatsDraft((d) => ({
                        ...d,
                        grade: e.target.value,
                      }))
                    }
                    placeholder="Grade"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <input
                    value={userStatsDraft.presentation}
                    onChange={(e) =>
                      setUserStatsDraft((d) => ({
                        ...d,
                        presentation: e.target.value,
                      }))
                    }
                    placeholder="Presentation"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <input
                    value={userStatsDraft.totalQuestionsStudied}
                    onChange={(e) =>
                      setUserStatsDraft((d) => ({
                        ...d,
                        totalQuestionsStudied: e.target.value,
                      }))
                    }
                    placeholder="Total Questions Studied"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <textarea
                    rows={3}
                    value={userStatsDraft.remarks}
                    onChange={(e) =>
                      setUserStatsDraft((d) => ({
                        ...d,
                        remarks: e.target.value,
                      }))
                    }
                    placeholder="Remarks"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateUserAny(targetUser.id, {
                        reportCard: {
                          ...targetUser.reportCard,
                          grade: userStatsDraft.grade,
                          presentation: userStatsDraft.presentation,
                          totalQuestionsStudied:
                            userStatsDraft.totalQuestionsStudied,
                          remarks: userStatsDraft.remarks,
                          updatedAt: new Date().toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          }),
                        },
                      });
                      showToast(`Report card saved for ${targetUser.fullName}.`);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#f0cb65] cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Report Card</span>
                  </button>
                </div>
              </div>
            )}

            {/* Ranks */}
            {ascAdminSub === 'ranks' && (
              <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Ranks Hierarchy (Supreme → Grade 4)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!rkName.trim()) return;
                    onSaveRanks([
                      ...ranks,
                      {
                        id: `rk-${Date.now()}`,
                        name: rkName.trim(),
                        order: ranks.length + 1,
                        color: rkColor,
                        bgTint: '#1F1035',
                        emblem: rkEmblem || '✦',
                      },
                    ]);
                    setRkName('');
                    showToast('Rank added.');
                  }}
                  className="mt-4 flex flex-wrap gap-2"
                >
                  <input
                    value={rkName}
                    onChange={(e) => setRkName(e.target.value)}
                    placeholder="New Rank Name"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={rkEmblem}
                    onChange={(e) => setRkEmblem(e.target.value)}
                    placeholder="Emblem"
                    className="w-20 rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="color"
                    value={rkColor}
                    onChange={(e) => setRkColor(e.target.value)}
                    className="h-9 w-12 rounded cursor-pointer"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    Add Rank
                  </button>
                </form>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {ranks.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#16140f] px-4 py-2.5"
                    >
                      <span
                        style={{ color: r.color }}
                        className="font-display text-sm font-bold"
                      >
                        {r.emblem} {r.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveRanks(ranks.filter((x) => x.id !== r.id))
                        }
                        className="text-red-300 hover:text-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Level Ranges */}
            {ascAdminSub === 'levels' && (
              <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Level Ranges & XP Growth (% Multiplier)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSaveLevelRanges([
                      ...levelRanges,
                      {
                        id: `lr-${Date.now()}`,
                        startLevel: Number(lrStart) || 1,
                        endLevel: Number(lrEnd) || 5,
                        tag: lrTag || 'Tier',
                        color: lrColor,
                        bgColor: lrBg,
                        baseXp: Number(lrBase) || 500,
                        growthPercent: Number(lrGrowth) || 10,
                      },
                    ]);
                    showToast('Level range added.');
                  }}
                  className="mt-4 grid gap-2.5 sm:grid-cols-4 lg:grid-cols-8"
                >
                  <input
                    type="number"
                    value={lrStart}
                    onChange={(e) => setLrStart(e.target.value)}
                    placeholder="Start Lv"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={lrEnd}
                    onChange={(e) => setLrEnd(e.target.value)}
                    placeholder="End Lv"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={lrTag}
                    onChange={(e) => setLrTag(e.target.value)}
                    placeholder="Tag (e.g. Recruit)"
                    className="col-span-2 rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={lrBase}
                    onChange={(e) => setLrBase(e.target.value)}
                    placeholder="Base XP"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={lrGrowth}
                    onChange={(e) => setLrGrowth(e.target.value)}
                    placeholder="Growth %"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={lrColor}
                      onChange={(e) => setLrColor(e.target.value)}
                      className="h-9 w-9 cursor-pointer"
                    />
                    <input
                      type="color"
                      value={lrBg}
                      onChange={(e) => setLrBg(e.target.value)}
                      className="h-9 w-9 cursor-pointer"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#d4af37] px-3 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    Add Range
                  </button>
                </form>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {levelRanges.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        borderColor: `${r.color}55`,
                        backgroundColor: `${r.bgColor}80`,
                      }}
                      className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p style={{ color: r.color }} className="font-bold">
                          {r.tag}
                        </p>
                        <p className="font-mono text-white/75">
                          Lv {r.startLevel}–{r.endLevel} · {r.baseXp} XP (+
                          {r.growthPercent}%)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveLevelRanges(
                            levelRanges.filter((x) => x.id !== r.id)
                          )
                        }
                        className="text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Streak Bands */}
            {ascAdminSub === 'streaks' && (
              <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    10-Day Streak Milestone Bands
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      streakBandsDirtyRef.current = false;
                      onSaveStreakBands(streakBandsDraft);
                      showToast('Streak milestone bands saved.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] hover:bg-[#f0cb65] cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Streak Bands</span>
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {streakBandsDraft.map((b, idx) => (
                    <div
                      key={b.id}
                      className="grid items-center gap-3 rounded-xl border border-white/10 bg-[#16140f] p-3 sm:grid-cols-12"
                    >
                      <span className="font-mono text-xs text-[#d4af37] sm:col-span-2">
                        {b.minDays}–{b.maxDays >= 9999 ? '100+' : b.maxDays}d
                      </span>
                      <input
                        value={b.label}
                        onChange={(e) => {
                          streakBandsDirtyRef.current = true;
                          const next = [...streakBandsDraft];
                          next[idx] = { ...b, label: e.target.value };
                          setStreakBandsDraft(next);
                        }}
                        className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs text-white sm:col-span-3"
                      />
                      <input
                        value={b.message}
                        onChange={(e) => {
                          streakBandsDirtyRef.current = true;
                          const next = [...streakBandsDraft];
                          next[idx] = { ...b, message: e.target.value };
                          setStreakBandsDraft(next);
                        }}
                        className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs text-white sm:col-span-7"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Title Studio (50 Presets + Color Wheel + Live Preview + Gift/Deassign) */}
            {ascAdminSub === 'titles' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!tName.trim()) return;
                    onAddTitle({
                      ...previewTitle,
                      id: `ttl-${Date.now()}`,
                    });
                    showToast(`Created title "${tName}".`);
                  }}
                  className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7"
                >
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Title Studio & Live Preview
                  </h2>

                  {/* Live Preview Box */}
                  <div className="flex items-center justify-between rounded-xl border border-[#8b5cf6]/40 bg-[#0b0714] p-4">
                    <span className="font-mono text-xs text-neutral-400">
                      Live Chip Preview:
                    </span>
                    <TitleBadge title={previewTitle} size="lg" />
                  </div>

                  {/* Quick 50-Preset Loader */}
                  <div>
                    <label className="text-[11px] text-neutral-400">
                      Load from 50 Preset Titles
                    </label>
                    <select
                      onChange={(e) => {
                        const preset = FIFTY_TITLE_PRESETS.find(
                          (p) => p.id === e.target.value
                        );
                        if (preset) {
                          setTName(preset.name);
                          setTBg(preset.bgColor);
                          setTText(preset.textColor);
                          setTBorder(preset.borderColor);
                          setTAnim(preset.animation);
                          setTShop(preset.isShopItem);
                          setTPrice(String(preset.priceXp));
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option value="">-- Select from 50 Presets --</option>
                      {FIFTY_TITLE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.animation})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      value={tName}
                      onChange={(e) => setTName(e.target.value)}
                      placeholder="Title Name"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                    />
                    <select
                      value={tAnim}
                      onChange={(e) =>
                        setTAnim(e.target.value as TitleAnimationType)
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option value="shimmer">Animation: Shimmer</option>
                      <option value="pulse-glow">Animation: Pulse Glow</option>
                      <option value="float">Animation: Float</option>
                      <option value="neon-aura">Animation: Neon Aura</option>
                      <option value="gradient-sweep">
                        Animation: Gradient Sweep
                      </option>
                      <option value="none">Animation: None</option>
                    </select>
                  </div>

                  {/* Color Wheel Pickers */}
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-xs">
                      <span>BG:</span>
                      <input
                        type="color"
                        value={tBg}
                        onChange={(e) => setTBg(e.target.value)}
                        className="h-8 w-10 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <span>Text:</span>
                      <input
                        type="color"
                        value={tText}
                        onChange={(e) => setTText(e.target.value)}
                        className="h-8 w-10 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <span>Border:</span>
                      <input
                        type="color"
                        value={tBorder}
                        onChange={(e) => setTBorder(e.target.value)}
                        className="h-8 w-10 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Quick Swatches */}
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_WHEEL_PRESETS.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() => {
                          setTBg(sw.bg);
                          setTText(sw.text);
                          setTBorder(sw.border);
                        }}
                        style={{
                          backgroundColor: sw.bg,
                          color: sw.text,
                          borderColor: sw.border,
                        }}
                        className="rounded border px-2 py-1 text-[10px] cursor-pointer"
                      >
                        {sw.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={tShop}
                        onChange={(e) => setTShop(e.target.checked)}
                      />
                      <span>List in Shop?</span>
                    </label>
                    {tShop && (
                      <input
                        type="number"
                        value={tPrice}
                        onChange={(e) => setTPrice(e.target.value)}
                        placeholder="XP Price"
                        className="w-28 rounded-xl border border-white/15 bg-[#16140f] px-3 py-1.5 font-mono text-xs text-white"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    Create Title
                  </button>
                </form>

                {/* Assign / Gift / De-assign Titles to Users */}
                <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Gift or De-assign Title
                  </h2>
                  <select
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} (@{u.username})
                      </option>
                    ))}
                  </select>

                  <select
                    value={giftTitleId}
                    onChange={(e) => setGiftTitleId(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  >
                    {titles.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.isShopItem ? '(Shop)' : '(Exclusive)'}
                      </option>
                    ))}
                  </select>

                  {targetUser && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!targetUser.ownedTitleIds.includes(giftTitleId)) {
                            onUpdateUserAny(targetUser.id, {
                              ownedTitleIds: [
                                ...targetUser.ownedTitleIds,
                                giftTitleId,
                              ],
                            });
                            showToast(`Gifted title to ${targetUser.fullName}.`);
                          }
                        }}
                        className="flex-1 rounded-xl bg-[#9333ea] py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Assign / Gift Title
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateUserAny(targetUser.id, {
                            ownedTitleIds: targetUser.ownedTitleIds.filter(
                              (id) => id !== giftTitleId
                            ),
                            equippedTitleId:
                              targetUser.equippedTitleId === giftTitleId
                                ? null
                                : targetUser.equippedTitleId,
                          });
                          showToast(
                            `Removed title from ${targetUser.fullName}.`
                          );
                        }}
                        className="rounded-xl border border-red-400/40 px-3 py-2 text-xs text-red-300 cursor-pointer"
                      >
                        De-assign
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Auctions & Past Winners */}
            {ascAdminSub === 'auctions' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Launch Title Auction
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onCreateAuction({
                        id: `auc-${Date.now()}`,
                        title: {
                          id: `ttl-auc-${Date.now()}`,
                          name: aucTitleName || 'Auction Prestige Title',
                          bgColor: '#2E1065',
                          textColor: '#FDE047',
                          borderColor: '#D4AF37',
                          animation: 'gradient-sweep',
                          isShopItem: false,
                          priceXp: 0,
                          description: 'Auction-exclusive Ascension title.',
                        },
                        startingBid: Number(aucStartBid) || 500,
                        currentBid: Number(aucStartBid) || 500,
                        highestBidderId: null,
                        highestBidderName: null,
                        endsAt:
                          Date.now() +
                          Math.max(1, Number(aucHours) || 1) * 3600 * 1000,
                        settled: false,
                        bids: [],
                      });
                      showToast('Auction launched!');
                    }}
                    className="space-y-3"
                  >
                    <input
                      value={aucTitleName}
                      onChange={(e) => setAucTitleName(e.target.value)}
                      placeholder="Auction Title Name"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        value={aucStartBid}
                        onChange={(e) => setAucStartBid(e.target.value)}
                        placeholder="Starting Bid XP"
                        className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                      />
                      <input
                        type="number"
                        value={aucHours}
                        onChange={(e) => setAucHours(e.target.value)}
                        placeholder="Duration (Hours)"
                        className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                    >
                      <Gavel className="h-4 w-4" />
                      <span>Start Live Auction</span>
                    </button>
                  </form>

                  <div className="space-y-2 border-t border-white/10 pt-4">
                    {auctions.map((a) => {
                      const remMs = Math.max(0, a.endsAt - adminNow);
                      const totSec = Math.floor(remMs / 1000);
                      const hh = String(Math.floor(totSec / 3600)).padStart(2, '0');
                      const mm = String(Math.floor((totSec % 3600) / 60)).padStart(2, '0');
                      const ss = String(totSec % 60).padStart(2, '0');
                      const isUrgent = !a.settled && remMs > 0 && remMs <= 60_000;
                      return (
                        <div
                          key={a.id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-[#16140f] p-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-white">
                              {a.title.name}
                            </p>
                            <p className="text-neutral-400">
                              {a.currentBid} XP · {a.highestBidderName || 'No bids'} ·{' '}
                              {(a.bids || []).length} bid
                              {(a.bids || []).length === 1 ? '' : 's'}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                a.settled
                                  ? 'border-white/15 bg-white/5 text-neutral-400'
                                  : remMs <= 0
                                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                                    : isUrgent
                                      ? 'animate-pulse border-[#E63946] bg-[#E63946]/20 text-[#FCA5A5]'
                                      : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                              }`}
                            >
                              {a.settled
                                ? 'SETTLED'
                                : remMs <= 0
                                  ? 'EXPIRED'
                                  : `${hh}:${mm}:${ss}`}
                            </span>
                            {!a.settled && a.highestBidderId && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSettleAuction(a.id);
                                  showToast('Auction settled.');
                                }}
                                className="rounded-lg bg-[#9333ea] px-3 py-1 text-xs font-bold text-white cursor-pointer"
                              >
                                Settle Now
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Past Winners Manager */}
                <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Past Winners Entry
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!pwWon || !pwPrize) return;
                      onAddPastWinner({
                        id: `pw-${Date.now()}`,
                        userId: pwUserId,
                        wonText: pwWon,
                        prizeGot: pwPrize,
                        reason: pwReason,
                      });
                      setPwWon('');
                      setPwPrize('');
                      setPwReason('');
                      showToast('Past winner recorded.');
                    }}
                    className="space-y-3"
                  >
                    <select
                      value={pwUserId}
                      onChange={(e) => setPwUserId(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName}
                        </option>
                      ))}
                    </select>
                    <input
                      value={pwWon}
                      onChange={(e) => setPwWon(e.target.value)}
                      placeholder="Won (e.g. Season II Championship)"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <input
                      value={pwPrize}
                      onChange={(e) => setPwPrize(e.target.value)}
                      placeholder="Prize Got (e.g. Title + 800 XP)"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <input
                      value={pwReason}
                      onChange={(e) => setPwReason(e.target.value)}
                      placeholder="Reason"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                    >
                      Add Winner
                    </button>
                  </form>

                  <div className="space-y-2">
                    {pastWinners.map((pw) => (
                      <div
                        key={pw.id}
                        className="flex items-center justify-between rounded-xl bg-[#16140f] px-3 py-2 text-xs"
                      >
                        <span>
                          {users.find((u) => u.id === pw.userId)?.fullName} —{' '}
                          {pw.wonText}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeletePastWinner(pw.id)}
                          className="text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Certificates Studio & User Assignment */}
            {ascAdminSub === 'certificates' && (
              <AdminCertificateStudio
                users={users}
                certificates={certificates}
                onSaveCertificates={onSaveCertificates}
                onToast={showToast}
              />
            )}

            {/* Achievements Studio & Bulk Assignment */}
            {ascAdminSub === 'achievements' && (() => {
              const selectedAssignAch =
                achievements.find((a) => a.id === assignAchId) || achievements[0] || null;
              const resetAchForm = () => {
                setAchEditId(null);
                setAchTitle('');
                setAchDesc('');
                setAchIcon('🏆');
                setAchColor('#FDE68A');
                setAchRarity('rare');
                setAchAutoEnabled(false);
                setAchAutoMetric('xp');
                setAchAutoThreshold('1000');
              };

              return (
                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Left: Create / Edit Achievement + Existing Bank */}
                  <div className="space-y-5 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#f8e6a0]">
                        <Trophy className="h-5 w-5 text-[#d4af37]" />
                        <span>{achEditId ? 'Edit Achievement' : 'Create Achievement'}</span>
                      </h2>
                      {achEditId && (
                        <button
                          type="button"
                          onClick={resetAchForm}
                          className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-neutral-300 hover:text-white cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!achTitle.trim()) {
                          showToast('Achievement title is required.');
                          return;
                        }
                        const autoRule: AchievementAutoRule | null = achAutoEnabled
                          ? {
                              metric: achAutoMetric,
                              threshold: Math.max(1, Number(achAutoThreshold) || 1),
                            }
                          : null;
                        if (achEditId) {
                          const next = achievements.map((item) =>
                            item.id === achEditId
                              ? {
                                  ...item,
                                  title: achTitle.trim(),
                                  description: achDesc.trim() || 'Awarded by DQR High Command.',
                                  icon: achIcon.trim() || '🏆',
                                  accentColor: achColor,
                                  rarity: achRarity,
                                  autoRule,
                                }
                              : item
                          );
                          onSaveAchievements?.(next);
                          showToast(`Updated achievement "${achTitle.trim()}".`);
                        } else {
                          const newAch: AchievementDef = {
                            id: `ach-${Date.now()}`,
                            title: achTitle.trim(),
                            description: achDesc.trim() || 'Awarded by DQR High Command.',
                            icon: achIcon.trim() || '🏆',
                            accentColor: achColor,
                            rarity: achRarity,
                            autoRule,
                          };
                          onSaveAchievements?.([newAch, ...achievements]);
                          setAssignAchId(newAch.id);
                          showToast(`Created achievement "${newAch.title}".`);
                        }
                        resetAchForm();
                      }}
                      className="space-y-3"
                    >
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-3">
                          <label className="text-[11px] text-neutral-400">Icon / Emoji</label>
                          <input
                            value={achIcon}
                            onChange={(e) => setAchIcon(e.target.value)}
                            maxLength={4}
                            className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-center text-base text-white"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="text-[11px] text-neutral-400">Title</label>
                          <input
                            required
                            value={achTitle}
                            onChange={(e) => setAchTitle(e.target.value)}
                            placeholder="e.g. Grand Buzzer Strategist"
                            className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="text-[11px] text-neutral-400">Accent</label>
                          <input
                            type="color"
                            value={achColor}
                            onChange={(e) => setAchColor(e.target.value)}
                            className="mt-1 h-[38px] w-full cursor-pointer rounded-xl border border-white/15 bg-[#16140f] p-1"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {['🏆', '🔥', '⚡', '👑', '💎', '🎯', '🧠', '🛡️', '🌟'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAchIcon(preset)}
                            className={`rounded-lg border px-2.5 py-1 text-sm cursor-pointer ${
                              achIcon === preset
                                ? 'border-[#d4af37] bg-[#d4af37]/20'
                                : 'border-white/10 bg-[#16140f] hover:border-white/25'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={achDesc}
                        onChange={(e) => setAchDesc(e.target.value)}
                        placeholder="Achievement unlock criteria or lore description..."
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                      />

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="text-[11px] text-neutral-400">Rarity Tier</label>
                          <select
                            value={achRarity}
                            onChange={(e) =>
                              setAchRarity(
                                e.target.value as 'common' | 'rare' | 'epic' | 'legendary'
                              )
                            }
                            className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                          >
                            <option value="common">Common</option>
                            <option value="rare">Rare</option>
                            <option value="epic">Epic</option>
                            <option value="legendary">Legendary</option>
                          </select>
                        </div>

                        <div className="flex items-end">
                          <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-neutral-200">
                            <input
                              type="checkbox"
                              checked={achAutoEnabled}
                              onChange={(e) => setAchAutoEnabled(e.target.checked)}
                              className="accent-[#d4af37]"
                            />
                            <span>Enable Auto-Unlock Rule</span>
                          </label>
                        </div>
                      </div>

                      {achAutoEnabled && (
                        <div className="grid gap-3 rounded-xl border border-[#d4af37]/25 bg-[#16140f] p-3 sm:grid-cols-2">
                          <div>
                            <label className="text-[10px] font-mono uppercase text-neutral-400">
                              Metric
                            </label>
                            <select
                              value={achAutoMetric}
                              onChange={(e) =>
                                setAchAutoMetric(
                                  e.target.value as AchievementAutoRule['metric']
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0e0d0a] px-2.5 py-1.5 text-xs text-white"
                            >
                              <option value="xp">Total XP</option>
                              <option value="level">Level Reached</option>
                              <option value="streak">Daily Streak (Days)</option>
                              <option value="questions">Questions Studied</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-mono uppercase text-neutral-400">
                              Target Threshold
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={achAutoThreshold}
                              onChange={(e) => setAchAutoThreshold(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0e0d0a] px-2.5 py-1.5 font-mono text-xs text-white"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#f0cb65] cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{achEditId ? 'Save Achievement Changes' : 'Create Achievement'}</span>
                      </button>
                    </form>

                    {/* Existing Achievements Catalog */}
                    <div className="border-t border-white/10 pt-4">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                        Achievement Vault ({achievements.length})
                      </p>
                      <div className="mt-2.5 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                        {achievements.map((ach) => (
                          <div
                            key={ach.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#16140f] p-3"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base">{ach.icon}</span>
                                <span
                                  className="font-display text-sm font-bold"
                                  style={{ color: ach.accentColor || '#FDE68A' }}
                                >
                                  {ach.title}
                                </span>
                                {ach.rarity && (
                                  <span className="rounded border border-white/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-neutral-300">
                                    {ach.rarity}
                                  </span>
                                )}
                                {ach.autoRule && (
                                  <span className="rounded border border-emerald-400/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">
                                    Auto: {ach.autoRule.metric} ≥ {ach.autoRule.threshold}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-neutral-400">{ach.description}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setAchEditId(ach.id);
                                  setAchTitle(ach.title);
                                  setAchDesc(ach.description);
                                  setAchIcon(ach.icon);
                                  setAchColor(ach.accentColor || '#FDE68A');
                                  setAchRarity(ach.rarity || 'rare');
                                  setAchAutoEnabled(Boolean(ach.autoRule));
                                  setAchAutoMetric(ach.autoRule?.metric || 'xp');
                                  setAchAutoThreshold(String(ach.autoRule?.threshold || 1000));
                                }}
                                title="Edit achievement"
                                className="rounded-lg border border-white/15 p-1.5 text-neutral-300 hover:border-[#d4af37]/50 hover:text-white cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = achievements.filter((a) => a.id !== ach.id);
                                  onSaveAchievements?.(next);
                                  if (achEditId === ach.id) resetAchForm();
                                  showToast(`Deleted "${ach.title}".`);
                                }}
                                title="Delete achievement"
                                className="rounded-lg border border-red-500/25 p-1.5 text-red-300 hover:bg-red-500/15 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Assign / Revoke Achievements to Members */}
                  <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                        Assign Achievements to Members
                      </h2>
                      {selectedAssignAch && (
                        <span className="rounded-lg border border-[#d4af37]/35 bg-[#181409] px-2.5 py-1 font-mono text-[11px] text-[#fde68a]">
                          {users.filter((u) => u.achievementIds.includes(selectedAssignAch.id)).length}{' '}
                          / {users.length} Unlocked
                        </span>
                      )}
                    </div>

                    {achievements.length === 0 ? (
                      <p className="rounded-xl border border-white/10 bg-[#16140f] p-4 text-xs text-neutral-400">
                        Create an achievement on the left to assign it to members.
                      </p>
                    ) : (
                      <>
                        <div>
                          <label className="text-[11px] text-neutral-400">
                            Select Achievement to Assign / Revoke
                          </label>
                          <select
                            value={selectedAssignAch?.id || ''}
                            onChange={(e) => setAssignAchId(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[#d4af37]/35 bg-[#16140f] px-3 py-2.5 text-sm text-white"
                          >
                            {achievements.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.icon} {a.title} ({a.rarity || 'standard'})
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedAssignAch && (
                          <>
                            <div
                              className="flex items-center justify-between gap-3 rounded-xl border p-3.5"
                              style={{
                                borderColor: `${selectedAssignAch.accentColor || '#d4af37'}55`,
                                backgroundColor: '#16140f',
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{selectedAssignAch.icon}</span>
                                <div>
                                  <p
                                    className="font-display text-sm font-bold"
                                    style={{ color: selectedAssignAch.accentColor || '#fde68a' }}
                                  >
                                    {selectedAssignAch.title}
                                  </p>
                                  <p className="text-xs text-neutral-400">
                                    {selectedAssignAch.description}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  users.forEach((u) => {
                                    if (!u.achievementIds.includes(selectedAssignAch.id)) {
                                      onUpdateUserAny(u.id, {
                                        achievementIds: [...u.achievementIds, selectedAssignAch.id],
                                      });
                                    }
                                  });
                                  showToast(`Granted "${selectedAssignAch.title}" to all members.`);
                                }}
                                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                              >
                                Grant to All
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  users.forEach((u) => {
                                    if (u.achievementIds.includes(selectedAssignAch.id)) {
                                      onUpdateUserAny(u.id, {
                                        achievementIds: u.achievementIds.filter(
                                          (id) => id !== selectedAssignAch.id
                                        ),
                                        equippedAchievementIds: u.equippedAchievementIds.filter(
                                          (id) => id !== selectedAssignAch.id
                                        ),
                                      });
                                    }
                                  });
                                  showToast(`Revoked "${selectedAssignAch.title}" from all members.`);
                                }}
                                className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/20 cursor-pointer"
                              >
                                Revoke from All
                              </button>
                            </div>

                            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                              {users.map((u) => {
                                const unlocked = u.achievementIds.includes(selectedAssignAch.id);
                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() => {
                                      if (unlocked) {
                                        onUpdateUserAny(u.id, {
                                          achievementIds: u.achievementIds.filter(
                                            (id) => id !== selectedAssignAch.id
                                          ),
                                          equippedAchievementIds: u.equippedAchievementIds.filter(
                                            (id) => id !== selectedAssignAch.id
                                          ),
                                        });
                                        showToast(
                                          `Revoked "${selectedAssignAch.title}" from ${u.fullName}.`
                                        );
                                      } else {
                                        onUpdateUserAny(u.id, {
                                          achievementIds: [
                                            ...u.achievementIds,
                                            selectedAssignAch.id,
                                          ],
                                        });
                                        showToast(
                                          `Assigned "${selectedAssignAch.title}" to ${u.fullName}.`
                                        );
                                      }
                                    }}
                                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                                      unlocked
                                        ? 'border-[#d4af37]/60 bg-[#1c170b]'
                                        : 'border-white/10 bg-[#16140f] hover:border-white/25'
                                    }`}
                                  >
                                    <div>
                                      <p className="font-display text-sm font-bold text-white">
                                        {u.fullName}{' '}
                                        <span className="font-mono text-[11px] font-normal text-neutral-400">
                                          @{u.username}
                                        </span>
                                      </p>
                                      <p className="font-mono text-[10px] text-neutral-400">
                                        Lv {u.level} · {u.xp.toLocaleString()} XP ·{' '}
                                        {u.achievementIds.length} badges
                                      </p>
                                    </div>
                                    <span
                                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold ${
                                        unlocked
                                          ? 'bg-[#d4af37] text-[#08080a]'
                                          : 'border border-white/15 text-neutral-300'
                                      }`}
                                    >
                                      {unlocked ? 'Assigned ✓' : '+ Assign'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================= 4. TERRITORIES ADMIN ================= */}
        {adminTab === 'territories' && (
          <div className="mt-7 space-y-6">
            <div className="inline-flex rounded-xl border border-white/15 bg-[#12100c] p-1">
              {(
                [
                  { id: 'manage', label: 'Create / Edit Territories' },
                  { id: 'questions', label: 'Question Bank' },
                  { id: 'cooldowns', label: 'Cooldowns & Ownership' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setTerAdminSub(sub.id)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                    terAdminSub === sub.id
                      ? 'bg-[#d4af37] text-[#08080a]'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {terAdminSub === 'manage' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newTerName.trim()) return;
                    const created: Territory = {
                      id: `ter-${Date.now()}`,
                      code: newTerCode || `TERRITORY #0${territories.length + 1}`,
                      name: newTerName.trim(),
                      description: newTerDesc || 'New competitive arena.',
                      iconType: 'bastion',
                      customIconUrl: null,
                      durationMinutes: Number(newTerDuration) || 10,
                      currentHolderUserId: null,
                      currentHolderName: null,
                      highestScore: 0,
                      wonOn: null,
                      questions: territories[0]?.questions || [],
                      history: [],
                      attemptedUserIds: [],
                    };
                    onSaveTerritories([...territories, created]);
                    setNewTerName('');
                    setNewTerDesc('');
                    showToast('Territory created.');
                  }}
                  className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5"
                >
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Create Territory
                  </h2>
                  <input
                    value={newTerCode}
                    onChange={(e) => setNewTerCode(e.target.value)}
                    placeholder="TERRITORY #04"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                  />
                  <input
                    required
                    value={newTerName}
                    onChange={(e) => setNewTerName(e.target.value)}
                    placeholder="Territory Name (e.g. Moon Bastion)"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <textarea
                    rows={2}
                    value={newTerDesc}
                    onChange={(e) => setNewTerDesc(e.target.value)}
                    placeholder="Description"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newTerDuration}
                    onChange={(e) => setNewTerDuration(e.target.value)}
                    placeholder="Duration (Minutes)"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    Create Territory
                  </button>
                </form>

                <div className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Active Territories ({territories.length})
                  </h2>
                  {territories.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#16140f] p-4"
                    >
                      <div>
                        <p className="font-mono text-[11px] text-[#d4af37]">
                          {t.code} · {t.durationMinutes} min ·{' '}
                          {t.questions.length} Qs
                        </p>
                        <p className="font-display text-base font-bold text-white">
                          {t.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer rounded-lg border border-[#d4af37]/30 px-2.5 py-1 text-xs text-[#f5dc82]">
                          Icon Upload
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              try {
                                const url = await uploadDqrMedia(f, 'territories');
                                onSaveTerritories(
                                  territories.map((x) =>
                                    x.id === t.id
                                      ? { ...x, customIconUrl: url }
                                      : x
                                  )
                                );
                                showToast(`Updated icon for ${t.name}.`);
                              } catch {
                                showToast('Failed to upload territory icon.');
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveTerritories(
                              territories.filter((x) => x.id !== t.id)
                            )
                          }
                          className="rounded-lg border border-red-500/30 px-2.5 py-1 text-xs text-red-300 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {terAdminSub === 'questions' && activeTer && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!qPrompt.trim()) return;
                    const newQ: TerritoryQuestion = {
                      id: `tq-${Date.now()}`,
                      question: qPrompt.trim(),
                      options: [
                        qOpt0 || 'Option A',
                        qOpt1 || 'Option B',
                        qOpt2 || 'Option C',
                        qOpt3 || 'Option D',
                      ],
                      correctIndex: Number(qCorrect) || 0,
                    };
                    onSaveTerritories(
                      territories.map((t) =>
                        t.id === activeTer.id
                          ? { ...t, questions: [...t.questions, newQ] }
                          : t
                      )
                    );
                    setQPrompt('');
                    setQOpt0('');
                    setQOpt1('');
                    setQOpt2('');
                    setQOpt3('');
                    showToast('Question added to territory.');
                  }}
                  className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5"
                >
                  <select
                    value={activeTer.id}
                    onChange={(e) => setSelectedTerId(e.target.value)}
                    className="w-full rounded-xl border border-[#d4af37]/40 bg-[#16140f] px-3 py-2 text-sm text-[#fde68a]"
                  >
                    {territories.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.questions.length} Qs)
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question text..."
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <input
                    value={qOpt0}
                    onChange={(e) => setQOpt0(e.target.value)}
                    placeholder="Option A"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={qOpt1}
                    onChange={(e) => setQOpt1(e.target.value)}
                    placeholder="Option B"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={qOpt2}
                    onChange={(e) => setQOpt2(e.target.value)}
                    placeholder="Option C"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={qOpt3}
                    onChange={(e) => setQOpt3(e.target.value)}
                    placeholder="Option D"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={qCorrect}
                    onChange={(e) => setQCorrect(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  >
                    <option value="0">Correct: Option A</option>
                    <option value="1">Correct: Option B</option>
                    <option value="2">Correct: Option C</option>
                    <option value="3">Correct: Option D</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#08080a] cursor-pointer"
                  >
                    Add Question
                  </button>
                </form>

                <div className="space-y-2.5 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7">
                  <h3 className="font-display text-lg font-bold text-[#f8e6a0]">
                    Questions in {activeTer.name}
                  </h3>
                  <div className="max-h-[420px] space-y-2 overflow-y-auto">
                    {activeTer.questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="flex items-start justify-between gap-2 rounded-xl bg-[#16140f] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {idx + 1}. {q.question}
                          </p>
                          <p className="mt-1 text-emerald-300">
                            Ans: {q.options[q.correctIndex]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveTerritories(
                              territories.map((t) =>
                                t.id === activeTer.id
                                  ? {
                                      ...t,
                                      questions: t.questions.filter(
                                        (x) => x.id !== q.id
                                      ),
                                    }
                                  : t
                              )
                            )
                          }
                          className="text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {terAdminSub === 'cooldowns' && (
              <div className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
                <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Reset Ownership & Per-Territory Student Cooldowns
                </h2>
                {territories.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-white/10 bg-[#16140f] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-display text-base font-bold text-white">
                          {t.name} ({t.code})
                        </p>
                        <p className="text-xs text-neutral-400">
                          Holder: {t.currentHolderName || 'Unclaimed'} · Score:{' '}
                          {t.highestScore}/{t.questions.length}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSaveTerritories(
                            territories.map((x) =>
                              x.id === t.id
                                ? {
                                    ...x,
                                    currentHolderUserId: null,
                                    currentHolderName: null,
                                    highestScore: 0,
                                    wonOn: null,
                                  }
                                : x
                            )
                          );
                          showToast(`Reset ownership for ${t.name}.`);
                        }}
                        className="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs text-red-200 cursor-pointer"
                      >
                        Reset Ownership
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {users.map((u) => {
                        const locked = t.attemptedUserIds.includes(u.id);
                        return (
                          <button
                            key={u.id}
                            type="button"
                            disabled={!locked}
                            onClick={() => {
                              onSaveTerritories(
                                territories.map((x) =>
                                  x.id === t.id
                                    ? {
                                        ...x,
                                        attemptedUserIds:
                                          x.attemptedUserIds.filter(
                                            (id) => id !== u.id
                                          ),
                                      }
                                    : x
                                )
                              );
                              showToast(
                                `Reset ${u.fullName}'s cooldown for ${t.name}.`
                              );
                            }}
                            className={`rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                              locked
                                ? 'border border-[#d4af37]/50 bg-[#d4af37]/15 text-[#fde68a]'
                                : 'border border-white/10 text-neutral-500 cursor-default'
                            }`}
                          >
                            {u.fullName}:{' '}
                            {locked ? 'Reset Cooldown' : 'Attempt Available'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 5. NEWSPAPER ADMIN ================= */}
        {adminTab === 'newspaper' && (
          <div className="mt-7 space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsedPollOptions = newsPollOptionsText
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 5);
                const trimmedPollQuestion = newsPollQuestion.trim();
                const existingPoll = newspaper.poll;
                const samePoll =
                  existingPoll &&
                  existingPoll.question.trim() === trimmedPollQuestion &&
                  existingPoll.options.length === parsedPollOptions.length &&
                  existingPoll.options.every(
                    (o, i) => o === parsedPollOptions[i]
                  );

                const nextPoll =
                  trimmedPollQuestion && parsedPollOptions.length >= 2
                    ? samePoll && existingPoll
                      ? existingPoll
                      : {
                          question: trimmedPollQuestion,
                          options: parsedPollOptions,
                          votes: {},
                          votedBy: {},
                        }
                    : null;

                const changed =
                  newspaper.headline.trim() !== newsForm.headline.trim() ||
                  newspaper.volumeLabel.trim() !== newsForm.volumeLabel.trim() ||
                  newspaper.leadBody.trim() !== newsForm.leadBody.trim();
                if (changed) {
                  const snapshot: ArchivedNewspaperEdition = {
                    ...newspaper,
                    id: `news-arc-${Date.now()}`,
                    archivedAt: Date.now(),
                  };
                  const duplicate = newspaperArchive.some(
                    (a) =>
                      a.volumeLabel === snapshot.volumeLabel &&
                      a.headline === snapshot.headline
                  );
                  if (!duplicate) {
                    onSaveNewspaperArchive([snapshot, ...newspaperArchive]);
                  }
                }
                const nextEdition: NewspaperEdition = {
                  ...newsForm,
                  poll: nextPoll,
                  reactions: changed
                    ? { applaud: 0, hype: 0, insightful: 0 }
                    : newsForm.reactions,
                  reactedBy: changed ? {} : newsForm.reactedBy,
                };
                newsDirtyRef.current = false;
                onSaveNewspaper(nextEdition);
                showToast(
                  changed
                    ? 'Previous edition archived & new edition published.'
                    : 'Newspaper edition updated.'
                );
              }}
              className="grid gap-6 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:grid-cols-12"
            >
              <div className="space-y-3 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    The DQR Chronicle Editor
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const sortedUsers = [...users].sort(
                        (a, b) => b.xp - a.xp || b.level - a.level
                      );
                      const topXpUser = sortedUsers[0];
                      const topStreakUser = [...users].sort(
                        (a, b) => b.streak - a.streak
                      )[0];
                      const recentQuizzes = [...quizzes]
                        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                        .slice(0, 3);
                      const latestQuiz = recentQuizzes[0];
                      const latestMvp = latestQuiz
                        ? resolveQuizMvp(latestQuiz)
                        : null;
                      const terCounts = new Map<string, number>();
                      for (const t of territories) {
                        if (t.currentHolderName) {
                          terCounts.set(
                            t.currentHolderName,
                            (terCounts.get(t.currentHolderName) || 0) + 1
                          );
                        }
                      }
                      const topSovereigns = Array.from(terCounts.entries())
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 3);
                      const settledAuction = auctions.find(
                        (a) => a.settled && a.highestBidderName
                      );
                      const activeAuction = auctions.find((a) => !a.settled);
                      const completedDuels = (duelMatches || []).filter(
                        (m) => m.status === 'completed'
                      );

                      const dateStr = new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      }).toUpperCase();

                      const draftHeadline = latestQuiz
                        ? `${latestQuiz.quizName}: ${latestQuiz.position === '1st' ? 'GOLD PODIUM TRIUMPH' : `${latestQuiz.position.toUpperCase()} STANDING`} & ASCENSION REPORT`
                        : topXpUser
                          ? `${topXpUser.fullName.toUpperCase()} LEADS THE ASCENSION LEDGER AT ${topXpUser.xp.toLocaleString()} XP`
                          : 'DIJAN QUIZ RANKINGS WEEKLY DISPATCH';

                      const draftSubheadline = latestMvp
                        ? `${latestMvp} named Quiz MVP while ${topStreakUser?.fullName || 'squad contenders'} anchor a ${topStreakUser?.streak || 0}-day study streak.`
                        : 'Verified quiz results, territorial sovereignty shifts, and Ascension standings from the DQR Council.';

                      const paragraphs: string[] = [];
                      if (recentQuizzes.length > 0) {
                        const quizLines = recentQuizzes.map((q) => {
                          const mvp = resolveQuizMvp(q);
                          return `${q.quizName} (${q.yearBS} B.S., hosted by ${q.host}) concluded in ${q.position} place with squad rating ${q.rating}/10${mvp ? ` — ${mvp} earned MVP honors` : ''}.`;
                        });
                        paragraphs.push(quizLines.join(' '));
                      }
                      if (topXpUser) {
                        paragraphs.push(
                          `On the Ascension Path, ${topXpUser.fullName} (@${topXpUser.username}) commands Level ${topXpUser.level} with ${topXpUser.xp.toLocaleString()} XP, alongside ${topStreakUser ? `${topStreakUser.fullName}'s unbroken ${topStreakUser.streak}-day study streak` : 'steady cohort momentum'}.`
                        );
                      }
                      if (topSovereigns.length > 0) {
                        paragraphs.push(
                          `Across the Territory Arena, control is led by ${topSovereigns.map(([name, cnt]) => `${name} (${cnt} ${cnt === 1 ? 'territory' : 'territories'})`).join(', ')}.${completedDuels.length > 0 ? ` Meanwhile, ${completedDuels.length} official 1v1 Arena duels have now been settled on the live Elo ledger.` : ''}`
                        );
                      }

                      const sideBullets: string[] = [];
                      if (latestMvp) {
                        sideBullets.push(`• Latest Quiz MVP: ${latestMvp}`);
                      }
                      if (topXpUser) {
                        sideBullets.push(
                          `• XP Leader: ${topXpUser.fullName} (${topXpUser.xp.toLocaleString()} XP)`
                        );
                      }
                      if (topStreakUser) {
                        sideBullets.push(
                          `• Longest Active Streak: ${topStreakUser.fullName} (${topStreakUser.streak} days)`
                        );
                      }
                      if (topSovereigns[0]) {
                        sideBullets.push(
                          `• Territory Leader: ${topSovereigns[0][0]} (${topSovereigns[0][1]} held)`
                        );
                      }
                      if (settledAuction) {
                        sideBullets.push(
                          `• Auction Highlight: ${settledAuction.highestBidderName} claimed "${settledAuction.title.name}" (${settledAuction.currentBid.toLocaleString()} XP)`
                        );
                      } else if (activeAuction) {
                        sideBullets.push(
                          `• Live Auction: "${activeAuction.title.name}" at ${activeAuction.currentBid.toLocaleString()} XP`
                        );
                      }

                      newsDirtyRef.current = true;
                      setNewsForm((prev) => ({
                        ...prev,
                        dateLabel: dateStr,
                        headline: draftHeadline,
                        subheadline: draftSubheadline,
                        leadBody:
                          paragraphs.join('\n\n') || prev.leadBody,
                        sideTitle: 'Inside This Digest',
                        sideBody:
                          sideBullets.join('\n') || prev.sideBody,
                      }));
                      showToast(
                        'Auto-draft generated from latest DQR events — review and click Publish.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-3.5 py-2 text-xs font-bold text-[#fde68a] transition-colors hover:bg-[#d4af37]/25 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Auto-Draft From Site Events</span>
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-neutral-400">
                      Masthead Title
                    </label>
                    <input
                      value={newsForm.masthead}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({ ...p, masthead: e.target.value }));
                      }}
                      placeholder="Masthead"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#f5dc82]">
                      Volume No.
                    </label>
                    <input
                      value={newsForm.volumeLabel}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({
                          ...p,
                          volumeLabel: e.target.value,
                        }));
                      }}
                      placeholder="VOL. I · NO. 15"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#f5dc82]">
                      Edition Date
                    </label>
                    <input
                      value={newsForm.dateLabel}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({
                          ...p,
                          dateLabel: e.target.value,
                        }));
                      }}
                      placeholder="SATURDAY, JUNE 2026"
                      className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                    />
                  </div>
                </div>
                <input
                  value={newsForm.headline}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, headline: e.target.value }));
                  }}
                  placeholder="Headline"
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                />
                <input
                  value={newsForm.subheadline}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, subheadline: e.target.value }));
                  }}
                  placeholder="Subheadline"
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={newsForm.leadAuthor}
                    onChange={(e) => {
                      newsDirtyRef.current = true;
                      setNewsForm((p) => ({ ...p, leadAuthor: e.target.value }));
                    }}
                    placeholder="Byline / Author"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={newsForm.sideTitle}
                    onChange={(e) => {
                      newsDirtyRef.current = true;
                      setNewsForm((p) => ({ ...p, sideTitle: e.target.value }));
                    }}
                    placeholder="Sidebar Heading"
                    className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={5}
                  value={newsForm.leadBody}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, leadBody: e.target.value }));
                  }}
                  placeholder="Main article text..."
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                />
                <textarea
                  rows={4}
                  value={newsForm.sideBody}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, sideBody: e.target.value }));
                  }}
                  placeholder="Inside This Edition bullet points..."
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="space-y-4 lg:col-span-5">
                <h3 className="font-display text-lg font-bold text-[#f8e6a0]">
                  Newspaper Colors & Photo
                </h3>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs">
                    <span>Paper BG:</span>
                    <input
                      type="color"
                      value={newsForm.paperBg}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({ ...p, paperBg: e.target.value }));
                      }}
                      className="h-8 w-10 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <span>Ink Color:</span>
                    <input
                      type="color"
                      value={newsForm.inkColor}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({ ...p, inkColor: e.target.value }));
                      }}
                      className="h-8 w-10 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <span>Accent:</span>
                    <input
                      type="color"
                      value={newsForm.accentColor}
                      onChange={(e) => {
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({
                          ...p,
                          accentColor: e.target.value,
                        }));
                      }}
                      className="h-8 w-10 cursor-pointer"
                    />
                  </label>
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#1a160c] py-2.5 text-xs font-semibold text-[#f5dc82]">
                  <Upload className="h-4 w-4" />
                  <span>Upload Featured Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      try {
                        const url = await uploadDqrMedia(f, 'newspaper');
                        newsDirtyRef.current = true;
                        setNewsForm((p) => ({
                          ...p,
                          featuredImageUrl: url,
                        }));
                        showToast('Newspaper photo uploaded.');
                      } catch {
                        showToast('Failed to process newspaper image.');
                      }
                    }}
                    className="hidden"
                  />
                </label>

                <input
                  value={newsForm.quoteText}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, quoteText: e.target.value }));
                  }}
                  placeholder="Quote Text"
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                />
                <input
                  value={newsForm.quoteAuthor}
                  onChange={(e) => {
                    newsDirtyRef.current = true;
                    setNewsForm((p) => ({ ...p, quoteAuthor: e.target.value }));
                  }}
                  placeholder="Quote Attribution"
                  className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                />

                <div className="space-y-2 rounded-xl border border-white/10 bg-[#16140f]/80 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#f5dc82] uppercase">
                      Optional Reader Poll
                    </span>
                    {(newsPollQuestion || newsPollOptionsText) && (
                      <button
                        type="button"
                        onClick={() => {
                          newsDirtyRef.current = true;
                          setNewsPollQuestion('');
                          setNewsPollOptionsText('');
                        }}
                        className="text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        Clear Poll
                      </button>
                    )}
                  </div>
                  <input
                    value={newsPollQuestion}
                    onChange={(e) => {
                      newsDirtyRef.current = true;
                      setNewsPollQuestion(e.target.value);
                    }}
                    placeholder="Poll question (e.g. Next weekend duel topic?)"
                    className="w-full rounded-xl border border-white/15 bg-[#100f0c] px-3 py-2 text-xs text-white"
                  />
                  <textarea
                    rows={3}
                    value={newsPollOptionsText}
                    onChange={(e) => {
                      newsDirtyRef.current = true;
                      setNewsPollOptionsText(e.target.value);
                    }}
                    placeholder={'Options (one per line, min 2)\nHistory\nScience\nLiterature'}
                    className="w-full rounded-xl border border-white/15 bg-[#100f0c] px-3 py-2 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#d4af37] py-3 text-xs font-bold text-[#08080a] cursor-pointer"
                >
                  Publish Newspaper Edition
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const snapshot: ArchivedNewspaperEdition = {
                      ...newspaper,
                      id: `news-arc-${Date.now()}`,
                      archivedAt: Date.now(),
                    };
                    onSaveNewspaperArchive([snapshot, ...newspaperArchive]);
                    showToast('Current live edition saved to Archive.');
                  }}
                  className="w-full rounded-xl border border-[#d4af37]/40 bg-[#1a160c] py-2.5 text-xs font-semibold text-[#f5dc82] hover:bg-[#d4af37]/15 cursor-pointer"
                >
                  Save Current Snapshot to Archive
                </button>
              </div>
            </form>

            {/* Past Editions Archive List */}
            <div className="rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#f8e6a0]">
                    Past Editions Archive ({newspaperArchive.length})
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Publishing a new headline or volume automatically archives
                    the prior live issue.
                  </p>
                </div>
              </div>

              {newspaperArchive.length === 0 ? (
                <p className="mt-4 text-xs text-neutral-400">
                  No archived newspaper editions yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {newspaperArchive.map((arc) => (
                    <div
                      key={arc.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#16140f] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-mono text-[11px] text-[#f5dc82]">
                          {arc.volumeLabel} · {arc.dateLabel}
                        </p>
                        <p className="mt-1 font-display text-base font-bold text-white">
                          {arc.headline}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const { id: _id, archivedAt: _at, ...editionFields } =
                              arc;
                            newsDirtyRef.current = true;
                            setNewsForm(editionFields);
                            showToast('Archived issue loaded into Editor.');
                          }}
                          className="rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-1.5 text-xs font-semibold text-[#f5dc82] hover:bg-[#d4af37]/25 cursor-pointer"
                        >
                          Load into Editor
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveNewspaperArchive(
                              newspaperArchive.filter((x) => x.id !== arc.id)
                            );
                            showToast('Archived issue deleted.');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= 5B. YEAR-END LETTER ================= */}
        {adminTab === 'year-end' && (
          <AdminYearEndEditor
            users={users}
            quizzes={quizzes}
            territories={territories}
            ranks={ranks}
            bsYears={bsYears}
            yearlyRecords={yearlyRecords}
            systemConfig={systemConfig}
            onSaveSystemConfig={onSaveSystemConfig}
            onToast={showToast}
          />
        )}

        {/* ================= 6. SYSTEM ADMIN ================= */}
        {adminTab === 'system' && (
          <div className="mt-7 space-y-6">
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/15 bg-[#12100c] p-1">
              {(
                [
                  { id: 'inbox', label: 'Communication Inbox' },
                  { id: 'predictions', label: 'Predictions' },
                  { id: 'guidance', label: 'Guidance & Directives' },
                  { id: 'challenges', label: 'Challenges' },
                  {
                    id: 'verifications',
                    label: 'Verification Queue',
                    badge: pendingClaimsCount,
                  },
                  { id: 'verdict', label: 'System Verdict' },
                ] as { id: typeof sysAdminSub; label: string; badge?: number }[]
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSysAdminSub(sub.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    sysAdminSub === sub.id
                      ? 'bg-[#3988FF] text-white'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  <span>{sub.label}</span>
                  {typeof sub.badge === 'number' && sub.badge > 0 && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        sysAdminSub === sub.id
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-400/20 text-amber-300'
                      }`}
                    >
                      {sub.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* System Communication Inbox */}
            {sysAdminSub === 'inbox' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-2 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-4 lg:col-span-4">
                  <h3 className="font-mono text-xs font-bold text-[#83B9FF] uppercase">
                    User Terminals
                  </h3>
                  {users.map((u) => {
                    const count = systemMessages.filter(
                      (m) => m.userId === u.id && m.sender === 'user' && !m.readByAdmin
                    ).length;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setChatUserId(u.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs cursor-pointer ${
                          chatUserId === u.id
                            ? 'bg-[#3988FF]/20 text-white border border-[#3988FF]/50'
                            : 'bg-[#16140f] text-neutral-300'
                        }`}
                      >
                        <span>{u.fullName}</span>
                        {count > 0 && (
                          <span className="font-mono text-[#3988FF]">
                            {count} new
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-5 lg:col-span-8">
                  <div className="max-h-72 space-y-2.5 overflow-y-auto">
                    {systemMessages
                      .filter((m) => m.userId === chatUserId)
                      .map((m) => (
                        <div
                          key={m.id}
                          className={`rounded-xl p-3 text-xs ${
                            m.sender === 'system'
                              ? 'bg-[#151D2C] text-[#83B9FF]'
                              : 'bg-[#1e1b33] text-white'
                          }`}
                        >
                          <p className="font-mono text-[10px] opacity-70">
                            {m.sender === 'system' ? 'SYSTEM' : 'USER'}
                          </p>
                          <p className="mt-1 whitespace-pre-line">{m.text}</p>
                        </div>
                      ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!adminReply.trim()) return;
                      onAdminReplyMessage(chatUserId, adminReply.trim());
                      setAdminReply('');
                      showToast('System response transmitted.');
                    }}
                    className="mt-4 flex gap-2"
                  >
                    <input
                      value={adminReply}
                      onChange={(e) => setAdminReply(e.target.value)}
                      placeholder="Reply as THE SYSTEM..."
                      className="flex-1 rounded-xl border border-[#3988FF]/30 bg-[#090B12] px-3.5 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3988FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Predictions */}
            {sysAdminSub === 'predictions' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!predTitle.trim()) return;
                    onSavePredictions([
                      {
                        id: `pred-${Date.now()}`,
                        title: predTitle.trim(),
                        category: predCat,
                        preview: predPreview || predFull,
                        fullText: predFull || predPreview,
                        confidence: predConf,
                        publishedAt: new Date().toISOString().slice(0, 10),
                        expiresAt: predExpires || null,
                        targetUserId: predTarget,
                        published: true,
                      },
                      ...predictions,
                    ]);
                    setPredTitle('');
                    setPredPreview('');
                    setPredFull('');
                    showToast('Prediction published.');
                  }}
                  className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-5"
                >
                  <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                    Create Prediction
                  </h3>
                  <input
                    required
                    value={predTitle}
                    onChange={(e) => setPredTitle(e.target.value)}
                    placeholder="Title"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={predCat}
                      onChange={(e) =>
                        setPredCat(e.target.value as SystemPredictionCategory)
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option>Rank Projection</option>
                      <option>Leaderboard Forecast</option>
                      <option>Territorial Forecast</option>
                      <option>Performance Prediction</option>
                      <option>Competition Forecast</option>
                      <option>Special Prediction</option>
                    </select>
                    <select
                      value={predConf}
                      onChange={(e) =>
                        setPredConf(e.target.value as ConfidenceLevel)
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option>LOW CONFIDENCE</option>
                      <option>MODERATE CONFIDENCE</option>
                      <option>HIGH CONFIDENCE</option>
                    </select>
                  </div>
                  <select
                    value={predTarget}
                    onChange={(e) => setPredTarget(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  >
                    <option value="all">Target: Everyone</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName}
                      </option>
                    ))}
                  </select>
                  <input
                    value={predPreview}
                    onChange={(e) => setPredPreview(e.target.value)}
                    placeholder="Short Preview"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <textarea
                    rows={3}
                    value={predFull}
                    onChange={(e) => setPredFull(e.target.value)}
                    placeholder="Full projection text"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="date"
                    value={predExpires}
                    onChange={(e) => setPredExpires(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#3988FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Publish Prediction
                  </button>
                </form>

                <div className="space-y-2.5 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-7">
                  {predictions.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl bg-[#16140f] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-mono text-[10px] text-[#83B9FF]">
                          {p.category} · {p.confidence}
                        </p>
                        <p className="font-bold text-white">{p.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSavePredictions(
                            predictions.filter((x) => x.id !== p.id)
                          )
                        }
                        className="text-red-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Guidance & Per-User Directives (Strictly Unique Per User) */}
            {sysAdminSub === 'guidance' && (() => {
              const selectedProfile = systemConfig.perUserGuidance?.[guiTarget] || {
                strategicAdvice: '',
                nextObjective: '',
              };
              const targetUserObj = users.find((u) => u.id === guiTarget);
              const userGuidanceList = guidance.filter(
                (g) => g.targetUserId === guiTarget
              );
              return (
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-6">
                      <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                        Unique Personal Guidance · Per User
                      </h3>
                      <div>
                        <label className="mb-1 block text-[11px] text-neutral-400">
                          Select Challenger (Guidance is strictly unique per user)
                        </label>
                        <select
                          value={guiTarget}
                          onChange={(e) => setGuiTarget(e.target.value)}
                          className="w-full rounded-xl border border-[#3988FF]/40 bg-[#16140f] px-3 py-2 text-xs font-semibold text-[#83B9FF]"
                        >
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.fullName} (@{u.username})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] text-neutral-400">
                          Personal Strategic Advice for {targetUserObj?.fullName}
                        </label>
                        <textarea
                          rows={3}
                          value={guiAdviceDraft}
                          onChange={(e) => setGuiAdviceDraft(e.target.value)}
                          placeholder="Enter unique strategic advice for this user..."
                          className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] text-neutral-400">
                          Personal Next Objective for {targetUserObj?.fullName}
                        </label>
                        <input
                          value={guiObjectiveDraft}
                          onChange={(e) => setGuiObjectiveDraft(e.target.value)}
                          placeholder="Enter personal next objective..."
                          className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                        />
                      </div>

                      <div className="border-t border-white/10 pt-3">
                        <label className="mb-1 block text-[11px] text-neutral-400">
                          System Welcome & Directive Header
                        </label>
                        <select
                          value={systemConfig.welcomeTemplate}
                          onChange={(e) =>
                            onSaveSystemConfig({
                              ...systemConfig,
                              welcomeTemplate: e.target.value,
                            })
                          }
                          className="mb-2 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                        >
                          {systemConfig.welcomeTemplates.map((tpl, i) => (
                            <option key={i} value={tpl}>
                              Template {i + 1}: {tpl.slice(0, 48)}...
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          value={guiDirectiveDraft}
                          onChange={(e) => setGuiDirectiveDraft(e.target.value)}
                          placeholder="Latest System Directive"
                          className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSaveSystemConfig({
                            ...systemConfig,
                            globalAnnouncement: guiDirectiveDraft,
                            perUserGuidance: {
                              ...(systemConfig.perUserGuidance || {}),
                              [guiTarget]: {
                                ...selectedProfile,
                                strategicAdvice: guiAdviceDraft,
                                nextObjective: guiObjectiveDraft,
                              },
                            },
                          });
                          showToast(
                            `Saved guidance & directive for ${targetUserObj?.fullName || 'challenger'}.`
                          );
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3988FF] py-2.5 text-xs font-bold text-white hover:bg-[#5299ff] cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>Save Guidance & Directive</span>
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!guiTitle.trim() || !guiTarget) return;
                        onSaveGuidance([
                          {
                            id: `gui-${Date.now()}`,
                            title: guiTitle.trim(),
                            explanation: guiExplain,
                            recommendedAction: guiAction,
                            priority: guiPriority,
                            category: 'Personal Guidance',
                            targetUserId: guiTarget,
                          },
                          ...guidance,
                        ]);
                        setGuiTitle('');
                        setGuiExplain('');
                        setGuiAction('');
                        showToast(
                          `Added private guidance card for ${targetUserObj?.fullName || 'user'}.`
                        );
                      }}
                      className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-6"
                    >
                      <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                        Add Guidance Card for {targetUserObj?.fullName}
                      </h3>
                      <input
                        required
                        value={guiTitle}
                        onChange={(e) => setGuiTitle(e.target.value)}
                        placeholder="Guidance Title"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                      />
                      <input
                        value={guiExplain}
                        onChange={(e) => setGuiExplain(e.target.value)}
                        placeholder="Explanation (why this matters for this challenger)"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                      />
                      <input
                        value={guiAction}
                        onChange={(e) => setGuiAction(e.target.value)}
                        placeholder="Recommended Action"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                      />
                      <select
                        value={guiPriority}
                        onChange={(e) =>
                          setGuiPriority(
                            e.target.value as 'HIGH' | 'MEDIUM' | 'LOW'
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                      >
                        <option value="HIGH">HIGH Priority</option>
                        <option value="MEDIUM">MEDIUM Priority</option>
                        <option value="LOW">LOW Priority</option>
                      </select>
                      <button
                        type="submit"
                        className="rounded-xl bg-[#3988FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Assign Private Guidance
                      </button>

                      <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                        <p className="font-mono text-[11px] text-neutral-400 uppercase">
                          Cards for {targetUserObj?.fullName} ({userGuidanceList.length})
                        </p>
                        {userGuidanceList.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between rounded-xl bg-[#16140f] p-3 text-xs"
                          >
                            <div>
                              <p className="font-bold text-white">{g.title}</p>
                              <p className="text-neutral-400">
                                {g.priority} · {g.recommendedAction}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onSaveGuidance(
                                  guidance.filter((x) => x.id !== g.id)
                                )
                              }
                              className="text-red-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </form>
                  </div>
                </div>
              );
            })()}

            {/* Challenges (Single User OR Global) */}
            {sysAdminSub === 'challenges' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chlTitle.trim()) return;
                    onSaveChallenges([
                      {
                        id: `chl-${Date.now()}`,
                        title: chlTitle.trim(),
                        description: chlDesc,
                        category: chlCat,
                        difficulty: chlDiff,
                        rewardXp: Number(chlReward) || 300,
                        deadline: chlDeadline,
                        requirementText: chlReq,
                        targetUserId: chlTarget,
                        status: 'ACTIVE',
                        progressCurrent: 0,
                        progressTarget: 1,
                        completedByUserIds: [],
                      },
                      ...challenges,
                    ]);
                    setChlTitle('');
                    setChlDesc('');
                    setChlReq('');
                    showToast(
                      chlTarget === 'all'
                        ? 'Global challenge added.'
                        : 'Personal challenge assigned.'
                    );
                  }}
                  className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-5"
                >
                  <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                    Create System Challenge
                  </h3>
                  <select
                    value={chlTarget}
                    onChange={(e) => setChlTarget(e.target.value)}
                    className="w-full rounded-xl border border-[#3988FF]/40 bg-[#16140f] px-3 py-2 text-xs font-semibold text-[#83B9FF]"
                  >
                    <option value="all">Scope: Global (Everyone)</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        Single User: {u.fullName} (@{u.username})
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={chlTitle}
                    onChange={(e) => setChlTitle(e.target.value)}
                    placeholder="Challenge Title"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={chlCat}
                      onChange={(e) =>
                        setChlCat(
                          e.target.value as
                            | 'Individual'
                            | 'Competitive'
                            | 'Territorial'
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option value="Individual">Individual</option>
                      <option value="Competitive">Competitive</option>
                      <option value="Territorial">Territorial</option>
                    </select>
                    <select
                      value={chlDiff}
                      onChange={(e) =>
                        setChlDiff(
                          e.target.value as
                            | 'D-Rank'
                            | 'B-Rank'
                            | 'A-Rank'
                            | 'S-Rank'
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    >
                      <option value="D-Rank">D-Rank</option>
                      <option value="B-Rank">B-Rank</option>
                      <option value="A-Rank">A-Rank</option>
                      <option value="S-Rank">S-Rank</option>
                    </select>
                  </div>
                  <input
                    value={chlDesc}
                    onChange={(e) => setChlDesc(e.target.value)}
                    placeholder="Description"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={chlReq}
                    onChange={(e) => setChlReq(e.target.value)}
                    placeholder="Requirement"
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={chlReward}
                      onChange={(e) => setChlReward(e.target.value)}
                      placeholder="XP Reward"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                    />
                    <input
                      type="date"
                      value={chlDeadline}
                      onChange={(e) => setChlDeadline(e.target.value)}
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#3988FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Add Challenge
                  </button>
                </form>

                <div className="space-y-2.5 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-7">
                  {challenges.map((c) => {
                    const targetLabel =
                      c.targetUserId === 'all'
                        ? 'GLOBAL'
                        : users.find((u) => u.id === c.targetUserId)?.fullName ||
                          'Single User';
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl bg-[#16140f] p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-white">{c.title}</p>
                            <span className="rounded bg-[#3988FF]/20 px-2 py-0.5 font-mono text-[10px] text-[#83B9FF]">
                              {targetLabel}
                            </span>
                          </div>
                          <p className="text-neutral-400">
                            {c.category} · {c.difficulty} · +{c.rewardXp} XP · Due{' '}
                            {c.deadline}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveChallenges(
                              challenges.filter((x) => x.id !== c.id)
                            )
                          }
                          className="text-red-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Verification Queue (Approve / Reject Challenge XP Claims) */}
            {sysAdminSub === 'verifications' && (() => {
              const pendingClaims = [...challengeClaims]
                .filter((c) => c.status === 'pending')
                .sort((a, b) => b.submittedAt - a.submittedAt);
              const historyClaims = [...challengeClaims]
                .filter((c) => c.status !== 'pending')
                .sort(
                  (a, b) =>
                    (b.reviewedAt || b.submittedAt) -
                    (a.reviewedAt || a.submittedAt)
                );

              return (
                <div className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-amber-400/35 bg-[#100f0c] p-4">
                      <span className="font-mono text-[10px] text-amber-300 uppercase">
                        Pending Review
                      </span>
                      <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                        {pendingClaims.length}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-400/30 bg-[#100f0c] p-4">
                      <span className="font-mono text-[10px] text-emerald-300 uppercase">
                        Approved Claims
                      </span>
                      <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                        {
                          challengeClaims.filter((c) => c.status === 'approved')
                            .length
                        }
                      </p>
                    </div>
                    <div className="rounded-2xl border border-rose-400/30 bg-[#100f0c] p-4">
                      <span className="font-mono text-[10px] text-rose-300 uppercase">
                        Rejected Claims
                      </span>
                      <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                        {
                          challengeClaims.filter((c) => c.status === 'rejected')
                            .length
                        }
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6">
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="h-5 w-5 text-[#83B9FF]" />
                        <div>
                          <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                            Pending Challenge XP Claims
                          </h3>
                          <p className="text-xs text-neutral-400">
                            Verify member completion before releasing Challenge
                            XP rewards.
                          </p>
                        </div>
                      </div>
                    </div>

                    {pendingClaims.length === 0 ? (
                      <div className="py-10 text-center text-xs text-neutral-400">
                        All caught up — no Challenge XP claims awaiting
                        verification.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {pendingClaims.map((cl) => {
                          const member = users.find((u) => u.id === cl.userId);
                          const chl = challenges.find(
                            (c) => c.id === cl.challengeId
                          );
                          const noteVal = claimAdminNotes[cl.id] || '';
                          return (
                            <motion.div
                              key={cl.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="rounded-xl border border-amber-400/30 bg-[#16140f] p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-white">
                                      {member?.fullName || 'Unknown Member'}
                                    </span>
                                    {member && (
                                      <span className="font-mono text-[11px] text-neutral-400">
                                        @{member.username} · {member.xp} XP
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 rounded bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                      <Clock className="h-3 w-3" />
                                      PENDING
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-sm font-bold text-[#83B9FF]">
                                    {chl?.title || 'Challenge Removed'}
                                    {chl && (
                                      <span className="ml-2 font-mono text-xs text-emerald-300">
                                        +{chl.rewardXp} XP
                                      </span>
                                    )}
                                  </p>
                                  {chl && (
                                    <p className="mt-0.5 text-[11px] text-neutral-400">
                                      Requirement: {chl.requirementText}
                                    </p>
                                  )}
                                  {cl.note && (
                                    <p className="mt-2 rounded-lg border border-white/10 bg-black/35 px-3 py-1.5 text-xs text-neutral-200">
                                      Member proof: “{cl.note}”
                                    </p>
                                  )}
                                </div>

                                <span className="font-mono text-[10px] text-neutral-400">
                                  {new Date(cl.submittedAt).toLocaleString()}
                                </span>
                              </div>

                              <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
                                <input
                                  type="text"
                                  value={noteVal}
                                  onChange={(e) =>
                                    setClaimAdminNotes((prev) => ({
                                      ...prev,
                                      [cl.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional verification note / feedback..."
                                  className="flex-1 rounded-lg border border-white/15 bg-[#0f0e0b] px-3 py-1.5 text-xs text-white"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onReviewChallengeClaim(
                                        cl.id,
                                        'approved',
                                        noteVal
                                      );
                                      setClaimAdminNotes((prev) => {
                                        const next = { ...prev };
                                        delete next[cl.id];
                                        return next;
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-[#071310] transition-colors hover:bg-emerald-400 cursor-pointer"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>
                                      Approve &amp; Grant{' '}
                                      {chl ? `+${chl.rewardXp} XP` : 'XP'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onReviewChallengeClaim(
                                        cl.id,
                                        'rejected',
                                        noteVal
                                      );
                                      setClaimAdminNotes((prev) => {
                                        const next = { ...prev };
                                        delete next[cl.id];
                                        return next;
                                      });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 cursor-pointer"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {historyClaims.length > 0 && (
                    <div className="rounded-2xl border border-white/10 bg-[#100f0c] p-6">
                      <h4 className="font-mono text-xs font-bold text-neutral-300 uppercase">
                        Recent Verification Log
                      </h4>
                      <div className="mt-3 space-y-2">
                        {historyClaims.slice(0, 15).map((cl) => {
                          const member = users.find((u) => u.id === cl.userId);
                          const chl = challenges.find(
                            (c) => c.id === cl.challengeId
                          );
                          return (
                            <div
                              key={cl.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#16140f] px-3.5 py-2.5 text-xs"
                            >
                              <div>
                                <span className="font-semibold text-white">
                                  {member?.fullName || 'Member'}
                                </span>{' '}
                                <span className="text-neutral-400">·</span>{' '}
                                <span className="text-[#83B9FF]">
                                  {chl?.title || 'Challenge'}
                                </span>
                                {cl.adminNote && (
                                  <span className="ml-2 text-neutral-400">
                                    (“{cl.adminNote}”)
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 font-mono text-[11px]">
                                <span
                                  className={
                                    cl.status === 'approved'
                                      ? 'text-emerald-300'
                                      : 'text-rose-300'
                                  }
                                >
                                  {cl.status === 'approved'
                                    ? `APPROVED (+${chl?.rewardXp || 0} XP)`
                                    : 'REJECTED'}
                                </span>
                                <span className="text-neutral-500">
                                  {new Date(
                                    cl.reviewedAt || cl.submittedAt
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Assign Custom Destiny / System Verdict */}
            {sysAdminSub === 'verdict' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const finalDestiny = verdictClass.trim().toUpperCase();
                    if (!finalDestiny) return;
                    const today = new Date().toISOString().slice(0, 10);
                    const existing = verdicts.find(
                      (v) => v.userId === verdictTarget
                    );
                    const updated: VerdictRecord = existing
                      ? {
                          ...existing,
                          classification: finalDestiny,
                          description: verdictDesc || existing.description,
                          performanceCharacteristics:
                            verdictPerf || existing.performanceCharacteristics,
                          strongestAttribute:
                            verdictStrength || existing.strongestAttribute,
                          biggestWeakness:
                            verdictWeakness || existing.biggestWeakness,
                          competitiveTendencies:
                            verdictTendency || existing.competitiveTendencies,
                          assignedDate: today,
                          history: [
                            ...existing.history,
                            {
                              classification: finalDestiny,
                              assignedDate: today,
                            },
                          ],
                        }
                      : {
                          userId: verdictTarget,
                          classification: finalDestiny,
                          description:
                            verdictDesc ||
                            'Assigned by System Administration.',
                          assignedDate: today,
                          status: 'VERIFIED · ACTIVE',
                          performanceCharacteristics:
                            verdictPerf || 'Developing competitive profile.',
                          strongestAttribute: verdictStrength || 'Consistency',
                          biggestWeakness:
                            verdictWeakness || 'Needs broader territorial proof.',
                          competitiveTendencies:
                            verdictTendency || 'Active stage contender.',
                          history: [
                            {
                              classification: finalDestiny,
                              assignedDate: today,
                            },
                          ],
                        };
                    onSaveVerdicts([
                      ...verdicts.filter((v) => v.userId !== verdictTarget),
                      updated,
                    ]);
                    showToast(`Assigned Destiny "${finalDestiny}".`);
                  }}
                  className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-7"
                >
                  <h3 className="font-display text-lg font-bold text-[#83B9FF]">
                    Assign Custom Destiny / System Verdict
                  </h3>
                  <select
                    value={verdictTarget}
                    onChange={(e) => setVerdictTarget(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName}
                      </option>
                    ))}
                  </select>

                  <div>
                    <label className="mb-1 block text-[11px] text-neutral-400">
                      Custom Destiny Title (Type any custom destiny or pick a preset)
                    </label>
                    <div className="flex gap-2">
                      <input
                        required
                        value={verdictClass}
                        onChange={(e) => setVerdictClass(e.target.value)}
                        placeholder="e.g. THE RISING FORCE, THE SOVEREIGN..."
                        className="flex-1 rounded-xl border border-[#3988FF]/40 bg-[#16140f] px-3 py-2 font-mono text-xs font-bold text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const normalized = verdictClass.trim().toUpperCase();
                          if (!normalized) return;
                          const presets = systemConfig.customVerdictPresets || [];
                          if (!presets.includes(normalized)) {
                            onSaveSystemConfig({
                              ...systemConfig,
                              customVerdictPresets: [...presets, normalized],
                            });
                            showToast(`Saved "${normalized}" to Destiny presets.`);
                          }
                        }}
                        className="rounded-xl border border-[#3988FF]/40 px-3 py-2 text-[11px] font-semibold text-[#83B9FF] cursor-pointer"
                      >
                        Save Preset
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      systemConfig.customVerdictPresets || [
                        'THE UNDERDOG',
                        'THE CONTENDER',
                        'THE RISING FORCE',
                        'THE DOMINANT',
                        'THE UNPREDICTABLE',
                      ]
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setVerdictClass(preset)}
                        className={`rounded-lg border px-2 py-1 font-mono text-[10px] cursor-pointer ${
                          verdictClass.toUpperCase() === preset
                            ? 'border-[#3988FF] bg-[#3988FF]/25 text-white'
                            : 'border-white/15 bg-black/30 text-neutral-300 hover:border-white/30'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    value={verdictDesc}
                    onChange={(e) => setVerdictDesc(e.target.value)}
                    placeholder="Destiny / identity description..."
                    className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={verdictStrength}
                      onChange={(e) => setVerdictStrength(e.target.value)}
                      placeholder="Strongest Attribute"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <input
                      value={verdictWeakness}
                      onChange={(e) => setVerdictWeakness(e.target.value)}
                      placeholder="Biggest Weakness"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <input
                      value={verdictPerf}
                      onChange={(e) => setVerdictPerf(e.target.value)}
                      placeholder="Performance Characteristics"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                    <input
                      value={verdictTendency}
                      onChange={(e) => setVerdictTendency(e.target.value)}
                      placeholder="Competitive Tendencies"
                      className="rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#3988FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Assign System Destiny
                  </button>
                </form>

                <div className="space-y-3 rounded-2xl border border-[#3988FF]/30 bg-[#100f0c] p-6 lg:col-span-5">
                  <h4 className="font-mono text-xs font-bold text-[#83B9FF] uppercase">
                    Current Member Verdicts
                  </h4>
                  <div className="space-y-2.5">
                    {users.map((u) => {
                      const v = verdicts.find((item) => item.userId === u.id);
                      return (
                        <div
                          key={u.id}
                          className="flex items-center justify-between rounded-xl bg-[#16140f] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              {u.fullName}
                            </p>
                            <p className="font-mono text-[10px] text-neutral-400">
                              @{u.username}
                            </p>
                          </div>
                          <span className="rounded-lg border border-[#3988FF]/35 bg-[#3988FF]/15 px-2.5 py-1 font-mono text-[10px] font-bold text-[#83B9FF]">
                            {v?.classification || 'UNASSIGNED'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= 6B. 1V1 QUESTION MANAGER ================= */}
        {adminTab === 'duel-bank' && (
          <div className="mt-7">
            <AdminDuelQuestionManager
              questions={duelQuestions}
              duelConfig={duelConfig}
              onSaveQuestions={onSaveDuelQuestions}
              onSaveDuelConfig={onSaveDuelConfig}
              onToast={showToast}
            />
          </div>
        )}

        {/* ================= 6C. LIVE QUIZ STUDIO ================= */}
        {adminTab === 'live-quiz' && (
          <div className="mt-7">
            <AdminLiveQuizManager
              quizzes={liveQuizzes}
              config={liveQuizConfig}
              onSaveQuizzes={onSaveLiveQuizzes}
              onSaveConfig={onSaveLiveQuizConfig}
              onDeleteQuizRecord={onDeleteLiveQuizRecord}
              showToast={showToast}
            />
          </div>
        )}

        {/* ================= 6D. SELECTION WRITTEN ROUND WORKSHEET STUDIO ================= */}
        {adminTab === 'written-round' && (
          <div className="mt-7">
            <AdminWrittenWorksheetStudio
              worksheets={writtenWorksheets}
              onSaveWorksheets={(next) => onSaveWrittenWorksheets?.(next)}
              onToast={showToast}
            />
          </div>
        )}

        {/* ================= 7. USERS ADMIN ================= */}
        {adminTab === 'users' && (
          <div className="mt-8 space-y-7">
            {/* DAILY STREAK, AUTOMATED XP/QUESTIONS & FREEZE CENTER */}
            {(() => {
              const autoCfg: DailyAutomationConfig = {
                autoStreakEnabled: systemConfig.dailyAutomation?.autoStreakEnabled ?? true,
                freezeAllStreaks: systemConfig.dailyAutomation?.freezeAllStreaks ?? false,
                freezeAllXp: systemConfig.dailyAutomation?.freezeAllXp ?? false,
                freezeAllQuestions: systemConfig.dailyAutomation?.freezeAllQuestions ?? false,
                lastAutoStreakDay: systemConfig.dailyAutomation?.lastAutoStreakDay ?? null,
                perUserRules: systemConfig.dailyAutomation?.perUserRules || {},
              };

              const updateAutoCfg = (patch: Partial<DailyAutomationConfig>) => {
                onSaveSystemConfig({
                  ...systemConfig,
                  dailyAutomation: {
                    ...autoCfg,
                    ...patch,
                  },
                });
              };

              const upsertUserRule = (
                uid: string,
                patch: Partial<DailyUserAutomationRule>
              ) => {
                const prev = autoCfg.perUserRules[uid] || {
                  userId: uid,
                  dailyXp: 0,
                  dailyStreak: 1,
                  dailyQuestions: 0,
                  paused: false,
                  freezeXp: false,
                  freezeStreak: false,
                  freezeQuestions: false,
                  lastAppliedDay: null,
                };
                updateAutoCfg({
                  perUserRules: {
                    ...autoCfg.perUserRules,
                    [uid]: {
                      ...prev,
                      ...patch,
                      userId: uid,
                    },
                  },
                });
              };

              const applyOneDayForUser = (u: DqrUser, rule?: DailyUserAutomationRule) => {
                const effRule = rule || {
                  userId: u.id,
                  dailyXp: 0,
                  dailyStreak: 1,
                  dailyQuestions: 0,
                  paused: false,
                  freezeXp: false,
                  freezeStreak: false,
                  freezeQuestions: false,
                };
                const userPaused = Boolean(effRule.paused);
                const addStreak =
                  !userPaused &&
                  !autoCfg.freezeAllStreaks &&
                  !effRule.freezeStreak
                    ? Math.max(0, effRule.dailyStreak ?? 1)
                    : 0;
                const addXp =
                  !userPaused && !autoCfg.freezeAllXp && !effRule.freezeXp
                    ? Math.max(0, effRule.dailyXp || 0)
                    : 0;
                const addQ =
                  !userPaused &&
                  !autoCfg.freezeAllQuestions &&
                  !effRule.freezeQuestions
                    ? Math.max(0, effRule.dailyQuestions || 0)
                    : 0;

                const currentQ = parseReportQuestionsStudied(
                  u.reportCard?.totalQuestionsStudied
                );
                const nextPatch: Partial<DqrUser> = {};
                if (addStreak > 0) nextPatch.streak = u.streak + addStreak;
                if (addXp > 0) nextPatch.xp = u.xp + addXp;
                if (addQ > 0) {
                  nextPatch.reportCard = {
                    ...u.reportCard,
                    totalQuestionsStudied: String(currentQ + addQ),
                  };
                }
                if (Object.keys(nextPatch).length > 0) {
                  onUpdateUserAny(u.id, nextPatch);
                }
                return { addStreak, addXp, addQ };
              };

              const todayKey = getLocalDayKey();

              return (
                <div className="rounded-3xl border border-[#E63946]/35 bg-gradient-to-br from-[#21131C] via-[#130c15] to-[#100B10] p-6 shadow-xl">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-widest text-[#FCA5A5] uppercase">
                        <Zap className="h-3.5 w-3.5 text-[#E63946]" />
                        <span>Daily Progression &amp; Automation Engine</span>
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-white">
                        Auto-Streak, Daily XP &amp; Question Automation
                      </h2>
                      <p className="mt-1 text-xs text-[#D4D4D8]/80">
                        Configures per-member daily XP, Streak &amp; Questions Studied progression unlocked ONLY when daily questions are completed (or triggered manually below). Use global or per-member Freeze switches anytime.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        let touched = 0;
                        const nextRules = { ...autoCfg.perUserRules };
                        for (const u of users) {
                          const r = autoCfg.perUserRules[u.id];
                          const res = applyOneDayForUser(u, r);
                          if (res.addStreak > 0 || res.addXp > 0 || res.addQ > 0) {
                            touched += 1;
                          }
                          if (r) {
                            nextRules[u.id] = { ...r, lastAppliedDay: todayKey };
                          }
                        }
                        updateAutoCfg({
                          lastAutoStreakDay: todayKey,
                          perUserRules: nextRules,
                        });
                        showToast(
                          `Applied +1 automated day cycle across ${touched} account(s).`
                        );
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#E63946] to-[#d4af37] px-4 py-2.5 text-xs font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Run +1 Day Cycle Now</span>
                    </button>
                  </div>

                  {/* Global Auto-Streak + 3 Freeze Switches */}
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() =>
                        updateAutoCfg({
                          autoStreakEnabled: !autoCfg.autoStreakEnabled,
                        })
                      }
                      className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        autoCfg.autoStreakEnabled
                          ? 'border-emerald-400/50 bg-emerald-500/12'
                          : 'border-white/15 bg-black/30'
                      }`}
                    >
                      <div>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                          <Flame className="h-3.5 w-3.5" /> Auto-Streak (+1/Day)
                        </span>
                        <p className="mt-1 text-xs font-semibold text-white">
                          {autoCfg.autoStreakEnabled ? 'ACTIVE' : 'OFF'}
                        </p>
                      </div>
                      <span className="rounded-lg bg-black/40 px-2 py-1 font-mono text-[10px] font-bold text-white">
                        {autoCfg.autoStreakEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAutoCfg({
                          freezeAllStreaks: !autoCfg.freezeAllStreaks,
                        })
                      }
                      className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        autoCfg.freezeAllStreaks
                          ? 'border-cyan-400/60 bg-cyan-500/15'
                          : 'border-white/15 bg-black/30'
                      }`}
                    >
                      <div>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-cyan-200">
                          <Snowflake className="h-3.5 w-3.5" /> Freeze Streaks
                        </span>
                        <p className="mt-1 text-xs font-semibold text-white">
                          {autoCfg.freezeAllStreaks ? 'FROZEN' : 'Running'}
                        </p>
                      </div>
                      <span className="rounded-lg bg-black/40 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200">
                        {autoCfg.freezeAllStreaks ? '❄️' : 'Live'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAutoCfg({ freezeAllXp: !autoCfg.freezeAllXp })
                      }
                      className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        autoCfg.freezeAllXp
                          ? 'border-cyan-400/60 bg-cyan-500/15'
                          : 'border-white/15 bg-black/30'
                      }`}
                    >
                      <div>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-cyan-200">
                          <Snowflake className="h-3.5 w-3.5" /> Freeze Auto XP
                        </span>
                        <p className="mt-1 text-xs font-semibold text-white">
                          {autoCfg.freezeAllXp ? 'FROZEN' : 'Running'}
                        </p>
                      </div>
                      <span className="rounded-lg bg-black/40 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200">
                        {autoCfg.freezeAllXp ? '❄️' : 'Live'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateAutoCfg({
                          freezeAllQuestions: !autoCfg.freezeAllQuestions,
                        })
                      }
                      className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        autoCfg.freezeAllQuestions
                          ? 'border-cyan-400/60 bg-cyan-500/15'
                          : 'border-white/15 bg-black/30'
                      }`}
                    >
                      <div>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-cyan-200">
                          <Snowflake className="h-3.5 w-3.5" /> Freeze Daily Qs
                        </span>
                        <p className="mt-1 text-xs font-semibold text-white">
                          {autoCfg.freezeAllQuestions ? 'FROZEN' : 'Running'}
                        </p>
                      </div>
                      <span className="rounded-lg bg-black/40 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200">
                        {autoCfg.freezeAllQuestions ? '❄️' : 'Live'}
                      </span>
                    </button>
                  </div>

                  {/* Per-User Daily Automation Rules */}
                  <div className="mt-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold tracking-wider text-[#fde68a] uppercase">
                        Per-Member Daily Schedules
                      </span>
                      <span className="font-mono text-[10px] text-neutral-400">
                        Last Auto-Run Day: {autoCfg.lastAutoStreakDay || 'Not yet run'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {users.map((u) => {
                        const r: DailyUserAutomationRule =
                          autoCfg.perUserRules[u.id] || {
                            userId: u.id,
                            dailyXp: 0,
                            dailyStreak: 1,
                            dailyQuestions: 0,
                            paused: false,
                            freezeXp: false,
                            freezeStreak: false,
                            freezeQuestions: false,
                            lastAppliedDay: null,
                          };
                        return (
                          <div
                            key={u.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#100B10]/85 p-3.5"
                          >
                            <div className="min-w-[160px]">
                              <p className="font-display text-sm font-bold text-white">
                                {u.fullName}
                              </p>
                              <p className="font-mono text-[10px] text-[#D4D4D8]/70">
                                XP {u.xp.toLocaleString()} · 🔥 {u.streak}d ·{' '}
                                {u.reportCard?.totalQuestionsStudied || '0'} Qs
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <label className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 text-[11px]">
                                <span className="text-neutral-400">+XP/d</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={r.dailyXp}
                                  onChange={(e) =>
                                    upsertUserRule(u.id, {
                                      dailyXp: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-16 bg-transparent font-mono font-bold text-[#fde68a] focus:outline-none"
                                />
                              </label>

                              <label className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 text-[11px]">
                                <span className="text-neutral-400">+Strk/d</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={10}
                                  value={r.dailyStreak}
                                  onChange={(e) =>
                                    upsertUserRule(u.id, {
                                      dailyStreak: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-12 bg-transparent font-mono font-bold text-amber-300 focus:outline-none"
                                />
                              </label>

                              <label className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 text-[11px]">
                                <span className="text-neutral-400">+Q/d</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={r.dailyQuestions}
                                  onChange={(e) =>
                                    upsertUserRule(u.id, {
                                      dailyQuestions: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    })
                                  }
                                  className="w-14 bg-transparent font-mono font-bold text-emerald-300 focus:outline-none"
                                />
                              </label>

                              <button
                                type="button"
                                onClick={() =>
                                  upsertUserRule(u.id, { paused: !r.paused })
                                }
                                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-bold cursor-pointer ${
                                  r.paused
                                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                    : 'border-white/15 bg-black/35 text-neutral-300'
                                }`}
                              >
                                <Pause className="h-3 w-3" />
                                <span>{r.paused ? 'Frozen' : 'Active'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  upsertUserRule(u.id, {
                                    freezeQuestions: !r.freezeQuestions,
                                  })
                                }
                                title="Freeze daily questions increment for this user"
                                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-bold cursor-pointer ${
                                  r.freezeQuestions
                                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                    : 'border-white/15 bg-black/35 text-neutral-400'
                                }`}
                              >
                                <Snowflake className="h-3 w-3" />
                                <span>{r.freezeQuestions ? 'Q Frozen' : 'Q Live'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  upsertUserRule(u.id, {
                                    freezeXp: !r.freezeXp,
                                  })
                                }
                                title="Freeze daily XP increment for this user"
                                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-bold cursor-pointer ${
                                  r.freezeXp
                                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                                    : 'border-white/15 bg-black/35 text-neutral-400'
                                }`}
                              >
                                <Sparkles className="h-3 w-3" />
                                <span>{r.freezeXp ? 'XP Frozen' : 'XP Live'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const res = applyOneDayForUser(u, r);
                                  upsertUserRule(u.id, {
                                    lastAppliedDay: todayKey,
                                  });
                                  showToast(
                                    `Applied +${res.addStreak} streak, +${res.addXp} XP, +${res.addQ} Qs to ${u.fullName}.`
                                  );
                                }}
                                className="rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 py-1.5 font-mono text-[10px] font-bold text-[#fde68a] hover:bg-[#d4af37] hover:text-[#08080a] cursor-pointer"
                              >
                                +1 Day
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Temporary PIN Banner shown when an account is created or PIN is reset */}
            {temporaryPinBanner && (
              <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/40 p-4 text-emerald-200">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="font-semibold text-white">
                        Temporary PIN for @{temporaryPinBanner.username}:
                      </p>
                      <p className="font-mono text-lg font-bold tracking-widest text-[#fde68a]">
                        {temporaryPinBanner.pin}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(temporaryPinBanner.pin);
                        showToast(`Copied temporary PIN for @${temporaryPinBanner.username}.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500/30 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy PIN</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemporaryPinBanner(null)}
                      className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-emerald-300/80">
                  {temporaryPinBanner.note ||
                    'This PIN is securely hashed with PBKDF2 on the server and cannot be viewed again once dismissed. Provide this PIN to the member.'}
                </p>
              </div>
            )}

            <div className="grid gap-7 lg:grid-cols-12">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (creatingUser) return;
                  setUserError('');
                  if (!validatePinFormat(newPin)) {
                    setUserError('PIN must be 4 to 9 digits.');
                    return;
                  }
                  if (
                    normalizeUserRole(currentUser.role) !== 'admin' &&
                    newRole === 'admin'
                  ) {
                    setUserError(
                      'Only a Club Commander (Admin) can create an Admin account.'
                    );
                    return;
                  }
                  setCreatingUser(true);
                  try {
                    const hashed = await hashPin(newPin.trim());
                    const plainPinCopy = newPin.trim();
                    const err = onCreateUser({
                      username: newUsername.trim().toLowerCase(),
                      fullName: newFullName.trim(),
                      pin: '',
                      pinHash: hashed,
                      role: newRole,
                      customPermissions: newCustomPermissions,
                      photoUrl: null,
                      bio: 'DQR Challenger.',
                      favouriteTopic: 'General Knowledge',
                      isOnline: false,
                      lastLoggedIn: 'Just created',
                      xp: 500,
                      level: 1,
                      rankId: 'rk-g4',
                      streak: 1,
                      tagline: `${newFullName.trim()}'s Tagline`,
                      announcement: 'Welcome to DQR Ascension Path.',
                      announcementChecked: false,
                      ownedTitleIds: [],
                      equippedTitleId: null,
                      achievementIds: ['ach-1'],
                      equippedAchievementIds: ['ach-1'],
                      reportCard: {
                        imageUrl: null,
                        grade: 'Pending',
                        presentation: 'Pending',
                        totalQuestionsStudied: '0',
                        remarks: 'Initial profile created.',
                        updatedAt: '2082 B.S.',
                      },
                    });
                    if (err) {
                      setUserError(err);
                      setCreatingUser(false);
                      return;
                    }
                    setTemporaryPinBanner({
                      username: newUsername.trim().toLowerCase(),
                      pin: plainPinCopy,
                      note: `Account @${newUsername.trim().toLowerCase()} created with role ${ROLE_DEFINITIONS[newRole].label}. Provide this temporary PIN to the user.`,
                    });
                    setNewUsername('');
                    setNewFullName('');
                    setNewPin('');
                    setNewRole('member');
                    setNewCustomPermissions([]);
                    showToast('Account created with salted PBKDF2 PIN.');
                  } catch {
                    setUserError('Failed to hash PIN securely.');
                  } finally {
                    setCreatingUser(false);
                  }
                }}
                className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Create Club Account
                  </h2>
                  <span className="font-mono text-[10px] text-emerald-400">
                    🔒 Salted PBKDF2
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-300">
                    Full Name
                  </label>
                  <input
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="e.g. Aayush Adhikari"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-300">
                    Username
                  </label>
                  <input
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. aayush"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-300">
                      Initial PIN (4–9 Digits)
                    </label>
                    <div className="relative mt-1">
                      <input
                        required
                        maxLength={9}
                        value={newPin}
                        onChange={(e) =>
                          setNewPin(e.target.value.replace(/\D/g, '').slice(0, 9))
                        }
                        placeholder="••••••"
                        className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2.5 font-mono text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-300">
                      Club Role
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => {
                        const nextRole = e.target.value as UserRole;
                        setNewRole(nextRole);
                        setNewCustomPermissions((prev) =>
                          prev.filter(
                            (p) =>
                              !ROLE_DEFINITIONS[
                                nextRole
                              ].defaultPermissions.includes(p)
                          )
                        );
                      }}
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2.5 text-sm text-white"
                    >
                      {ALL_USER_ROLES.filter(
                        (roleId) =>
                          normalizeUserRole(currentUser.role) === 'admin' ||
                          roleId !== 'admin'
                      ).map((roleId) => {
                        const meta = ROLE_DEFINITIONS[roleId];
                        return (
                          <option key={roleId} value={roleId}>
                            {meta.label} ({meta.shortLabel})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#16140f] p-3 text-xs">
                  <p className="font-semibold text-[#fde68a]">
                    Role: {ROLE_DEFINITIONS[newRole].label}
                  </p>
                  <p className="mt-0.5 text-neutral-400">
                    {ROLE_DEFINITIONS[newRole].description}
                  </p>
                </div>

                {/* Optional Custom Permission Overrides */}
                <details className="rounded-xl border border-white/10 bg-[#16140f] p-3 text-xs">
                  <summary className="font-mono text-[11px] font-semibold text-[#d4af37] cursor-pointer">
                    Custom Permission Overrides ({newCustomPermissions.length} added)
                  </summary>
                  <div className="mt-3 space-y-3">
                    {CLUB_PERMISSION_GROUPS.map((grp) => (
                      <div key={grp.group} className="space-y-1.5">
                        <p className="font-mono text-[10px] font-bold uppercase text-neutral-400">
                          {grp.group}
                        </p>
                        <div className="space-y-1">
                          {grp.items.map((item) => {
                            const isDefault = ROLE_DEFINITIONS[newRole].defaultPermissions.includes(item.id);
                            const checked = isDefault || newCustomPermissions.includes(item.id);
                            return (
                              <label
                                key={item.id}
                                className={`flex items-start gap-2 rounded-lg p-1.5 transition-colors ${
                                  isDefault
                                    ? 'opacity-60 cursor-default'
                                    : 'hover:bg-white/5 cursor-pointer'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isDefault}
                                  checked={checked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setNewCustomPermissions((prev) => [...prev, item.id]);
                                    } else {
                                      setNewCustomPermissions((prev) =>
                                        prev.filter((p) => p !== item.id)
                                      );
                                    }
                                  }}
                                  className="mt-0.5 rounded"
                                />
                                <div>
                                  <span className="font-semibold text-white">
                                    {item.label}
                                  </span>
                                  {isDefault && (
                                    <span className="ml-1 text-[10px] text-amber-300">
                                      (Default in {ROLE_DEFINITIONS[newRole].shortLabel})
                                    </span>
                                  )}
                                  <p className="text-[11px] text-neutral-400">
                                    {item.description}
                                  </p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>

                {userError && (
                  <p className="text-xs text-red-300">{userError}</p>
                )}
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#e2c158] disabled:opacity-50 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{creatingUser ? 'Hashing PIN & Creating...' : 'Create Account'}</span>
                </button>
              </form>

              <div className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#f8e6a0]">
                    All Accounts ({users.length})
                  </h2>
                  <span className="font-mono text-[10px] text-neutral-400">
                    PINs securely masked &amp; salted
                  </span>
                </div>

                {users.map((u) => {
                  const normalizedTargetRole = normalizeUserRole(u.role);
                  const isFullAdmin =
                    normalizeUserRole(currentUser.role) === 'admin';
                  const canManageTarget =
                    isFullAdmin || normalizedTargetRole !== 'admin';
                  const isEditingPerms = editingUserPermsId === u.id;
                  return (
                    <div
                      key={u.id}
                      className="space-y-3 rounded-xl border border-white/10 bg-[#16140f] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-white">
                              {u.fullName}
                            </span>
                            <span className="font-mono text-xs text-[#d4af37]">
                              @{u.username}
                            </span>
                            <RoleCrestBadge
                              role={normalizedTargetRole}
                              compact
                            />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-neutral-400">
                            {isHashedPin(u.pinHash) ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400">
                                <KeyRound className="h-3 w-3" /> PIN: Protected (PBKDF2 Hashed)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-300">
                                <KeyRound className="h-3 w-3" /> PIN: Legacy (Auto-upgrades on sign-in)
                              </span>
                            )}
                            <span>Level {u.level} · {u.xp} XP</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {canManageTarget && (
                            <button
                              type="button"
                              onClick={async () => {
                                const nextPlainPin = generateRandomPin(6);
                                try {
                                  const nextHash = await hashPin(nextPlainPin);
                                  onUpdateUserAny(u.id, {
                                    pinHash: nextHash,
                                    pin: '',
                                  });
                                  setTemporaryPinBanner({
                                    username: u.username,
                                    pin: nextPlainPin,
                                    note: `Reset PIN for @${u.username}. Copy and provide it now.`,
                                  });
                                  showToast(`Reset PIN for @${u.username}.`);
                                } catch {
                                  showToast('Failed to hash new PIN.');
                                }
                              }}
                              className="rounded-lg border border-[#d4af37]/40 px-2.5 py-1 text-xs font-semibold text-[#f5dc82] hover:bg-[#d4af37]/15 cursor-pointer"
                            >
                              Reset PIN
                            </button>
                          )}

                          {isFullAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingUserPermsId(isEditingPerms ? null : u.id)
                              }
                              className="rounded-lg border border-white/20 px-2.5 py-1 text-xs text-neutral-300 hover:bg-white/10 cursor-pointer"
                            >
                              {isEditingPerms ? 'Close Roles' : 'Edit Role'}
                            </button>
                          )}

                          {u.id !== currentUser.id && canManageTarget && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onKickUser?.(u.id);
                                  showToast(
                                    `Kicked ${u.fullName} (@${u.username}) out of active session.`
                                  );
                                }}
                                title="Force this user to log in again immediately"
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                              >
                                <LogOut className="h-3 w-3" />
                                <span>Kick Session</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteUser(u.id);
                                  showToast(`Deleted ${u.username}.`);
                                }}
                                className="rounded-lg border border-red-500/30 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/20 cursor-pointer"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Expandable Role & Permissions Editor */}
                      {isEditingPerms && isFullAdmin && (
                        <div className="mt-3 space-y-3 rounded-xl border border-white/15 bg-black/40 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="font-semibold text-white">
                                Change Role for @{u.username}
                              </p>
                              <p className="text-[11px] text-neutral-400">
                                Updates access across Live Quiz Studio, Connect, and Editorial.
                              </p>
                            </div>
                            <select
                              value={normalizedTargetRole}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                const cleanedCustom = (
                                  u.customPermissions || []
                                ).filter(
                                  (p) =>
                                    !ROLE_DEFINITIONS[
                                      nextRole
                                    ].defaultPermissions.includes(p)
                                );
                                onUpdateUserAny(u.id, {
                                  role: nextRole,
                                  customPermissions: cleanedCustom,
                                });
                                showToast(`Updated @${u.username} role to ${ROLE_DEFINITIONS[nextRole].label}.`);
                              }}
                              className="rounded-lg border border-white/20 bg-[#16140f] px-3 py-1.5 text-xs text-white"
                            >
                              {ALL_USER_ROLES.map((rId) => (
                                <option key={rId} value={rId}>
                                  {ROLE_DEFINITIONS[rId].label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="border-t border-white/10 pt-2.5">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                              Additive Permission Overrides
                            </p>
                            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {CLUB_PERMISSION_GROUPS.flatMap((g) => g.items).map((item) => {
                                const isDefault = ROLE_DEFINITIONS[normalizedTargetRole].defaultPermissions.includes(item.id);
                                const customList = u.customPermissions || [];
                                const checked = isDefault || customList.includes(item.id);
                                return (
                                  <label
                                    key={item.id}
                                    className={`flex items-start gap-2 rounded-lg p-1.5 text-[11px] ${
                                      isDefault
                                        ? 'opacity-60 cursor-default'
                                        : 'hover:bg-white/5 cursor-pointer'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      disabled={isDefault}
                                      checked={checked}
                                      onChange={(e) => {
                                        const nextPerms = e.target.checked
                                          ? [...customList, item.id]
                                          : customList.filter((p) => p !== item.id);
                                        onUpdateUserAny(u.id, {
                                          customPermissions: nextPerms,
                                        });
                                      }}
                                      className="mt-0.5 rounded"
                                    />
                                    <div>
                                      <span className="font-medium text-white">
                                        {item.label}
                                      </span>
                                      {isDefault && (
                                        <span className="ml-1 text-[9px] text-amber-300">
                                          (default)
                                        </span>
                                      )}
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {adminTab === 'live-updates' && (
          <AdminLiveUpdatesPanel
            systemConfig={systemConfig}
            onSaveSystemConfig={onSaveSystemConfig}
            onToast={showToast}
          />
        )}

        {/* ================= AUDIT TRAIL & 1-CLICK UNDO ROLLBACK ================= */}
        {adminTab === 'audit-log' && (() => {
          const queryLower = auditSearch.trim().toLowerCase();
          const filteredAudit = adminAuditLogs.filter((entry) => {
            if (
              auditCategoryFilter !== 'all' &&
              entry.category !== auditCategoryFilter
            ) {
              return false;
            }
            if (!queryLower) return true;
            return (
              entry.actionLabel.toLowerCase().includes(queryLower) ||
              entry.summary.toLowerCase().includes(queryLower) ||
              entry.actorName.toLowerCase().includes(queryLower) ||
              (entry.targetLabel || '').toLowerCase().includes(queryLower)
            );
          });

          const isCallerFullAdmin =
            normalizeUserRole(currentUser.role) === 'admin';
          const canCallerUndo = hasPermission(currentUser, 'admin.users');

          return (
            <div className="mt-7 space-y-5">
              <div className={`rounded-2xl border p-5 sm:p-6 ${theme.panelClass}`}>
                <div className="flex flex-col justify-between gap-4 border-b border-current/10 pb-5 sm:flex-row sm:items-end">
                  <div>
                    <p className={`font-mono text-[10px] font-bold tracking-[0.18em] uppercase ${theme.accentTextClass}`}>
                      Accountability Ledger
                    </p>
                    <h2 className={`mt-1 font-display text-2xl font-bold ${theme.headingClass}`}>
                      Admin Audit Trail &amp; 1-Click Rollback
                    </h2>
                    <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
                      Tracks account updates, quiz changes, territory saves, and
                      challenge claim reviews. Sensitive PIN resets are masked and
                      excluded from rollback.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className={`rounded-xl border px-3 py-1.5 font-semibold ${theme.badgeClass}`}>
                      {adminAuditLogs.length} Logged
                    </span>
                    <span className={`rounded-xl border px-3 py-1.5 font-semibold ${theme.cardAltClass}`}>
                      {adminAuditLogs.filter((e) => e.reversible && !e.revertedAt).length}{' '}
                      Undoable
                    </span>
                  </div>
                </div>

                {/* Search + Horizontal Filter Bar */}
                <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative w-full lg:max-w-sm">
                    <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${theme.mutedTextClass}`} />
                    <input
                      type="text"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Search actor, action, target..."
                      className={`min-h-[44px] w-full rounded-xl border pl-9 pr-3 py-2 text-xs ${theme.inputClass}`}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(
                      [
                        { id: 'all', label: 'All Actions' },
                        { id: 'users', label: 'Users & Roles' },
                        { id: 'quizzes', label: 'Quizzes' },
                        { id: 'challenges', label: 'Claims' },
                        { id: 'territories', label: 'Territories' },
                      ] as const
                    ).map((cat) => {
                      const active = auditCategoryFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setAuditCategoryFilter(cat.id)}
                          className={`min-h-[44px] sm:min-h-[36px] shrink-0 whitespace-nowrap rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? theme.primaryCtaClass
                              : `${theme.cardAltClass} ${theme.bodyTextClass}`
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ledger Rows */}
                {filteredAudit.length === 0 ? (
                  <div className={`mt-5 rounded-xl border border-dashed p-8 text-center ${theme.cardAltClass}`}>
                    <ShieldCheck className={`mx-auto h-8 w-8 ${theme.accentTextClass}`} />
                    <p className={`mt-2 text-sm font-semibold ${theme.headingClass}`}>
                      No matching audit entries yet
                    </p>
                    <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
                      Staff actions taken in Users &amp; Roles, Hall of Fame,
                      System Claims, or Territories will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-2.5">
                    {filteredAudit.map((entry) => {
                      const auditPayload = entry.undoPayload;
                      const affectsAdmin =
                        (auditPayload.kind === 'user-update' &&
                          (auditPayload.prevPatch.role === 'admin' ||
                            normalizeUserRole(
                              users.find((u) => u.id === auditPayload.userId)
                                ?.role
                            ) === 'admin')) ||
                        (auditPayload.kind === 'user-delete' &&
                          normalizeUserRole(auditPayload.snapshot.role) ===
                            'admin') ||
                        (auditPayload.kind === 'user-create' &&
                          normalizeUserRole(
                            users.find((u) => u.id === auditPayload.userId)?.role
                          ) === 'admin');
                      const undoAllowed =
                        canCallerUndo &&
                        entry.reversible &&
                        !entry.revertedAt &&
                        Boolean(onUndoAdminAudit) &&
                        (!affectsAdmin || isCallerFullAdmin);

                      return (
                        <div
                          key={entry.id}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${theme.cardClass}`}
                        >
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${theme.badgeClass}`}>
                                {entry.actionLabel}
                              </span>
                              <span className={`font-semibold text-xs ${theme.headingClass}`}>
                                {entry.actorName}
                              </span>
                              <RoleCrestBadge
                                role={entry.actorRole}
                                isLight={theme.isLight}
                                compact
                              />
                              <span className={`font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
                                {new Date(entry.createdAt).toLocaleString()}
                              </span>
                            </div>

                            <p className={`text-xs leading-relaxed ${theme.bodyTextClass}`}>
                              {entry.summary}
                            </p>

                            {entry.revertedAt && (
                              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>
                                  Rolled back by {entry.revertedByName || 'Admin'} at{' '}
                                  {new Date(entry.revertedAt).toLocaleString()}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {entry.revertedAt ? (
                              <span className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                                Reverted
                              </span>
                            ) : !entry.reversible ? (
                              <span className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] whitespace-nowrap ${theme.cardAltClass} ${theme.mutedTextClass}`}>
                                Non-reversible
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!undoAllowed}
                                onClick={() => onUndoAdminAudit?.(entry.id)}
                                title={
                                  !undoAllowed
                                    ? 'Requires Club Commander authorization to undo'
                                    : 'Revert this change in 1 click'
                                }
                                className={`inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 font-mono text-xs font-bold transition-colors whitespace-nowrap ${
                                  undoAllowed
                                    ? `${theme.secondaryCtaClass} cursor-pointer`
                                    : 'opacity-45 cursor-not-allowed'
                                }`}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>1-Click Undo</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
