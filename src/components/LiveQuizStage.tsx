import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  Clock,
  Coffee,
  Copy,
  Dices,
  Download,
  Eye,
  EyeOff,
  Flag,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Music,
  Play,
  Printer,
  QrCode,
  Radio,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Split,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  LiveQuizAuditEntry,
  LiveQuizConfig,
  LiveQuizProjectorLayout,
  LiveQuizQuestion,
  LiveQuizRound,
  LiveQuizShow,
} from '../types';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { liveQuizAudio } from '../utils/liveQuizAudio';
import {
  DEFAULT_TIE_BREAKER_BANK,
  getDefaultRoundRules,
} from '../utils/liveQuizRules';
import {
  downloadLiveMatchReportPng,
  downloadLiveWinnerCertificatePng,
  resolveShowStats,
} from '../utils/liveQuizExport';
import {
  broadcastProjectorSnapshot,
  getTypographyClasses,
  LiveBuzzerQueueEntry,
  LiveQuizProjectorScoreDelta,
  LiveQuizProjectorSnapshot,
  TEAM_COLOR_PRESETS,
  TEAM_EMBLEM_PRESETS,
} from '../utils/liveQuizProjector';
import {
  endLivePartySession,
  getSanitizedAudienceSnapshot,
  publishLivePartySession,
  publishLivePartySnapshot,
} from '../utils/liveQuizAudience';
import {
  formatRoundStakesSummary,
  LiveQuizCutsceneOverlay,
  LiveRoundEmblem,
  MinecraftTierIcon,
} from './LiveQuizCutscenes';
import { LiveQuizAuditModal } from './LiveQuizAuditModal';
import type { LiveBuzzerRoomState } from './LiveQuizPhoneBuzzer';
import {
  getThemeMeta,
  LiveQuizThemeBackdrop,
  resolveThemeForRound,
} from './LiveQuizThemes';
import {
  AmbientSoundwaveBar,
  BroadcastCountdownRing,
  FastestFingerQueuePanel,
  FinalFiveSecondEdgePulse,
  FloatingCrystalBubble,
  GamblingTierVaults,
  HolographicTeamTurnHud,
  IntermissionLobbyOverlay,
  LiveQuizBroadcastHud,
  LiveQuizRulesCard,
  LiveTeamCrestBadge,
  LuminousLeaderboardView,
  McqWaxStampOption,
  OfficialAnswerFlipCard,
  QuestionStageSpotlightCard,
  resolveGamblingStakes,
  ScoreDeltaPopupBar,
  StageTransitionCurtain,
  TeamEmblemIcon,
  WinnerColumnSpotlightBeam,
} from './LiveQuizVisualPrimitives';
import { VictoryBurst } from './VictoryBurst';

interface LiveTeam {
  id: string;
  name: string;
  colorHex: string;
  emblem: string;
  roundScores: Record<string, number>;
  manualAdjust: number;
  lifelines: {
    fiftyFifty: boolean;
    plusFifteen: boolean;
  };
}

interface LiveQuizStageProps {
  quiz: LiveQuizShow;
  config: LiveQuizConfig;
  onExit: () => void;
}

const ROUND_TYPE_LABELS: Record<LiveQuizRound['type'], string> = {
  general: 'General Round',
  'audio-visual': 'Audio Visual Round',
  'do-or-die': 'Do or Die Round',
  buzzer: 'Normal Buzzer Round',
  'hint-buzzer': 'Hint Buzzer Round',
  'rapid-fire': 'Rapid Fire Round',
  gambling: 'Gambling Round',
  'choose-your-own': 'Choose Your Own Round',
  'group-question': 'Group Question Round',
};

function toYoutubeEmbedUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&autoplay=1`;
  }
  return null;
}

function getTeamTotal(team: LiveTeam): number {
  const roundSum = Object.values(team.roundScores).reduce(
    (sum, val) => sum + (Number.isFinite(val) ? val : 0),
    0
  );
  return roundSum + (team.manualAdjust || 0);
}

export function LiveQuizStage({ quiz, config, onExit }: LiveQuizStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const lockTimerRef = useRef<number | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audienceViewMode, setAudienceViewMode] = useState(false);

  // Teams & session scoring
  const [teams, setTeams] = useState<LiveTeam[]>([]);
  const [teamSetupOpen, setTeamSetupOpen] = useState(false);
  const [pendingRoundAfterSetup, setPendingRoundAfterSetup] =
    useState<LiveQuizRound | null>(null);
  const [draftTeamCount, setDraftTeamCount] = useState(4);
  const [draftTeamNames, setDraftTeamNames] = useState<string[]>([
    'Team Alpha',
    'Team Beta',
    'Team Gamma',
    'Team Delta',
    'Team Epsilon',
    'Team Zeta',
    'Team Eta',
    'Team Theta',
  ]);
  const [draftTeamColors, setDraftTeamColors] = useState<string[]>(() =>
    TEAM_COLOR_PRESETS.map((c) => c.hex)
  );
  const [draftTeamEmblems, setDraftTeamEmblems] = useState<string[]>(() =>
    TEAM_EMBLEM_PRESETS.map((e) => e.id)
  );

  // Navigation & overlays inside the stage
  const [activeRoundId, setActiveRoundId] = useState<string | null>(null);
  const [completedRoundIds, setCompletedRoundIds] = useState<string[]>([]);
  const [cutsceneRound, setCutsceneRound] = useState<LiveQuizRound | null>(
    null
  );
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [finaleMode, setFinaleMode] = useState(false);
  const [winnerSpotlight, setWinnerSpotlight] = useState(false);
  const [editScoreMode, setEditScoreMode] = useState(false);

  // Direction & shared question tracking
  const [direction, setDirection] = useState<'cw' | 'ccw'>('cw');
  const [baseTurnIdx, setBaseTurnIdx] = useState(0);
  const [usedQuestionMap, setUsedQuestionMap] = useState<
    Record<string, Record<string, 'correct' | 'unanswered' | 'ended'>>
  >({});
  const [usedRapidSetMap, setUsedRapidSetMap] = useState<
    Record<string, string[]>
  >({});

  // Active question runtime state
  const [activeQuestion, setActiveQuestion] =
    useState<LiveQuizQuestion | null>(null);
  const [activeBubbleNum, setActiveBubbleNum] = useState<number>(1);
  const [turnIndex, setTurnIndex] = useState(0);
  const [passDepth, setPassDepth] = useState(0);
  const [timerSec, setTimerSec] = useState(30);
  const [timerMaxSec, setTimerMaxSec] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [questionClosed, setQuestionClosed] = useState(false);
  const [stageFeedback, setStageFeedback] = useState<{
    tone: 'correct' | 'sad' | 'buzzer';
    text: string;
  } | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  // Do or Die state + Lifelines + Lock-In Drama
  const [selectedMcqOption, setSelectedMcqOption] = useState<number | null>(
    null
  );
  const [lockedInMcqOption, setLockedInMcqOption] = useState<number | null>(
    null
  );
  const [eliminatedMcqIndices, setEliminatedMcqIndices] = useState<number[]>(
    []
  );

  // Buzzer / Hint Buzzer state & Fastest-Finger Queue
  const [buzzedTeamId, setBuzzedTeamId] = useState<string>('');
  const [lockedOutTeamIds, setLockedOutTeamIds] = useState<string[]>([]);
  const [buzzQueue, setBuzzQueue] = useState<LiveBuzzerQueueEntry[]>([]);
  const buzzQueueRef = useRef<LiveBuzzerQueueEntry[]>([]);
  const [revealedHintCount, setRevealedHintCount] = useState(1);

  // Rapid Fire state + Skip/Loop-Back Queue
  const [activeRapidSetId, setActiveRapidSetId] = useState<string | null>(null);
  const [rapidTeamId, setRapidTeamId] = useState<string>('');
  const [rapidQIdx, setRapidQIdx] = useState(0);
  const [rapidQueue, setRapidQueue] = useState<number[]>([]);
  const [rapidSkippedIndices, setRapidSkippedIndices] = useState<number[]>([]);
  const [rapidStarted, setRapidStarted] = useState(false);
  const [rapidFinished, setRapidFinished] = useState(false);
  const [rapidResults, setRapidResults] = useState<
    {
      index: number;
      question: string;
      answer: string;
      status: 'right' | 'wrong' | 'skipped';
    }[]
  >([]);

  // Sudden-Death Tie-Breaker state (reads editable bank from config)
  const effectiveTieBank = useMemo(
    () =>
      config.tieBreakerQuestions && config.tieBreakerQuestions.length > 0
        ? config.tieBreakerQuestions
        : DEFAULT_TIE_BREAKER_BANK,
    [config.tieBreakerQuestions]
  );
  const [tieOpen, setTieOpen] = useState(false);
  const [tieTeamIds, setTieTeamIds] = useState<string[]>([]);
  const [tieQuestionIdx, setTieQuestionIdx] = useState(0);
  const [tieQuestionText, setTieQuestionText] = useState(
    () => effectiveTieBank[0]?.question || DEFAULT_TIE_BREAKER_BANK[0].question
  );
  const [tieAnswerText, setTieAnswerText] = useState(
    () => effectiveTieBank[0]?.answer || DEFAULT_TIE_BREAKER_BANK[0].answer
  );
  const [tieAnswerRevealed, setTieAnswerRevealed] = useState(false);
  const [tieTimerSec, setTieTimerSec] = useState(15);
  const [tieTimerRunning, setTieTimerRunning] = useState(false);
  const [tieBuzzedId, setTieBuzzedId] = useState('');
  const [tieEliminatedIds, setTieEliminatedIds] = useState<string[]>([]);
  const [tieWinnerName, setTieWinnerName] = useState<string | null>(null);

  // Design 3: Curtain Wipe
  const [curtainState, setCurtainState] = useState<{
    key: string;
    roundName: string;
    accentHex: string;
  } | null>(null);
  const curtainTimerRef = useRef<number | null>(null);

  // Feature Upgrade 6: Smart Random Orb Picker
  const [highlightedQuestionId, setHighlightedQuestionId] = useState<
    string | null
  >(null);
  const [isSpinningOrb, setIsSpinningOrb] = useState(false);
  const spinTimerRef = useRef<number | null>(null);

  // Rules Modal, Host-Only Peek, Choose Your Own Voting, Group Question Multi-Award
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [hostPeekAnswer, setHostPeekAnswer] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [highlightedCatId, setHighlightedCatId] = useState<string | null>(null);
  const [isSpinningCat, setIsSpinningCat] = useState(false);
  const catSpinTimerRef = useRef<number | null>(null);
  const [groupCheckedTeamIds, setGroupCheckedTeamIds] = useState<string[]>([]);
  const [groupAwardedTeamNames, setGroupAwardedTeamNames] = useState<string[]>([]);

  // New Feature 1: Phone-Connected QR Buzzers
  const [qrRoomCode] = useState(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQrOnProjector, setShowQrOnProjector] = useState(false);
  const [copiedQrLink, setCopiedQrLink] = useState(false);
  const [connectedPhoneMap, setConnectedPhoneMap] = useState<
    Record<string, number>
  >({});
  const [buzzerReactionMs, setBuzzerReactionMs] = useState<number | null>(null);
  const buzzerChannelRef = useRef<RealtimeChannel | null>(null);
  const partyChannelRef = useRef<RealtimeChannel | null>(null);
  const questionOpenedAtRef = useRef<number>(0);
  const seenPressIdsRef = useRef<Set<string>>(new Set());

  // Task 2: Read-Only Audience View Live Party Code & Room Sync
  const [partyCode, setPartyCode] = useState(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );
  const partyCodeRef = useRef(partyCode);
  partyCodeRef.current = partyCode;
  const [audienceCount, setAudienceCount] = useState(0);
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [partyModalTab, setPartyModalTab] = useState<'audience' | 'buzzer'>('audience');
  const [copiedPartyCode, setCopiedPartyCode] = useState(false);
  const [copiedPartyLink, setCopiedPartyLink] = useState(false);
  const [audienceQrDataUrl, setAudienceQrDataUrl] = useState('');
  const latestSnapshotRef = useRef<LiveQuizProjectorSnapshot | null>(null);
  const lastPartyPushRef = useRef<{ ts: number; structuralKey: string }>({
    ts: 0,
    structuralKey: '',
  });
  const partyExitedExplicitlyRef = useRef(false);
  const lockedOutTeamIdsRef = useRef<string[]>([]);
  lockedOutTeamIdsRef.current = lockedOutTeamIds;

  // New Feature 9: Report & Certificates Modal
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // New Feature 7: Intermission / Break Lobby Screen
  const [intermissionOpen, setIntermissionOpen] = useState(false);
  const [soundboardOpen, setSoundboardOpen] = useState(false);
  const [intermissionTitle, setIntermissionTitle] = useState(
    'Short Intermission — Back Soon!'
  );
  const [intermissionSubtitle, setIntermissionSubtitle] = useState(
    'Enjoy a quick break & check the live championship standings.'
  );
  const [intermissionSec, setIntermissionSec] = useState(180);
  const [intermissionTotalSec, setIntermissionTotalSec] = useState(180);
  const [intermissionRunning, setIntermissionRunning] = useState(false);
  const [intermissionMusic, setIntermissionMusic] = useState(true);

  // Feature Upgrade 9: Projector Layout Preset
  const [projectorLayout, setProjectorLayout] =
    useState<LiveQuizProjectorLayout>('cinema');

  // Feature Upgrade 10: Live Orb Shuffle Order per round
  const [stageOrderMap, setStageOrderMap] = useState<
    Record<string, LiveQuizQuestion[]>
  >({});

  // New Feature 10: Question-by-Question Replay & Audit Log
  const [auditLog, setAuditLog] = useState<LiveQuizAuditEntry[]>([]);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [activePassTrail, setActivePassTrail] = useState<string[]>([]);
  const [activeLifelinesUsed, setActiveLifelinesUsed] = useState<string[]>([]);
  const [scoreDeltas, setScoreDeltas] = useState<LiveQuizProjectorScoreDelta[]>(
    []
  );
  const teamsRef = useRef(teams);
  teamsRef.current = teams;
  const rapidStartedAtRef = useRef<number>(0);
  const scoreDeltaTimersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const timers = scoreDeltaTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const pushAuditEntry = useCallback(
    (entry: Omit<LiveQuizAuditEntry, 'id' | 'timestamp'>) => {
      const now = Date.now();
      setAuditLog((prev) => [
        ...prev,
        {
          ...entry,
          id: `audit-${now}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: now,
        },
      ]);
    },
    []
  );

  const getElapsedSec = useCallback(() => {
    if (!questionOpenedAtRef.current) return 0;
    return Math.max(
      1,
      Math.round((Date.now() - questionOpenedAtRef.current) / 1000)
    );
  }, []);

  const activeRound = useMemo(
    () => quiz.rounds.find((r) => r.id === activeRoundId) || null,
    [quiz.rounds, activeRoundId]
  );

  const activeRapidSet = useMemo(() => {
    if (!activeRound || !activeRapidSetId) return null;
    return (
      activeRound.rapidSets.find((s) => s.id === activeRapidSetId) || null
    );
  }, [activeRound, activeRapidSetId]);

  const rankedTeams = useMemo(() => {
    return [...teams]
      .map((t) => ({ ...t, total: getTeamTotal(t) }))
      .sort((a, b) => b.total - a.total);
  }, [teams]);

  const hasTopTie = useMemo(() => {
    if (rankedTeams.length < 2) return false;
    const topScore = rankedTeams[0].total;
    if (rankedTeams.filter((t) => t.total === topScore).length >= 2) return true;
    // Also detect ties in Top 3 podium spots
    const scoresTop3 = rankedTeams.slice(0, 3).map((t) => t.total);
    return new Set(scoresTop3).size < scoresTop3.length;
  }, [rankedTeams]);

  const typo = useMemo(
    () => getTypographyClasses(quiz.typographyPreset),
    [quiz.typographyPreset]
  );

  // Initialize Web Audio volume + native fullscreen attempt on mount
  useEffect(() => {
    liveQuizAudio.setVolume(config.defaultVolume ?? 0.72);
    liveQuizAudio.setMuted(false);

    const el = stageRef.current || document.documentElement;
    if (el && el.requestFullscreen) {
      el.requestFullscreen()
        .then(() => setIsNativeFullscreen(true))
        .catch(() => setIsNativeFullscreen(false));
    }

    const handleFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
      if (curtainTimerRef.current) window.clearTimeout(curtainTimerRef.current);
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      if (catSpinTimerRef.current) window.clearTimeout(catSpinTimerRef.current);
      liveQuizAudio.stopAll();
      broadcastProjectorSnapshot({
        updatedAt: Date.now(),
        active: false,
        quizName: quiz.name,
        viewMode: 'hub',
        rounds: [],
        activeRound: null,
        usedQuestionMap: {},
        usedRapidSetIds: [],
        activeQuestion: null,
        activeBubbleNum: 1,
        timerSec: 0,
        timerMaxSec: 30,
        timerRunning: false,
        answerRevealed: false,
        questionClosed: false,
        lockedInMcqOption: null,
        selectedMcqOption: null,
        eliminatedMcqIndices: [],
        revealedHintCount: 1,
        stageFeedback: null,
        confettiTrigger: 0,
        passDepth: 0,
        direction: 'cw',
        teams: [],
        finaleMode: false,
        rapidState: null,
        tieBreaker: null,
      });
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [config.defaultVolume, quiz.name]);

  const buzzerJoinUrl = useMemo(() => {
    if (typeof window === 'undefined') return `?buzzer=${qrRoomCode}`;
    return `${window.location.origin}${window.location.pathname}?buzzer=${qrRoomCode}`;
  }, [qrRoomCode]);

  const audienceWatchUrl = useMemo(() => {
    if (typeof window === 'undefined') return `?party=${partyCode}`;
    return `${window.location.origin}${window.location.pathname}?party=${partyCode}`;
  }, [partyCode]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(buzzerJoinUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#090b16', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [buzzerJoinUrl]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(audienceWatchUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#090b16', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setAudienceQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [audienceWatchUrl]);

  const handleRegeneratePartyCode = () => {
    const oldCode = partyCode;
    const nextCode = String(Math.floor(100000 + Math.random() * 900000));
    void endLivePartySession(oldCode);
    setPartyCode(nextCode);
  };

  const toggleNativeFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      const el = stageRef.current || document.documentElement;
      el?.requestFullscreen?.().catch(() => {});
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    liveQuizAudio.setMuted(next);
  };

  const handleExitStage = () => {
    partyExitedExplicitlyRef.current = true;
    liveQuizAudio.stopAll();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    void endLivePartySession(partyCode);
    onExit();
  };

  const finishRapidFireRun = useCallback(
    (overrideSkippedIndices?: number[]) => {
      liveQuizAudio.stopKbcSuspense();
      setTimerRunning(false);
      setRapidFinished(true);
      setRapidStarted(false);
      if (activeRound && activeRapidSetId) {
        setUsedRapidSetMap((prev) => ({
          ...prev,
          [activeRound.id]: [
            ...(prev[activeRound.id] || []),
            activeRapidSetId,
          ],
        }));
      }
      const remainingSkipped = overrideSkippedIndices ?? rapidSkippedIndices;
      if (activeRound && activeRapidSet && remainingSkipped.length > 0) {
        const teamName =
          teams.find((t) => t.id === rapidTeamId)?.name || 'Team';
        const elapsed = rapidStartedAtRef.current
          ? Math.max(1, Math.round((Date.now() - rapidStartedAtRef.current) / 1000))
          : activeRound.rapidFireSec || 60;
        remainingSkipped.forEach((sIdx) => {
          const sq = activeRapidSet.questions[sIdx];
          if (!sq) return;
          pushAuditEntry({
            roundId: activeRound.id,
            roundName: activeRound.name,
            roundType: 'rapid-fire',
            questionNumber: sIdx + 1,
            questionText: sq.question,
            officialAnswer: sq.answer,
            status: 'skipped',
            teamId: rapidTeamId,
            teamName,
            pointsDelta: 0,
            timeTakenSec: elapsed,
            rapidSetName: activeRapidSet.name,
          });
        });
      }
    },
    [
      activeRound,
      activeRapidSetId,
      activeRapidSet,
      rapidSkippedIndices,
      teams,
      rapidTeamId,
      pushAuditEntry,
    ]
  );

  // Countdown tick engine
  useEffect(() => {
    if (!timerRunning) return;
    if (timerSec <= 0) {
      setTimerRunning(false);
      liveQuizAudio.stopKbcSuspense();
      liveQuizAudio.playTimeUpGong();
      if (activeRound?.type === 'rapid-fire' && rapidStarted && !rapidFinished) {
        finishRapidFireRun();
      } else {
        setStageFeedback({
          tone: 'sad',
          text:
            activeRound?.type === 'do-or-die' || activeRound?.type === 'gambling'
              ? 'Time Up! Select Wrong or End Question.'
              : 'Time Up! Host may Pass or End Question.',
        });
      }
      return;
    }

    const id = window.setTimeout(() => {
      const nextSec = timerSec - 1;
      setTimerSec(nextSec);
      if (nextSec > 0 && nextSec <= 5) {
        liveQuizAudio.playUrgentTick(nextSec);
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerRunning, timerSec, activeRound?.type, rapidStarted, rapidFinished, finishRapidFireRun]);

  // Intermission Break Lobby Timer + Ambient Music
  useEffect(() => {
    if (intermissionOpen && intermissionMusic && !muted) {
      liveQuizAudio.warmUp();
      liveQuizAudio.startLobbyAmbient(config.intermissionAudioUrl);
    } else {
      liveQuizAudio.stopLobbyAmbient();
    }
    return () => {
      liveQuizAudio.stopLobbyAmbient();
    };
  }, [intermissionOpen, intermissionMusic, muted, config.intermissionAudioUrl]);

  useEffect(() => {
    if (!intermissionOpen || !intermissionRunning) return;
    if (intermissionSec <= 0) {
      setIntermissionRunning(false);
      liveQuizAudio.playTimeUpGong();
      return;
    }
    const id = window.setTimeout(() => {
      setIntermissionSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [intermissionOpen, intermissionRunning, intermissionSec]);

  // Sudden-Death Tie-Breaker countdown
  useEffect(() => {
    if (!tieOpen || !tieTimerRunning || tieWinnerName) return;
    if (tieTimerSec <= 0) {
      setTieTimerRunning(false);
      liveQuizAudio.stopKbcSuspense();
      liveQuizAudio.playTimeUpGong();
      return;
    }
    const id = window.setTimeout(() => {
      const next = tieTimerSec - 1;
      setTieTimerSec(next);
      if (next > 0 && next <= 5) liveQuizAudio.playUrgentTick(next);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [tieOpen, tieTimerRunning, tieTimerSec, tieWinnerName]);

  // Helper to push animated Broadcast HUD score delta popup
  const pushScoreDelta = useCallback(
    (teamId: string, teamName: string, delta: number) => {
      if (!delta) return;
      const id = `sd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const entry: LiveQuizProjectorScoreDelta = {
        id,
        teamId,
        teamName,
        delta,
        at: Date.now(),
      };
      setScoreDeltas((prev) => [...prev.slice(-4), entry]);
      const timerId = window.setTimeout(() => {
        scoreDeltaTimersRef.current.delete(timerId);
        setScoreDeltas((prev) => prev.filter((item) => item.id !== id));
      }, 3900);
      scoreDeltaTimersRef.current.add(timerId);
    },
    []
  );

  // Helper to update a team's points for the active round
  const awardTeamPoints = useCallback(
    (teamId: string, roundId: string, delta: number) => {
      const targetTeam = teamsRef.current.find((t) => t.id === teamId);
      if (targetTeam && delta !== 0) {
        pushScoreDelta(targetTeam.id, targetTeam.name, delta);
      }
      setTeams((prev) =>
        prev.map((t) => {
          if (t.id !== teamId) return t;
          const prevVal = t.roundScores[roundId] || 0;
          return {
            ...t,
            roundScores: {
              ...t.roundScores,
              [roundId]: prevVal + delta,
            },
          };
        })
      );
    },
    [pushScoreDelta]
  );

  const getNextTeamIndex = useCallback(
    (fromIndex: number) => {
      if (teams.length === 0) return 0;
      const step = direction === 'cw' ? 1 : -1;
      return (fromIndex + step + teams.length) % teams.length;
    },
    [teams.length, direction]
  );

  const resetActiveQuestionState = useCallback(() => {
    if (lockTimerRef.current) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    if (spinTimerRef.current) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    setIsSpinningOrb(false);
    setHighlightedQuestionId(null);
    liveQuizAudio.stopKbcSuspense();
    setActiveQuestion(null);
    setTimerRunning(false);
    setAnswerRevealed(false);
    setQuestionClosed(false);
    setStageFeedback(null);
    setSelectedMcqOption(null);
    setLockedInMcqOption(null);
    setEliminatedMcqIndices([]);
    setBuzzedTeamId('');
    setBuzzerReactionMs(null);
    lockedOutTeamIdsRef.current = [];
    setLockedOutTeamIds([]);
    buzzQueueRef.current = [];
    setBuzzQueue([]);
    seenPressIdsRef.current.clear();
    setRevealedHintCount(1);
    setPassDepth(0);
    setHostPeekAnswer(false);
    setGroupCheckedTeamIds([]);
    setGroupAwardedTeamNames([]);
  }, []);

  const resolveRoundBgAudio = useCallback(
    (round?: LiveQuizRound | null) =>
      round?.customBgAudioUrl?.trim() || config.customKbcAudioUrl,
    [config.customKbcAudioUrl]
  );

  const enterRoundAfterSetup = useCallback(
    (round: LiveQuizRound) => {
      resetActiveQuestionState();
      setSelectedCategoryId(null);
      setHighlightedCatId(null);
      setIsSpinningCat(false);
      setActiveRapidSetId(null);
      setRapidStarted(false);
      setRapidFinished(false);
      setRapidResults([]);

      const themeMeta = getThemeMeta(resolveThemeForRound(round));
      if (curtainTimerRef.current) window.clearTimeout(curtainTimerRef.current);
      setCurtainState({
        key: `${round.id}-${Date.now()}`,
        roundName: round.name,
        accentHex: themeMeta.accentHex,
      });
      curtainTimerRef.current = window.setTimeout(() => {
        setCurtainState(null);
      }, 1100);

      setActiveRoundId(round.id);
      if (round.cutscene !== 'none' || round.customCutsceneMediaUrl) {
        liveQuizAudio.playCutsceneSfx(round.customIntroAudioUrl, themeMeta.id);
        setCutsceneRound(round);
      }
    },
    [resetActiveQuestionState]
  );

  const handleSelectRoundFromHub = (round: LiveQuizRound) => {
    liveQuizAudio.warmUp();
    if (teams.length === 0) {
      setPendingRoundAfterSetup(round);
      setTeamSetupOpen(true);
      return;
    }
    enterRoundAfterSetup(round);
  };

  const handleConfirmTeams = () => {
    liveQuizAudio.warmUp();
    const cleanCount = Math.max(2, Math.min(8, draftTeamCount));
    const nextTeams: LiveTeam[] = Array.from({ length: cleanCount }).map(
      (_, idx) => {
        const existing = teams[idx];
        const fallbackName = `Team ${String.fromCharCode(65 + idx)}`;
        const entered = (draftTeamNames[idx] || '').trim() || fallbackName;
        const chosenColor =
          draftTeamColors[idx] ||
          TEAM_COLOR_PRESETS[idx % TEAM_COLOR_PRESETS.length].hex;
        const chosenEmblem =
          draftTeamEmblems[idx] ||
          TEAM_EMBLEM_PRESETS[idx % TEAM_EMBLEM_PRESETS.length].id;
        return existing
          ? {
              ...existing,
              name: entered,
              colorHex: chosenColor,
              emblem: chosenEmblem,
            }
          : {
              id: `team-${idx + 1}-${Date.now()}`,
              name: entered,
              colorHex: chosenColor,
              emblem: chosenEmblem,
              roundScores: {},
              manualAdjust: 0,
              lifelines: { fiftyFifty: true, plusFifteen: true },
            };
      }
    );
    setTeams(nextTeams);
    setTeamSetupOpen(false);
    if (pendingRoundAfterSetup) {
      const target = pendingRoundAfterSetup;
      setPendingRoundAfterSetup(null);
      enterRoundAfterSetup(target);
    }
  };

  const openTeamEditorAnytime = () => {
    if (teams.length > 0) {
      setDraftTeamCount(teams.length);
      setDraftTeamNames((prev) => {
        const copy = [...prev];
        teams.forEach((t, idx) => {
          copy[idx] = t.name;
        });
        return copy;
      });
      setDraftTeamColors((prev) => {
        const copy = [...prev];
        teams.forEach((t, idx) => {
          copy[idx] = t.colorHex || copy[idx];
        });
        return copy;
      });
      setDraftTeamEmblems((prev) => {
        const copy = [...prev];
        teams.forEach((t, idx) => {
          copy[idx] = t.emblem || copy[idx];
        });
        return copy;
      });
    }
    setPendingRoundAfterSetup(null);
    setTeamSetupOpen(true);
  };

  const getPassDurationForDepth = (round: LiveQuizRound, depth: number) => {
    if (depth <= 0) return round.firstTeamSec || 30;
    if (depth === 1) return round.pass1Sec || 20;
    if (depth === 2) return round.pass2Sec || 15;
    return round.passOtherSec || 10;
  };

  const handleOpenBubbleQuestion = useCallback(
    (round: LiveQuizRound, q: LiveQuizQuestion, bubbleNumber: number) => {
      liveQuizAudio.warmUp();
      resetActiveQuestionState();
      setActiveQuestion(q);
      setActiveBubbleNum(bubbleNumber);
      setPassDepth(0);
      const startTurn = baseTurnIdx % Math.max(1, teams.length);
      setTurnIndex(startTurn);
      const startTeamName = teams[startTurn]?.name;
      setActivePassTrail(startTeamName ? [startTeamName] : []);
      setActiveLifelinesUsed([]);
      questionOpenedAtRef.current = Date.now();

      let initialTime = round.firstTeamSec || 30;
      if (round.type === 'hint-buzzer') {
        const firstHint = q.hints && q.hints[0];
        initialTime = firstHint ? firstHint.timerSec : round.firstTeamSec || 15;
        setRevealedHintCount(1);
      }
      setTimerSec(initialTime);
      setTimerMaxSec(initialTime);
      setTimerRunning(true);
      liveQuizAudio.startKbcSuspense(resolveRoundBgAudio(round));
    },
    [resetActiveQuestionState, baseTurnIdx, teams, resolveRoundBgAudio]
  );

  const getRoundOrderedQuestions = useCallback(
    (round: LiveQuizRound) =>
      (stageOrderMap[round.id] || round.questions).slice(0, 32),
    [stageOrderMap]
  );

  // Feature Upgrade 10: Shuffle unanswered crystal orbs cleanly in-place
  const handleShuffleStageOrbs = (round: LiveQuizRound) => {
    if (isSpinningOrb) return;
    const currentList = getRoundOrderedQuestions(round);
    const roundUsed = usedQuestionMap[round.id] || {};
    const unusedItems = currentList.filter((q) => !roundUsed[q.id]);
    if (unusedItems.length < 2) return;

    const shuffledUnused = [...unusedItems];
    for (let i = shuffledUnused.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledUnused[i], shuffledUnused[j]] = [
        shuffledUnused[j],
        shuffledUnused[i],
      ];
    }
    let uPtr = 0;
    const merged = currentList.map((q) => {
      if (roundUsed[q.id]) return q;
      const replacement = shuffledUnused[uPtr];
      uPtr += 1;
      return replacement;
    });

    liveQuizAudio.playSpinTick(2);
    setStageOrderMap((prev) => ({ ...prev, [round.id]: merged }));
  };

  // Feature Upgrade 6: Smart Random Question Picker ("Spin the Wheel" Orb)
  const handleSpinRandomOrb = (round: LiveQuizRound) => {
    if (isSpinningOrb) return;
    const roundQs = getRoundOrderedQuestions(round);
    const roundUsed = usedQuestionMap[round.id] || {};
    const available = roundQs
      .map((q, idx) => ({ q, bubbleNum: idx + 1 }))
      .filter((item) => !roundUsed[item.q.id]);

    if (available.length === 0) return;
    if (available.length === 1) {
      handleOpenBubbleQuestion(round, available[0].q, available[0].bubbleNum);
      return;
    }

    liveQuizAudio.warmUp();
    setIsSpinningOrb(true);

    const target = available[Math.floor(Math.random() * available.length)];
    const steps: { q: LiveQuizQuestion; bubbleNum: number }[] = [];
    const totalHops = 14 + Math.floor(Math.random() * 5);
    for (let i = 0; i < totalHops; i++) {
      steps.push(available[(i + Math.floor(Math.random() * available.length)) % available.length]);
    }
    steps.push(target);

    let stepIdx = 0;
    const runNextHop = () => {
      const curr = steps[stepIdx];
      setHighlightedQuestionId(curr.q.id);
      liveQuizAudio.playSpinTick(stepIdx);
      stepIdx += 1;

      if (stepIdx < steps.length) {
        const progress = stepIdx / steps.length;
        const delayMs = Math.round(65 + progress * progress * 220);
        spinTimerRef.current = window.setTimeout(runNextHop, delayMs);
      } else {
        liveQuizAudio.playBuzzerSfx();
        spinTimerRef.current = window.setTimeout(() => {
          setHighlightedQuestionId(null);
          setIsSpinningOrb(false);
          handleOpenBubbleQuestion(round, target.q, target.bubbleNum);
        }, 520);
      }
    };

    runNextHop();
  };

  // Animated 10-topic Category Vote Roulette for Choose Your Own Round
  const handleSpinCategoryVote = (round: LiveQuizRound) => {
    const cats = round.chooseCategories || [];
    if (isSpinningCat || cats.length === 0) return;
    if (cats.length === 1) {
      setSelectedCategoryId(cats[0].id);
      return;
    }
    liveQuizAudio.warmUp();
    setIsSpinningCat(true);
    const target = cats[Math.floor(Math.random() * cats.length)];
    const hops: typeof cats = [];
    const total = 14;
    for (let i = 0; i < total; i++) {
      hops.push(cats[i % cats.length]);
    }
    hops.push(target);

    let idx = 0;
    const step = () => {
      const current = hops[idx];
      setHighlightedCatId(current.id);
      liveQuizAudio.playSpinTick(idx);
      idx += 1;
      if (idx < hops.length) {
        const prog = idx / hops.length;
        catSpinTimerRef.current = window.setTimeout(
          step,
          Math.round(65 + prog * prog * 190)
        );
      } else {
        liveQuizAudio.playCorrectSfx();
        catSpinTimerRef.current = window.setTimeout(() => {
          setHighlightedCatId(null);
          setSelectedCategoryId(target.id);
          setIsSpinningCat(false);
        }, 420);
      }
    };
    step();
  };

  // Group Question Multi-Team Simultaneous Award
  const handleGroupAwardTeams = () => {
    if (!activeRound || !activeQuestion || questionClosed) return;
    const chosenTeams = teams.filter((t) => groupCheckedTeamIds.includes(t.id));
    liveQuizAudio.stopKbcSuspense();
    setTimerRunning(false);
    setAnswerRevealed(true);
    setQuestionClosed(true);
    const pts = activeRound.ownMarks;

    if (chosenTeams.length > 0) {
      liveQuizAudio.playCorrectSfx();
      setConfettiTrigger((c) => c + 1);
      chosenTeams.forEach((team) => {
        awardTeamPoints(team.id, activeRound.id, pts);
        pushAuditEntry({
          roundId: activeRound.id,
          roundName: activeRound.name,
          roundType: activeRound.type,
          questionNumber: activeBubbleNum,
          questionText: activeQuestion.question,
          officialAnswer: activeQuestion.answer,
          status: 'correct',
          teamId: team.id,
          teamName: team.name,
          pointsDelta: pts,
          timeTakenSec: getElapsedSec(),
        });
      });
      const names = chosenTeams.map((t) => t.name);
      setGroupAwardedTeamNames(names);
      markQuestionStatus(activeRound.id, activeQuestion.id, 'correct');
      setStageFeedback({
        tone: 'correct',
        text: `Awarded +${pts} pts to: ${names.join(', ')}`,
      });
    } else {
      liveQuizAudio.playSadnessSfx();
      markQuestionStatus(activeRound.id, activeQuestion.id, 'unanswered');
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'unanswered',
        teamName: 'No Team Correct',
        pointsDelta: 0,
        timeTakenSec: getElapsedSec(),
      });
      setStageFeedback({
        tone: 'sad',
        text: 'No teams selected — answer revealed.',
      });
    }
  };

  const markQuestionStatus = (
    roundId: string,
    qId: string,
    status: 'correct' | 'unanswered' | 'ended'
  ) => {
    setUsedQuestionMap((prev) => ({
      ...prev,
      [roundId]: {
        ...(prev[roundId] || {}),
        [qId]: status,
      },
    }));
  };

  // General / Audio Visual Actions
  const handlePassQuestion = () => {
    if (!activeRound || !activeQuestion || questionClosed) return;
    liveQuizAudio.playSadnessSfx();
    const nextDepth = passDepth + 1;
    if (nextDepth >= teams.length) {
      liveQuizAudio.stopKbcSuspense();
      setTimerRunning(false);
      setAnswerRevealed(true);
      setQuestionClosed(true);
      markQuestionStatus(activeRound.id, activeQuestion.id, 'unanswered');
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'unanswered',
        teamName: 'All Teams Passed',
        pointsDelta: 0,
        timeTakenSec: getElapsedSec(),
        passDepth: nextDepth,
        passTrail: activePassTrail,
      });
      setBaseTurnIdx((prev) => getNextTeamIndex(prev));
      setStageFeedback({
        tone: 'sad',
        text: 'Passed by all teams! Official answer revealed.',
      });
      return;
    }

    const nextTurn = getNextTeamIndex(turnIndex);
    const nextTeamName = teams[nextTurn]?.name || 'Next Team';
    const nextDuration = getPassDurationForDepth(activeRound, nextDepth);
    setPassDepth(nextDepth);
    setTurnIndex(nextTurn);
    setActivePassTrail((prev) => [...prev, nextTeamName]);
    setTimerSec(nextDuration);
    setTimerMaxSec(nextDuration);
    setTimerRunning(true);
    liveQuizAudio.startKbcSuspense(resolveRoundBgAudio(activeRound));
    setStageFeedback({
      tone: 'sad',
      text: `Passed to ${nextTeamName} (${nextDuration}s)`,
    });
  };

  const handleCorrectGeneral = () => {
    if (!activeRound || !activeQuestion || questionClosed) return;
    const activeTeam = teams[turnIndex];
    if (!activeTeam) return;
    const pts = passDepth === 0 ? activeRound.ownMarks : activeRound.passMarks;

    liveQuizAudio.stopKbcSuspense();
    liveQuizAudio.playCorrectSfx();
    awardTeamPoints(activeTeam.id, activeRound.id, pts);
    setTimerRunning(false);
    setAnswerRevealed(true);
    setQuestionClosed(true);
    setConfettiTrigger((c) => c + 1);
    markQuestionStatus(activeRound.id, activeQuestion.id, 'correct');
    pushAuditEntry({
      roundId: activeRound.id,
      roundName: activeRound.name,
      roundType: activeRound.type,
      questionNumber: activeBubbleNum,
      questionText: activeQuestion.question,
      officialAnswer: activeQuestion.answer,
      status: 'correct',
      teamId: activeTeam.id,
      teamName: activeTeam.name,
      pointsDelta: pts,
      timeTakenSec: getElapsedSec(),
      passDepth,
      passTrail: activePassTrail,
    });
    setBaseTurnIdx((prev) => getNextTeamIndex(prev));
    setStageFeedback({
      tone: 'correct',
      text: `${activeTeam.name} scored +${pts} pts!`,
    });
  };

  const handleEndQuestion = () => {
    if (!activeRound || !activeQuestion) return;
    liveQuizAudio.stopKbcSuspense();
    setTimerRunning(false);
    setAnswerRevealed(true);
    setQuestionClosed(true);
    markQuestionStatus(activeRound.id, activeQuestion.id, 'ended');
    if (!questionClosed) {
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'ended',
        teamId: teams[turnIndex]?.id,
        teamName: teams[turnIndex]?.name || 'Unanswered',
        pointsDelta: 0,
        timeTakenSec: getElapsedSec(),
        passDepth,
        passTrail: activePassTrail.length > 0 ? activePassTrail : undefined,
        lifelinesUsed:
          activeLifelinesUsed.length > 0 ? activeLifelinesUsed : undefined,
      });
    }
    if (
      activeRound.type === 'general' ||
      activeRound.type === 'audio-visual' ||
      activeRound.type === 'choose-your-own' ||
      activeRound.type === 'do-or-die' ||
      activeRound.type === 'gambling'
    ) {
      setBaseTurnIdx((prev) => getNextTeamIndex(prev));
    }
    setStageFeedback({
      tone: 'sad',
      text: 'Question closed — answer revealed.',
    });
  };

  // Do or Die Outcome + Lock-In Drama + Lifelines
  const handleDoOrDieOutcome = useCallback(
    (isRight: boolean, clickedOptIdx?: number) => {
      if (!activeRound || !activeQuestion || questionClosed) return;
      const activeTeam = teams[turnIndex];
      if (!activeTeam) return;
      if (typeof clickedOptIdx === 'number') {
        setSelectedMcqOption(clickedOptIdx);
      }
      setLockedInMcqOption(null);

      const rMarks =
        typeof activeQuestion.rightMarks === 'number'
          ? activeQuestion.rightMarks
          : activeRound.ownMarks;
      const wDeduct =
        typeof activeQuestion.wrongDeduction === 'number'
          ? activeQuestion.wrongDeduction
          : activeRound.wrongDeduction;

      const chosenOptionLabel =
        typeof clickedOptIdx === 'number' && activeQuestion.options?.[clickedOptIdx]
          ? `${String.fromCharCode(65 + clickedOptIdx)} · ${activeQuestion.options[clickedOptIdx]}`
          : undefined;

      liveQuizAudio.stopKbcSuspense();
      setTimerRunning(false);
      setAnswerRevealed(true);
      setQuestionClosed(true);
      setBaseTurnIdx((prev) => getNextTeamIndex(prev));

      if (isRight) {
        liveQuizAudio.playCorrectSfx();
        awardTeamPoints(activeTeam.id, activeRound.id, rMarks);
        setConfettiTrigger((c) => c + 1);
        markQuestionStatus(activeRound.id, activeQuestion.id, 'correct');
        pushAuditEntry({
          roundId: activeRound.id,
          roundName: activeRound.name,
          roundType: activeRound.type,
          questionNumber: activeBubbleNum,
          questionText: activeQuestion.question,
          officialAnswer: activeQuestion.answer,
          status: 'correct',
          teamId: activeTeam.id,
          teamName: activeTeam.name,
          pointsDelta: rMarks,
          timeTakenSec: getElapsedSec(),
          chosenOptionLabel,
          lifelinesUsed:
            activeLifelinesUsed.length > 0 ? activeLifelinesUsed : undefined,
        });
        setStageFeedback({
          tone: 'correct',
          text: `Direct Hit! ${activeTeam.name} +${rMarks} pts!`,
        });
      } else {
        liveQuizAudio.playSadnessSfx();
        awardTeamPoints(activeTeam.id, activeRound.id, -Math.abs(wDeduct));
        markQuestionStatus(activeRound.id, activeQuestion.id, 'unanswered');
        pushAuditEntry({
          roundId: activeRound.id,
          roundName: activeRound.name,
          roundType: activeRound.type,
          questionNumber: activeBubbleNum,
          questionText: activeQuestion.question,
          officialAnswer: activeQuestion.answer,
          status: 'wrong',
          teamId: activeTeam.id,
          teamName: activeTeam.name,
          pointsDelta: -Math.abs(wDeduct),
          timeTakenSec: getElapsedSec(),
          chosenOptionLabel,
          lifelinesUsed:
            activeLifelinesUsed.length > 0 ? activeLifelinesUsed : undefined,
        });
        setStageFeedback({
          tone: 'sad',
          text: `Missed! ${activeTeam.name} -${Math.abs(wDeduct)} pts`,
        });
      }
    },
    [
      activeRound,
      activeQuestion,
      questionClosed,
      teams,
      turnIndex,
      activeBubbleNum,
      activeLifelinesUsed,
      getElapsedSec,
      pushAuditEntry,
      getNextTeamIndex,
      awardTeamPoints,
    ]
  );

  const handleDoOrDieOptionClick = (isCorrectOpt: boolean, idx: number) => {
    if (
      questionClosed ||
      lockedInMcqOption !== null ||
      eliminatedMcqIndices.includes(idx)
    ) {
      return;
    }
    setLockedInMcqOption(idx);
    setTimerRunning(false);
    liveQuizAudio.stopKbcSuspense();
    liveQuizAudio.playUrgentTick(2);
    setStageFeedback({
      tone: 'buzzer',
      text: `Option ${String.fromCharCode(65 + idx)} Locked In...`,
    });
    lockTimerRef.current = window.setTimeout(() => {
      handleDoOrDieOutcome(isCorrectOpt, idx);
    }, 650);
  };

  const handleUseFiftyFifty = () => {
    if (
      !activeRound ||
      activeRound.type !== 'do-or-die' ||
      !activeQuestion ||
      questionClosed ||
      lockedInMcqOption !== null ||
      eliminatedMcqIndices.length > 0
    ) {
      return;
    }
    const activeTeam = teams[turnIndex];
    if (!activeTeam || !activeTeam.lifelines.fiftyFifty) return;

    const correctIdx = activeQuestion.correctOptionIndex ?? 0;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== correctIdx);
    const shuffled = [...wrongIndices].sort(() => Math.random() - 0.5);
    const toRemove = shuffled.slice(0, 2);

    liveQuizAudio.playCutsceneSfx();
    setEliminatedMcqIndices(toRemove);
    setActiveLifelinesUsed((prev) =>
      prev.includes('50:50') ? prev : [...prev, '50:50']
    );
    setTeams((prev) =>
      prev.map((t) =>
        t.id === activeTeam.id
          ? { ...t, lifelines: { ...t.lifelines, fiftyFifty: false } }
          : t
      )
    );
    setStageFeedback({
      tone: 'buzzer',
      text: `50:50 Lifeline used by ${activeTeam.name}! Two wrong options removed.`,
    });
  };

  const handleUsePlusFifteen = () => {
    if (
      !activeRound ||
      activeRound.type !== 'do-or-die' ||
      !activeQuestion ||
      questionClosed
    ) {
      return;
    }
    const activeTeam = teams[turnIndex];
    if (!activeTeam || !activeTeam.lifelines.plusFifteen) return;

    liveQuizAudio.playCorrectSfx();
    setTimerSec((prev) => prev + 15);
    setTimerMaxSec((prev) => Math.max(prev + 15, timerSec + 15));
    setTimerRunning(true);
    setActiveLifelinesUsed((prev) =>
      prev.includes('+15s') ? prev : [...prev, '+15s']
    );
    setTeams((prev) =>
      prev.map((t) =>
        t.id === activeTeam.id
          ? { ...t, lifelines: { ...t.lifelines, plusFifteen: false } }
          : t
      )
    );
    setStageFeedback({
      tone: 'buzzer',
      text: `+15 Seconds Lifeline used by ${activeTeam.name}!`,
    });
  };

  // Gambling Round Outcomes (Silver Iron / Gold Ingot / Diamond Gem)
  const handleGamblingOutcome = (isRight: boolean) => {
    if (!activeRound || !activeQuestion || questionClosed) return;
    const activeTeam = teams[turnIndex];
    if (!activeTeam) return;
    const tier = activeQuestion.gamblingTier || 'silver';
    const stakes = resolveGamblingStakes(activeRound.gamblingConfig, tier);

    liveQuizAudio.stopKbcSuspense();
    setTimerRunning(false);
    setAnswerRevealed(true);
    setQuestionClosed(true);
    setBaseTurnIdx((prev) => getNextTeamIndex(prev));

    if (isRight) {
      liveQuizAudio.playCorrectSfx();
      awardTeamPoints(activeTeam.id, activeRound.id, stakes.right);
      setConfettiTrigger((c) => c + 1);
      markQuestionStatus(activeRound.id, activeQuestion.id, 'correct');
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'correct',
        teamId: activeTeam.id,
        teamName: activeTeam.name,
        pointsDelta: stakes.right,
        timeTakenSec: getElapsedSec(),
        gamblingTier: tier,
      });
      setStageFeedback({
        tone: 'correct',
        text: `${tier.toUpperCase()} Gamble Won! ${activeTeam.name} +${stakes.right} pts!`,
      });
    } else {
      liveQuizAudio.playSadnessSfx();
      awardTeamPoints(activeTeam.id, activeRound.id, -Math.abs(stakes.wrong));
      markQuestionStatus(activeRound.id, activeQuestion.id, 'unanswered');
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'wrong',
        teamId: activeTeam.id,
        teamName: activeTeam.name,
        pointsDelta: -Math.abs(stakes.wrong),
        timeTakenSec: getElapsedSec(),
        gamblingTier: tier,
      });
      setStageFeedback({
        tone: 'sad',
        text: `${tier.toUpperCase()} Gamble Lost! ${activeTeam.name} -${Math.abs(stakes.wrong)} pts`,
      });
    }
  };

  // Normal Buzzer & Hint Buzzer Actions (Fastest-Finger Queue + Open re-buzz on wrong!)
  const handleBuzzerSelectTeam = (teamId: string) => {
    setBuzzedTeamId(teamId);
    if (!teamId) {
      setBuzzerReactionMs(null);
      const nextQ = buzzQueueRef.current.map((q) =>
        q.status === 'active' ? { ...q, status: 'queued' as const } : q
      );
      buzzQueueRef.current = nextQ;
      setBuzzQueue(nextQ);
      return;
    }

    liveQuizAudio.playBuzzerSfx();
    setTimerRunning(false);
    liveQuizAudio.stopKbcSuspense();
    const teamName = teams.find((t) => t.id === teamId)?.name || 'Team';
    const existing = buzzQueueRef.current.find((q) => q.teamId === teamId);
    let selectedReaction: number | null = null;

    if (existing) {
      selectedReaction = existing.reactionMs;
      const nextQ = buzzQueueRef.current.map((q) =>
        q.teamId === teamId
          ? { ...q, status: 'active' as const }
          : q.status === 'active'
            ? { ...q, status: 'queued' as const }
            : q
      );
      buzzQueueRef.current = nextQ;
      setBuzzQueue(nextQ);
    } else {
      const now = Date.now();
      const reaction = questionOpenedAtRef.current
        ? Math.max(25, Math.min(60000, now - questionOpenedAtRef.current))
        : 250;
      const baseMs = buzzQueueRef.current[0]?.reactionMs ?? reaction;
      const rank = buzzQueueRef.current.length + 1;
      selectedReaction = reaction;
      const nextQ: LiveBuzzerQueueEntry[] = [
        ...buzzQueueRef.current.map((q) =>
          q.status === 'active' ? { ...q, status: 'queued' as const } : q
        ),
        {
          teamId,
          teamName,
          rank,
          reactionMs: reaction,
          deltaMs: rank === 1 ? 0 : Math.max(0, reaction - baseMs),
          pressedAt: now,
          status: 'active',
        },
      ];
      buzzQueueRef.current = nextQ;
      setBuzzQueue(nextQ);
    }

    setBuzzerReactionMs(selectedReaction);
    setStageFeedback({
      tone: 'buzzer',
      text: `${teamName} buzzed in${
        selectedReaction !== null ? ` (${selectedReaction} ms)` : ''
      }! Judge Right or Wrong.`,
    });
  };

  const handleBuzzerJudge = (isRight: boolean) => {
    if (!activeRound || !activeQuestion || !buzzedTeamId || questionClosed) {
      return;
    }
    const targetTeam = teams.find((t) => t.id === buzzedTeamId);
    if (!targetTeam) return;

    let awardPts = activeRound.ownMarks;
    if (activeRound.type === 'buzzer') {
      const hitArr = activeRound.buzzerHitMarks;
      if (hitArr && hitArr.length > 0) {
        awardPts =
          hitArr[Math.min(lockedOutTeamIds.length, hitArr.length - 1)] ??
          activeRound.ownMarks;
      }
    } else if (activeRound.type === 'hint-buzzer') {
      const activeHint =
        activeQuestion.hints?.[Math.max(0, revealedHintCount - 1)];
      awardPts = activeHint ? activeHint.marks : activeRound.ownMarks;
    }

    if (isRight) {
      liveQuizAudio.stopKbcSuspense();
      liveQuizAudio.playCorrectSfx();
      awardTeamPoints(targetTeam.id, activeRound.id, awardPts);
      setTimerRunning(false);
      setAnswerRevealed(true);
      setQuestionClosed(true);
      setConfettiTrigger((c) => c + 1);
      markQuestionStatus(activeRound.id, activeQuestion.id, 'correct');
      const nextQ = buzzQueueRef.current.map((q) =>
        q.teamId === targetTeam.id ? { ...q, status: 'won' as const } : q
      );
      buzzQueueRef.current = nextQ;
      setBuzzQueue(nextQ);
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'correct',
        teamId: targetTeam.id,
        teamName: targetTeam.name,
        pointsDelta: awardPts,
        timeTakenSec: getElapsedSec(),
        reactionMs: buzzerReactionMs,
        hintNumber:
          activeRound.type === 'hint-buzzer' ? revealedHintCount : undefined,
      });
      setStageFeedback({
        tone: 'correct',
        text: `${targetTeam.name} nailed it for +${awardPts} pts!`,
      });
    } else {
      const penalty = Math.abs(activeRound.wrongDeduction);
      liveQuizAudio.playSadnessSfx();
      awardTeamPoints(targetTeam.id, activeRound.id, -penalty);
      const nextQ = buzzQueueRef.current.map((q) =>
        q.teamId === targetTeam.id ? { ...q, status: 'wrong' as const } : q
      );
      buzzQueueRef.current = nextQ;
      setBuzzQueue(nextQ);
      const nextQueued = nextQ.find((q) => q.status === 'queued');
      pushAuditEntry({
        roundId: activeRound.id,
        roundName: activeRound.name,
        roundType: activeRound.type,
        questionNumber: activeBubbleNum,
        questionText: activeQuestion.question,
        officialAnswer: activeQuestion.answer,
        status: 'wrong',
        teamId: targetTeam.id,
        teamName: targetTeam.name,
        pointsDelta: -penalty,
        timeTakenSec: getElapsedSec(),
        reactionMs: buzzerReactionMs,
        hintNumber:
          activeRound.type === 'hint-buzzer' ? revealedHintCount : undefined,
      });
      setLockedOutTeamIds((prev) =>
        prev.includes(targetTeam.id) ? prev : [...prev, targetTeam.id]
      );
      setBuzzedTeamId('');
      setBuzzerReactionMs(null);
      setTimerRunning(true);
      liveQuizAudio.startKbcSuspense(resolveRoundBgAudio(activeRound));
      setStageFeedback({
        tone: 'sad',
        text: nextQueued
          ? `${targetTeam.name} locked out (-${penalty} pts). Next in queue: #${nextQueued.rank} ${nextQueued.teamName} (+${nextQueued.deltaMs} ms)!`
          : `${targetTeam.name} locked out (-${penalty} pts). Open for other teams to buzz!`,
      });
    }
  };

  const handleRevealNextHint = () => {
    if (!activeQuestion?.hints) return;
    if (revealedHintCount >= activeQuestion.hints.length) return;
    const nextCount = revealedHintCount + 1;
    const nextHint = activeQuestion.hints[nextCount - 1];
    const nextSec = nextHint?.timerSec || 15;
    setRevealedHintCount(nextCount);
    setTimerSec(nextSec);
    setTimerMaxSec(nextSec);
    setTimerRunning(true);
    setBuzzedTeamId('');
    setBuzzerReactionMs(null);
    buzzQueueRef.current = [];
    setBuzzQueue([]);
    questionOpenedAtRef.current = Date.now();
    liveQuizAudio.startKbcSuspense(resolveRoundBgAudio(activeRound));
    setStageFeedback({
      tone: 'buzzer',
      text: `Hint #${nextCount} revealed (+${nextHint?.marks || 10} pts)`,
    });
  };

  // Rapid Fire Engine + Feature Upgrade 1: Skip & Loop-Back Queue
  const startRapidFireRun = () => {
    if (!activeRound || !activeRapidSet || !rapidTeamId) return;
    liveQuizAudio.warmUp();
    const sec = activeRound.rapidFireSec || 60;
    const initialQueue = activeRapidSet.questions.map((_, idx) => idx);
    rapidStartedAtRef.current = Date.now();
    setRapidQueue(initialQueue);
    setRapidSkippedIndices([]);
    setRapidQIdx(initialQueue[0] ?? 0);
    setRapidResults([]);
    setRapidFinished(false);
    setRapidStarted(true);
    setTimerSec(sec);
    setTimerMaxSec(sec);
    setTimerRunning(true);
    liveQuizAudio.startKbcSuspense(resolveRoundBgAudio(activeRound));
  };

  const handleRapidFireAnswer = (isRight: boolean) => {
    if (!activeRound || !activeRapidSet || !rapidStarted || rapidFinished) {
      return;
    }
    const currIdx = rapidQueue[0] ?? rapidQIdx;
    const q = activeRapidSet.questions[currIdx];
    if (!q) return;

    const deltaPts = isRight
      ? activeRound.ownMarks
      : activeRound.wrongDeduction > 0
        ? -Math.abs(activeRound.wrongDeduction)
        : 0;

    if (isRight) {
      liveQuizAudio.playCorrectSfx();
      awardTeamPoints(rapidTeamId, activeRound.id, activeRound.ownMarks);
    } else {
      liveQuizAudio.playSadnessSfx();
      if (activeRound.wrongDeduction > 0) {
        awardTeamPoints(
          rapidTeamId,
          activeRound.id,
          -Math.abs(activeRound.wrongDeduction)
        );
      }
    }

    const rTeamName = teams.find((t) => t.id === rapidTeamId)?.name || 'Team';
    const elapsedSinceStart = rapidStartedAtRef.current
      ? Math.max(1, Math.round((Date.now() - rapidStartedAtRef.current) / 1000))
      : 1;
    pushAuditEntry({
      roundId: activeRound.id,
      roundName: activeRound.name,
      roundType: 'rapid-fire',
      questionNumber: currIdx + 1,
      questionText: q.question,
      officialAnswer: q.answer,
      status: isRight ? 'correct' : 'wrong',
      teamId: rapidTeamId,
      teamName: rTeamName,
      pointsDelta: deltaPts,
      timeTakenSec: elapsedSinceStart,
      rapidSetName: activeRapidSet.name,
    });

    const entry = {
      index: currIdx + 1,
      question: q.question,
      answer: q.answer,
      status: isRight ? ('right' as const) : ('wrong' as const),
    };
    const filteredPrev = rapidResults.filter(
      (r) => !(r.index === entry.index && r.status === 'skipped')
    );
    setRapidResults([...filteredPrev, entry]);

    const nextQueue = rapidQueue.slice(1);
    setRapidQueue(nextQueue);
    const nextSkipped = rapidSkippedIndices.filter((x) => x !== currIdx);
    setRapidSkippedIndices(nextSkipped);

    if (nextQueue.length === 0) {
      setConfettiTrigger((c) => c + 1);
      finishRapidFireRun(nextSkipped);
    } else {
      setRapidQIdx(nextQueue[0]);
    }
  };

  const handleSkipRapidFire = () => {
    if (
      !activeRound ||
      !activeRapidSet ||
      !rapidStarted ||
      rapidFinished ||
      rapidQueue.length <= 1
    ) {
      return;
    }
    const currIdx = rapidQueue[0] ?? rapidQIdx;
    const q = activeRapidSet.questions[currIdx];
    if (!q) return;

    liveQuizAudio.playSpinTick(currIdx);
    const rotated = [...rapidQueue.slice(1), currIdx];
    setRapidQueue(rotated);
    setRapidSkippedIndices((prev) =>
      prev.includes(currIdx) ? prev : [...prev, currIdx]
    );
    const filteredPrev = rapidResults.filter((r) => r.index !== currIdx + 1);
    setRapidResults([
      ...filteredPrev,
      {
        index: currIdx + 1,
        question: q.question,
        answer: q.answer,
        status: 'skipped',
      },
    ]);
    setRapidQIdx(rotated[0]);
  };

  // Sudden-Death Tie-Breaker Handlers
  const handleLaunchTieBreaker = () => {
    const topScore = rankedTeams[0]?.total ?? 0;
    const topTied = rankedTeams.filter((t) => t.total === topScore);
    const participants =
      topTied.length >= 2
        ? topTied.map((t) => t.id)
        : rankedTeams.slice(0, 2).map((t) => t.id);

    setTieTeamIds(participants);
    setTieQuestionIdx(0);
    setTieQuestionText(
      effectiveTieBank[0]?.question || DEFAULT_TIE_BREAKER_BANK[0].question
    );
    setTieAnswerText(
      effectiveTieBank[0]?.answer || DEFAULT_TIE_BREAKER_BANK[0].answer
    );
    setTieBuzzedId('');
    setTieEliminatedIds([]);
    setTieWinnerName(null);
    setTieAnswerRevealed(false);
    setTieTimerSec(15);
    setTieTimerRunning(true);
    setTieOpen(true);
    liveQuizAudio.warmUp();
    liveQuizAudio.startKbcSuspense(config.customKbcAudioUrl);
  };

  const handleTieJudge = (isRight: boolean) => {
    if (!tieBuzzedId || tieWinnerName) return;
    const team = teams.find((t) => t.id === tieBuzzedId);
    if (!team) return;

    pushAuditEntry({
      roundId: 'tie-breaker',
      roundName: 'Sudden-Death Tie-Breaker',
      roundType: 'tie-breaker',
      questionNumber: tieQuestionIdx + 1,
      questionText: tieQuestionText,
      officialAnswer: tieAnswerText,
      status: isRight ? 'correct' : 'wrong',
      teamId: team.id,
      teamName: team.name,
      pointsDelta: isRight ? 1 : 0,
      timeTakenSec: Math.max(1, 15 - tieTimerSec),
    });

    if (isRight) {
      liveQuizAudio.stopKbcSuspense();
      liveQuizAudio.playCorrectSfx();
      setTieTimerRunning(false);
      setTieAnswerRevealed(true);
      setTieWinnerName(team.name);
      setConfettiTrigger((c) => c + 1);
      pushScoreDelta(team.id, team.name, 1);
      // Award +1 tie-breaker point so standings & podium break cleanly
      setTeams((prev) =>
        prev.map((t) =>
          t.id === team.id ? { ...t, manualAdjust: t.manualAdjust + 1 } : t
        )
      );
    } else {
      liveQuizAudio.playSadnessSfx();
      setTieEliminatedIds((prev) =>
        prev.includes(team.id) ? prev : [...prev, team.id]
      );
      setTieBuzzedId('');
      setTieTimerRunning(true);
      liveQuizAudio.startKbcSuspense(config.customKbcAudioUrl);
    }
  };

  const handleFinishWholeQuiz = useCallback(() => {
    liveQuizAudio.stopAll();
    liveQuizAudio.playCorrectSfx();
    setActiveQuestion(null);
    setActiveRoundId(null);
    setFinaleMode(true);
    setWinnerSpotlight(true);
    setShowLeaderboard(true);
    setConfettiTrigger((c) => c + 1);
  }, []);

  const handleCloseRoundBackToHub = () => {
    let nextCompleted = completedRoundIds;
    if (activeRoundId && !completedRoundIds.includes(activeRoundId)) {
      nextCompleted = [...completedRoundIds, activeRoundId];
      setCompletedRoundIds(nextCompleted);
    }
    resetActiveQuestionState();
    setActiveRapidSetId(null);
    setRapidStarted(false);
    setRapidFinished(false);
    setActiveRoundId(null);

    if (
      teams.length > 0 &&
      quiz.rounds.length > 0 &&
      nextCompleted.length >= quiz.rounds.length
    ) {
      handleFinishWholeQuiz();
    }
  };

  const activeTurnTeam = teams[turnIndex] || null;
  const nextTurnTeam =
    teams.length > 1 ? teams[getNextTeamIndex(turnIndex)] || null : null;
  const activeMcqCorrectIdx = activeQuestion?.correctOptionIndex ?? 0;
  const activeThemeId = activeRound ? resolveThemeForRound(activeRound) : null;
  const activeThemeMeta = activeThemeId ? getThemeMeta(activeThemeId) : null;
  const isUrgentFiveSec =
    timerRunning &&
    timerSec > 0 &&
    timerSec <= 5 &&
    (Boolean(activeQuestion) || rapidStarted);

  // Authoritative Real-Time Phone Buzzer State & Supabase Realtime Channel (New Feature 1 + #18 Fastest-Finger Queue)
  const buildLiveBuzzerState = useCallback((): LiveBuzzerRoomState => {
    const isBuzzerRound =
      activeRound?.type === 'buzzer' || activeRound?.type === 'hint-buzzer';
    const roundQueueOpen = Boolean(
      isBuzzerRound && activeQuestion && !questionClosed
    );
    const roundBuzzerOpen = Boolean(roundQueueOpen && !buzzedTeamId);
    const tieBuzzerOpen = Boolean(tieOpen && !tieWinnerName && !tieBuzzedId);
    const effectiveWinnerId = tieOpen ? tieBuzzedId || null : buzzedTeamId || null;
    const effectiveWinnerName = effectiveWinnerId
      ? teams.find((t) => t.id === effectiveWinnerId)?.name || null
      : null;

    return {
      quizName: quiz.name,
      roundName: tieOpen
        ? 'Sudden-Death Tie-Breaker'
        : activeRound?.name || 'Waiting for Round',
      roundActive: Boolean(activeRound || tieOpen),
      buzzerOpen: roundBuzzerOpen || tieBuzzerOpen,
      queueOpen: roundQueueOpen,
      teams: (tieOpen
        ? teams.filter((t) => tieTeamIds.includes(t.id))
        : teams
      ).map((t) => ({ id: t.id, name: t.name })),
      winnerTeamId: effectiveWinnerId,
      winnerTeamName: effectiveWinnerName,
      winnerReactionMs: tieOpen ? null : buzzerReactionMs,
      questionOpenedAt: questionOpenedAtRef.current || null,
      lockedOutTeamIds: tieOpen ? tieEliminatedIds : lockedOutTeamIds,
      buzzQueue: tieOpen ? undefined : buzzQueue,
      questionLabel: tieOpen
        ? 'Sudden Death'
        : activeQuestion
          ? `Question #${activeBubbleNum}`
          : undefined,
    };
  }, [
    quiz.name,
    activeRound,
    activeQuestion,
    questionClosed,
    buzzedTeamId,
    buzzerReactionMs,
    lockedOutTeamIds,
    buzzQueue,
    activeBubbleNum,
    teams,
    tieOpen,
    tieTeamIds,
    tieWinnerName,
    tieBuzzedId,
    tieEliminatedIds,
  ]);

  const latestBuzzerHandlerRef = useRef<{
    state: LiveBuzzerRoomState;
    handleBuzzPress: (payload: {
      pressId?: string;
      teamId?: string;
      teamName?: string;
      pressedAt?: number;
    }) => void;
  }>({
    state: buildLiveBuzzerState(),
    handleBuzzPress: () => {},
  });

  latestBuzzerHandlerRef.current = {
    state: buildLiveBuzzerState(),
    handleBuzzPress: ({ pressId, teamId }) => {
      if (!teamId) return;
      if (pressId) {
        if (seenPressIdsRef.current.has(pressId)) return;
        seenPressIdsRef.current.add(pressId);
      }

      if (
        tieOpen &&
        !tieWinnerName &&
        !tieBuzzedId &&
        tieTeamIds.includes(teamId) &&
        !tieEliminatedIds.includes(teamId)
      ) {
        setTieBuzzedId(teamId);
        liveQuizAudio.playBuzzerSfx();
        liveQuizAudio.stopKbcSuspense();
        setTieTimerRunning(false);
        return;
      }

      const isBuzzerRound =
        activeRound?.type === 'buzzer' || activeRound?.type === 'hint-buzzer';
      if (
        isBuzzerRound &&
        activeQuestion &&
        !questionClosed &&
        !lockedOutTeamIdsRef.current.includes(teamId)
      ) {
        const currentQueue = buzzQueueRef.current;
        if (currentQueue.some((q) => q.teamId === teamId)) return;

        const teamName = teams.find((t) => t.id === teamId)?.name || 'Team';
        const now = Date.now();
        const reaction = questionOpenedAtRef.current
          ? Math.max(25, Math.min(60000, now - questionOpenedAtRef.current))
          : 150;
        const firstMs =
          currentQueue.length > 0 ? currentQueue[0].reactionMs : reaction;
        const rank = currentQueue.length + 1;
        const deltaMs = rank === 1 ? 0 : Math.max(0, reaction - firstMs);
        const isFirstAvailable = !buzzedTeamId && !currentQueue.some((q) => q.status === 'active');

        const newEntry: LiveBuzzerQueueEntry = {
          teamId,
          teamName,
          rank,
          reactionMs: reaction,
          deltaMs,
          pressedAt: now,
          status: isFirstAvailable ? 'active' : 'queued',
        };

        const nextQueue = [...currentQueue, newEntry];
        buzzQueueRef.current = nextQueue;
        setBuzzQueue(nextQueue);

        if (isFirstAvailable) {
          setBuzzedTeamId(teamId);
          setBuzzerReactionMs(reaction);
          liveQuizAudio.playBuzzerSfx();
          setTimerRunning(false);
          liveQuizAudio.stopKbcSuspense();
          setStageFeedback({
            tone: 'buzzer',
            text: `${teamName} buzzed first (${reaction} ms)! Judge Right or Wrong.`,
          });
        }
      }
    },
  };

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase.channel(`dqr-live-buzzer-${qrRoomCode}`, {
      config: {
        broadcast: { self: false },
      },
    });
    buzzerChannelRef.current = channel;

    const recomputeCounts = () => {
      const state = channel.presenceState<{
        role?: string;
        teamId?: string | null;
      }>();
      const counts: Record<string, number> = {};
      for (const metas of Object.values(state)) {
        const latest = Array.isArray(metas) ? metas[0] : undefined;
        if (latest?.role === 'player' && latest.teamId) {
          counts[latest.teamId] = (counts[latest.teamId] || 0) + 1;
        }
      }
      setConnectedPhoneMap(counts);
    };

    channel
      .on('presence', { event: 'sync' }, recomputeCounts)
      .on('presence', { event: 'join' }, recomputeCounts)
      .on('presence', { event: 'leave' }, recomputeCounts)
      .on('broadcast', { event: 'buzzer-hello' }, () => {
        void channel.send({
          type: 'broadcast',
          event: 'buzzer-state',
          payload: latestBuzzerHandlerRef.current.state,
        });
      })
      .on('broadcast', { event: 'buzzer-claim' }, () => {
        recomputeCounts();
        void channel.send({
          type: 'broadcast',
          event: 'buzzer-state',
          payload: latestBuzzerHandlerRef.current.state,
        });
      })
      .on('broadcast', { event: 'buzzer-press' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          latestBuzzerHandlerRef.current.handleBuzzPress(
            payload as { pressId?: string; teamId?: string; teamName?: string }
          );
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.send({
            type: 'broadcast',
            event: 'buzzer-state',
            payload: latestBuzzerHandlerRef.current.state,
          });
        }
      });

    return () => {
      buzzerChannelRef.current = null;
      void supabase?.removeChannel(channel);
    };
  }, [qrRoomCode]);

  useEffect(() => {
    const ch = buzzerChannelRef.current;
    if (!ch) return;
    void ch.send({
      type: 'broadcast',
      event: 'buzzer-state',
      payload: buildLiveBuzzerState(),
    });
  }, [buildLiveBuzzerState]);

  const totalConnectedPhones = useMemo(
    () => Object.values(connectedPhoneMap).reduce((sum, n) => sum + n, 0),
    [connectedPhoneMap]
  );

  // Real-time Party room & spectator count via Supabase Realtime (zero polling)
  useEffect(() => {
    if (!partyCode) return;

    const startedAt = Date.now();
    void publishLivePartySession({
      partyCode,
      quizId: quiz.id,
      quizName: quiz.name,
      hostStartedAt: startedAt,
      lastHeartbeat: startedAt,
      active: true,
    });

    let channel: RealtimeChannel | null = null;
    if (supabase) {
      channel = supabase.channel(`dqr-live-party-${partyCode}`, {
        config: {
          broadcast: { self: false },
        },
      });
      partyChannelRef.current = channel;

      const syncAudienceCount = () => {
        if (!channel) return;
        const state = channel.presenceState<{ role?: string }>();
        let total = 0;
        for (const metas of Object.values(state)) {
          const latest = Array.isArray(metas) ? metas[0] : undefined;
          if (latest?.role === 'audience') total += 1;
        }
        setAudienceCount(total);
      };

      channel
        .on('presence', { event: 'sync' }, syncAudienceCount)
        .on('presence', { event: 'join' }, syncAudienceCount)
        .on('presence', { event: 'leave' }, syncAudienceCount)
        .on('broadcast', { event: 'party-request-sync' }, () => {
          if (latestSnapshotRef.current && channel) {
            void channel.send({
              type: 'broadcast',
              event: 'party-snapshot',
              payload: getSanitizedAudienceSnapshot(latestSnapshotRef.current),
            });
          }
        })
        .subscribe();
    }

    const handleBeforeUnload = () => {
      if (partyExitedExplicitlyRef.current) return;
      void endLivePartySession(partyCode);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (channel) {
        void channel.send({
          type: 'broadcast',
          event: 'party-ended',
          payload: { partyCode },
        });
        partyChannelRef.current = null;
        void supabase?.removeChannel(channel);
      }
      if (!partyExitedExplicitlyRef.current) {
        void endLivePartySession(partyCode);
      }
    };
  }, [partyCode, quiz.id, quiz.name]);

  // Sync every stage transition live to Projector Window via BroadcastChannel + localStorage
  useEffect(() => {
    let viewMode: LiveQuizProjectorSnapshot['viewMode'] = 'hub';
    if (intermissionOpen) {
      viewMode = 'intermission';
    } else if (showLeaderboard) {
      viewMode = 'leaderboard';
    } else if (cutsceneRound) {
      viewMode = 'cutscene';
    } else if (activeRound) {
      if (activeQuestion) {
        viewMode = 'question';
      } else if (activeRound.type === 'rapid-fire') {
        viewMode = 'rapid-fire';
      } else if (activeRound.type === 'gambling') {
        viewMode = 'gambling';
      } else {
        viewMode = 'bubbles';
      }
    }

    const activeRoundForSnapshot = cutsceneRound || activeRound;
    const snapshot: LiveQuizProjectorSnapshot = {
      updatedAt: Date.now(),
      active: true,
      partyCode,
      quizName: quiz.name,
      quizSubtitle: quiz.subtitle,
      quizEventCrestUrl: quiz.eventCrestUrl,
      typographyPreset: quiz.typographyPreset,
      projectorLayout,
      stageDisplayStyle: config.stageDisplayStyle || 'classic',
      viewMode,
      rounds: quiz.rounds.map((r) => ({
        id: r.id,
        name: r.name,
        type: r.type,
        iconPreset: r.iconPreset,
        customIconEmoji: r.customIconEmoji,
        isDone: completedRoundIds.includes(r.id),
      })),
      activeRound: activeRoundForSnapshot
        ? {
            id: activeRoundForSnapshot.id,
            name: activeRoundForSnapshot.name,
            type: activeRoundForSnapshot.type,
            cutscene: activeRoundForSnapshot.cutscene,
            customCutsceneMediaUrl: activeRoundForSnapshot.customCutsceneMediaUrl,
            customCutsceneMediaType: activeRoundForSnapshot.customCutsceneMediaType,
            themeId: resolveThemeForRound(activeRoundForSnapshot),
            ownMarks: activeRoundForSnapshot.ownMarks,
            passMarks: activeRoundForSnapshot.passMarks,
            wrongDeduction: activeRoundForSnapshot.wrongDeduction,
            rulesText: activeRoundForSnapshot.rulesText,
            buzzerHitMarks: activeRoundForSnapshot.buzzerHitMarks,
            chooseCategories: activeRoundForSnapshot.chooseCategories,
            pass1Sec: activeRoundForSnapshot.pass1Sec,
            pass2Sec: activeRoundForSnapshot.pass2Sec,
            passOtherSec: activeRoundForSnapshot.passOtherSec,
            gamblingConfig: activeRoundForSnapshot.gamblingConfig,
            questions:
              stageOrderMap[activeRoundForSnapshot.id] ||
              activeRoundForSnapshot.questions,
            rapidFireSec: activeRoundForSnapshot.rapidFireSec,
            rapidSets: activeRoundForSnapshot.rapidSets,
          }
        : null,
      usedQuestionMap,
      usedRapidSetIds: activeRound ? usedRapidSetMap[activeRound.id] || [] : [],
      highlightedQuestionId,
      categoryVoteState:
        activeRound?.type === 'choose-your-own'
          ? {
              selectedCategoryId,
              highlightedCatId,
              isSpinning: isSpinningCat,
            }
          : null,
      groupAwardedTeamNames,
      activeQuestion,
      activeBubbleNum,
      timerSec,
      timerMaxSec,
      timerRunning,
      answerRevealed,
      questionClosed,
      lockedInMcqOption,
      selectedMcqOption,
      eliminatedMcqIndices,
      revealedHintCount,
      buzzedTeamName:
        teams.find((t) => t.id === buzzedTeamId)?.name || undefined,
      buzzerReactionMs,
      buzzQueue,
      lockedOutTeamIds,
      stageFeedback,
      confettiTrigger,
      activeTurnTeamName: activeTurnTeam?.name || null,
      activeTurnTeamColorHex: activeTurnTeam?.colorHex || null,
      activeTurnTeamEmblem: activeTurnTeam?.emblem || null,
      nextTurnTeamName: nextTurnTeam?.name || null,
      nextTurnTeamColorHex: nextTurnTeam?.colorHex || null,
      nextTurnTeamEmblem: nextTurnTeam?.emblem || null,
      passDepth,
      direction,
      teams: teams.map((t) => ({
        id: t.id,
        name: t.name,
        colorHex: t.colorHex,
        emblem: t.emblem,
        roundScores: t.roundScores,
        manualAdjust: t.manualAdjust,
        total: getTeamTotal(t),
        lifelines: t.lifelines,
      })),
      finaleMode,
      winnerSpotlight,
      qrRoomCode,
      qrDataUrl,
      showQrOnProjector,
      intermission: intermissionOpen
        ? {
            active: true,
            title: intermissionTitle,
            subtitle: intermissionSubtitle,
            remainingSec: intermissionSec,
            totalSec: intermissionTotalSec,
            running: intermissionRunning,
            musicEnabled: intermissionMusic && !muted,
            audioUrl: config.intermissionAudioUrl,
            audioTitle:
              config.intermissionAudioTitle ||
              (config.intermissionAudioUrl
                ? 'Custom Break Track'
                : 'DQR Lounge Synth'),
          }
        : null,
      scoreDeltas,
      rapidState:
        activeRound?.type === 'rapid-fire' && activeRapidSet
          ? {
              started: rapidStarted,
              finished: rapidFinished,
              setName: activeRapidSet.name,
              teamName:
                teams.find((t) => t.id === rapidTeamId)?.name || 'Team',
              qIdx: rapidQIdx,
              totalQ: activeRapidSet.questions.length,
              remainingInQueue: rapidQueue.length,
              skippedCount: rapidSkippedIndices.length,
              loopingSkipped:
                rapidQueue.length > 0 &&
                rapidSkippedIndices.includes(rapidQIdx),
              currentQuestion:
                activeRapidSet.questions[rapidQIdx]?.question || '',
              results: rapidResults,
            }
          : null,
      tieBreaker: tieOpen
        ? {
            active: true,
            teamNames: tieTeamIds
              .map((id) => teams.find((t) => t.id === id)?.name || '')
              .filter(Boolean),
            question: tieQuestionText,
            timerSec: tieTimerSec,
            winnerName: tieWinnerName,
            answerRevealed: tieAnswerRevealed,
            answer: tieAnswerText,
          }
        : null,
    };

    broadcastProjectorSnapshot(snapshot);
    latestSnapshotRef.current = snapshot;
    const sanitized = getSanitizedAudienceSnapshot(snapshot);
    const structuralKey = `${viewMode}|${activeRound?.id || ''}|${activeQuestion?.id || ''}|${answerRevealed}|${questionClosed}|${showLeaderboard}|${intermissionOpen}|${winnerSpotlight || ''}|${teams.map((t) => getTeamTotal(t)).join(',')}`;
    const now = Date.now();
    if (
      structuralKey !== lastPartyPushRef.current.structuralKey ||
      now - lastPartyPushRef.current.ts >= 2500
    ) {
      lastPartyPushRef.current = { ts: now, structuralKey };
      void publishLivePartySnapshot(sanitized);
      if (partyChannelRef.current) {
        void partyChannelRef.current.send({
          type: 'broadcast',
          event: 'party-snapshot',
          payload: sanitized,
        });
      }
    }
  }, [
    quiz,
    config.stageDisplayStyle,
    projectorLayout,
    partyCode,
    intermissionOpen,
    intermissionTitle,
    intermissionSubtitle,
    intermissionSec,
    intermissionTotalSec,
    intermissionRunning,
    showLeaderboard,
    cutsceneRound,
    activeRound,
    stageOrderMap,
    completedRoundIds,
    usedQuestionMap,
    usedRapidSetMap,
    highlightedQuestionId,
    selectedCategoryId,
    highlightedCatId,
    isSpinningCat,
    groupAwardedTeamNames,
    activeQuestion,
    activeBubbleNum,
    timerSec,
    timerMaxSec,
    timerRunning,
    answerRevealed,
    questionClosed,
    lockedInMcqOption,
    selectedMcqOption,
    eliminatedMcqIndices,
    revealedHintCount,
    teams,
    buzzedTeamId,
    buzzerReactionMs,
    buzzQueue,
    lockedOutTeamIds,
    stageFeedback,
    confettiTrigger,
    activeTurnTeam,
    nextTurnTeam,
    passDepth,
    direction,
    finaleMode,
    winnerSpotlight,
    qrRoomCode,
    qrDataUrl,
    showQrOnProjector,
    activeRapidSet,
    rapidStarted,
    rapidFinished,
    rapidTeamId,
    rapidQIdx,
    rapidQueue,
    rapidSkippedIndices,
    rapidResults,
    tieOpen,
    tieTeamIds,
    tieQuestionText,
    tieTimerSec,
    tieWinnerName,
    tieAnswerRevealed,
    tieAnswerText,
    intermissionMusic,
    muted,
    config.intermissionAudioUrl,
    config.intermissionAudioTitle,
    scoreDeltas,
  ]);

  return (
    <div
      ref={stageRef}
      className="fixed inset-0 z-[9999] flex flex-col overflow-y-auto no-scrollbar overscroll-contain bg-black text-[#f8f5ec] antialiased selection:bg-[#d4af37]/30"
    >
      {/* Pure Black Hub Spotlight OR Living Animated Round Theme Backdrop */}
      {activeThemeId ? (
        <LiveQuizThemeBackdrop themeId={activeThemeId} />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% 10%, rgba(212, 175, 55, 0.08) 0%, rgba(0, 0, 0, 0) 70%)',
          }}
        />
      )}

      {/* Design 3: Final-5-Second Crimson Broadcast Pulse */}
      <FinalFiveSecondEdgePulse active={isUrgentFiveSec} />

      {/* Stage Celebration Confetti */}
      <VictoryBurst triggerKey={confettiTrigger} tone="gold" />

      {/* Top Stage Utility Bar */}
      <header
        className={`relative z-20 flex flex-wrap items-center justify-between gap-2.5 border-b px-3 py-2.5 backdrop-blur-md transition-colors sm:gap-4 sm:px-6 sm:py-3.5 ${
          activeRound
            ? 'border-white/15 bg-black/35'
            : 'border-[#d4af37]/15 bg-black/80'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {!audienceViewMode &&
            (activeRound ? (
              <button
                type="button"
                onClick={() => {
                  if (activeQuestion) {
                    resetActiveQuestionState();
                  } else {
                    handleCloseRoundBackToHub();
                  }
                }}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-neutral-300 transition-colors hover:border-[#d4af37]/50 hover:text-[#f8e6a0] sm:gap-2 sm:px-3 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{activeQuestion ? 'Bubbles' : 'Rounds Hub'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleExitStage}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-neutral-300 transition-colors hover:border-rose-400/50 hover:text-rose-200 sm:gap-2 sm:px-3 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Exit Show</span>
              </button>
            ))}

          <div className="flex min-w-0 items-center gap-3">
            <div className="flex min-w-0 flex-col">
              <h1 className={`${typo.heading} truncate text-base sm:text-lg font-bold text-[#f8e6a0] leading-snug`}>
                {quiz.name}
              </h1>
              {quiz.subtitle && (
                <p className="truncate font-mono text-[10px] tracking-wider text-neutral-400">
                  {quiz.subtitle}
                </p>
              )}
            </div>

            {quiz.eventCrestUrl && (
              <div className="hidden md:flex items-center pl-3 border-l border-white/10">
                <img
                  src={quiz.eventCrestUrl}
                  alt="Event Crest"
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-xl border border-[#d4af37]/45 object-cover bg-black/60 p-0.5 shadow-md"
                />
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Controls (Swipeable strip on narrow mobile, wrapped toolbar on desktop) */}
        <div className="flex w-full items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
          {!audienceViewMode ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setPartyModalTab('audience');
                  setPartyModalOpen(true);
                }}
                title="Audience Live Watch Party Code & Share Link"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5 text-[#f8e6a0]" />
                <span className="hidden md:inline">Party Code:</span>
                <span className="font-mono font-black tracking-widest text-[#f8e6a0]">
                  {partyCode}
                </span>
                {audienceCount > 0 && (
                  <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                    {audienceCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPartyModalTab('buzzer');
                  setPartyModalOpen(true);
                }}
                title="Connect Team Phones via QR Code Buzzers"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 transition-colors hover:bg-rose-500/25 cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span className="hidden md:inline">QR Buzzers</span>
                {totalConnectedPhones > 0 && (
                  <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                    {totalConnectedPhones}
                  </span>
                )}
              </button>

              <a
                href={`${window.location.pathname}?projector=live`}
                target="_blank"
                rel="noopener noreferrer"
                title="Open clean second-screen Audience Projector window"
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/25 cursor-pointer"
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Projector</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  setProjectorLayout((prev) =>
                    prev === 'cinema'
                      ? 'split'
                      : prev === 'split'
                        ? 'sunlight'
                        : 'cinema'
                  )
                }
                title="Cycle Projector Layout: Cinema / Split Scoreboard / Sunlight"
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-indigo-200 transition-colors hover:bg-indigo-500/25 cursor-pointer uppercase"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                <span>{projectorLayout}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIntermissionSec(intermissionTotalSec || 180);
                  setIntermissionRunning(true);
                  setIntermissionOpen(true);
                }}
                title="Pause Between Rounds for Break / Intermission Lobby"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer"
              >
                <Coffee className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Break Lobby</span>
              </button>

              <button
                type="button"
                onClick={() => setAudienceViewMode(true)}
                title="Hide Host Buttons on This Screen"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#d4af37]/50 hover:text-[#f8e6a0] cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Audience View</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundboardOpen((v) => !v)}
                title="Open Host Soundboard (Built-in & Custom Stingers)"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  soundboardOpen
                    ? 'border-[#f8e6a0] bg-[#d4af37]/25 text-[#f8e6a0]'
                    : 'border-violet-400/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Soundboard</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:border-[#d4af37]/50 hover:text-white cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#f8e6a0]" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleNativeFullscreen}
                title={
                  isNativeFullscreen ? 'Exit Browser Fullscreen' : 'Fullscreen'
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:border-[#d4af37]/50 hover:text-white cursor-pointer"
              >
                {isNativeFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>

              {teams.length > 0 && (
                <button
                  type="button"
                  onClick={openTeamEditorAnytime}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#d4af37]/50 hover:text-[#f8e6a0] cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>{teams.length} Teams</span>
                </button>
              )}

              {teams.length > 0 && !activeRound && !finaleMode && (
                <button
                  type="button"
                  onClick={handleFinishWholeQuiz}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>End Quiz</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setAuditModalOpen(true)}
                title="Open Question-by-Question Replay & Audit Log"
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/45 bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-100 transition-colors hover:bg-indigo-500/25 cursor-pointer"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Audit Log</span>
                {auditLog.length > 0 && (
                  <span className="rounded-full bg-indigo-400/30 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-indigo-100 tabular-nums">
                    {auditLog.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFinaleMode(false);
                  setShowLeaderboard(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37]/60 bg-gradient-to-r from-[#d4af37]/20 to-[#f8e6a0]/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#f8e6a0] transition-all hover:border-[#f8e6a0] hover:bg-[#d4af37]/30 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Leaderboard</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setAudienceViewMode(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-400 opacity-45 hover:opacity-100 hover:text-white transition-opacity cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Restore Host Controls</span>
            </button>
          )}
        </div>
      </header>

      {/* Optional Design Upgrade D1: Live Broadcast Standings Ticker */}
      {config.stageDisplayStyle === 'broadcast' && teams.length > 0 && (
        <div className="relative z-20 flex flex-wrap items-center justify-center gap-4 border-b border-[#d4af37]/25 bg-black/65 px-5 py-2 backdrop-blur-md">
          <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#d4af37] uppercase">
            Live Standings
          </span>
          {rankedTeams.map((t, idx) => (
            <div
              key={t.id}
              className="flex items-center gap-1.5 rounded-lg border bg-white/5 px-2.5 py-0.5 font-mono text-xs tabular-nums"
              style={{
                borderColor: t.colorHex ? `${t.colorHex}55` : 'rgba(255,255,255,0.1)',
              }}
            >
              <span className="text-neutral-400">#{idx + 1}</span>
              <LiveTeamCrestBadge
                name={t.name}
                colorHex={t.colorHex}
                emblem={t.emblem}
                size="xs"
              />
              <span className="font-bold text-white">{t.name}</span>
              <span className="font-extrabold text-[#f8e6a0]">{t.total}</span>
            </div>
          ))}
        </div>
      )}

      {/* Host Live Soundboard Drawer */}
      <AnimatePresence>
        {soundboardOpen && !audienceViewMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="relative z-30 border-b border-[#d4af37]/30 bg-[#0d0e14]/95 px-5 py-3.5 backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[#f5dc82] uppercase">
                  <Music className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>Host Soundboard</span>
                </span>

                {(
                  [
                    {
                      label: 'Drumroll',
                      cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
                      play: () => liveQuizAudio.playDrumrollSfx(),
                    },
                    {
                      label: 'Heartbeat',
                      cls: 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
                      play: () => liveQuizAudio.playTensionHeartbeatSfx(),
                    },
                    {
                      label: 'Gavel Slam',
                      cls: 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#f8e6a0] hover:bg-[#d4af37]/25',
                      play: () => liveQuizAudio.playGavelSlamSfx(),
                    },
                    {
                      label: 'Applause',
                      cls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25',
                      play: () => liveQuizAudio.playApplauseSfx(),
                    },
                    {
                      label: 'Wrong Buzz',
                      cls: 'border-red-400/45 bg-red-500/15 text-red-200 hover:bg-red-500/25',
                      play: () => liveQuizAudio.playWrongBuzzSfx(),
                    },
                    {
                      label: 'Victory Fanfare',
                      cls: 'border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25',
                      play: () => liveQuizAudio.playVictoryFanfareSfx(),
                    },
                  ] as const
                ).map((sfx) => (
                  <button
                    key={sfx.label}
                    type="button"
                    onClick={() => {
                      liveQuizAudio.warmUp();
                      sfx.play();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${sfx.cls}`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{sfx.label}</span>
                  </button>
                ))}

                {(config.customSoundboard || []).map((clip) => {
                  const toneCls =
                    clip.tone === 'crimson'
                      ? 'border-rose-400/45 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
                      : clip.tone === 'emerald'
                        ? 'border-emerald-400/45 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                        : clip.tone === 'sky'
                          ? 'border-sky-400/45 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                          : 'border-[#d4af37]/50 bg-[#d4af37]/20 text-[#f8e6a0] hover:bg-[#d4af37]/30';
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => {
                        liveQuizAudio.warmUp();
                        liveQuizAudio.playCustomSoundboardClip(clip.audioUrl);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${toneCls}`}
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>{clip.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => liveQuizAudio.stopSoundboardClips()}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-neutral-300 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Stop Clips
                </button>
                <button
                  type="button"
                  onClick={() => setSoundboardOpen(false)}
                  aria-label="Close Soundboard"
                  className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Presentation Stage Body */}
      <main className="relative z-10 flex w-full flex-1 flex-col items-center px-6 pt-8 pb-36">
        {/* VIEW 1: PURE BLACK SHAPED ROUND HUB (NO RECTANGULAR BOXES) */}
        {!activeRound && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center text-center"
          >
            {quiz.eventCrestUrl && (
              <img
                src={quiz.eventCrestUrl}
                alt="Event Crest"
                referrerPolicy="no-referrer"
                className="mb-4 h-20 w-20 rounded-2xl border border-[#d4af37]/50 object-cover shadow-[0_0_32px_rgba(212,175,55,0.25)]"
              />
            )}
            <p className="font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
              {quiz.subtitle || 'Select a Round'}
            </p>
            <h2
              className={`mt-2 ${typo.heading} text-4xl font-extrabold text-[#f8f5ec] sm:text-6xl [text-wrap:balance]`}
            >
              {quiz.name}
            </h2>
            <div className="mt-4 h-[1px] w-44 bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent" />

            {quiz.rounds.length === 0 ? (
              <p className="mt-16 font-mono text-sm text-neutral-500">
                No rounds configured yet. Add rounds inside Admin Studio → Live Quiz.
              </p>
            ) : (
              <div className="mt-14 flex flex-wrap items-center justify-center gap-x-14 gap-y-12">
                {quiz.rounds.map((round, idx) => {
                  const isDone = completedRoundIds.includes(round.id);
                  return (
                    <motion.button
                      key={round.id}
                      type="button"
                      initial={{ opacity: 0, scale: 0.85, y: 16 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: idx * 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -6 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleSelectRoundFromHub(round)}
                      className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
                    >
                      <div className="relative flex items-center justify-center">
                        <LiveRoundEmblem
                          preset={round.iconPreset}
                          customEmoji={round.customIconEmoji}
                          size={122}
                        />
                        {isDone && (
                          <span
                            title="Completed"
                            className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-black shadow-lg"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`mt-4 ${typo.heading} text-xl font-bold text-[#f8f5ec] transition-colors group-hover:text-[#f8e6a0]`}
                      >
                        {round.name}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* VIEW 2: ACTIVE ROUND — RAPID FIRE ENGINE */}
        {activeRound && activeRound.type === 'rapid-fire' && (
          <div className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center">
            <p className="font-mono text-xs tracking-[0.26em] text-[#d4af37] uppercase">
              {quiz.name} · {activeRound.name}
            </p>

            {/* Step A: Pick Team + 12-Question Set */}
            {!activeRapidSet && !rapidFinished && (
              <div className="mt-8 w-full max-w-3xl text-center">
                <div className="mb-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setRulesModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-4 py-1.5 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Round Rules</span>
                  </button>
                </div>
                <h2 className={`${typo.heading} text-3xl font-bold text-[#f8f5ec]`}>
                  Select Team &amp; 12-Question Rapid Pack
                </h2>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  {teams.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setRapidTeamId(t.id)}
                      className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
                        rapidTeamId === t.id
                          ? 'border-[#f8e6a0] bg-[#d4af37]/25 text-[#f8e6a0]'
                          : 'border-white/15 bg-black/40 text-neutral-300 hover:border-white/35'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {activeRound.rapidSets.map((set) => {
                    const alreadyUsed = (
                      usedRapidSetMap[activeRound.id] || []
                    ).includes(set.id);
                    return (
                      <button
                        key={set.id}
                        type="button"
                        disabled={!rapidTeamId}
                        onClick={() => setActiveRapidSetId(set.id)}
                        className={`flex flex-col items-start rounded-2xl border p-5 text-left backdrop-blur-md transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                          alreadyUsed
                            ? 'border-white/10 bg-black/30 text-neutral-500'
                            : 'border-[#d4af37]/35 bg-black/55 text-white hover:border-[#f8e6a0]'
                        }`}
                      >
                        <span className="font-display text-xl font-bold text-[#f8e6a0]">
                          {set.name}
                        </span>
                        <span className="mt-1 font-mono text-xs text-neutral-400">
                          {set.questions.length} Questions ·{' '}
                          {activeRound.rapidFireSec}s Clock
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step B: Ready / Running 12-Q Rapid Fire */}
            {activeRapidSet && !rapidStarted && !rapidFinished && (
              <div className="mt-12 text-center">
                <h2 className={`${typo.heading} text-4xl font-extrabold text-[#f8e6a0]`}>
                  {activeRapidSet.name}
                </h2>
                <p className="mt-3 text-lg text-neutral-300">
                  Team:{' '}
                  <strong className="text-white">
                    {teams.find((t) => t.id === rapidTeamId)?.name}
                  </strong>{' '}
                  · {activeRapidSet.questions.length} Questions ·{' '}
                  {activeRound.rapidFireSec} Seconds
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveRapidSetId(null)}
                    className="min-h-[44px] rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-neutral-300 hover:bg-white/5 cursor-pointer"
                  >
                    Change Pack
                  </button>
                  <button
                    type="button"
                    onClick={startRapidFireRun}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-7 py-3 text-sm font-extrabold text-black shadow-lg hover:brightness-105 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-black" />
                    <span>Start {activeRound.rapidFireSec}s Timer</span>
                  </button>
                </div>
              </div>
            )}

            {activeRapidSet && rapidStarted && !rapidFinished && (
              <div className="mt-4 w-full max-w-4xl text-center">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#f8e6a0]">
                      {teams.find((t) => t.id === rapidTeamId)?.name} · Question{' '}
                      {rapidQIdx + 1} / {activeRapidSet.questions.length}
                    </span>
                    {rapidSkippedIndices.includes(rapidQIdx) && (
                      <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200 uppercase">
                        Looping Skipped · {rapidQueue.length} left
                      </span>
                    )}
                  </div>
                  <BroadcastCountdownRing
                    timerSec={timerSec}
                    timerMaxSec={timerMaxSec}
                    timerRunning={timerRunning}
                    accentHex={activeThemeMeta?.accentHex || '#facc15'}
                  />
                </div>

                <QuestionStageSpotlightCard
                  cardKey={`${activeRapidSet.questions[rapidQIdx]?.id || 'rf-q'}-${rapidResults.length}`}
                  accentHex={activeThemeMeta?.accentHex || '#facc15'}
                >
                  <p className={`${typo.question} text-3xl leading-snug font-bold text-white sm:text-5xl [text-wrap:balance]`}>
                    {rapidQIdx + 1}){' '}
                    {activeRapidSet.questions[rapidQIdx]?.question}
                  </p>
                </QuestionStageSpotlightCard>

                {!audienceViewMode && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleRapidFireAnswer(true)}
                      className="inline-flex items-center gap-2.5 rounded-2xl border border-emerald-400/60 bg-emerald-500/20 px-7 py-4 text-lg font-extrabold text-emerald-200 transition-transform hover:scale-105 hover:bg-emerald-500/30 cursor-pointer"
                    >
                      <Check className="h-6 w-6 stroke-[3]" />
                      <span>Right (+{activeRound.ownMarks})</span>
                    </button>
                    <button
                      type="button"
                      disabled={rapidQueue.length <= 1}
                      onClick={handleSkipRapidFire}
                      title="Move to back of queue to revisit if time remains"
                      className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/60 bg-amber-500/20 px-6 py-4 text-base font-extrabold text-amber-200 transition-transform hover:scale-105 hover:bg-amber-500/30 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <SkipForward className="h-5 w-5" />
                      <span>Skip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRapidFireAnswer(false)}
                      className="inline-flex items-center gap-2.5 rounded-2xl border border-rose-400/60 bg-rose-500/20 px-7 py-4 text-lg font-extrabold text-rose-200 transition-transform hover:scale-105 hover:bg-rose-500/30 cursor-pointer"
                    >
                      <X className="h-6 w-6 stroke-[3]" />
                      <span>
                        Wrong
                        {activeRound.wrongDeduction > 0
                          ? ` (-${activeRound.wrongDeduction})`
                          : ''}
                      </span>
                    </button>
                  </div>
                )}

                {rapidResults.length > 0 && (
                  <motion.div
                    key={`${rapidResults[rapidResults.length - 1].index}-${rapidResults.length}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto mt-8 max-w-2xl rounded-2xl border border-[#d4af37]/30 bg-black/55 px-6 py-4 text-left backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-neutral-400 uppercase">
                        Previous Q#{rapidResults[rapidResults.length - 1].index}
                      </span>
                      <span
                        className={
                          rapidResults[rapidResults.length - 1].status ===
                          'right'
                            ? 'font-bold text-emerald-400'
                            : rapidResults[rapidResults.length - 1].status ===
                                'skipped'
                              ? 'font-bold text-amber-300'
                              : 'font-bold text-rose-400'
                        }
                      >
                        {rapidResults[rapidResults.length - 1].status.toUpperCase()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-neutral-300">
                      {rapidResults[rapidResults.length - 1].question}
                    </p>
                    <p className="mt-1.5 font-display text-lg font-bold text-[#f8e6a0]">
                      {rapidResults[rapidResults.length - 1].status === 'skipped'
                        ? 'Moved to Loop-Back Queue (Revisits automatically)'
                        : `Answer: ${rapidResults[rapidResults.length - 1].answer}`}
                    </p>
                  </motion.div>
                )}
              </div>
            )}

            {/* Step C: Rapid Fire 12-Question Summary */}
            {rapidFinished && (
              <div className="mt-8 w-full max-w-4xl">
                <div className="text-center">
                  <h2 className={`${typo.heading} text-3xl font-extrabold text-[#f8e6a0]`}>
                    Rapid Fire Complete ·{' '}
                    {teams.find((t) => t.id === rapidTeamId)?.name}
                  </h2>
                  <p className="mt-2 font-mono text-sm text-neutral-300">
                    Correct:{' '}
                    {rapidResults.filter((r) => r.status === 'right').length} /{' '}
                    {rapidResults.length}
                  </p>
                </div>

                <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                  {rapidResults.map((item, idx) => (
                    <div
                      key={`${item.index}-${idx}`}
                      className={`rounded-xl border px-4 py-3 text-sm backdrop-blur-md ${
                        item.status === 'right'
                          ? 'border-emerald-500/35 bg-emerald-500/15'
                          : item.status === 'skipped'
                            ? 'border-amber-500/35 bg-amber-500/15'
                            : 'border-rose-500/35 bg-rose-500/15'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="text-neutral-300">#{item.index}</span>
                        <span
                          className={
                            item.status === 'right'
                              ? 'font-bold text-emerald-300'
                              : item.status === 'skipped'
                                ? 'font-bold text-amber-300'
                                : 'font-bold text-rose-300'
                          }
                        >
                          {item.status === 'right'
                            ? '✓ Right'
                            : item.status === 'skipped'
                              ? '↷ Skipped'
                              : '✕ Wrong'}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-white">
                        {item.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[#f8e6a0]">
                        Ans: {item.answer}
                      </p>
                    </div>
                  ))}
                </div>

                {!audienceViewMode && (
                  <div className="mt-8 flex justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRapidSetId(null);
                        setRapidFinished(false);
                        setRapidResults([]);
                      }}
                      className="rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-6 py-2.5 text-sm font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                    >
                      Next Rapid Set
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseRoundBackToHub}
                      className="rounded-xl border border-white/20 px-6 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-white/5 cursor-pointer"
                    >
                      Return to Rounds Hub
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* VIEW 2B: GAMBLING ROUND — SILVER (IRON), GOLD, DIAMOND VAULTS */}
        {activeRound &&
          activeRound.type === 'gambling' &&
          !activeQuestion && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center text-center"
            >
              <p className="font-mono text-xs tracking-[0.26em] text-[#f8e6a0] uppercase">
                {quiz.name} · Non-Passable High Stakes
              </p>
              <h2
                className={`mt-2 ${typo.heading} text-4xl font-extrabold text-[#f8f5ec] sm:text-5xl`}
              >
                {activeRound.name}
              </h2>
              <p className="mt-2 font-mono text-xs text-neutral-300">
                Choose Your Risk Tier: Silver (Minecraft Iron), Gold Ingot, or Diamond Gem
              </p>

              <GamblingTierVaults
                questions={activeRound.questions}
                gamblingConfig={activeRound.gamblingConfig}
                usedMap={usedQuestionMap[activeRound.id] || {}}
                onSelectQuestion={(q, bNum) =>
                  handleOpenBubbleQuestion(activeRound, q, bNum)
                }
              />

              {!audienceViewMode && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setRulesModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-4 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Rules</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDirection((d) => (d === 'cw' ? 'ccw' : 'cw'))
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-xs font-semibold text-neutral-200 hover:border-[#d4af37]/50 cursor-pointer"
                  >
                    {direction === 'cw' ? (
                      <RotateCw className="h-3.5 w-3.5 text-[#f8e6a0]" />
                    ) : (
                      <RotateCcw className="h-3.5 w-3.5 text-[#f8e6a0]" />
                    )}
                    <span>
                      Turn Order:{' '}
                      {direction === 'cw' ? 'Clockwise' : 'Anticlockwise'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseRoundBackToHub}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/20 px-5 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/30 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Complete Round &amp; Return to Hub</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

        {/* VIEW 3: STANDARD 3D CRYSTAL BUBBLE PICKER */}
        {activeRound &&
          activeRound.type !== 'rapid-fire' &&
          activeRound.type !== 'gambling' &&
          !activeQuestion && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center text-center"
            >
              <p className="font-mono text-xs tracking-[0.26em] text-[#d4af37] uppercase">
                {quiz.name}
              </p>
              <h2
                className={`mt-2 ${typo.heading} text-4xl font-extrabold text-[#f8f5ec] sm:text-5xl`}
              >
                {activeRound.name}
              </h2>
              <p className="mt-2 font-mono text-xs text-neutral-300">
                {ROUND_TYPE_LABELS[activeRound.type]} ·{' '}
                {activeRound.questions.slice(0, 32).length} Questions Available
              </p>

              {/* CHOOSE YOUR OWN: 10-Category Interactive Voting Bar */}
              {activeRound.type === 'choose-your-own' &&
                (activeRound.chooseCategories || []).length > 0 && (
                  <div className="mt-6 w-full max-w-4xl rounded-2xl border border-sky-400/30 bg-black/55 p-4 backdrop-blur-md">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <span className="font-mono text-xs font-bold tracking-wider text-sky-300 uppercase">
                        Select or Vote a Topic Category
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedCategoryId && (
                          <button
                            type="button"
                            onClick={() => setSelectedCategoryId(null)}
                            className="rounded-lg border border-white/15 px-2.5 py-1 font-mono text-[11px] text-neutral-300 hover:text-white cursor-pointer"
                          >
                            Show All Topics
                          </button>
                        )}
                        {!audienceViewMode && (
                          <button
                            type="button"
                            disabled={isSpinningCat}
                            onClick={() => handleSpinCategoryVote(activeRound)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1 font-mono text-[11px] font-bold text-sky-200 hover:bg-sky-500/30 disabled:opacity-45 cursor-pointer"
                          >
                            <Dices className="h-3.5 w-3.5" />
                            <span>
                              {isSpinningCat
                                ? 'Voting Spin...'
                                : 'Topic Vote Roulette'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2">
                      {(activeRound.chooseCategories || []).map((cat) => {
                        const isChosen = selectedCategoryId === cat.id;
                        const isSpinLit = highlightedCatId === cat.id;
                        const count = getRoundOrderedQuestions(
                          activeRound
                        ).filter(
                          (q) =>
                            q.categoryId === cat.id &&
                            !usedQuestionMap[activeRound.id]?.[q.id]
                        ).length;
                        return (
                          <motion.button
                            key={cat.id}
                            type="button"
                            animate={isSpinLit ? { scale: 1.12 } : { scale: 1 }}
                            onClick={() =>
                              setSelectedCategoryId((prev) =>
                                prev === cat.id ? null : cat.id
                              )
                            }
                            style={{
                              borderColor:
                                isChosen || isSpinLit
                                  ? cat.colorHex
                                  : 'rgba(255,255,255,0.14)',
                              boxShadow:
                                isChosen || isSpinLit
                                  ? `0 0 22px ${cat.colorHex}55`
                                  : undefined,
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                              isChosen || isSpinLit
                                ? 'bg-white/15 text-white'
                                : 'bg-black/50 text-neutral-300 hover:bg-white/10'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: cat.colorHex }}
                            />
                            <span>{cat.name}</span>
                            <span className="font-mono text-[10px] text-neutral-400">
                              ({count})
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Design 4: Floating 3D Crystal Bubbles (up to 32) */}
              <div className="mt-10 grid grid-cols-4 gap-5 sm:grid-cols-6 md:grid-cols-8">
                {getRoundOrderedQuestions(activeRound).map((q, idx) => {
                  const catMatch =
                    activeRound.type !== 'choose-your-own' ||
                    !selectedCategoryId ||
                    q.categoryId === selectedCategoryId;
                  const catColor =
                    activeRound.type === 'choose-your-own' && q.categoryId
                      ? activeRound.chooseCategories?.find(
                          (c) => c.id === q.categoryId
                        )?.colorHex
                      : undefined;
                  return (
                    <div
                      key={q.id}
                      className={catMatch ? '' : 'opacity-25 scale-90 transition-all'}
                    >
                      <FloatingCrystalBubble
                        label={idx + 1}
                        index={idx}
                        status={usedQuestionMap[activeRound.id]?.[q.id]}
                        isSpinHighlighted={highlightedQuestionId === q.id}
                        accentHex={
                          catColor || activeThemeMeta?.accentHex || '#d4af37'
                        }
                        disabled={isSpinningOrb || !catMatch}
                        onClick={() =>
                          handleOpenBubbleQuestion(activeRound, q, idx + 1)
                        }
                      />
                    </div>
                  );
                })}
              </div>

              {!audienceViewMode && (
                <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    disabled={
                      isSpinningOrb ||
                      getRoundOrderedQuestions(activeRound).every(
                        (q) => usedQuestionMap[activeRound.id]?.[q.id]
                      )
                    }
                    onClick={() => handleSpinRandomOrb(activeRound)}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-5 py-2 text-xs font-extrabold text-amber-100 shadow-lg hover:bg-amber-400/30 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Dices className="h-4 w-4 text-[#f8e6a0]" />
                    <span>
                      {isSpinningOrb ? 'Spinning Orbs...' : 'Random Orb'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRulesModalOpen(true)}
                    title="View Round Rules"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-4 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Rules</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      isSpinningOrb ||
                      getRoundOrderedQuestions(activeRound).filter(
                        (q) => !usedQuestionMap[activeRound.id]?.[q.id]
                      ).length < 2
                    }
                    onClick={() => handleShuffleStageOrbs(activeRound)}
                    title="Randomize unanswered orb positions on the grid"
                    className="inline-flex items-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Shuffle Orbs</span>
                  </button>

                  {(activeRound.type === 'general' ||
                    activeRound.type === 'audio-visual' ||
                    activeRound.type === 'choose-your-own' ||
                    activeRound.type === 'do-or-die') && (
                    <button
                      type="button"
                      onClick={() =>
                        setDirection((d) => (d === 'cw' ? 'ccw' : 'cw'))
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-xs font-semibold text-neutral-200 hover:border-[#d4af37]/50 cursor-pointer"
                    >
                      {direction === 'cw' ? (
                        <RotateCw className="h-3.5 w-3.5 text-[#f8e6a0]" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5 text-[#f8e6a0]" />
                      )}
                      <span>
                        Pass Order:{' '}
                        {direction === 'cw' ? 'Clockwise' : 'Anticlockwise'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCloseRoundBackToHub}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/20 px-5 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/30 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Complete Round &amp; Return to Hub</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

        {/* VIEW 4: ACTIVE QUESTION PRESENTATION STAGE (3D Card Flip + Spotlights + Tension Ring) */}
        {activeRound && activeQuestion && (
          <QuestionStageSpotlightCard
            cardKey={activeQuestion.id}
            accentHex={activeThemeMeta?.accentHex || '#d4af37'}
            className="my-auto"
          >
            {/* Decorated Heading: Quiz Name & Round */}
            <div className="mb-4 flex flex-col items-center">
              <span className="font-mono text-xs tracking-[0.28em] text-[#d4af37] uppercase">
                {quiz.name}
              </span>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-3 font-mono text-sm text-neutral-300">
                <span>{activeRound.name}</span>
                {activeRound.type === 'gambling' && activeQuestion.gamblingTier && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#f8e6a0] uppercase">
                      <MinecraftTierIcon
                        tier={activeQuestion.gamblingTier}
                        size={20}
                      />
                      <span>
                        {activeQuestion.gamblingTier} (+
                        {resolveGamblingStakes(
                          activeRound.gamblingConfig,
                          activeQuestion.gamblingTier
                        ).right}{' '}
                        / -
                        {Math.abs(
                          resolveGamblingStakes(
                            activeRound.gamblingConfig,
                            activeQuestion.gamblingTier
                          ).wrong
                        )}
                        )
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Design 3: Tension Countdown Ring + KBC Audio Wave Indicator */}
            <div className="mb-5 flex flex-wrap items-center justify-center gap-4">
              <BroadcastCountdownRing
                timerSec={timerSec}
                timerMaxSec={timerMaxSec}
                timerRunning={timerRunning}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />

              {timerRunning && !muted && (
                <div
                  title="KBC Suspense Audio Active"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 backdrop-blur-md"
                >
                  <Music
                    className="h-3.5 w-3.5"
                    style={{ color: activeThemeMeta?.accentHex || '#f8e6a0' }}
                  />
                  <span className="flex items-end gap-0.5 h-3.5">
                    {[0, 1, 2].map((bar) => (
                      <motion.span
                        key={bar}
                        animate={{ scaleY: [0.35, 1, 0.45] }}
                        transition={{
                          duration: 0.55 + bar * 0.14,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="h-full w-1 origin-bottom rounded-full"
                        style={{
                          backgroundColor:
                            activeThemeMeta?.accentHex || '#f8e6a0',
                        }}
                      />
                    ))}
                  </span>
                </div>
              )}

              {!questionClosed && !audienceViewMode && (
                <button
                  type="button"
                  onClick={() => {
                    const nextRun = !timerRunning;
                    setTimerRunning(nextRun);
                    if (nextRun) {
                      liveQuizAudio.startKbcSuspense(config.customKbcAudioUrl);
                    } else {
                      liveQuizAudio.stopKbcSuspense();
                    }
                  }}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 font-mono text-xs text-neutral-200 backdrop-blur-md hover:border-white/35 cursor-pointer"
                >
                  {timerRunning ? 'Pause' : 'Resume'}
                </button>
              )}

              {!audienceViewMode && !answerRevealed && (
                <button
                  type="button"
                  onClick={() => setHostPeekAnswer((v) => !v)}
                  title="Private Host Peek (Never visible on Projector or Audience View)"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold backdrop-blur-md cursor-pointer ${
                    hostPeekAnswer
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-black/40 text-neutral-300 hover:border-amber-400/50'
                  }`}
                >
                  {hostPeekAnswer ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{hostPeekAnswer ? 'Hide Peek' : 'Peek Answer'}</span>
                </button>
              )}
            </div>

            {/* Private Host-Only Answer Peek Pill (Strict Audience Exclusion) */}
            {hostPeekAnswer && !audienceViewMode && !answerRevealed && (
              <div className="mb-4 rounded-xl border border-amber-400/45 bg-amber-950/75 px-4 py-2 text-xs text-amber-100 shadow-lg">
                <span className="font-mono font-bold tracking-wider text-amber-300 uppercase">
                  Host Private Answer:{' '}
                </span>
                <span className="font-semibold text-white">
                  {activeQuestion.answer}
                </span>
              </div>
            )}

            {/* Feature #4: Visual Steal / Pass Chain Strip for Passable Rounds */}
            {(activeRound.type === 'general' ||
              activeRound.type === 'audio-visual' ||
              activeRound.type === 'choose-your-own') &&
              teams.length > 1 && (
                <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5">
                  {teams.map((t, ti) => {
                    const isCurrent = ti === turnIndex;
                    const alreadyPassed = activePassTrail.includes(t.name) && !isCurrent;
                    const stepPts =
                      isCurrent && passDepth === 0
                        ? activeRound.ownMarks
                        : activeRound.passMarks;
                    return (
                      <div
                        key={t.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-all ${
                          isCurrent
                            ? 'border-[#f8e6a0] bg-[#d4af37]/25 text-[#f8e6a0] shadow-[0_0_16px_rgba(212,175,55,0.28)]'
                            : alreadyPassed
                              ? 'border-white/10 bg-black/30 text-neutral-500 line-through'
                              : 'border-white/10 bg-black/30 text-neutral-300'
                        }`}
                      >
                        <span>{t.name}</span>
                        {isCurrent && (
                          <span className="text-emerald-300">+{stepPts}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Audio Visual & Group Question Media Stage — Adaptive 2-Column Layout when Image/Video Uploaded */}
            {(activeRound.type === 'audio-visual' ||
              activeRound.type === 'group-question') &&
            (activeQuestion.imageUrl || activeQuestion.videoUrl) ? (
              <div className="mt-1 grid w-full max-w-4xl items-center gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#d4af37]/25 bg-black/50 p-3">
                  {activeQuestion.imageUrl && (
                    <img
                      src={activeQuestion.imageUrl}
                      alt="Audio Visual Clue"
                      referrerPolicy="no-referrer"
                      className="max-h-[36vh] w-auto max-w-full rounded-xl object-contain shadow-xl"
                    />
                  )}
                  {activeQuestion.videoUrl &&
                    (() => {
                      const ytUrl = toYoutubeEmbedUrl(activeQuestion.videoUrl);
                      if (ytUrl) {
                        return (
                          <div className="h-[200px] sm:h-[230px] w-full overflow-hidden rounded-xl border border-[#d4af37]/30 shadow-xl">
                            <iframe
                              src={ytUrl}
                              title="Audio Visual Video"
                              className="h-full w-full"
                              allow="autoplay; encrypted-media"
                              allowFullScreen
                            />
                          </div>
                        );
                      }
                      return (
                        <video
                          src={activeQuestion.videoUrl}
                          controls
                          autoPlay
                          className="max-h-[34vh] w-full rounded-xl bg-black shadow-xl"
                        />
                      );
                    })()}
                  {activeQuestion.audioUrl && (
                    <div className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-black/70 px-3 py-1.5">
                      <span className="shrink-0 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                        Audio
                      </span>
                      <audio
                        src={activeQuestion.audioUrl}
                        controls
                        className="h-8 w-full min-w-0"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center text-center lg:items-start lg:text-left">
                  <h2
                    className={`${typo.question} text-xl leading-snug font-bold text-[#f8f5ec] sm:text-3xl [text-wrap:balance]`}
                  >
                    {activeQuestion.question}
                  </h2>
                </div>
              </div>
            ) : (
              <>
                {(activeRound.type === 'audio-visual' ||
                  activeRound.type === 'group-question') &&
                  activeQuestion.audioUrl && (
                    <div className="mb-4 flex w-full max-w-md items-center gap-3 rounded-2xl border border-emerald-400/35 bg-black/65 px-3.5 py-2">
                      <span className="shrink-0 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                        Audio
                      </span>
                      <audio
                        src={activeQuestion.audioUrl}
                        controls
                        className="h-9 w-full min-w-0"
                      />
                    </div>
                  )}

                {/* Main Question Prompt */}
                <h2
                  className={`max-w-4xl ${typo.question} text-2xl leading-snug font-bold text-[#f8f5ec] sm:text-4xl [text-wrap:balance]`}
                >
                  {activeQuestion.question}
                </h2>
              </>
            )}

            {/* GROUP QUESTION: Match the Following Two-Column Board */}
            {activeRound.type === 'group-question' &&
              activeQuestion.questionFormat === 'match-following' &&
              activeQuestion.matchPairs &&
              activeQuestion.matchPairs.length > 0 && (
                <div className="mt-6 w-full max-w-3xl rounded-2xl border border-emerald-400/30 bg-black/55 p-4 text-left">
                  <p className="mb-3 font-mono text-xs font-bold tracking-wider text-emerald-300 uppercase">
                    Match the Following (All Teams — Non-Passable)
                  </p>
                  <div className="space-y-2">
                    {activeQuestion.matchPairs.map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="grid grid-cols-12 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm"
                      >
                        <div className="col-span-5 font-semibold text-white">
                          <span className="mr-2 font-mono text-[#d4af37]">
                            {idx + 1}.
                          </span>
                          {pair.left}
                        </div>
                        <div className="col-span-2 text-center font-mono text-xs text-neutral-500">
                          {answerRevealed ? '══▶' : '↔'}
                        </div>
                        <div
                          className={`col-span-5 font-semibold ${
                            answerRevealed
                              ? 'text-emerald-300'
                              : 'text-neutral-200'
                          }`}
                        >
                          {answerRevealed
                            ? pair.right
                            : activeQuestion.matchPairs![
                                (idx + 1) % activeQuestion.matchPairs!.length
                              ].right}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* HINT BUZZER: Ordered Clue Cards */}
            {activeRound.type === 'hint-buzzer' &&
              activeQuestion.hints &&
              activeQuestion.hints.length > 0 && (
                <div className="mt-6 w-full max-w-3xl space-y-2.5 text-left">
                  {activeQuestion.hints
                    .slice(0, revealedHintCount)
                    .map((hint, idx) => (
                      <motion.div
                        key={hint.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-start justify-between gap-4 rounded-xl border border-amber-500/35 bg-black/50 px-5 py-3.5"
                      >
                        <p className="text-base font-medium text-neutral-100 sm:text-lg">
                          <span className="mr-2 font-mono font-bold text-[#f8e6a0]">
                            {idx + 1})
                          </span>
                          {hint.text}
                        </p>
                        <span className="shrink-0 font-mono text-xs font-bold text-amber-300 tabular-nums">
                          +{hint.marks} pts
                        </span>
                      </motion.div>
                    ))}
                  {!questionClosed &&
                    !audienceViewMode &&
                    revealedHintCount < activeQuestion.hints.length && (
                      <div className="pt-2 text-center">
                        <button
                          type="button"
                          onClick={handleRevealNextHint}
                          className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>
                            Reveal Hint #{revealedHintCount + 1} (
                            {activeQuestion.hints[revealedHintCount]?.marks ||
                              10}{' '}
                            pts)
                          </span>
                        </button>
                      </div>
                    )}
                </div>
              )}

            {/* DO OR DIE: 4 MCQ Options + 50:50 & +15s Lifelines */}
            {activeRound.type === 'do-or-die' && activeQuestion.options && (
              <div className="mt-6 w-full max-w-3xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-xs text-neutral-300">
                    Non-Passable · Right: +
                    {activeQuestion.rightMarks ?? activeRound.ownMarks} pts ·
                    Wrong: -
                    {activeQuestion.wrongDeduction ?? activeRound.wrongDeduction}{' '}
                    pts
                  </p>

                  {/* Lifelines Bar for Current Turn Team */}
                  {!questionClosed && !audienceViewMode && activeTurnTeam && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          !activeTurnTeam.lifelines.fiftyFifty ||
                          eliminatedMcqIndices.length > 0 ||
                          lockedInMcqOption !== null
                        }
                        onClick={handleUseFiftyFifty}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
                          activeTurnTeam.lifelines.fiftyFifty
                            ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                            : 'border-white/10 bg-white/5 text-neutral-500 line-through'
                        }`}
                      >
                        <Split className="h-3.5 w-3.5" />
                        <span>50:50</span>
                      </button>

                      <button
                        type="button"
                        disabled={!activeTurnTeam.lifelines.plusFifteen}
                        onClick={handleUsePlusFifteen}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-35 ${
                          activeTurnTeam.lifelines.plusFifteen
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                            : 'border-white/10 bg-white/5 text-neutral-500 line-through'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>+15s</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {activeQuestion.options.map((opt, idx) => {
                    const isCorrectOpt = idx === activeMcqCorrectIdx;
                    const isPicked = idx === selectedMcqOption;
                    const isLocked = idx === lockedInMcqOption;
                    const isEliminated = eliminatedMcqIndices.includes(idx);

                    const stampState = isEliminated
                      ? 'eliminated'
                      : isLocked && !questionClosed
                        ? 'locked'
                        : questionClosed && isCorrectOpt
                          ? 'correct'
                          : questionClosed && isPicked && !isCorrectOpt
                            ? 'wrong'
                            : 'idle';

                    return (
                      <McqWaxStampOption
                        key={idx}
                        letter={String.fromCharCode(65 + idx)}
                        label={opt}
                        state={stampState}
                        interactive={true}
                        disabled={
                          questionClosed ||
                          isEliminated ||
                          lockedInMcqOption !== null ||
                          audienceViewMode
                        }
                        onClick={() =>
                          handleDoOrDieOptionClick(isCorrectOpt, idx)
                        }
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Design 1: 3D Official Answer Flip Card */}
            {answerRevealed && (
              <OfficialAnswerFlipCard
                answer={activeQuestion.answer}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            )}

            {/* Live Feedback Banner */}
            {stageFeedback && (
              <motion.p
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-4 font-mono text-sm font-bold ${
                  stageFeedback.tone === 'correct'
                    ? 'text-emerald-300'
                    : stageFeedback.tone === 'buzzer'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {stageFeedback.text}
              </motion.p>
            )}

            {/* Feature #18: Buzzer Lockout & Fastest-Finger Order Display */}
            {(activeRound.type === 'buzzer' ||
              activeRound.type === 'hint-buzzer') && (
              <FastestFingerQueuePanel
                buzzQueue={buzzQueue}
                lockedOutTeamIds={lockedOutTeamIds}
                teams={teams}
                questionClosed={questionClosed}
                onSelectTeam={!audienceViewMode ? handleBuzzerSelectTeam : undefined}
              />
            )}

            {/* GROUP QUESTION TEAM SELECTOR GRID */}
            {!audienceViewMode && activeRound.type === 'group-question' && !questionClosed && (
              <div className="mt-5 w-full max-w-3xl">
                <div className="rounded-2xl border border-emerald-400/30 bg-black/50 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-wider text-emerald-300 uppercase">
                      Select All Teams That Answered Correctly (+{activeRound.ownMarks} pts each)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setGroupCheckedTeamIds(teams.map((t) => t.id))
                        }
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-neutral-200 cursor-pointer"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setGroupCheckedTeamIds([])}
                        className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-neutral-300 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                    {teams.map((t) => {
                      const checked = groupCheckedTeamIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setGroupCheckedTeamIds((prev) =>
                              prev.includes(t.id)
                                ? prev.filter((x) => x !== t.id)
                                : [...prev, t.id]
                            )
                          }
                          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                            checked
                              ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                              : 'border-white/15 bg-black/50 text-neutral-300 hover:border-white/35'
                          }`}
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                          <span className="truncate">{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </QuestionStageSpotlightCard>
        )}
      </main>

      {/* PINNED HOST ACTION DOCKS (Rendered outside 3D card transform so buttons NEVER clip or lose usability when images are tall) */}
      {activeRound && activeQuestion && !audienceViewMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[45] flex justify-center px-4">
          {/* GENERAL, AUDIO VISUAL & CHOOSE YOUR OWN */}
          {(activeRound.type === 'general' ||
            activeRound.type === 'audio-visual' ||
            activeRound.type === 'choose-your-own') && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#d4af37]/35 bg-[#090b12]/94 px-4 py-2.5 shadow-[0_14px_44px_rgba(0,0,0,0.92)] backdrop-blur-xl">
              {!questionClosed ? (
                <>
                  <button
                    type="button"
                    onClick={handlePassQuestion}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-5 py-2.5 text-sm font-extrabold text-amber-200 transition-all hover:bg-amber-500/25 cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" />
                    <span>Pass</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCorrectGeneral}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-black shadow-lg transition-all hover:bg-emerald-400 cursor-pointer"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    <span>
                      Correct (+
                      {passDepth === 0
                        ? activeRound.ownMarks
                        : activeRound.passMarks}
                      )
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEndQuestion}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-2.5 text-sm font-bold text-rose-200 transition-all hover:bg-rose-500/25 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>End Qsn</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetActiveQuestionState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-8 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>Next Question</span>
                </button>
              )}
            </div>
          )}

          {/* GROUP QUESTION CONTROLS */}
          {activeRound.type === 'group-question' && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/35 bg-[#090b12]/94 px-4 py-2.5 shadow-[0_14px_44px_rgba(0,0,0,0.92)] backdrop-blur-xl">
              {!questionClosed ? (
                <>
                  {!answerRevealed && (
                    <button
                      type="button"
                      onClick={() => setAnswerRevealed(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-5 py-2.5 text-sm font-bold text-[#f8e6a0] cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Reveal Answer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleGroupAwardTeams}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-black shadow-lg hover:bg-emerald-400 cursor-pointer"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    <span>
                      Award +{activeRound.ownMarks} pts to Selected (
                      {groupCheckedTeamIds.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEndQuestion}
                    className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-2.5 text-sm font-bold text-rose-200 cursor-pointer"
                  >
                    End Qsn
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetActiveQuestionState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-8 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>Next Group Question</span>
                </button>
              )}
            </div>
          )}

          {/* GAMBLING ROUND CONTROLS */}
          {activeRound.type === 'gambling' && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#d4af37]/35 bg-[#090b12]/94 px-4 py-2.5 shadow-[0_14px_44px_rgba(0,0,0,0.92)] backdrop-blur-xl">
              {!questionClosed ? (
                (() => {
                  const stakes = resolveGamblingStakes(
                    activeRound.gamblingConfig,
                    activeQuestion.gamblingTier || 'silver'
                  );
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => handleGamblingOutcome(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-black shadow-lg hover:bg-emerald-400 cursor-pointer"
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>Right (+{stakes.right})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGamblingOutcome(false)}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-6 py-2.5 text-sm font-extrabold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                      >
                        <X className="h-4 w-4 stroke-[3]" />
                        <span>Wrong (-{Math.abs(stakes.wrong)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleEndQuestion}
                        className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-neutral-300 hover:bg-white/5 cursor-pointer"
                      >
                        End Qsn
                      </button>
                    </>
                  );
                })()
              ) : (
                <button
                  type="button"
                  onClick={resetActiveQuestionState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-8 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>Back to Gambling Vaults</span>
                </button>
              )}
            </div>
          )}

          {/* DO OR DIE CONTROLS */}
          {activeRound.type === 'do-or-die' && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#d4af37]/35 bg-[#090b12]/94 px-4 py-2.5 shadow-[0_14px_44px_rgba(0,0,0,0.92)] backdrop-blur-xl">
              {!questionClosed ? (
                <>
                  <button
                    type="button"
                    disabled={lockedInMcqOption !== null}
                    onClick={() => handleDoOrDieOutcome(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-black hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    <span>Right</span>
                  </button>
                  <button
                    type="button"
                    disabled={lockedInMcqOption !== null}
                    onClick={() => handleDoOrDieOutcome(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-6 py-2.5 text-sm font-extrabold text-rose-200 hover:bg-rose-500/30 cursor-pointer disabled:opacity-50"
                  >
                    <X className="h-4 w-4 stroke-[3]" />
                    <span>Wrong</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEndQuestion}
                    className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-neutral-300 hover:bg-white/5 cursor-pointer"
                  >
                    End Qsn
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetActiveQuestionState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-8 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>Next Question</span>
                </button>
              )}
            </div>
          )}

          {/* NORMAL BUZZER & HINT BUZZER CONTROLS */}
          {(activeRound.type === 'buzzer' ||
            activeRound.type === 'hint-buzzer') && (
            <div className="pointer-events-auto flex max-w-xl flex-col items-center gap-2.5 rounded-2xl border border-[#d4af37]/35 bg-[#090b12]/94 px-4 py-3 shadow-[0_14px_44px_rgba(0,0,0,0.92)] backdrop-blur-xl">
              {!questionClosed ? (
                <>
                  <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
                    <label className="font-mono text-xs tracking-wider text-neutral-300 uppercase">
                      Who Buzzed?
                    </label>
                    <select
                      value={buzzedTeamId}
                      onChange={(e) =>
                        handleBuzzerSelectTeam(e.target.value)
                      }
                      className="rounded-xl border border-[#d4af37]/50 bg-[#12131a] px-3.5 py-2 text-xs font-bold text-[#f8e6a0] outline-none"
                    >
                      <option value="">-- Select Team --</option>
                      {teams.map((t) => {
                        const locked = lockedOutTeamIds.includes(t.id);
                        return (
                          <option key={t.id} value={t.id} disabled={locked}>
                            {t.name}
                            {locked ? ' (Wrong - Locked)' : ''}
                          </option>
                        );
                      })}
                    </select>
                    {!buzzedTeamId &&
                      (() => {
                        const nextQueued = buzzQueue.find(
                          (q) => q.status === 'queued'
                        );
                        if (!nextQueued) return null;
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              handleBuzzerSelectTeam(nextQueued.teamId)
                            }
                            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300/60 bg-amber-400/20 px-3 py-2 font-mono text-xs font-extrabold text-[#f8e6a0] hover:bg-amber-400/30 cursor-pointer tabular-nums"
                          >
                            <Zap className="h-3.5 w-3.5 text-amber-300" />
                            <span>
                              Call #{nextQueued.rank}: {nextQueued.teamName} (+
                              {nextQueued.deltaMs} ms)
                            </span>
                          </button>
                        );
                      })()}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      disabled={!buzzedTeamId}
                      onClick={() => handleBuzzerJudge(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs sm:text-sm font-extrabold text-black transition-all hover:bg-emerald-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                      <span>
                        {activeRound.type === 'buzzer' &&
                        activeRound.buzzerHitMarks &&
                        activeRound.buzzerHitMarks.length > 0
                          ? `Right Hit #${lockedOutTeamIds.length + 1} (+${
                              activeRound.buzzerHitMarks[
                                Math.min(
                                  lockedOutTeamIds.length,
                                  activeRound.buzzerHitMarks.length - 1
                                )
                              ]
                            } pts)`
                          : 'Right Answer'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={!buzzedTeamId}
                      onClick={() => handleBuzzerJudge(false)}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-5 py-2 text-xs sm:text-sm font-extrabold text-rose-200 transition-all hover:bg-rose-500/30 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <X className="h-4 w-4 stroke-[3]" />
                      <span>
                        Wrong (-
                        {Math.abs(activeRound.wrongDeduction)})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEndQuestion}
                      className="rounded-xl border border-white/20 px-4 py-2 text-xs sm:text-sm font-semibold text-neutral-300 hover:bg-white/5 cursor-pointer"
                    >
                      End Qsn
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetActiveQuestionState}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-8 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>Next Question</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Design 2: Reactive Ambient Soundwave Visualizer & Cinematic Broadcast HUD */}
      <AmbientSoundwaveBar
        active={timerRunning}
        muted={muted}
        accentHex={activeThemeMeta?.accentHex || '#d4af37'}
        feedbackTone={stageFeedback?.tone || null}
      />
      <ScoreDeltaPopupBar deltas={scoreDeltas} />
      <LiveQuizBroadcastHud
        roundName={activeRound?.name}
        quizName={quiz.name}
        viewMode={
          intermissionOpen
            ? 'intermission'
            : showLeaderboard
              ? 'leaderboard'
              : rapidStarted || rapidFinished
                ? 'rapid-fire'
                : activeQuestion
                  ? 'question'
                  : activeRound?.type === 'gambling'
                    ? 'gambling'
                    : activeRound
                      ? 'bubbles'
                      : 'hub'
        }
        rankedTeams={rankedTeams}
        timerRunning={timerRunning}
        isTieBreaker={tieOpen}
        accentHex={activeThemeMeta?.accentHex || '#d4af37'}
      />

      {/* Design 4: Holographic Bottom-Right Team Turn Emblem */}
      {activeRound &&
        (activeRound.type === 'general' ||
          activeRound.type === 'audio-visual' ||
          activeRound.type === 'choose-your-own' ||
          activeRound.type === 'do-or-die' ||
          activeRound.type === 'gambling') &&
        teams.length > 0 &&
        activeTurnTeam && (
          <HolographicTeamTurnHud
            activeTeamName={activeTurnTeam.name}
            nextTeamName={nextTurnTeam?.name}
            passDepth={passDepth}
            direction={direction}
            accentHex={activeThemeMeta?.accentHex || '#d4af37'}
            teamColorHex={activeTurnTeam.colorHex}
            teamEmblem={activeTurnTeam.emblem}
            isHostControls={!audienceViewMode}
            onToggleDirection={() =>
              setDirection((d) => (d === 'cw' ? 'ccw' : 'cw'))
            }
            onAdvanceTurn={() => setTurnIndex((prev) => getNextTeamIndex(prev))}
          />
        )}

      {/* Design 3: Animated Transition Curtains */}
      <StageTransitionCurtain
        curtainKey={curtainState?.key || null}
        roundName={curtainState?.roundName}
        accentHex={curtainState?.accentHex}
      />

      {/* CUTSCENE OVERLAY */}
      <AnimatePresence>
        {cutsceneRound && (() => {
          const csThemeId = resolveThemeForRound(cutsceneRound);
          const csThemeMeta = getThemeMeta(csThemeId);
          const roundIdx = quiz.rounds.findIndex(
            (r) => r.id === cutsceneRound.id
          );
          return (
            <LiveQuizCutsceneOverlay
              cutscene={cutsceneRound.cutscene}
              roundName={cutsceneRound.name}
              roundTypeLabel={ROUND_TYPE_LABELS[cutsceneRound.type]}
              customMediaUrl={cutsceneRound.customCutsceneMediaUrl}
              customMediaType={cutsceneRound.customCutsceneMediaType}
              roundNumber={roundIdx >= 0 ? roundIdx + 1 : undefined}
              totalRounds={quiz.rounds.length}
              themeId={csThemeId}
              accentHex={csThemeMeta.accentHex}
              stakesSummary={formatRoundStakesSummary(cutsceneRound)}
              headingFontClass={typo.heading}
              onComplete={() => setCutsceneRound(null)}
            />
          );
        })()}
      </AnimatePresence>

      {/* TEAM SETUP MODAL */}
      <AnimatePresence>
        {teamSetupOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10020] flex items-start justify-center overflow-y-auto no-scrollbar bg-black/90 p-5 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="my-auto w-full max-w-3xl rounded-2xl border border-[#d4af37]/40 bg-[#0d0e14] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.22em] text-[#d4af37] uppercase">
                    Live Show Roster · Logos &amp; Colors
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    Configure Participating Teams
                  </h3>
                </div>
                {teams.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRoundAfterSetup(null);
                      setTeamSetupOpen(false);
                    }}
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="mt-5">
                <label className="block font-mono text-xs text-neutral-300 uppercase">
                  Number of Teams ({draftTeamCount})
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setDraftTeamCount(n)}
                      className={`h-10 w-10 rounded-xl font-mono text-sm font-bold transition-all cursor-pointer ${
                        draftTeamCount === n
                          ? 'bg-[#d4af37] text-black'
                          : 'border border-white/15 bg-white/5 text-neutral-300 hover:border-white/35'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid max-h-[54vh] gap-3.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {Array.from({ length: draftTeamCount }).map((_, idx) => {
                  const chosenColor =
                    draftTeamColors[idx] ||
                    TEAM_COLOR_PRESETS[idx % TEAM_COLOR_PRESETS.length].hex;
                  const chosenEmblem =
                    draftTeamEmblems[idx] ||
                    TEAM_EMBLEM_PRESETS[idx % TEAM_EMBLEM_PRESETS.length].id;
                  const teamNameVal =
                    draftTeamNames[idx] || `Team ${String.fromCharCode(65 + idx)}`;

                  return (
                    <div
                      key={idx}
                      className="rounded-xl border bg-black/45 p-3.5"
                      style={{ borderColor: `${chosenColor}45` }}
                    >
                      <div className="flex items-center gap-2.5">
                        <LiveTeamCrestBadge
                          name={teamNameVal}
                          colorHex={chosenColor}
                          emblem={chosenEmblem}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <label className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                            Team {idx + 1} Name
                          </label>
                          <input
                            type="text"
                            value={draftTeamNames[idx] || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftTeamNames((prev) => {
                                const next = [...prev];
                                next[idx] = val;
                                return next;
                              });
                            }}
                            placeholder={`Team ${String.fromCharCode(65 + idx)}`}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-sm text-white outline-none focus:border-[#d4af37]"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5" role="group" aria-label={`Team ${idx + 1} color`}>
                          {TEAM_COLOR_PRESETS.map((preset) => {
                            const selected = chosenColor === preset.hex;
                            return (
                              <button
                                key={preset.hex}
                                type="button"
                                title={preset.label}
                                aria-label={preset.label}
                                onClick={() =>
                                  setDraftTeamColors((prev) => {
                                    const next = [...prev];
                                    next[idx] = preset.hex;
                                    return next;
                                  })
                                }
                                className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform cursor-pointer ${
                                  selected
                                    ? 'scale-115 border-white ring-2 ring-white/40'
                                    : 'border-white/25 opacity-80 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              >
                                {selected && (
                                  <Check className="h-3 w-3 text-[#090b12] stroke-[3]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={`Team ${idx + 1} emblem`}>
                        {TEAM_EMBLEM_PRESETS.map((em) => {
                          const active = chosenEmblem === em.id;
                          return (
                            <button
                              key={em.id}
                              type="button"
                              title={em.label}
                              aria-label={`${em.label} emblem`}
                              onClick={() =>
                                setDraftTeamEmblems((prev) => {
                                  const next = [...prev];
                                  next[idx] = em.id;
                                  return next;
                                })
                              }
                              className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                active
                                  ? 'border-white/60 bg-white/15'
                                  : 'border-white/10 bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-white'
                              }`}
                              style={active ? { color: chosenColor, borderColor: chosenColor } : undefined}
                            >
                              <TeamEmblemIcon emblem={em.id} className="h-3.5 w-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleConfirmTeams}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-6 py-2.5 text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {pendingRoundAfterSetup
                      ? `Save & Start ${pendingRoundAfterSetup.name}`
                      : 'Save Teams'}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NEW FEATURE 7: INTERMISSION / BREAK LOBBY SCREEN */}
      <AnimatePresence>
        {intermissionOpen && (
          <IntermissionLobbyOverlay
            quizName={quiz.name}
            quizSubtitle={quiz.subtitle}
            quizEventCrestUrl={quiz.eventCrestUrl}
            title={intermissionTitle}
            subtitle={intermissionSubtitle}
            remainingSec={intermissionSec}
            totalSec={intermissionTotalSec}
            running={intermissionRunning}
            rankedTeams={rankedTeams}
            isHostControls={!audienceViewMode}
            musicEnabled={intermissionMusic && !muted}
            musicTitle={
              config.intermissionAudioTitle ||
              (config.intermissionAudioUrl
                ? 'Custom Break Track'
                : 'DQR Lounge Synth')
            }
            onChangeTitle={setIntermissionTitle}
            onChangeSubtitle={setIntermissionSubtitle}
            onToggleRun={() => setIntermissionRunning((r) => !r)}
            onAddMinute={() => {
              setIntermissionSec((s) => s + 60);
              setIntermissionTotalSec((t) => Math.max(t + 60, intermissionSec + 60));
            }}
            onSetPresetSec={(sec) => {
              setIntermissionSec(sec);
              setIntermissionTotalSec(sec);
              setIntermissionRunning(true);
            }}
            onToggleMusic={() => setIntermissionMusic((m) => !m)}
            onResumeShow={() => {
              setIntermissionRunning(false);
              setIntermissionOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* FULL LUMINOUS LEADERBOARD + GRAND FINALE + TIE-BREAKER LAUNCH */}
      <AnimatePresence>
        {showLeaderboard && (
          <LuminousLeaderboardView
            quizName={quiz.name}
            rounds={quiz.rounds}
            rankedTeams={rankedTeams}
            finaleMode={finaleMode}
            winnerSpotlight={winnerSpotlight}
            onToggleWinnerSpotlight={() => setWinnerSpotlight((v) => !v)}
            isHostControls={!audienceViewMode}
            editScoreMode={editScoreMode}
            onToggleEditScore={() => setEditScoreMode((v) => !v)}
            hasTie={hasTopTie}
            onLaunchTieBreaker={handleLaunchTieBreaker}
            onOpenReportModal={() => setReportModalOpen(true)}
            onOpenAuditLog={() => setAuditModalOpen(true)}
            auditCount={auditLog.length}
            onBackToRounds={() => {
              setFinaleMode(false);
              setShowLeaderboard(false);
            }}
            onExitStage={handleExitStage}
            onClose={() => {
              setEditScoreMode(false);
              setShowLeaderboard(false);
            }}
            onChangeRoundScore={(teamId, roundId, val) => {
              setTeams((prev) =>
                prev.map((t) =>
                  t.id === teamId
                    ? {
                        ...t,
                        roundScores: { ...t.roundScores, [roundId]: val },
                      }
                    : t
                )
              );
            }}
            onChangeManualAdjust={(teamId, val) => {
              setTeams((prev) =>
                prev.map((t) =>
                  t.id === teamId ? { ...t, manualAdjust: val } : t
                )
              );
            }}
          />
        )}
      </AnimatePresence>

      {/* SUDDEN-DEATH TIE-BREAKER ARENA */}
      <AnimatePresence>
        {tieOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10045] flex items-start justify-center overflow-y-auto no-scrollbar bg-[#090d20]/95 p-5 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="my-auto w-full max-w-3xl rounded-3xl border border-rose-400/50 bg-[#0d1022] p-6 sm:p-8 shadow-[0_0_90px_rgba(244,63,94,0.28)] text-center"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <p className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.25em] text-rose-300 uppercase">
                  <Swords className="h-4 w-4" />
                  <span>Sudden-Death Tie-Breaker</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    liveQuizAudio.stopKbcSuspense();
                    setTieTimerRunning(false);
                    setTieOpen(false);
                  }}
                  className="rounded-lg p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Participating Tied Teams Toggle */}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {teams.map((t) => {
                  const active = tieTeamIds.includes(t.id);
                  const elim = tieEliminatedIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setTieTeamIds((prev) =>
                          prev.includes(t.id)
                            ? prev.filter((x) => x !== t.id)
                            : [...prev, t.id]
                        )
                      }
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition-all cursor-pointer ${
                        elim
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-300 line-through'
                          : active
                            ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-neutral-400'
                      }`}
                    >
                      {t.name} ({getTeamTotal(t)})
                    </button>
                  );
                })}
              </div>

              <div className="my-5 flex justify-center">
                <BroadcastCountdownRing
                  timerSec={tieTimerSec}
                  timerMaxSec={15}
                  timerRunning={tieTimerRunning && !tieWinnerName}
                  accentHex="#fb7185"
                />
              </div>

              {/* Question Prompt + Editable Bank Swap */}
              <div className="space-y-3">
                <textarea
                  rows={2}
                  value={tieQuestionText}
                  onChange={(e) => setTieQuestionText(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-center font-sans text-xl font-bold text-white outline-none focus:border-rose-400"
                />
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx =
                        (tieQuestionIdx + 1) % effectiveTieBank.length;
                      setTieQuestionIdx(nextIdx);
                      setTieQuestionText(effectiveTieBank[nextIdx].question);
                      setTieAnswerText(effectiveTieBank[nextIdx].answer);
                      setTieAnswerRevealed(false);
                      setTieEliminatedIds([]);
                      setTieBuzzedId('');
                      setTieWinnerName(null);
                      setTieTimerSec(15);
                      setTieTimerRunning(true);
                      liveQuizAudio.startKbcSuspense(config.customKbcAudioUrl);
                    }}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-neutral-200 hover:border-amber-300 cursor-pointer"
                  >
                    Next Tie-Breaker Question
                  </button>
                  <button
                    type="button"
                    onClick={() => setTieAnswerRevealed((v) => !v)}
                    className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 font-mono text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    {tieAnswerRevealed ? 'Hide Answer' : 'Reveal Answer'}
                  </button>
                </div>
                {tieAnswerRevealed && (
                  <p className="font-display text-xl font-extrabold text-[#f8e6a0]">
                    Answer: {tieAnswerText}
                  </p>
                )}
              </div>

              {tieWinnerName ? (
                <div className="mt-6 space-y-4">
                  <div className="relative">
                    <WinnerColumnSpotlightBeam />
                    <div className="relative z-10 rounded-2xl border border-amber-300/75 bg-gradient-to-r from-emerald-500/25 via-amber-500/20 to-emerald-500/25 px-6 py-4 font-display text-3xl font-extrabold text-[#f8e6a0] shadow-[0_0_60px_rgba(251,191,36,0.35)]">
                      Tie Broken! Winner: {tieWinnerName} (+1 pt)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      liveQuizAudio.stopKbcSuspense();
                      setTieOpen(false);
                    }}
                    className="relative z-10 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-6 py-2.5 text-sm font-extrabold text-black cursor-pointer"
                  >
                    Update Leaderboard
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex flex-col items-center gap-4">
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <label className="font-mono text-xs text-neutral-400 uppercase">
                      Who Buzzed?
                    </label>
                    <select
                      value={tieBuzzedId}
                      onChange={(e) => {
                        setTieBuzzedId(e.target.value);
                        if (e.target.value) {
                          liveQuizAudio.playBuzzerSfx();
                          liveQuizAudio.stopKbcSuspense();
                          setTieTimerRunning(false);
                        }
                      }}
                      className="rounded-xl border border-rose-400/50 bg-[#12131a] px-4 py-2 text-sm font-bold text-[#f8e6a0] outline-none"
                    >
                      <option value="">-- Select Team --</option>
                      {tieTeamIds.map((id) => {
                        const team = teams.find((t) => t.id === id);
                        if (!team) return null;
                        const elim = tieEliminatedIds.includes(id);
                        return (
                          <option key={id} value={id} disabled={elim}>
                            {team.name}
                            {elim ? ' (Out)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      disabled={!tieBuzzedId}
                      onClick={() => handleTieJudge(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-black disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                      <span>Right — Wins Tie-Breaker!</span>
                    </button>
                    <button
                      type="button"
                      disabled={!tieBuzzedId}
                      onClick={() => handleTieJudge(false)}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-6 py-2.5 text-sm font-extrabold text-rose-200 disabled:opacity-40 cursor-pointer"
                    >
                      <X className="h-4 w-4 stroke-[3]" />
                      <span>Wrong (Eliminate)</span>
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LIVE BROADCAST & PARTY CONNECT MODAL */}
      <AnimatePresence>
        {(partyModalOpen || qrModalOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10048] flex items-start justify-center overflow-y-auto no-scrollbar bg-black/90 p-5 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="my-auto w-full max-w-2xl rounded-3xl border border-[#d4af37]/45 bg-[#0c0e17] p-6 sm:p-8 shadow-2xl"
            >
              {/* Modal Header & Tabs */}
              <div className="flex flex-col gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-[0.22em] text-[#d4af37] uppercase">
                      <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                      <span>Live Broadcast Hub</span>
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-white">
                      Connect Audience & Teams
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPartyModalOpen(false);
                      setQrModalOpen(false);
                    }}
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPartyModalTab('audience')}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-bold transition-all cursor-pointer ${
                      partyModalTab === 'audience'
                        ? 'border border-[#d4af37]/60 bg-[#d4af37]/20 text-[#f8e6a0] shadow-[0_0_15px_rgba(212,175,55,0.2)]'
                        : 'border border-white/10 bg-white/5 text-neutral-400 hover:bg-white/10'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>Audience Live Watch</span>
                    {audienceCount > 0 && (
                      <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                        {audienceCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPartyModalTab('buzzer')}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-bold transition-all cursor-pointer ${
                      partyModalTab === 'buzzer'
                        ? 'border border-rose-400/60 bg-rose-500/20 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
                        : 'border border-white/10 bg-white/5 text-neutral-400 hover:bg-white/10'
                    }`}
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Team Phone Buzzers</span>
                    {totalConnectedPhones > 0 && (
                      <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] font-black text-black">
                        {totalConnectedPhones}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {partyModalTab === 'audience' ? (
                /* TAB 1: AUDIENCE VIEW PARTY CODE */
                <div className="mt-6 space-y-6">
                  <div className="rounded-2xl border border-[#d4af37]/30 bg-gradient-to-b from-[#1a1c29] to-[#0c0e17] p-5">
                    <p className="font-mono text-xs uppercase tracking-widest text-[#d4af37]">
                      6-Digit Spectator Party Code
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                      <div className="font-mono text-4xl sm:text-5xl font-black tracking-[0.25em] text-[#f8e6a0] drop-shadow-[0_0_20px_rgba(212,175,55,0.4)]">
                        {partyCode}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(partyCode).catch(() => {});
                            setCopiedPartyCode(true);
                            window.setTimeout(() => setCopiedPartyCode(false), 1800);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-3.5 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{copiedPartyCode ? 'Copied!' : 'Copy Code'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRegeneratePartyCode}
                          title="Generate a brand-new random 6-digit party code"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-neutral-300 hover:border-white/40 hover:bg-white/10 cursor-pointer"
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          <span>Regenerate</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-[200px_1fr] items-center">
                    <div className="flex flex-col items-center">
                      <div className="rounded-2xl bg-white p-3 shadow-xl">
                        {audienceQrDataUrl ? (
                          <img
                            src={audienceQrDataUrl}
                            alt="Audience Watch QR Code"
                            className="h-40 w-40"
                          />
                        ) : (
                          <div className="flex h-40 w-40 items-center justify-center text-xs text-neutral-500">
                            Generating QR...
                          </div>
                        )}
                      </div>
                      <p className="mt-2 text-center font-mono text-[11px] text-neutral-400">
                        Scan to Watch on Phone
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="font-mono text-[11px] text-neutral-400 uppercase">
                          Direct Audience Watch Link
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            value={audienceWatchUrl}
                            className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-xs text-neutral-200 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(audienceWatchUrl).catch(() => {});
                              setCopiedPartyLink(true);
                              window.setTimeout(() => setCopiedPartyLink(false), 1800);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 py-2 text-xs font-bold text-[#f8e6a0] cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedPartyLink ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                          </span>
                          <span className="font-mono text-xs font-bold text-emerald-300">
                            {audienceCount} Spectator{audienceCount === 1 ? '' : 's'} Active Now
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-300 leading-relaxed">
                          Spectators enter this 6-digit party code to watch live questions, timers, scores, and podium celebrations in real time. Audience members are strictly read-only and cannot alter scores or control the quiz.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* TAB 2: PHONE BUZZER ROOM */
                <div className="mt-6 grid gap-6 sm:grid-cols-[220px_1fr] items-center">
                  <div className="flex flex-col items-center">
                    <div className="rounded-2xl bg-white p-3 shadow-xl">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Team Buzzer QR Code"
                          className="h-44 w-44"
                        />
                      ) : (
                        <div className="flex h-44 w-44 items-center justify-center text-xs text-neutral-500">
                          Generating QR...
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQrOnProjector((v) => !v)}
                      className={`mt-3 w-full rounded-xl border px-3 py-2 font-mono text-xs font-bold transition-all cursor-pointer ${
                        showQrOnProjector
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                      }`}
                    >
                      {showQrOnProjector
                        ? 'Hide QR on Projector'
                        : 'Show QR on Projector'}
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="font-mono text-[11px] text-neutral-400 uppercase">
                        Direct Join Link
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={buzzerJoinUrl}
                          className="flex-1 min-w-0 rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-xs text-neutral-200 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(buzzerJoinUrl).catch(() => {});
                            setCopiedQrLink(true);
                            window.setTimeout(() => setCopiedQrLink(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 py-2 text-xs font-bold text-[#f8e6a0] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{copiedQrLink ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="font-mono text-[11px] text-neutral-400 uppercase">
                        Connected Phones by Team ({totalConnectedPhones} Online)
                      </p>
                      {teams.length === 0 ? (
                        <p className="mt-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-neutral-400">
                          Enter your teams when opening your first round, or click &ldquo;Teams&rdquo; to set team names first.
                        </p>
                      ) : (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {teams.map((t) => {
                            const count = connectedPhoneMap[t.id] || 0;
                            return (
                              <div
                                key={t.id}
                                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                  count > 0
                                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                                    : 'border-white/10 bg-black/40 text-neutral-400'
                                }`}
                              >
                                <span className="truncate font-bold">{t.name}</span>
                                <span className="font-mono text-[11px]">
                                  {count > 0 ? `${count} linked` : '0'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-neutral-400 leading-relaxed">
                      During Normal Buzzer, Hint Buzzer, and Sudden-Death Tie-Breaker questions, the first phone tap locks out other buzzers automatically and shows reaction time on stage.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NEW FEATURE 9: POST-SHOW PRINTABLE REPORT & CERTIFICATE GENERATOR MODAL */}
      <AnimatePresence>
        {reportModalOpen && (() => {
          const stats = resolveShowStats(rankedTeams, quiz.rounds);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[10050] flex items-start justify-center overflow-y-auto no-scrollbar bg-black/92 p-5 backdrop-blur-xl"
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                className="my-auto w-full max-w-3xl rounded-3xl border border-[#d4af37]/50 bg-[#0d1020] p-6 sm:p-8 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-[0.22em] text-[#d4af37] uppercase">
                      <Award className="h-4 w-4" />
                      <span>Match Summary &amp; Certificates</span>
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-white">
                      {quiz.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="rounded-lg p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Quick Summary Stats */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
                    <p className="font-mono text-[10px] tracking-wider text-amber-300 uppercase">
                      Champion Standing
                    </p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-white">
                      {stats.champion
                        ? `${stats.champion.name} (${stats.champion.total} pts)`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sky-400/35 bg-sky-500/10 p-4">
                    <p className="font-mono text-[10px] tracking-wider text-sky-300 uppercase">
                      Peak Round Highlight
                    </p>
                    <p className="mt-1 font-sans text-lg font-bold text-white">
                      {stats.bestRoundHighlight}
                    </p>
                  </div>
                </div>

                {/* Report Download & Print Actions */}
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      downloadLiveMatchReportPng({
                        quizName: quiz.name,
                        subtitle: quiz.subtitle,
                        rounds: quiz.rounds,
                        rankedTeams,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-5 py-3 text-xs font-extrabold text-black shadow-lg hover:brightness-105 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Match Report (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print Official Standings</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReportModalOpen(false);
                      setAuditModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/45 bg-indigo-500/20 px-5 py-3 text-xs font-bold text-indigo-100 hover:bg-indigo-500/30 cursor-pointer"
                  >
                    <ClipboardList className="h-4 w-4" />
                    <span>View Question Replay ({auditLog.length})</span>
                  </button>
                </div>

                {/* Podium Winner Certificates */}
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="font-mono text-xs font-bold tracking-wider text-neutral-300 uppercase">
                    Export Winner Certificates (High-Res PNG)
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {rankedTeams.slice(0, 3).map((team, idx) => {
                      const rank = (idx + 1) as 1 | 2 | 3;
                      const label =
                        rank === 1
                          ? '1st Place · Champion'
                          : rank === 2
                            ? '2nd Place · Silver'
                            : '3rd Place · Bronze';
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() =>
                            downloadLiveWinnerCertificatePng({
                              quizName: quiz.name,
                              subtitle: quiz.subtitle,
                              teamName: team.name,
                              rank,
                              totalScore: team.total,
                            })
                          }
                          className="flex flex-col items-start rounded-2xl border border-[#d4af37]/35 bg-black/50 p-4 text-left transition-all hover:border-[#f8e6a0] hover:bg-[#d4af37]/10 cursor-pointer"
                        >
                          <span className="font-mono text-[10px] font-bold text-[#d4af37] uppercase">
                            {label}
                          </span>
                          <span className="mt-1 font-display text-lg font-extrabold text-white truncate w-full">
                            {team.name}
                          </span>
                          <span className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300">
                            <Download className="h-3.5 w-3.5" />
                            <span>Certificate PNG</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ROUND RULES MODAL */}
      <AnimatePresence>
        {rulesModalOpen && activeRound && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRulesModalOpen(false)}
            className="fixed inset-0 z-[10055] flex items-center justify-center overflow-y-auto no-scrollbar bg-black/85 p-5 backdrop-blur-md"
          >
            <div onClick={(e) => e.stopPropagation()}>
              <LiveQuizRulesCard
                roundName={activeRound.name}
                roundType={activeRound.type}
                roundTypeLabel={ROUND_TYPE_LABELS[activeRound.type]}
                rulesText={
                  activeRound.rulesText?.trim() ||
                  getDefaultRoundRules(activeRound.type)
                }
                ownMarks={activeRound.ownMarks}
                passMarks={activeRound.passMarks}
                wrongDeduction={activeRound.wrongDeduction}
                onClose={() => setRulesModalOpen(false)}
                accentHex={activeThemeMeta?.accentHex || '#d4af37'}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NEW FEATURE 10: QUESTION-BY-QUESTION REPLAY & AUDIT LOG MODAL */}
      <LiveQuizAuditModal
        open={auditModalOpen}
        quizName={quiz.name}
        entries={auditLog}
        rounds={quiz.rounds}
        teams={teams}
        onClose={() => setAuditModalOpen(false)}
      />
    </div>
  );
}
