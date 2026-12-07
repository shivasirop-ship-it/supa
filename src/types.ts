import type { ClubThemeId } from './utils/clubTheme';

export type UserRole =
  | 'admin'
  | 'quizmaster'
  | 'scorer'
  | 'editor'
  | 'moderator'
  | 'member';

export type ClubPermission =
  | 'admin.introduction'
  | 'admin.hall_of_fame'
  | 'admin.ascension'
  | 'admin.territories'
  | 'admin.newspaper'
  | 'admin.year_end'
  | 'admin.system'
  | 'admin.duel_bank'
  | 'admin.live_quiz'
  | 'admin.written_round'
  | 'admin.live_updates'
  | 'admin.users'
  | 'community.moderate'
  | 'connect.manage_assignments'
  | 'connect.moderate_chats'
  | 'ota.bypass_hidden_tabs';

export type QuizPosition =
  | '1st'
  | '2nd'
  | '3rd'
  | '4th'
  | '5th'
  | '6th'
  | 'Not Qualified';

export interface QuizRecord {
  id: string;
  quizName: string;
  yearBS: string;
  position: QuizPosition;
  host: string;
  players: string[];
  teamCount: number;
  rating: number;
  playerRatings?: Record<string, number>;
  mvpPlayer?: string | null;
  extraNote: string;
  photos: string[];
  createdAt: number; // timestamp for tie-breaker priority
}

export interface GalleryPhoto {
  id: string;
  quizName: string;
  yearBS: string;
  host: string;
  caption: string;
  imageUrl: string;
}

export interface SoundtrackTrack {
  id: string;
  title: string;
  url: string;
}

export interface IntroSettings {
  establishedDate: string;
  founderName: string;
  founderPhotoUrl: string | null;
  aboutHeadline: string;
  aboutText: string;
  missionLine: string;
  siteAudioUrl?: string | null;
  siteAudioTitle?: string;
  sitePlaylist?: SoundtrackTrack[];
  soundDuckDuringTimed?: boolean;
}

export interface StandingRow {
  player: string;
  first: number;
  second: number;
  third: number;
  fourth: number;
  fifth: number;
  sixth: number;
  totalQuizzes: number;
  qualified: number;
  notQualified: number;
  points: number;
  earliestDate: number;
  mvps?: number;
}

/* ================= ASCENSION PATH ================= */

export type TitleAnimationType =
  | 'none'
  | 'shimmer'
  | 'pulse-glow'
  | 'float'
  | 'neon-aura'
  | 'gradient-sweep';

export interface TitleItem {
  id: string;
  name: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  animation: TitleAnimationType;
  isShopItem: boolean;
  priceXp: number;
  description: string;
}

export interface RankDef {
  id: string;
  name: string;
  order: number;
  color: string;
  bgTint: string;
  emblem: string;
}

export interface LevelRange {
  id: string;
  startLevel: number;
  endLevel: number;
  tag: string;
  color: string;
  bgColor: string;
  baseXp: number;
  growthPercent: number;
}

export interface StreakBand {
  id: string;
  minDays: number;
  maxDays: number;
  label: string;
  message: string;
  color: string;
}

export interface AchievementAutoRule {
  metric: 'streak' | 'level' | 'xp' | 'questions';
  threshold: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  accentColor: string;
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
  autoRule?: AchievementAutoRule | null;
}

export interface ReportCardData {
  imageUrl: string | null;
  grade: string;
  presentation: string;
  totalQuestionsStudied: string;
  remarks: string;
  updatedAt: string;
}

export interface AuctionBid {
  userId: string;
  username: string;
  fullName: string;
  amount: number;
  timestamp: number;
}

export interface AuctionItem {
  id: string;
  title: TitleItem;
  startingBid: number;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderName: string | null;
  endsAt: number;
  settled: boolean;
  bids: AuctionBid[];
}

export interface PastWinnerRecord {
  id: string;
  userId: string;
  wonText: string;
  prizeGot: string;
  reason: string;
}

export type ShowcaseStatKey =
  | 'peakElo'
  | 'streak'
  | 'territories'
  | 'quizzesWon'
  | 'quizMvps'
  | 'questionsStudied'
  | 'totalXp'
  | 'level';

export type ShowcasePatternId =
  | 'obsidian-weave'
  | 'crimson-silk'
  | 'gold-lattice';

