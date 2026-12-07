import {
  LiveQuizCategoryItem,
  LiveQuizCutsceneId,
  LiveQuizGamblingConfig,
  LiveQuizIconPreset,
  LiveQuizProjectorLayout,
  LiveQuizQuestion,
  LiveQuizRapidSet,
  LiveQuizRoundType,
  LiveQuizThemeId,
  LiveQuizTypographyPreset,
} from '../types';

export const PROJECTOR_CHANNEL_NAME = 'dqr_live_quiz_projector_v1';
export const PROJECTOR_STORAGE_KEY = 'dqr_live_quiz_projector_snapshot_v1';

export type LiveTeamEmblemId =
  | 'shield'
  | 'crown'
  | 'flame'
  | 'zap'
  | 'compass'
  | 'star'
  | 'swords'
  | 'gem';

export const TEAM_COLOR_PRESETS: { hex: string; label: string }[] = [
  { hex: '#d4af37', label: 'Royal Gold' },
  { hex: '#38bdf8', label: 'Sky Blue' },
  { hex: '#34d399', label: 'Emerald' },
  { hex: '#fb7185', label: 'Crimson' },
  { hex: '#a78bfa', label: 'Amethyst' },
  { hex: '#fbbf24', label: 'Amber' },
  { hex: '#22d3ee', label: 'Cyan' },
  { hex: '#f97316', label: 'Solar Coral' },
];

export const TEAM_EMBLEM_PRESETS: { id: LiveTeamEmblemId; label: string }[] = [
  { id: 'shield', label: 'Shield' },
  { id: 'crown', label: 'Crown' },
  { id: 'flame', label: 'Flame' },
  { id: 'zap', label: 'Bolt' },
  { id: 'compass', label: 'Compass' },
  { id: 'star', label: 'Star' },
  { id: 'swords', label: 'Swords' },
  { id: 'gem', label: 'Gem' },
];

export interface LiveQuizProjectorTeam {
  id: string;
  name: string;
  colorHex?: string;
  emblem?: string;
  roundScores: Record<string, number>;
  manualAdjust: number;
  total: number;
  lifelines: {
    fiftyFifty: boolean;
    plusFifteen: boolean;
  };
}

export interface LiveQuizProjectorScoreDelta {
  id: string;
  teamId: string;
  teamName: string;
  delta: number;
  at: number;
}

export interface LiveBuzzerQueueEntry {
  teamId: string;
  teamName: string;
  rank: number;
  reactionMs: number;
  deltaMs: number;
  pressedAt: number;
  status: 'active' | 'queued' | 'wrong' | 'won';
}