export interface ShowcasePatternDef {
  id: ShowcasePatternId;
  name: string;
  subtitle: string;
  previewHexA: string;
  previewHexB: string;
  overlayStyle: string;
}

export interface AvatarFrameItem {
  id: string;
  name: string;
  description: string;
  priceXp: number;
  ringColorHex: string;
  secondaryHex: string;
  glowCss: string;
  borderGradient: string;
  rarity: 'Obsidian' | 'Crimson' | 'Gold' | 'Frost' | 'Prism';
}

export type ShowcaseBannerId =
  | 'obsidian-aurora'
  | 'crimson-horizon'
  | 'royal-vault'
  | 'midnight-sakura'
  | 'solar-eclipse'
  | 'emerald-zenith';

export interface ShowcaseBannerDef {
  id: ShowcaseBannerId;
  name: string;
  subtitle: string;
  gradientCss: string;
  accentHex: string;
  hexA: string;
  hexB: string;
  priceXp: number;
  badgeLabel: string;
}

export interface CareerSpotlightPin {
  kind: 'quiz' | 'territory';
  id: string;
  title: string;
  subtitle: string;
}

export interface DqrUser {
  id: string;
  username: string;
  /** Legacy plaintext PIN field kept empty/redacted once migrated to salted PBKDF2 pinHash. */
  pin?: string;
  /** Salted PBKDF2-HMAC-SHA256 hash (`pbkdf2$sha256$100000$<salt>$<hash>`). */
  pinHash?: string;
  fullName: string;
  role: UserRole;
  /** Optional additive permissions granted beyond the user's primary role. */
  customPermissions?: ClubPermission[];
  createdAt: string;
  photoUrl: string | null;
  bio: string;
  favouriteTopic: string;
  isOnline: boolean;
  lastLoggedIn: string;
  lastSeenAt?: number;
  xp: number;
  level: number;
  rankId: string;
  streak: number;
  tagline: string;
  announcement: string;
  announcementChecked: boolean;
  ownedTitleIds: string[];
  equippedTitleId: string | null;
  achievementIds: string[];
  equippedAchievementIds: string[]; // max 2
  reportCard: ReportCardData;
  mood?: string | null;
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
}

export type ProfileAccentId =
  | 'gold'
  | 'sapphire'
  | 'emerald'
  | 'crimson'
  | 'amethyst';

export interface ProfileAccentDef {
  id: ProfileAccentId;
  name: string;
  primaryHex: string;
  borderClass: string;
  cardGlowClass: string;
  badgeTextClass: string;
  ringClass: string;
}

export interface UserMoodOption {
  id: string;
  emoji: string;
  label: string;
  chipClass: string;
}

/* ================= TERRITORIES ================= */

export interface TerritoryQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

export interface TerritoryHistoryEntry {
  id: string;
  holderUserId: string;
  holderName: string;
  score: number;
  totalQuestions: number;
  dateLabel: string;
  submittedAt?: number;
  completionSeconds?: number;
  result: 'Current' | 'Defeated';
}

export interface Territory {
  id: string;
  code: string; // e.g. TERRITORY #01
  name: string;
  description: string;
  iconType: 'citadel' | 'observatory' | 'sanctum' | 'spire' | 'bastion' | 'vault';
  customIconUrl: string | null;
  durationMinutes: number;
  currentHolderUserId: string | null;
  currentHolderName: string | null;
  highestScore: number;
  wonOn: string | null;
  questions: TerritoryQuestion[];
  history: TerritoryHistoryEntry[];
  attemptedUserIds: string[]; // locked until admin resets cooldown for user
}

/* ================= NEWSPAPER ================= */

export type NewspaperReactionKey = 'applaud' | 'hype' | 'insightful';

export interface NewspaperPoll {
  question: string;
  options: string[];
  votes: Record<string, number>;
  votedBy: Record<string, number>;
}

export interface NewspaperEdition {
  masthead: string;
  volumeLabel: string;
  dateLabel: string;
  headline: string;
  subheadline: string;
  leadAuthor: string;
  leadBody: string;
  sideTitle: string;
  sideBody: string;
  quoteText: string;
  quoteAuthor: string;
  featuredImageUrl: string;
  paperBg: string;
  inkColor: string;
  accentColor: string;
  reactions?: Record<NewspaperReactionKey, number>;
  reactedBy?: Record<string, NewspaperReactionKey[]>;
  poll?: NewspaperPoll | null;
}

export interface ArchivedNewspaperEdition extends NewspaperEdition {
  id: string;
  archivedAt: number;
}

/* ================= SYSTEM ================= */

export type SystemPredictionCategory =
  | 'Rank Projection'
  | 'Leaderboard Forecast'
  | 'Territorial Forecast'
  | 'Performance Prediction'
  | 'Competition Forecast'
  | 'Special Prediction';

export type ConfidenceLevel =
  | 'LOW CONFIDENCE'
  | 'MODERATE CONFIDENCE'
  | 'HIGH CONFIDENCE';

export interface SystemPrediction {
  id: string;
  title: string;
  category: SystemPredictionCategory;
  preview: string;
  fullText: string;
  confidence: ConfidenceLevel;
  publishedAt: string;
  expiresAt: string | null;
  targetUserId: string | 'all';
  published: boolean;
}

export interface SystemGuidanceItem {
  id: string;
  title: string;
  explanation: string;
  recommendedAction: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  category: string;
  targetUserId: string; // strictly unique per user
}

export interface SystemChallenge {
  id: string;
  title: string;
  description: string;
  category: 'Individual' | 'Competitive' | 'Territorial';
  difficulty: 'D-Rank' | 'B-Rank' | 'A-Rank' | 'S-Rank';
  rewardXp: number;
  deadline: string;
  requirementText: string;
  targetUserId: string | 'all'; // user-based OR global
  status: 'AVAILABLE' | 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
  progressCurrent: number;
  progressTarget: number;
  completedByUserIds: string[];
}

export type ChallengeClaimStatus = 'pending' | 'approved' | 'rejected';

export interface ChallengeClaimRequest {
  id: string;
  challengeId: string;
  userId: string;
  submittedAt: number;
  note?: string;
  status: ChallengeClaimStatus;
  reviewedAt?: number;
  reviewedByUserId?: string;
  adminNote?: string;
}

export type VerdictClassification = string;

export interface VerdictRecord {
  userId: string;
  classification: VerdictClassification;
  description: string;
  assignedDate: string;
  status: string;
  performanceCharacteristics: string;
  strongestAttribute: string;
  biggestWeakness: string;
  competitiveTendencies: string;
  history: { classification: VerdictClassification; assignedDate: string }[];
}

export interface SystemMessage {
  id: string;
  userId: string;
  sender: 'system' | 'user';
  text: string;
  createdAt: number;
  readByAdmin: boolean;
  readByUser: boolean;
}

export interface UserGuidanceProfile {
  strategicAdvice: string;
  nextObjective: string;
}

export interface YearEndConfig {
  badgeLabel: string;
  headlineTemplate: string;
  openingTemplate: string;
  closingTemplate: string;
  footerMotto: string;
  buttonLabel: string;
  perUserNotes: Record<string, string>;
  perUserQuestions?: Record<string, number>;
}

export interface DailyUserAutomationRule {
  userId: string;
  dailyXp: number;
  dailyStreak: number; // typically 1 (overrides global +1/day when set or pauses when 0)
  dailyQuestions: number;
  paused: boolean;
  freezeXp?: boolean;
  freezeStreak?: boolean;
  freezeQuestions?: boolean;
  lastAppliedDay?: string | null;
}

export interface DailyAutomationConfig {
  autoStreakEnabled: boolean;
  freezeAllStreaks: boolean;
  freezeAllXp: boolean;
  freezeAllQuestions: boolean;
  lastAutoStreakDay: string | null;
  perUserRules: Record<string, DailyUserAutomationRule>;
}

export interface RemoteOtaConfig {
  versionTag: string;
  releaseHeadline: string;
  releaseMessage: string;
  releaseBadge?: string;
  bannerTone?: 'accent' | 'emerald' | 'amber' | 'rose';
  showBanner: boolean;
  pushNonce: number;
  pushedAt?: number;
  defaultClubThemeId?: ClubThemeId | null;
  forceThemeOverride?: boolean;
  customCss?: string;
  hiddenTabs?: MainTab[];
}

export interface SystemConfig {
  welcomeTemplate: string;
  welcomeTemplates: string[];
  globalAnnouncement: string;
  perUserGuidance: Record<string, UserGuidanceProfile>;
  customVerdictPresets: string[];
  online: boolean;
  yearEndConfig?: YearEndConfig;
  dailyAutomation?: DailyAutomationConfig;
  remoteOta?: RemoteOtaConfig;
}