export interface LiveQuizProjectorSnapshot {
  updatedAt: number;
  active: boolean;
  quizName: string;
  quizSubtitle?: string;
  quizEventCrestUrl?: string;
  typographyPreset?: LiveQuizTypographyPreset;
  projectorLayout?: LiveQuizProjectorLayout;
  stageDisplayStyle?: 'classic' | 'broadcast';
  viewMode:
    | 'hub'
    | 'cutscene'
    | 'bubbles'
    | 'gambling'
    | 'rapid-fire'
    | 'question'
    | 'leaderboard'
    | 'intermission';
  rounds: {
    id: string;
    name: string;
    type: LiveQuizRoundType;
    iconPreset: LiveQuizIconPreset;
    customIconEmoji?: string;
    isDone: boolean;
  }[];
  activeRound: {
    id: string;
    name: string;
    type: LiveQuizRoundType;
    cutscene: LiveQuizCutsceneId;
    customCutsceneMediaUrl?: string;
    customCutsceneMediaType?: 'video' | 'image';
    themeId: LiveQuizThemeId;
    ownMarks: number;
    passMarks: number;
    wrongDeduction: number;
    rulesText?: string;
    buzzerHitMarks?: number[];
    chooseCategories?: LiveQuizCategoryItem[];
    pass1Sec?: number;
    pass2Sec?: number;
    passOtherSec?: number;
    gamblingConfig?: LiveQuizGamblingConfig;
    questions: LiveQuizQuestion[];
    rapidFireSec: number;
    rapidSets: LiveQuizRapidSet[];
  } | null;
  usedQuestionMap: Record<
    string,
    Record<string, 'correct' | 'unanswered' | 'ended'>
  >;
  usedRapidSetIds: string[];
  highlightedQuestionId?: string | null;
  categoryVoteState?: {
    selectedCategoryId: string | null;
    highlightedCatId: string | null;
    isSpinning: boolean;
  } | null;
  groupAwardedTeamNames?: string[];
  activeQuestion: LiveQuizQuestion | null;
  activeBubbleNum: number;
  timerSec: number;
  timerMaxSec: number;
  timerRunning: boolean;
  answerRevealed: boolean;
  questionClosed: boolean;
  lockedInMcqOption: number | null;
  selectedMcqOption: number | null;
  eliminatedMcqIndices: number[];
  revealedHintCount: number;
  buzzedTeamName?: string;
  buzzerReactionMs?: number | null;
  buzzQueue?: LiveBuzzerQueueEntry[];
  lockedOutTeamIds?: string[];
  stageFeedback: { tone: 'correct' | 'sad' | 'buzzer'; text: string } | null;
  confettiTrigger: number;
  activeTurnTeamName?: string | null;
  activeTurnTeamColorHex?: string | null;
  activeTurnTeamEmblem?: string | null;
  nextTurnTeamName?: string | null;
  nextTurnTeamColorHex?: string | null;
  nextTurnTeamEmblem?: string | null;
  passDepth: number;
  direction: 'cw' | 'ccw';
  teams: LiveQuizProjectorTeam[];
  finaleMode: boolean;
  winnerSpotlight?: boolean;
  partyCode?: string;
  qrRoomCode?: string;
  qrDataUrl?: string;
  showQrOnProjector?: boolean;
  scoreDeltas?: LiveQuizProjectorScoreDelta[];
  intermission?: {
    active: boolean;
    title: string;
    subtitle: string;
    remainingSec: number;
    totalSec: number;
    running: boolean;
    musicEnabled?: boolean;
    audioUrl?: string;
    audioTitle?: string;
  } | null;
  rapidState: {
    started: boolean;
    finished: boolean;
    setName: string;
    teamName: string;
    qIdx: number;
    totalQ: number;
    remainingInQueue?: number;
    skippedCount?: number;
    loopingSkipped?: boolean;
    currentQuestion: string;
    results: {
      index: number;
      question: string;
      answer: string;
      status: 'right' | 'wrong' | 'skipped';
    }[];
  } | null;
  tieBreaker: {
    active: boolean;
    teamNames: string[];
    question: string;
    timerSec: number;
    winnerName?: string | null;
    answerRevealed?: boolean;
    answer?: string;
  } | null;
}

export function getTypographyClasses(preset?: LiveQuizTypographyPreset): {
  heading: string;
  question: string;
} {
  switch (preset) {
    case 'broadcast-sans':
      return {
        heading: 'font-sans tracking-tight uppercase',
        question: 'font-sans tracking-tight',
      };
    case 'cyber-mono':
      return {
        heading: 'font-mono tracking-wider uppercase',
        question: 'font-mono tracking-tight',
      };
    case 'royal-serif':
    default:
      return {
        heading: 'font-display tracking-wide',
        question: 'font-sans',
      };
  }
}

export function broadcastProjectorSnapshot(
  snapshot: LiveQuizProjectorSnapshot
) {
  try {
    localStorage.setItem(PROJECTOR_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      ch.postMessage(snapshot);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function readStoredProjectorSnapshot(): LiveQuizProjectorSnapshot | null {
  try {
    const raw = localStorage.getItem(PROJECTOR_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LiveQuizProjectorSnapshot;
  } catch {
    return null;
  }
}