export type MainTab =
  | 'home'
  | 'about'
  | 'hall-of-fame'
  | 'ascension'
  | 'territories'
  | 'newspaper'
  | 'system'
  | 'extra-enjoy'
  | 'live-quiz'
  | 'connect'
  | 'admin';

export type AnonQuestionCategory =
  | 'General'
  | 'Quiz Prep'
  | 'Study Tips'
  | 'Exam Stress'
  | 'Club Suggestion'
  | 'Personal / Advice';

export interface AnonymousQuestion {
  id: string;
  question: string;
  category: AnonQuestionCategory;
  createdAt: number;
  adminReply: string | null;
  repliedAt: number | null;
  upvotes: number;
  pinned: boolean;
}

export type UserQuoteStatus = 'pending' | 'approved' | 'rejected';

export type UserQuoteTag =
  | 'Study Wisdom'
  | 'Exam Mindset'
  | 'Resilience'
  | 'Life Lesson'
  | 'General';

export type UserQuoteReactionKey = 'needed' | 'inspiring' | 'wise';

export interface DailyUserQuote {
  id: string;
  text: string;
  tag?: UserQuoteTag;
  createdAt: number;
  status: UserQuoteStatus;
  reviewedAt?: number | null;
  featured?: boolean;
  reactions?: Record<UserQuoteReactionKey, number>;
  reactedBy?: Record<string, UserQuoteReactionKey[]>;
}

export type HofSubTab = 'gallery' | 'standings' | 'external-wins' | 'synergy';
export type AscensionSubTab =
  | 'dashboard'
  | 'passport'
  | 'shop'
  | 'auction'
  | 'users'
  | 'profile'
  | 'achievements'
  | 'report-cards'
  | 'past-winners'
  | 'certificates';

/* ================= CERTIFICATES ================= */

export type CertificateBorderStyle =
  | 'imperial-double'
  | 'ornate-filigree'
  | 'architectural-hairline'
  | 'art-deco'
  | 'royal-crest'
  | 'parchment-framed';

export type CertificateSealStyle =
  | 'gold-foil'
  | 'wax-stamp'
  | 'laurel-wreath'
  | 'crown-crest'
  | 'minimal-monogram'
  | 'none';

export type CertificateSignatureMode = 'text' | 'drawn' | 'none';

export interface CertificateTypographyConfig {
  titleFont: string;
  recipientFont: string;
  bodyFont: string;
  metaFont: string;
  titleScale: number; // 0.8 - 1.35
  recipientScale: number; // 0.8 - 1.35
  bodyScale: number; // 0.85 - 1.25
  uppercaseTitle: boolean;
}

export interface CertificatePaletteConfig {
  bgPrimary: string;
  bgSecondary: string;
  borderColor: string;
  accentColor: string;
  titleColor: string;
  recipientColor: string;
  textColor: string;
  sealColor: string;
}

export interface CertificateSignatureConfig {
  enabled: boolean;
  mode: CertificateSignatureMode;
  signatureText: string;
  signatureFont: string;
  signatureColor: string;
  drawnDataUrl: string | null;
  signatoryName: string;
  signatoryRole: string;
  secondaryEnabled: boolean;
  secondarySignatureText: string;
  secondarySignatoryName: string;
  secondarySignatoryRole: string;
}

export interface CertificateRecord {
  id: string;
  userId: string;
  presetId: string;
  presetName: string;
  category: string;
  institutionText: string;
  ribbonText: string;
  titleText: string;
  subtitleText: string;
  recipientName: string;
  bodyText: string;
  achievementText: string;
  dateText: string;
  serialText: string;
  sealStyle: CertificateSealStyle;
  sealInitials: string;
  sealCaption: string;
  borderStyle: CertificateBorderStyle;
  palette: CertificatePaletteConfig;
  typography: CertificateTypographyConfig;
  signature: CertificateSignatureConfig;
  createdAt: number;
  updatedAt: number;
}

export interface CertificatePreset {
  id: string;
  name: string;
  category: string;
  institutionText: string;
  ribbonText: string;
  titleText: string;
  subtitleText: string;
  bodyText: string;
  achievementText: string;
  sealStyle: CertificateSealStyle;
  sealInitials: string;
  sealCaption: string;
  borderStyle: CertificateBorderStyle;
  palette: CertificatePaletteConfig;
  typography: CertificateTypographyConfig;
  signatureDefaults: {
    signatureText: string;
    signatureFont: string;
    signatoryName: string;
    signatoryRole: string;
  };
}
export type SystemSubTab =
  | 'overview'
  | 'communication'
  | 'predictions'
  | 'guidance'
  | 'challenges'
  | 'verdict'
  | 'rival'
  | 'duel';

/* ================= RIVAL ================= */

export type RivalStatus =
  | 'pending'
  | 'active'
  | 'declined'
  | 'cancelled'
  | 'ended';

export type RivalHistoryEventType =
  | 'started'
  | 'xp'
  | 'territory'
  | 'streak'
  | 'questions'
  | 'challenge'
  | 'rank'
  | 'ended';

export interface RivalHistoryEvent {
  id: string;
  timestamp: number;
  dateLabel: string;
  type: RivalHistoryEventType;
  actorUserId?: string;
  title: string;
  detail: string;
}

export interface RivalStatsSnapshot {
  territories: number;
  xpEarned: number;
  streak: number;
  questions: number;
  rankId: string;
}

export interface RivalRecord {
  id: string;
  requesterId: string;
  recipientId: string;
  status: RivalStatus;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  requesterEarnedXp: number;
  recipientEarnedXp: number;
  wagerXp?: number;
  baselineStats?: {
    requester: RivalStatsSnapshot;
    recipient: RivalStatsSnapshot;
  };
  finalStats?: {
    requester: RivalStatsSnapshot;
    recipient: RivalStatsSnapshot;
  };
  history: RivalHistoryEvent[];
}

/* ================= 1V1 DUEL SYSTEM ================= */

export type DuelDifficulty = 'easy' | 'medium' | 'hard';

export type DuelQuestionStatus = 'approved' | 'pending' | 'rejected';

export interface DuelQuestion {
  id: string;
  topic: string;
  subtopic?: string;
  difficulty: DuelDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  status: DuelQuestionStatus;
  isActive: boolean;
  timesUsed: number;
  lastUsedAt: number | null;
  recentlySeenBy: string[];
  flaggedCount: number;
  flaggedReasons?: string[];
  flaggedByUserIds?: string[];
  createdAt: number;
}

export interface DuelConfig {
  topics: string[];
  secondsPerQuestion: number;
  wagerXp: number;
}

export type DuelStatus =
  | 'pending'
  | 'active'
  | 'completed'
  | 'declined'
  | 'expired'
  | 'cancelled';

export interface DuelParticipantProgress {
  userId: string;
  currentIndex: number;
  answers: Record<string, number>;
  questionTimesMs: Record<string, number>;
  correctCount: number;
  totalTimeMs: number;
  submitted: boolean;
  submittedAt: number | null;
  autoSubmittedReason?: 'completed' | 'timeout' | 'tab-switch' | 'window-blur' | 'exit';
}

export interface DuelMatch {
  id: string;
  challengerId: string;
  opponentId: string;
  topic: string;
  status: DuelStatus;
  createdAt: number;
  expiresAt: number;
  startedAt: number | null;
  questionIds: string[];
  secondsPerQuestion: number;
  wagerXp: number;
  challengerProgress: DuelParticipantProgress;
  opponentProgress: DuelParticipantProgress;
  winnerId: string | 'draw' | null;
  xpTransferred: number;
  settledAt: number | null;
}

/* ================= WEEKLY DASHBOARD SUMMARY ================= */

export interface UserWeeklySummary {
  weekStartIso: string;
  weekLabel: string;
  xpEarned: number;
  startQuestions: number;
  currentQuestions: number;
  startStreak: number;
  currentStreak: number;
  startTerritories: number;
  territoriesAcquired: number;
  currentTerritories: number;
  dismissedEndOfWeek: boolean;
}

export interface UserWeeklyTracker {
  activeWeek: UserWeeklySummary;
  completedWeeks: UserWeeklySummary[];
}

export type AdminSubTab =
  | 'introduction'
  | 'hall-of-fame'
  | 'ascension'
  | 'territories'
  | 'newspaper'
  | 'year-end'
  | 'system'
  | 'duel-bank'
  | 'live-quiz'
  | 'written-round'
  | 'live-updates'
  | 'users'
  | 'audit-log';

export type AdminAuditCategory =
  | 'users'
  | 'quizzes'
  | 'challenges'
  | 'territories'
  | 'system';

export type AdminAuditUndoPayload =
  | {
      kind: 'user-update';
      userId: string;
      prevPatch: Partial<DqrUser>;
    }
  | { kind: 'user-create'; userId: string }
  | { kind: 'user-delete'; snapshot: DqrUser }
  | {
      kind: 'quiz-save';
      quizId: string;
      prevQuiz: QuizRecord | null;
    }
  | { kind: 'quiz-delete'; snapshot: QuizRecord }
  | {
      kind: 'challenge-claim-review';
      claimId: string;
      prevClaim: ChallengeClaimRequest;
      prevChallengeCompletedBy: string[] | null;
      challengeId: string;
      targetUserId: string;
      prevUserXp: number | null;
    }
  | { kind: 'territories-save'; prevTerritories: Territory[] }
  | { kind: 'pin-reset'; userId: string }
  | { kind: 'non-reversible' };

export interface AdminAuditEntry {
  id: string;
  createdAt: number;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  category: AdminAuditCategory;
  actionLabel: string;
  summary: string;
  targetLabel?: string;
  reversible: boolean;
  undoPayload: AdminAuditUndoPayload;
  revertedAt?: number;
  revertedByUserId?: string;
  revertedByName?: string;
}

/* ================= WRITTEN SELECTION ROUND WORKSHEET ================= */

export interface WrittenWorksheetQuestion {
  id: string;
  kind: 'mcq' | 'written';
  prompt: string;
  marks: number;
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  answerLineCount?: number;
  modelAnswer?: string;
}

export interface WrittenWorksheet {
  id: string;
  title: string;
  subtitle: string;
  organization: string;
  examDate: string;
  durationMinutes: number;
  totalMarks: number;
  instructions: string;
  questions: WrittenWorksheetQuestion[];
  createdAt: number;
  updatedAt: number;
}

/* ================= LIVE QUIZ SLIDESHOW ARENA ================= */

export type LiveQuizRoundType =
  | 'general'
  | 'audio-visual'
  | 'do-or-die'
  | 'buzzer'
  | 'hint-buzzer'
  | 'rapid-fire'
  | 'gambling'
  | 'choose-your-own'
  | 'group-question';

export type LiveQuizCutsceneId =
  | 'science'
  | 'maths'
  | 'religion'
  | 'literature'
  | 'geography'
  | 'history'
  | 'sports'
  | 'current-affairs'
  | 'academic'
  | 'it'
  | 'choose-your-own'
  | 'group-question'
  | 'audio-visual'
  | 'do-or-die'
  | 'buzzer'
  | 'hint-buzzer'
  | 'rapid-fire'
  | 'gambling'
  | 'none';

export type LiveQuizIconPreset =
  | 'book'
  | 'atom'
  | 'sigma'
  | 'lotus'
  | 'quill'
  | 'globe'
  | 'sword'
  | 'sports'
  | 'bolt-heart'
  | 'classroom'
  | 'computer'
  | 'vote-ballot'
  | 'group-dance'
  | 'tv'
  | 'crosshair'
  | 'buzzer'
  | 'clue-buzzer'
  | 'bullets'
  | 'three-aces'
  | 'custom';

export type LiveQuizThemeId =
  | 'science'
  | 'maths'
  | 'religion'
  | 'literature'
  | 'geography'
  | 'history'
  | 'sports'
  | 'current-affairs'
  | 'academic'
  | 'audio-visual'
  | 'do-or-die'
  | 'buzzer'
  | 'hint-buzzer'
  | 'rapid-fire'
  | 'gambling'
  | 'power-48'
  | 'war-33'
  | 'atelier'
  | 'obsidian';

export type LiveQuizGamblingTier = 'silver' | 'gold' | 'diamond';

export type LiveQuizTypographyPreset =
  | 'royal-serif'
  | 'broadcast-sans'
  | 'cyber-mono';

export type LiveQuizProjectorLayout = 'cinema' | 'split' | 'sunlight';

export interface LiveQuizGamblingConfig {
  silverRight: number;
  silverWrong: number;
  goldRight: number;
  goldWrong: number;
  diamondRight: number;
  diamondWrong: number;
}

export interface LiveQuizCategoryItem {
  id: string;
  name: string;
  colorHex: string;
}

export interface LiveQuizMatchPair {
  id: string;
  left: string;
  right: string;
}

export interface LiveQuizTieBreakerQuestion {
  id: string;
  question: string;
  answer: string;
}

export interface LiveQuizHintItem {
  id: string;
  text: string;
  timerSec: number;
  marks: number;
}

export interface LiveQuizQuestion {
  id: string;
  question: string;
  answer: string;
  imageUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  options?: [string, string, string, string];
  correctOptionIndex?: 0 | 1 | 2 | 3;
  rightMarks?: number;
  wrongDeduction?: number;
  hints?: LiveQuizHintItem[];
  gamblingTier?: LiveQuizGamblingTier;
  categoryId?: string;
  questionFormat?: 'normal' | 'match-following';
  matchPairs?: LiveQuizMatchPair[];
}

export interface LiveQuizRapidQuestion {
  id: string;
  question: string;
  answer: string;
}

export interface LiveQuizRapidSet {
  id: string;
  name: string;
  questions: LiveQuizRapidQuestion[];
}

export interface LiveQuizRound {
  id: string;
  name: string;
  type: LiveQuizRoundType;
  iconPreset: LiveQuizIconPreset;
  customIconEmoji?: string;
  cutscene: LiveQuizCutsceneId;
  customCutsceneMediaUrl?: string;
  customCutsceneMediaType?: 'video' | 'image';
  customIntroAudioUrl?: string;
  customBgAudioUrl?: string;
  theme?: LiveQuizThemeId;
  rulesText?: string;
  buzzerHitMarks?: number[];
  chooseCategories?: LiveQuizCategoryItem[];
  ownMarks: number;
  passMarks: number;
  wrongDeduction: number;
  firstTeamSec: number;
  pass1Sec: number;
  pass2Sec: number;
  passOtherSec: number;
  rapidFireSec: number;
  gamblingConfig?: LiveQuizGamblingConfig;
  questions: LiveQuizQuestion[];
  rapidSets: LiveQuizRapidSet[];
}

export interface LiveQuizSoundboardItem {
  id: string;
  label: string;
  audioUrl: string;
  tone?: 'gold' | 'crimson' | 'emerald' | 'sky';
}

export interface LiveQuizShow {
  id: string;
  name: string;
  subtitle?: string;
  eventCrestUrl?: string;
  typographyPreset?: LiveQuizTypographyPreset;
  launchPin?: string;
  usedCount: number;
  createdAt: number;
  updatedAt: number;
  rounds: LiveQuizRound[];
}

export interface LiveQuizConfig {
  accessPin: string;
  customKbcAudioUrl?: string;
  intermissionAudioUrl?: string;
  intermissionAudioTitle?: string;
  defaultVolume: number;
  customSoundboard?: LiveQuizSoundboardItem[];
  tieBreakerQuestions?: LiveQuizTieBreakerQuestion[];
  stageDisplayStyle?: 'classic' | 'broadcast';
}

export interface LiveQuizAuditEntry {
  id: string;
  timestamp: number;
  roundId: string;
  roundName: string;
  roundType: LiveQuizRoundType | 'tie-breaker';
  questionNumber: number;
  questionText: string;
  officialAnswer: string;
  status: 'correct' | 'wrong' | 'unanswered' | 'ended' | 'skipped';
  teamId?: string;
  teamName: string;
  pointsDelta: number;
  timeTakenSec: number;
  passDepth?: number;
  passTrail?: string[];
  reactionMs?: number | null;
  gamblingTier?: LiveQuizGamblingTier;
  chosenOptionLabel?: string;
  lifelinesUsed?: string[];
  hintNumber?: number;
  rapidSetName?: string;
}

/* ================= DQR CONNECT MODULE ================= */

export type ConnectSectionId =
  | 'dashboard'
  | 'assignments'
  | 'chats'
  | 'members'
  | 'daily-quest'
  | 'settings'
  | 'admin';

export type ConnectAssignmentStatus =
  | 'not_issued'
  | 'issued'
  | 'in_progress'
  | 'submitted'
  | 'reviewed';

export interface ConnectAssignment {
  id: string;
  userId: string;
  title: string;
  instructions: string;
  questionCount: number;
  assignedDate: string; // YYYY-MM-DD
  dueAt: number; // issued/created + 25h in epoch ms
  imagePath: string | null;
  imageUrl: string | null;
  status: ConnectAssignmentStatus;
  issuedAt: number | null;
  issuedBy: string | null;
  xpAwarded: number;
  streakDelta: number;
  rewardTxId: string | null;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConnectSubmission {
  id: string;
  assignmentId: string;
  userId: string;
  answerText: string;
  imagePath: string | null;
  imageUrl: string | null;
  adminFeedback: string;
  reviewedBy: string | null;
  reviewedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export type ConnectQuestStatus =
  | 'active'
  | 'paused'
  | 'completed'
  | 'terminated';

export interface ConnectDailyQuest {
  id: string;
  userId: string;
  title: string;
  description: string;
  startingTarget: number;
  currentDailyTarget: number;
  dailyIncrement: number;
  overallGoal: number;
  totalCompleted: number;
  startDate: string; // YYYY-MM-DD
  expectedEndDate: string; // YYYY-MM-DD
  status: ConnectQuestStatus;
  completedAt: number | null;
  xpEarnedTotal: number;
  dailyWindowHours: number; // default 25
  dailyWindowStartedAt: number;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConnectQuestDailyProgress {
  id: string;
  questId: string;
  userId: string;
  progressDate: string; // YYYY-MM-DD
  targetCount: number;
  completedCount: number;
  completionPctCapped: number; // 0..100
  exceededBonus: number;
  windowExpiresAt: number;
  note: string;
  updatedBy: string;
  awardedQuestions?: number;
  xpAwarded?: number;
  streakDelta?: number;
  rewardTxId?: string | null;
  createdAt: number;
  updatedAt: number;
}

export type ConnectAuditActionType =
  | 'assignment_issued'
  | 'assignment_completed'
  | 'assignment_reviewed'
  | 'quest_created'
  | 'quest_daily_logged'
  | 'quest_daily_edited'
  | 'quest_status_changed'
  | 'quest_completed';

export interface ConnectProgressionAudit {
  id: string;
  userId: string;
  assignmentId?: string | null;
  questId?: string | null;
  actionType: ConnectAuditActionType;
  xpDelta: number;
  streakDelta: number;
  questionsDelta: number;
  previousValue: string;
  newValue: string;
  note: string;
  actorId: string;
  idempotencyKey?: string | null;
  createdAt: number;
}

export type ConnectConversationType = 'direct' | 'admin_dm' | 'global_group';

export interface ConnectConversation {
  id: string;
  type: ConnectConversationType;
  title: string | null;
  createdBy: string;
  directPairKey?: string | null;
  lastMessageAt: number | null;
  lastMessagePreview: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConnectParticipant {
  id: string;
  conversationId: string;
  userId: string;
  role: 'admin' | 'member' | UserRole;
  joinedAt: number;
  lastReadAt: number;
  muted: boolean;
  removedAt: number | null;
}

export interface ConnectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  replyToId: string | null;
  body: string;
  imagePath: string | null;
  imageUrl: string | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
  imageSizeBytes?: number | null;
  createdAt: number;
  expiresAt: number; // createdAt + 72h
  deletedAt: number | null;
  deletedBy: string | null;
}

export interface ConnectMessageReport {
  id: string;
  messageId: string;
  conversationId: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'actioned';
  adminNote: string;
  createdAt: number;
  reviewedAt: number | null;
  reviewedBy: string | null;
}

export interface ConnectBlock {
  blockerId: string;
  blockedId: string;
  createdAt: number;
}

export interface ConnectGlobalSettings {
  defaultQuestionCount: number;
  dailyWindowHours: number; // 25 hours
  messageExpirationHours: number; // 72 hours
  maxImageSizeMb: number;
}

export interface ConnectUserPreferences {
  userId: string;
  notifyMessages: boolean;
  notifyAssignments: boolean;
  notifyQuestReminders: boolean;
  notifyGlobalChat: boolean;
  updatedAt: number;
}

export interface ConnectStateBundle {
  settings: ConnectGlobalSettings;
  userPreferences: Record<string, ConnectUserPreferences>;
  conversations: ConnectConversation[];
  participants: ConnectParticipant[];
  messages: ConnectMessage[];
  reports: ConnectMessageReport[];
  blocks: ConnectBlock[];
  assignments: ConnectAssignment[];
  submissions: ConnectSubmission[];
  quests: ConnectDailyQuest[];
  questDailyProgress: ConnectQuestDailyProgress[];
  progressionAudit: ConnectProgressionAudit[];
}

/* ================= BUZZER REACTION SPEED TRAINER ================= */

export type ReflexMode = 'visual' | 'audio' | 'true-false';

export interface ReflexRecord {
  userId: string;
  mode: ReflexMode;
  bestMs: number;
  avgMs: number;
  accuracyPct: number;
  sessionsCompleted: number;
  updatedAt: number;
}
