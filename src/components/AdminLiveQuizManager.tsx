import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileSpreadsheet,
  Image as ImageIcon,
  KeyRound,
  ListChecks,
  Music,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  LiveQuizCategoryItem,
  LiveQuizConfig,
  LiveQuizCutsceneId,
  LiveQuizGamblingTier,
  LiveQuizHintItem,
  LiveQuizIconPreset,
  LiveQuizMatchPair,
  LiveQuizQuestion,
  LiveQuizRapidSet,
  LiveQuizRound,
  LiveQuizRoundType,
  LiveQuizShow,
  LiveQuizSoundboardItem,
  LiveQuizTieBreakerQuestion,
  LiveQuizTypographyPreset,
} from '../types';
import {
  uploadDqrAudio,
  uploadDqrMedia,
  uploadDqrVideo,
} from '../lib/supabase';
import { liveQuizAudio } from '../utils/liveQuizAudio';
import {
  DEFAULT_TIE_BREAKER_BANK,
  getDefaultRoundRules,
} from '../utils/liveQuizRules';
import {
  LiveRoundEmblem,
  MinecraftTierIcon,
  resolveDefaultCutsceneForRound,
  resolveDefaultIconForRound,
} from './LiveQuizCutscenes';
import {
  getThemeMeta,
  LIVE_QUIZ_THEMES,
  resolveThemeForRound,
} from './LiveQuizThemes';

interface AdminLiveQuizManagerProps {
  quizzes: LiveQuizShow[];
  config: LiveQuizConfig;
  onSaveQuizzes: (next: LiveQuizShow[]) => void;
  onSaveConfig: (next: LiveQuizConfig) => void;
  onDeleteQuizRecord?: (quizId: string) => void;
  showToast: (msg: string, tone?: 'gold' | 'error') => void;
}

const ROUND_TYPE_OPTIONS: { value: LiveQuizRoundType; label: string }[] = [
  { value: 'general', label: 'Type 1: General (Passing 30→20→15→10s)' },
  { value: 'audio-visual', label: 'Type 2: Audio Visual (Image/Video/Audio + Pass)' },
  { value: 'do-or-die', label: 'Type 3: Do or Die (4 Options, Non-Passable)' },
  { value: 'buzzer', label: 'Type 4: Normal Buzzer (Open Re-Buzz & Hit Tiers)' },
  { value: 'hint-buzzer', label: 'Type 5: Hint Buzzer (Ordered Clues)' },
  { value: 'rapid-fire', label: 'Type 6: Rapid Fire (12-Question Sets)' },
  { value: 'gambling', label: 'Type 7: Gambling (Silver / Gold / Diamond Risk)' },
  { value: 'choose-your-own', label: 'Type 8: Choose Your Own (10 Topics + Vote + Pass)' },
  { value: 'group-question', label: 'Type 9: Group Question (All Teams, Audio/Video/Match)' },
];

const ICON_PRESET_OPTIONS: { value: LiveQuizIconPreset; label: string }[] = [
  { value: 'book', label: 'Book (Default General)' },
  { value: 'atom', label: 'Atom (Science)' },
  { value: 'sigma', label: 'Sigma (Maths)' },
  { value: 'lotus', label: 'Lotus (Religion)' },
  { value: 'quill', label: 'Quill (Literature)' },
  { value: 'globe', label: 'Earth Globe (Geography)' },
  { value: 'sword', label: 'Swords (History)' },
  { value: 'sports', label: 'Trophy (Sports)' },
  { value: 'bolt-heart', label: 'Heart of Lightning (Current Affairs)' },
  { value: 'classroom', label: 'Classroom & Mortarboard (Academic)' },
  { value: 'computer', label: 'Workstation PC (IT Round)' },
  { value: 'vote-ballot', label: 'Vote Ballot Box (Choose Your Own)' },
  { value: 'group-dance', label: 'Team Celebration (Group Question)' },
  { value: 'tv', label: 'Studio TV (Audio Visual)' },
  { value: 'crosshair', label: 'Target Crosshair (Do or Die)' },
  { value: 'buzzer', label: 'Buzzer Dome (Normal Buzzer)' },
  { value: 'clue-buzzer', label: 'Clue Lens Buzzer (Hint Buzzer)' },
  { value: 'bullets', label: 'Twin Bullets (Rapid Fire)' },
  { value: 'three-aces', label: 'Three Aces (Gambling)' },
  { value: 'custom', label: 'Custom Emoji / Symbol' },
];

const CUTSCENE_OPTIONS: { value: LiveQuizCutsceneId; label: string }[] = [
  { value: 'science', label: 'Science — Einstein Reading & Atom' },
  { value: 'maths', label: 'Maths — Drifting Symbols (π, ∑, ∫)' },
  { value: 'religion', label: 'Religion — Buddha Floating on Lotus' },
  { value: 'literature', label: 'Literature — Shakespeare & Laxmi P. Devkota' },
  { value: 'geography', label: 'Geography — Spinning Earth Globe' },
  { value: 'history', label: 'History — Alexander the Great on Horse' },
  { value: 'sports', label: 'Sports — 2 Players Quiz Podium' },
  { value: 'current-affairs', label: 'Current Affairs — 2 Lightning Bolts Forming a Heart' },
  { value: 'academic', label: 'Academic — Classroom Lecture' },
  { value: 'it', label: 'IT Round — Student Coding on Workstation' },
  { value: 'choose-your-own', label: 'Choose Your Own — Category Ballot Vote' },
  { value: 'group-question', label: 'Group Question — Team Celebration Dance' },
  { value: 'audio-visual', label: 'Audio Visual — 2 Photographers Flashing' },
  { value: 'do-or-die', label: 'Do or Die — Crosshair Shot Impulse' },
  { value: 'buzzer', label: 'Buzzer — Hand Slamming Buzzer Dome' },
  { value: 'hint-buzzer', label: 'Hint Buzzer — Sequential Clue Reveal' },
  { value: 'rapid-fire', label: 'Rapid Fire — Twin Tracer Bullets (60s)' },
  { value: 'gambling', label: 'Gambling — 3 Aces, Roulette & UNO Wild' },
  { value: 'none', label: 'No Cutscene' },
];

const STARTER_CHOOSE_CATEGORIES: LiveQuizCategoryItem[] = [
  { id: 'cat-1', name: 'History', colorHex: '#f59e0b' },
  { id: 'cat-2', name: 'Geography', colorHex: '#10b981' },
  { id: 'cat-3', name: 'Science', colorHex: '#38bdf8' },
  { id: 'cat-4', name: 'Literature', colorHex: '#a78bfa' },
  { id: 'cat-5', name: 'Sports', colorHex: '#fb7185' },
];

export function AdminLiveQuizManager({
  quizzes,
  config,
  onSaveQuizzes,
  onSaveConfig,
  onDeleteQuizRecord,
  showToast,
}: AdminLiveQuizManagerProps) {
  const [pinDraft, setPinDraft] = useState(config.accessPin);
  const [audioUrlDraft, setAudioUrlDraft] = useState(
    config.customKbcAudioUrl || ''
  );
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [intermissionAudioUrlDraft, setIntermissionAudioUrlDraft] = useState(
    config.intermissionAudioUrl || ''
  );
  const [intermissionAudioTitleDraft, setIntermissionAudioTitleDraft] = useState(
    config.intermissionAudioTitle || ''
  );
  const [uploadingIntermissionAudio, setUploadingIntermissionAudio] =
    useState(false);
  const [sbLabelDraft, setSbLabelDraft] = useState('');
  const [sbUrlDraft, setSbUrlDraft] = useState('');
  const [sbToneDraft, setSbToneDraft] = useState<
    'gold' | 'crimson' | 'emerald' | 'sky'
  >('gold');
  const [uploadingSoundboard, setUploadingSoundboard] = useState(false);
  const [displayStyleDraft, setDisplayStyleDraft] = useState<
    'classic' | 'broadcast'
  >(config.stageDisplayStyle || 'classic');
  const [tieBankDraft, setTieBankDraft] = useState<
    LiveQuizTieBreakerQuestion[]
  >(() =>
    config.tieBreakerQuestions && config.tieBreakerQuestions.length > 0
      ? config.tieBreakerQuestions
      : DEFAULT_TIE_BREAKER_BANK
  );

  const [selectedQuizId, setSelectedQuizId] = useState<string>(
    quizzes[0]?.id || ''
  );
  const [newQuizName, setNewQuizName] = useState('');

  const selectedQuiz =
    quizzes.find((q) => q.id === selectedQuizId) || quizzes[0] || null;
  const [selectedRoundId, setSelectedRoundId] = useState<string>(
    selectedQuiz?.rounds[0]?.id || ''
  );
  const selectedRound =
    selectedQuiz?.rounds.find((r) => r.id === selectedRoundId) ||
    selectedQuiz?.rounds[0] ||
    null;

  useEffect(() => {
    setPinDraft(config.accessPin);
  }, [config.accessPin]);

  useEffect(() => {
    setAudioUrlDraft(config.customKbcAudioUrl || '');
  }, [config.customKbcAudioUrl]);

  useEffect(() => {
    setIntermissionAudioUrlDraft(config.intermissionAudioUrl || '');
  }, [config.intermissionAudioUrl]);

  useEffect(() => {
    setIntermissionAudioTitleDraft(config.intermissionAudioTitle || '');
  }, [config.intermissionAudioTitle]);

  useEffect(() => {
    setDisplayStyleDraft(config.stageDisplayStyle || 'classic');
  }, [config.stageDisplayStyle]);

  useEffect(() => {
    setTieBankDraft(
      config.tieBreakerQuestions && config.tieBreakerQuestions.length > 0
        ? config.tieBreakerQuestions
        : DEFAULT_TIE_BREAKER_BANK
    );
  }, [config.tieBreakerQuestions]);

  useEffect(() => {
    if (quizzes.length === 0) {
      if (selectedQuizId) setSelectedQuizId('');
      if (selectedRoundId) setSelectedRoundId('');
      return;
    }
    const activeQuiz = quizzes.find((q) => q.id === selectedQuizId) || quizzes[0];
    if (activeQuiz.id !== selectedQuizId) {
      setSelectedQuizId(activeQuiz.id);
    }
    if (
      activeQuiz.rounds.length > 0 &&
      !activeQuiz.rounds.some((r) => r.id === selectedRoundId)
    ) {
      setSelectedRoundId(activeQuiz.rounds[0].id);
    }
  }, [quizzes, selectedQuizId, selectedRoundId]);

  // Add Round inputs
  const [newRoundName, setNewRoundName] = useState('');
  const [newRoundType, setNewRoundType] =
    useState<LiveQuizRoundType>('general');
  const [roundEditorTab, setRoundEditorTab] = useState<
    'rules' | 'theme' | 'questions'
  >('rules');
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#38bdf8');

  // Question Editor state (for non-rapid rounds)
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qPrompt, setQPrompt] = useState('');
  const [qAnswer, setQAnswer] = useState('');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qVideoUrl, setQVideoUrl] = useState('');
  const [qAudioUrl, setQAudioUrl] = useState('');
  const [qCategoryId, setQCategoryId] = useState('');
  const [qFormat, setQFormat] = useState<'normal' | 'match-following'>('normal');
  const [qMatchPairs, setQMatchPairs] = useState<LiveQuizMatchPair[]>([
    { id: 'mp-1', left: '', right: '' },
    { id: 'mp-2', left: '', right: '' },
    { id: 'mp-3', left: '', right: '' },
  ]);
  const [qOptions, setQOptions] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [qCorrectIdx, setQCorrectIdx] = useState<0 | 1 | 2 | 3>(0);
  const [qRightMarks, setQRightMarks] = useState<string>('');
  const [qWrongDeduct, setQWrongDeduct] = useState<string>('');
  const [qHints, setQHints] = useState<LiveQuizHintItem[]>([
    { id: 'h-1', text: '', timerSec: 15, marks: 25 },
    { id: 'h-2', text: '', timerSec: 15, marks: 20 },
    { id: 'h-3', text: '', timerSec: 15, marks: 15 },
    { id: 'h-4', text: '', timerSec: 15, marks: 10 },
  ]);
  const [qGamblingTier, setQGamblingTier] =
    useState<LiveQuizGamblingTier>('silver');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingCrest, setUploadingCrest] = useState(false);
  const [uploadingRoundStudioAsset, setUploadingRoundStudioAsset] = useState<
    'intro' | 'bg' | 'media' | null
  >(null);

  // Rapid Fire Set Editor
  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [newSetName, setNewSetName] = useState('');

  // New Feature 8: Bulk CSV / Text Importer
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkReplaceMode, setBulkReplaceMode] = useState(false);

  const updateSelectedQuiz = (updater: (q: LiveQuizShow) => LiveQuizShow) => {
    if (!selectedQuiz) return;
    const next = quizzes.map((q) =>
      q.id === selectedQuiz.id
        ? { ...updater(q), updatedAt: Date.now() }
        : q
    );
    onSaveQuizzes(next);
  };

  const updateSelectedRound = (updater: (r: LiveQuizRound) => LiveQuizRound) => {
    if (!selectedQuiz || !selectedRound) return;
    updateSelectedQuiz((quiz) => ({
      ...quiz,
      rounds: quiz.rounds.map((r) =>
        r.id === selectedRound.id ? updater(r) : r
      ),
    }));
  };

  const handleSaveConfig = () => {
    const cleanPin = pinDraft.trim();
    if (!/^[0-9]{4,9}$/.test(cleanPin)) {
      showToast('Live Quiz PIN must be 4 to 9 digits.', 'error');
      return;
    }
    const cleanTieBank = tieBankDraft
      .filter((t) => t.question.trim() && t.answer.trim())
      .map((t, i) => ({
        id: t.id || `tb-${Date.now()}-${i}`,
        question: t.question.trim(),
        answer: t.answer.trim(),
      }));
    onSaveConfig({
      ...config,
      accessPin: cleanPin,
      customKbcAudioUrl: audioUrlDraft.trim(),
      intermissionAudioUrl: intermissionAudioUrlDraft.trim() || undefined,
      intermissionAudioTitle: intermissionAudioTitleDraft.trim() || undefined,
      stageDisplayStyle: displayStyleDraft,
      tieBreakerQuestions: cleanTieBank,
    });
    showToast('Live Quiz PIN, Audio Tracks & stage settings saved.');
  };

  const handleUploadKbcAudio = async (file: File) => {
    setUploadingAudio(true);
    try {
      const url = await uploadDqrAudio(file, 'live-quiz-kbc');
      setAudioUrlDraft(url);
      onSaveConfig({
        ...config,
        accessPin: pinDraft.trim() || config.accessPin,
        customKbcAudioUrl: url,
      });
      showToast('Custom KBC background track uploaded & active.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Audio upload failed.',
        'error'
      );
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleUploadIntermissionAudio = async (file: File) => {
    setUploadingIntermissionAudio(true);
    try {
      const url = await uploadDqrAudio(file, 'live-quiz-intermission');
      const derivedTitle =
        intermissionAudioTitleDraft.trim() ||
        file.name.replace(/\.[^.]+$/, '').slice(0, 48) ||
        'Custom Break Track';
      setIntermissionAudioUrlDraft(url);
      setIntermissionAudioTitleDraft(derivedTitle);
      onSaveConfig({
        ...config,
        accessPin: pinDraft.trim() || config.accessPin,
        intermissionAudioUrl: url,
        intermissionAudioTitle: derivedTitle,
      });
      showToast(`Break Lobby Music "${derivedTitle}" uploaded & active.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Break audio upload failed.',
        'error'
      );
    } finally {
      setUploadingIntermissionAudio(false);
    }
  };

  const handleUploadSoundboardFile = async (file: File) => {
    setUploadingSoundboard(true);
    try {
      const url = await uploadDqrAudio(file, 'live-quiz-soundboard');
      const inferredLabel =
        sbLabelDraft.trim() ||
        file.name.replace(/\.[^.]+$/, '').slice(0, 28) ||
        'Custom SFX';
      const item: LiveQuizSoundboardItem = {
        id: `sb-${Date.now()}`,
        label: inferredLabel,
        audioUrl: url,
        tone: sbToneDraft,
      };
      onSaveConfig({
        ...config,
        customSoundboard: [...(config.customSoundboard || []), item],
      });
      setSbLabelDraft('');
      setSbUrlDraft('');
      showToast(`Added soundboard clip "${inferredLabel}".`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Soundboard audio upload failed.',
        'error'
      );
    } finally {
      setUploadingSoundboard(false);
    }
  };

  const handleAddSoundboardUrl = () => {
    const label = sbLabelDraft.trim();
    const url = sbUrlDraft.trim();
    if (!label || !url) {
      showToast('Enter both a stinger label and audio URL (or upload a file).', 'error');
      return;
    }
    const item: LiveQuizSoundboardItem = {
      id: `sb-${Date.now()}`,
      label,
      audioUrl: url,
      tone: sbToneDraft,
    };
    onSaveConfig({
      ...config,
      customSoundboard: [...(config.customSoundboard || []), item],
    });
    setSbLabelDraft('');
    setSbUrlDraft('');
    showToast(`Added soundboard clip "${label}".`);
  };

  const handleRemoveSoundboardClip = (id: string) => {
    onSaveConfig({
      ...config,
      customSoundboard: (config.customSoundboard || []).filter(
        (item) => item.id !== id
      ),
    });
    showToast('Removed custom soundboard clip.');
  };

  const handleUploadRoundStudioAudio = async (
    kind: 'intro' | 'bg',
    file: File
  ) => {
    setUploadingRoundStudioAsset(kind);
    try {
      const folder =
        kind === 'intro' ? 'live-quiz-round-intro' : 'live-quiz-round-bg';
      const url = await uploadDqrAudio(file, folder);
      updateSelectedRound((r) =>
        kind === 'intro'
          ? { ...r, customIntroAudioUrl: url }
          : { ...r, customBgAudioUrl: url }
      );
      showToast(
        kind === 'intro'
          ? 'Custom cutscene intro SFX uploaded.'
          : 'Custom round suspense music uploaded.'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Audio upload failed.',
        'error'
      );
    } finally {
      setUploadingRoundStudioAsset(null);
    }
  };

  const handleUploadRoundCutsceneMedia = async (
    kind: 'image' | 'video',
    file: File
  ) => {
    setUploadingRoundStudioAsset('media');
    try {
      if (kind === 'video') {
        const url = await uploadDqrVideo(file, 'live-quiz-cutscene-video');
        updateSelectedRound((r) => ({
          ...r,
          customCutsceneMediaUrl: url,
          customCutsceneMediaType: 'video',
        }));
        showToast('Custom cutscene video uploaded.');
      } else if (file.type === 'image/gif') {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read GIF file.'));
          reader.readAsDataURL(file);
        });
        updateSelectedRound((r) => ({
          ...r,
          customCutsceneMediaUrl: dataUrl,
          customCutsceneMediaType: 'image',
        }));
        showToast('Animated GIF cutscene loaded cleanly.');
      } else {
        const url = await uploadDqrMedia(file, 'live-quiz-cutscene-image');
        updateSelectedRound((r) => ({
          ...r,
          customCutsceneMediaUrl: url,
          customCutsceneMediaType: 'image',
        }));
        showToast('Custom cutscene artwork uploaded.');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cutscene media upload failed.',
        'error'
      );
    } finally {
      setUploadingRoundStudioAsset(null);
    }
  };

  const handleCreateQuiz = () => {
    const name = newQuizName.trim();
    if (!name) {
      showToast('Enter a quiz name first.', 'error');
      return;
    }
    const created: LiveQuizShow = {
      id: `lq-${Date.now()}`,
      name,
      launchPin: '1111',
      usedCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      rounds: [],
    };
    onSaveQuizzes([created, ...quizzes]);
    setSelectedQuizId(created.id);
    setSelectedRoundId('');
    setNewQuizName('');
    showToast(`Created quiz "${name}" (default quiz PIN: 1111).`);
  };

  const handleDeleteQuiz = (quizId: string) => {
    const remaining = quizzes.filter((q) => q.id !== quizId);
    onSaveQuizzes(remaining);
    onDeleteQuizRecord?.(quizId);
    if (selectedQuizId === quizId) {
      setSelectedQuizId(remaining[0]?.id || '');
      setSelectedRoundId(remaining[0]?.rounds[0]?.id || '');
    }
    showToast('Live Quiz deleted.');
  };

  // Feature Upgrade 10: One-Click Quiz Clone
  const handleCloneQuiz = (source: LiveQuizShow) => {
    const now = Date.now();
    const cloned: LiveQuizShow = {
      ...source,
      id: `lq-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${source.name} (Copy)`,
      usedCount: 0,
      createdAt: now,
      updatedAt: now,
      rounds: source.rounds.map((r, rIdx) => ({
        ...r,
        id: `lr-${now}-${rIdx}-${Math.random().toString(36).slice(2, 5)}`,
        questions: r.questions.map((q, qIdx) => ({
          ...q,
          id: `lqq-${now}-${rIdx}-${qIdx}`,
          hints: q.hints?.map((h, hIdx) => ({
            ...h,
            id: `h-${now}-${rIdx}-${qIdx}-${hIdx}`,
          })),
        })),
        rapidSets: r.rapidSets.map((s, sIdx) => ({
          ...s,
          id: `rf-${now}-${rIdx}-${sIdx}`,
          questions: s.questions.map((rq, rqIdx) => ({
            ...rq,
            id: `rfq-${now}-${rIdx}-${sIdx}-${rqIdx}`,
          })),
        })),
      })),
    };
    onSaveQuizzes([cloned, ...quizzes]);
    setSelectedQuizId(cloned.id);
    setSelectedRoundId(cloned.rounds[0]?.id || '');
    clearQuestionForm();
    showToast(`Cloned "${source.name}" cleanly.`);
  };

  const handleAddRound = () => {
    if (!selectedQuiz) return;
    const name = newRoundName.trim();
    if (!name) {
      showToast('Enter a round name (e.g. Science, Audio Visual).', 'error');
      return;
    }
    const isPassable =
      newRoundType === 'general' ||
      newRoundType === 'audio-visual' ||
      newRoundType === 'choose-your-own';
    const created: LiveQuizRound = {
      id: `lr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      type: newRoundType,
      iconPreset: resolveDefaultIconForRound(newRoundType),
      cutscene: resolveDefaultCutsceneForRound(newRoundType),
      ...(newRoundType === 'gambling' ? { theme: 'gambling' as const } : {}),
      rulesText: getDefaultRoundRules(newRoundType),
      ...(newRoundType === 'buzzer' ? { buzzerHitMarks: [10, 5, 5, 5] } : {}),
      ...(newRoundType === 'choose-your-own'
        ? { chooseCategories: STARTER_CHOOSE_CATEGORIES }
        : {}),
      ownMarks: newRoundType === 'do-or-die' ? 20 : newRoundType === 'rapid-fire' ? 5 : 10,
      passMarks: isPassable ? 5 : 0,
      wrongDeduction:
        newRoundType === 'do-or-die'
          ? 10
          : newRoundType === 'buzzer' || newRoundType === 'hint-buzzer'
            ? 5
            : 0,
      firstTeamSec: 30,
      pass1Sec: 20,
      pass2Sec: 15,
      passOtherSec: 10,
      rapidFireSec: 60,
      ...(newRoundType === 'gambling'
        ? {
            gamblingConfig: {
              silverRight: 10,
              silverWrong: 5,
              goldRight: 20,
              goldWrong: 15,
              diamondRight: 35,
              diamondWrong: 25,
            },
          }
        : {}),
      questions: [],
      rapidSets: [],
    };
    updateSelectedQuiz((q) => ({ ...q, rounds: [...q.rounds, created] }));
    setSelectedRoundId(created.id);
    setNewRoundName('');
    clearQuestionForm();
    showToast(`Added round "${name}".`);
  };

  const handleCreateItRoundPreset = () => {
    if (!selectedQuiz) return;
    const name = newRoundName.trim() || 'IT & Computing';
    const created: LiveQuizRound = {
      id: `lr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      type: 'general',
      iconPreset: 'computer',
      cutscene: 'it',
      rulesText: getDefaultRoundRules('general'),
      ownMarks: 10,
      passMarks: 5,
      wrongDeduction: 0,
      firstTeamSec: 30,
      pass1Sec: 20,
      pass2Sec: 15,
      passOtherSec: 10,
      rapidFireSec: 60,
      questions: [],
      rapidSets: [],
    };
    updateSelectedQuiz((q) => ({ ...q, rounds: [...q.rounds, created] }));
    setSelectedRoundId(created.id);
    setNewRoundName('');
    clearQuestionForm();
    showToast(`Added IT Round "${name}" with workstation cutscene.`);
  };

  const moveRound = (idx: number, dir: -1 | 1) => {
    if (!selectedQuiz) return;
    const target = idx + dir;
    if (target < 0 || target >= selectedQuiz.rounds.length) return;
    const nextRounds = [...selectedQuiz.rounds];
    const [removed] = nextRounds.splice(idx, 1);
    nextRounds.splice(target, 0, removed);
    updateSelectedQuiz((q) => ({ ...q, rounds: nextRounds }));
  };

  const clearQuestionForm = () => {
    setEditingQId(null);
    setQPrompt('');
    setQAnswer('');
    setQImageUrl('');
    setQVideoUrl('');
    setQAudioUrl('');
    setQCategoryId('');
    setQFormat('normal');
    setQMatchPairs([
      { id: 'mp-1', left: '', right: '' },
      { id: 'mp-2', left: '', right: '' },
      { id: 'mp-3', left: '', right: '' },
    ]);
    setQOptions(['', '', '', '']);
    setQCorrectIdx(0);
    setQRightMarks('');
    setQWrongDeduct('');
    setQHints([
      { id: 'h-1', text: '', timerSec: 15, marks: 25 },
      { id: 'h-2', text: '', timerSec: 15, marks: 20 },
      { id: 'h-3', text: '', timerSec: 15, marks: 15 },
      { id: 'h-4', text: '', timerSec: 15, marks: 10 },
    ]);
    setQGamblingTier('silver');
  };

  const handleLoadQuestionIntoForm = (q: LiveQuizQuestion) => {
    setEditingQId(q.id);
    setQPrompt(q.question);
    setQAnswer(q.answer);
    setQImageUrl(q.imageUrl || '');
    setQVideoUrl(q.videoUrl || '');
    setQAudioUrl(q.audioUrl || '');
    setQCategoryId(q.categoryId || '');
    setQFormat(q.questionFormat || 'normal');
    setQMatchPairs(
      q.matchPairs && q.matchPairs.length > 0
        ? q.matchPairs
        : [
            { id: 'mp-1', left: '', right: '' },
            { id: 'mp-2', left: '', right: '' },
            { id: 'mp-3', left: '', right: '' },
          ]
    );
    setQOptions(q.options || ['', '', '', '']);
    setQCorrectIdx(q.correctOptionIndex ?? 0);
    setQRightMarks(typeof q.rightMarks === 'number' ? String(q.rightMarks) : '');
    setQWrongDeduct(
      typeof q.wrongDeduction === 'number' ? String(q.wrongDeduction) : ''
    );
    setQHints(
      q.hints && q.hints.length > 0
        ? q.hints
        : [
            { id: 'h-1', text: '', timerSec: 15, marks: 25 },
            { id: 'h-2', text: '', timerSec: 15, marks: 20 },
          ]
    );
    setQGamblingTier(q.gamblingTier || 'silver');
  };

  const handleSaveQuestion = () => {
    if (!selectedRound) return;
    if (!editingQId && selectedRound.questions.length >= 32) {
      showToast('Maximum 32 questions allowed per round.', 'error');
      return;
    }
    const prompt = qPrompt.trim();
    const answer = qAnswer.trim();
    if (!prompt || !answer) {
      showToast('Both Question prompt and Official Answer are required.', 'error');
      return;
    }

    if (selectedRound.type === 'do-or-die') {
      if (qOptions.some((o) => !o.trim())) {
        showToast('Fill all 4 options (A–D) for Do or Die.', 'error');
        return;
      }
    }

    const cleanMatchPairs =
      selectedRound.type === 'group-question' && qFormat === 'match-following'
        ? qMatchPairs
            .filter((m) => m.left.trim() && m.right.trim())
            .map((m, idx) => ({
              id: m.id || `mp-${Date.now()}-${idx}`,
              left: m.left.trim(),
              right: m.right.trim(),
            }))
        : undefined;

    if (
      selectedRound.type === 'group-question' &&
      qFormat === 'match-following' &&
      (!cleanMatchPairs || cleanMatchPairs.length < 2)
    ) {
      showToast('Add at least 2 complete pairs for Match the Following.', 'error');
      return;
    }

    const cleanHints =
      selectedRound.type === 'hint-buzzer'
        ? qHints
            .filter((h) => h.text.trim())
            .map((h, i) => ({
              ...h,
              id: h.id || `hint-${Date.now()}-${i}`,
              text: h.text.trim(),
            }))
        : undefined;

    if (selectedRound.type === 'hint-buzzer' && (!cleanHints || cleanHints.length === 0)) {
      showToast('Add at least 1 clue hint for Hint Buzzer.', 'error');
      return;
    }

    const parsedRight =
      qRightMarks.trim() !== '' && !Number.isNaN(Number(qRightMarks))
        ? Number(qRightMarks)
        : undefined;
    const parsedWrong =
      qWrongDeduct.trim() !== '' && !Number.isNaN(Number(qWrongDeduct))
        ? Number(qWrongDeduct)
        : undefined;

    const payload: LiveQuizQuestion = {
      id: editingQId || `lqq-${Date.now()}`,
      question: prompt,
      answer,
      ...(selectedRound.type === 'audio-visual' ||
      selectedRound.type === 'group-question'
        ? {
            imageUrl: qImageUrl.trim() || undefined,
            videoUrl: qVideoUrl.trim() || undefined,
            audioUrl: qAudioUrl.trim() || undefined,
          }
        : {}),
      ...(selectedRound.type === 'choose-your-own'
        ? {
            categoryId:
              qCategoryId ||
              selectedRound.chooseCategories?.[0]?.id ||
              undefined,
          }
        : {}),
      ...(selectedRound.type === 'group-question'
        ? {
            questionFormat: qFormat,
            ...(cleanMatchPairs ? { matchPairs: cleanMatchPairs } : {}),
          }
        : {}),
      ...(selectedRound.type === 'do-or-die'
        ? {
            options: [
              qOptions[0].trim(),
              qOptions[1].trim(),
              qOptions[2].trim(),
              qOptions[3].trim(),
            ],
            correctOptionIndex: qCorrectIdx,
            rightMarks: parsedRight,
            wrongDeduction: parsedWrong,
          }
        : {}),
      ...(cleanHints ? { hints: cleanHints } : {}),
      ...(selectedRound.type === 'gambling'
        ? { gamblingTier: qGamblingTier }
        : {}),
    };

    updateSelectedRound((r) => ({
      ...r,
      questions: editingQId
        ? r.questions.map((item) => (item.id === editingQId ? payload : item))
        : [...r.questions, payload],
    }));

    clearQuestionForm();
    showToast(editingQId ? 'Question updated.' : 'Question added to round.');
  };

  // Rapid Fire Set CRUD
  const activeRapidSet =
    selectedRound?.rapidSets.find((s) => s.id === selectedSetId) ||
    selectedRound?.rapidSets[0] ||
    null;

  const handleCreateRapidSet = () => {
    if (!selectedRound) return;
    const name =
      newSetName.trim() || `Set ${String.fromCharCode(65 + selectedRound.rapidSets.length)}`;
    const newSet: LiveQuizRapidSet = {
      id: `rf-${Date.now()}`,
      name,
      questions: Array.from({ length: 12 }).map((_, i) => ({
        id: `rfq-${Date.now()}-${i + 1}`,
        question: '',
        answer: '',
      })),
    };
    updateSelectedRound((r) => ({
      ...r,
      rapidSets: [...r.rapidSets, newSet],
    }));
    setSelectedSetId(newSet.id);
    setNewSetName('');
    showToast(`Created 12-question pack "${name}".`);
  };

  // Feature Upgrade 10: Fisher-Yates Question Shuffler
  const handleShuffleRoundQuestions = () => {
    if (!selectedRound) return;
    if (selectedRound.type === 'rapid-fire') {
      if (!activeRapidSet || activeRapidSet.questions.length < 2) return;
      const copy = [...activeRapidSet.questions];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      updateSelectedRound((r) => ({
        ...r,
        rapidSets: r.rapidSets.map((s) =>
          s.id === activeRapidSet.id ? { ...s, questions: copy } : s
        ),
      }));
      showToast(`Shuffled questions in ${activeRapidSet.name}.`);
      return;
    }
    if (selectedRound.questions.length < 2) {
      showToast('Add at least 2 questions to shuffle.', 'error');
      return;
    }
    const copy = [...selectedRound.questions];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    updateSelectedRound((r) => ({ ...r, questions: copy }));
    showToast(`Shuffled ${copy.length} questions in "${selectedRound.name}".`);
  };

  // New Feature 8: Smart CSV / TSV / Pipe Bulk Question Parser
  const splitDelimitedRow = (line: string): string[] => {
    if (line.includes('|')) return line.split('|').map((c) => c.trim());
    if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
    // RFC-4180 quote-aware comma split
    const cols: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    return cols;
  };

  const parsedBulkPreview = (() => {
    if (!selectedRound || !bulkRawText.trim()) return [];
    const lines = bulkRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows: string[][] = [];
    lines.forEach((line, idx) => {
      const cols = splitDelimitedRow(line);
      if (
        idx === 0 &&
        cols[0]?.toLowerCase() === 'question' &&
        (cols[1]?.toLowerCase().includes('answer') ||
          cols[1]?.toLowerCase().includes('option'))
      ) {
        return; // skip CSV header row
      }
      if (cols.length >= 2 && cols[0] && cols[1]) {
        rows.push(cols);
      }
    });
    return rows;
  })();

  const handleBulkImportExecute = () => {
    if (!selectedRound) return;
    if (parsedBulkPreview.length === 0) {
      showToast('No valid rows found. Separate fields with | or comma (,).', 'error');
      return;
    }

    const now = Date.now();

    if (selectedRound.type === 'rapid-fire') {
      const rows = parsedBulkPreview.slice(0, 12);
      const targetSet = activeRapidSet;
      if (!targetSet) {
        const createdSet: LiveQuizRapidSet = {
          id: `rf-${now}`,
          name: `Imported Pack ${selectedRound.rapidSets.length + 1}`,
          questions: Array.from({ length: 12 }).map((_, i) => ({
            id: `rfq-${now}-${i + 1}`,
            question: rows[i]?.[0] || '',
            answer: rows[i]?.[1] || '',
          })),
        };
        updateSelectedRound((r) => ({
          ...r,
          rapidSets: [...r.rapidSets, createdSet],
        }));
        setSelectedSetId(createdSet.id);
      } else {
        const nextQuestions = targetSet.questions.map((existing, i) => {
          const row = rows[i];
          if (!row) return bulkReplaceMode ? { ...existing, question: '', answer: '' } : existing;
          return { ...existing, question: row[0], answer: row[1] };
        });
        updateSelectedRound((r) => ({
          ...r,
          rapidSets: r.rapidSets.map((s) =>
            s.id === targetSet.id ? { ...s, questions: nextQuestions } : s
          ),
        }));
      }
      setBulkRawText('');
      setBulkOpen(false);
      showToast(`Imported ${rows.length} Rapid Fire prompts!`);
      return;
    }

    const baseQuestions = bulkReplaceMode ? [] : selectedRound.questions;
    const slotsLeft = Math.max(0, 32 - baseQuestions.length);
    if (slotsLeft === 0) {
      showToast('Round already has 32 questions (max). Switch to Replace or delete some.', 'error');
      return;
    }

    const rowsToImport = parsedBulkPreview.slice(0, slotsLeft);
    const created: LiveQuizQuestion[] = rowsToImport.map((cols, idx) => {
      const id = `lqq-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`;

      if (selectedRound.type === 'do-or-die' && cols.length >= 6) {
        const rawCorrect = cols[5].toUpperCase();
        const correctIdx: 0 | 1 | 2 | 3 =
          rawCorrect === 'B' || rawCorrect === '2'
            ? 1
            : rawCorrect === 'C' || rawCorrect === '3'
              ? 2
              : rawCorrect === 'D' || rawCorrect === '4'
                ? 3
                : 0;
        const opts: [string, string, string, string] = [
          cols[1] || 'Option A',
          cols[2] || 'Option B',
          cols[3] || 'Option C',
          cols[4] || 'Option D',
        ];
        return {
          id,
          question: cols[0],
          answer: cols[6] || opts[correctIdx],
          options: opts,
          correctOptionIndex: correctIdx,
        };
      }

      if (selectedRound.type === 'gambling') {
        const rawTier = (cols[2] || '').toLowerCase();
        const gamblingTier: LiveQuizGamblingTier = rawTier.includes('diamond')
          ? 'diamond'
          : rawTier.includes('gold')
            ? 'gold'
            : 'silver';
        return {
          id,
          question: cols[0],
          answer: cols[1],
          gamblingTier,
        };
      }

      if (selectedRound.type === 'audio-visual') {
        return {
          id,
          question: cols[0],
          answer: cols[1],
          ...(cols[2] ? { imageUrl: cols[2] } : {}),
          ...(cols[3] ? { videoUrl: cols[3] } : {}),
        };
      }

      if (selectedRound.type === 'hint-buzzer') {
        const hintParts = (cols[2] || '')
          .split(';')
          .map((h) => h.trim())
          .filter(Boolean);
        const marksLadder = [25, 20, 15, 10, 5];
        const hints: LiveQuizHintItem[] =
          hintParts.length > 0
            ? hintParts.map((text, hIdx) => ({
                id: `h-${now}-${idx}-${hIdx}`,
                text,
                timerSec: 15,
                marks: marksLadder[hIdx] ?? 10,
              }))
            : [{ id: `h-${now}-${idx}-0`, text: cols[0], timerSec: 15, marks: 20 }];
        return {
          id,
          question: cols[0],
          answer: cols[1],
          hints,
        };
      }

      return {
        id,
        question: cols[0],
        answer: cols[1],
      };
    });

    updateSelectedRound((r) => ({
      ...r,
      questions: [...baseQuestions, ...created],
    }));
    setBulkRawText('');
    setBulkOpen(false);
    showToast(`Imported ${created.length} questions into "${selectedRound.name}".`);
  };

  return (
    <div className="space-y-8">
      {/* Section 1: PIN & Audio Configuration */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#101015] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-[#d4af37] uppercase">
              Separate Live Quiz Database
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#f8e6a0]">
              Live Quiz Access PIN &amp; Audio
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-5 py-2.5 text-xs font-extrabold text-black hover:brightness-105 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>Save Settings</span>
          </button>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label className="flex items-center gap-1.5 font-mono text-xs text-neutral-300 uppercase">
              <KeyRound className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Live Quiz Unlock PIN (4–9 Digits)</span>
            </label>
            <input
              type="text"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value)}
              placeholder="2082"
              className="mt-2 w-full rounded-xl border border-white/15 bg-black/60 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#d4af37]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 font-mono text-xs text-neutral-300 uppercase">
              <Music className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Optional Custom KBC Audio URL (Leave blank for built-in)</span>
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={audioUrlDraft}
                onChange={(e) => setAudioUrlDraft(e.target.value)}
                placeholder="Built-in Web Audio synth active by default"
                className="flex-1 rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#d4af37]"
              />
              <button
                type="button"
                onClick={() => {
                  liveQuizAudio.warmUp();
                  liveQuizAudio.testKbcPreview(audioUrlDraft);
                  showToast('Playing 3s KBC suspense preview...');
                }}
                title="Test KBC Nervous Suspense Audio"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Test</span>
              </button>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3.5 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingAudio ? '...' : 'MP3'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadKbcAudio(f);
                  }}
                />
              </label>
            </div>
          </div>

          {/* Break / Intermission Lobby Music */}
          <div className="md:col-span-2 rounded-xl border border-emerald-400/25 bg-black/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-300 uppercase">
                  <Music className="h-3.5 w-3.5" />
                  <span>Break / Intermission Lobby Music</span>
                </label>
                <p className="mt-0.5 text-xs text-neutral-400">
                  Plays automatically on Stage &amp; Audience View during intermission breaks (falls back to built-in DQR Lounge synth if blank).
                </p>
              </div>
              {intermissionAudioUrlDraft && (
                <button
                  type="button"
                  onClick={() => {
                    liveQuizAudio.stopLobbyAmbient();
                    setIntermissionAudioUrlDraft('');
                    setIntermissionAudioTitleDraft('');
                    onSaveConfig({
                      ...config,
                      intermissionAudioUrl: undefined,
                      intermissionAudioTitle: undefined,
                    });
                    showToast('Reverted break music to built-in DQR Lounge Synth.');
                  }}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-neutral-300 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer"
                >
                  Clear Track
                </button>
              )}
            </div>

            <div className="mt-3 grid gap-2.5 md:grid-cols-12">
              <input
                type="text"
                value={intermissionAudioTitleDraft}
                onChange={(e) => setIntermissionAudioTitleDraft(e.target.value)}
                placeholder="Track Title (e.g. Chill Piano Break)"
                className="md:col-span-4 rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
              />
              <input
                type="text"
                value={intermissionAudioUrlDraft}
                onChange={(e) => setIntermissionAudioUrlDraft(e.target.value)}
                placeholder="Break MP3 / Audio URL (or upload MP3 →)"
                className="md:col-span-5 rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
              />
              <div className="md:col-span-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    liveQuizAudio.warmUp();
                    liveQuizAudio.testLobbyPreview(intermissionAudioUrlDraft);
                    showToast('Playing 3.5s Break Lobby Music preview...');
                  }}
                  title="Preview Break Lobby Music (3.5s)"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
                <label className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingIntermissionAudio ? '...' : 'MP3'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadIntermissionAudio(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Stage Display Mode Option (Classic vs Broadcast) */}
          <div className="md:col-span-2 grid gap-4 rounded-xl border border-white/10 bg-black/35 p-4 md:grid-cols-2">
            <div>
              <label className="font-mono text-xs text-neutral-300 uppercase">
                Stage Presentation Display Style
              </label>
              <select
                value={displayStyleDraft}
                onChange={(e) =>
                  setDisplayStyleDraft(
                    e.target.value as 'classic' | 'broadcast'
                  )
                }
                className="mt-2 w-full rounded-xl border border-white/15 bg-black/75 px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-[#d4af37]"
              >
                <option value="classic">
                  Classic DQR Stage (Default Cinema Framing)
                </option>
                <option value="broadcast">
                  Broadcast TV Ticker Mode (Top Live Standings Ribbon)
                </option>
              </select>
            </div>
            <div className="flex items-end text-xs text-neutral-400">
              Choose Broadcast Mode as an optional TV ticker overlay without replacing the classic DQR stage styling. Click Save Settings to apply.
            </div>
          </div>

          {/* Editable Sudden-Death Tie-Breaker Question Bank */}
          <div className="md:col-span-2 space-y-3 rounded-xl border border-rose-400/25 bg-black/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-bold tracking-wider text-rose-300 uppercase">
                  Sudden-Death Tie-Breaker Question Bank ({tieBankDraft.length})
                </p>
                <p className="mt-0.5 text-xs text-neutral-400">
                  Admin-customizable Sudden-Death tie-breaker prompts and answers used on stage. Remember to Save Settings.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTieBankDraft((prev) => [
                      ...prev,
                      {
                        id: `tb-${Date.now()}`,
                        question: '',
                        answer: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Tie-Breaker</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTieBankDraft(DEFAULT_TIE_BREAKER_BANK)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-neutral-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Defaults</span>
                </button>
              </div>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {tieBankDraft.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid gap-2 rounded-xl border border-white/10 bg-black/50 p-2.5 sm:grid-cols-12 items-center"
                >
                  <span className="sm:col-span-1 font-mono text-[11px] font-bold text-rose-300">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.question}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTieBankDraft((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, question: val } : x
                        )
                      );
                    }}
                    placeholder="Tie-breaker question..."
                    className="sm:col-span-6 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                  />
                  <input
                    type="text"
                    value={item.answer}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTieBankDraft((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, answer: val } : x
                        )
                      );
                    }}
                    placeholder="Official answer..."
                    className="sm:col-span-4 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-emerald-300 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setTieBankDraft((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="sm:col-span-1 justify-self-end text-neutral-500 hover:text-rose-400 cursor-pointer"
                    title="Delete tie-breaker"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Host Soundboard Custom Uploadable Stingers */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold tracking-wider text-[#f5dc82] uppercase">
                Host Soundboard · Custom Uploadable Stingers
              </p>
              <p className="mt-0.5 text-xs text-neutral-400">
                Upload extra crowd cheers, dramatic stingers, or custom buzzers playable live on stage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => liveQuizAudio.stopSoundboardClips()}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] font-semibold text-neutral-300 hover:border-white/30 hover:text-white cursor-pointer"
            >
              Stop Preview
            </button>
          </div>

          <div className="mt-3 grid gap-2.5 md:grid-cols-12">
            <input
              type="text"
              value={sbLabelDraft}
              onChange={(e) => setSbLabelDraft(e.target.value)}
              placeholder="Clip label (e.g. Royal Trumpet)"
              className="md:col-span-3 rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-white outline-none focus:border-[#d4af37]"
            />
            <select
              value={sbToneDraft}
              onChange={(e) =>
                setSbToneDraft(
                  e.target.value as 'gold' | 'crimson' | 'emerald' | 'sky'
                )
              }
              aria-label="Soundboard button accent"
              className="md:col-span-2 rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-xs font-semibold text-white outline-none"
            >
              <option value="gold">Gold Button</option>
              <option value="crimson">Crimson Button</option>
              <option value="emerald">Emerald Button</option>
              <option value="sky">Sky Button</option>
            </select>
            <input
              type="text"
              value={sbUrlDraft}
              onChange={(e) => setSbUrlDraft(e.target.value)}
              placeholder="Audio URL (or upload MP3/WAV →)"
              className="md:col-span-4 rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-white outline-none focus:border-[#d4af37]"
            />
            <div className="md:col-span-3 flex gap-2">
              <button
                type="button"
                onClick={handleAddSoundboardUrl}
                className="flex-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
              >
                + Add URL
              </button>
              <label className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingSoundboard ? '...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadSoundboardFile(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {(config.customSoundboard || []).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {(config.customSoundboard || []).map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d4af37]/30 bg-black/50 px-3 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      liveQuizAudio.warmUp();
                      liveQuizAudio.playCustomSoundboardClip(item.audioUrl);
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#f8e6a0] hover:text-white cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{item.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSoundboardClip(item.id)}
                    aria-label={`Remove ${item.label}`}
                    className="rounded p-0.5 text-neutral-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 2: Quiz Show Selector & Creator */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#101015] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-2xl font-bold text-white">
            Quiz Shows ({quizzes.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newQuizName}
              onChange={(e) => setNewQuizName(e.target.value)}
              placeholder="New Quiz Show Name..."
              className="rounded-xl border border-white/15 bg-black/60 px-4 py-2 text-sm text-white outline-none focus:border-[#d4af37]"
            />
            <button
              type="button"
              onClick={handleCreateQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-extrabold text-black hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Quiz</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {quizzes.map((quiz) => {
            const active = selectedQuiz?.id === quiz.id;
            return (
              <div
                key={quiz.id}
                onClick={() => {
                  setSelectedQuizId(quiz.id);
                  setSelectedRoundId(quiz.rounds[0]?.id || '');
                  clearQuestionForm();
                }}
                className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 transition-all cursor-pointer ${
                  active
                    ? 'border-[#f8e6a0] bg-[#d4af37]/20 text-[#f8e6a0]'
                    : 'border-white/10 bg-black/40 text-neutral-300 hover:border-white/25'
                }`}
              >
                <div>
                  <p className="font-bold text-sm">{quiz.name}</p>
                  <p className="font-mono text-[11px] text-neutral-400">
                    {quiz.rounds.length} rounds · Used {quiz.usedCount}×
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloneQuiz(quiz);
                  }}
                  title="Duplicate / Clone Quiz"
                  className="rounded p-1 text-neutral-400 hover:text-[#f8e6a0] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateSelectedQuiz((q) => ({ ...q, usedCount: 0 }));
                    showToast('Reset used counter to 0.');
                  }}
                  title="Reset Used Counter"
                  className="rounded p-1 text-neutral-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteQuiz(quiz.id);
                  }}
                  title="Delete Quiz"
                  className="rounded p-1 text-neutral-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Selected Quiz Rename + Rounds Builder */}
        {selectedQuiz && (
          <div className="mt-6 border-t border-white/10 pt-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Quiz Name
                </label>
                <input
                  type="text"
                  value={selectedQuiz.name}
                  onChange={(e) =>
                    updateSelectedQuiz((q) => ({ ...q, name: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-sm font-semibold text-white outline-none focus:border-[#d4af37]"
                />
              </div>
              <div>
                <label className="flex items-center gap-1 font-mono text-[11px] text-[#f5dc82] uppercase">
                  <KeyRound className="h-3 w-3" />
                  <span>Specific Quiz Launch PIN</span>
                </label>
                <input
                  type="text"
                  value={selectedQuiz.launchPin ?? '1111'}
                  onChange={(e) =>
                    updateSelectedQuiz((q) => ({
                      ...q,
                      launchPin: e.target.value,
                    }))
                  }
                  placeholder="1111"
                  className="mt-1 w-full rounded-xl border border-[#d4af37]/35 bg-black/60 px-3.5 py-2 font-mono text-sm font-bold tracking-widest text-[#f8e6a0] outline-none focus:border-[#f8e6a0]"
                />
              </div>
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  New Round Name
                </label>
                <input
                  type="text"
                  value={newRoundName}
                  onChange={(e) => setNewRoundName(e.target.value)}
                  placeholder="e.g. Science, Religion, Sports..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-sm text-white outline-none focus:border-[#d4af37]"
                />
              </div>
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Round Type &amp; Add
                </label>
                <div className="mt-1 flex gap-2">
                  <select
                    value={newRoundType}
                    onChange={(e) =>
                      setNewRoundType(e.target.value as LiveQuizRoundType)
                    }
                    className="flex-1 rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-xs text-white outline-none"
                  >
                    {ROUND_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddRound}
                    className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-black hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                  >
                    + Round
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateItRoundPreset}
                    title="Quick-create a General round with Student-at-Computer IT animation"
                    className="rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer whitespace-nowrap"
                  >
                    + IT Round
                  </button>
                </div>
              </div>
            </div>

            {/* Rounds Strip */}
            <div className="mt-5 flex flex-wrap gap-2.5">
              {selectedQuiz.rounds.map((r, idx) => {
                const active = selectedRound?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedRoundId(r.id);
                      clearQuestionForm();
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'border-[#f8e6a0] bg-[#d4af37]/20 text-[#f8e6a0]'
                        : 'border-white/10 bg-black/50 text-neutral-300 hover:border-white/30'
                    }`}
                  >
                    <span>
                      {idx + 1}. {r.name}
                    </span>
                    <span className="font-mono text-[10px] text-neutral-400">
                      ({r.type === 'rapid-fire' ? `${r.rapidSets.length} sets` : `${r.questions.length}/32`})
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveRound(idx, -1);
                      }}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveRound(idx, 1);
                      }}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateSelectedQuiz((q) => ({
                          ...q,
                          rounds: q.rounds.filter((item) => item.id !== r.id),
                        }));
                      }}
                      className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
            {/* Event Branding & Typography Preset (Design 5) */}
            <div className="mt-4 grid gap-4 rounded-2xl border border-white/10 bg-black/35 p-4 md:grid-cols-3">
              <div>
                <label className="flex items-center gap-1.5 font-mono text-[11px] text-[#f8e6a0] uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>Event Subtitle / Banner</span>
                </label>
                <input
                  type="text"
                  value={selectedQuiz.subtitle || ''}
                  onChange={(e) =>
                    updateSelectedQuiz((q) => ({
                      ...q,
                      subtitle: e.target.value,
                    }))
                  }
                  placeholder="e.g. Annual Inter-House Championship 2082"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-white outline-none focus:border-[#d4af37]"
                />
              </div>

              <div>
                <label className="font-mono text-[11px] text-[#f8e6a0] uppercase">
                  Typography Preset
                </label>
                <select
                  value={selectedQuiz.typographyPreset || 'royal-serif'}
                  onChange={(e) =>
                    updateSelectedQuiz((q) => ({
                      ...q,
                      typographyPreset: e.target
                        .value as LiveQuizTypographyPreset,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-xs text-white outline-none focus:border-[#d4af37]"
                >
                  <option value="royal-serif">
                    Royal Serif (Classic Grand Stage)
                  </option>
                  <option value="broadcast-sans">
                    Broadcast Sans (Crisp TV Studio)
                  </option>
                  <option value="cyber-mono">
                    Cyber Mono (Esports Technical)
                  </option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-1.5 font-mono text-[11px] text-[#f8e6a0] uppercase">
                  <ImageIcon className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>School / Event Crest Logo</span>
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                  {selectedQuiz.eventCrestUrl && (
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#d4af37]/35 bg-black/70 p-1 flex items-center justify-center">
                      <img
                        src={selectedQuiz.eventCrestUrl}
                        alt="Event Crest"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    value={
                      selectedQuiz.eventCrestUrl?.startsWith('data:')
                        ? ''
                        : selectedQuiz.eventCrestUrl || ''
                    }
                    onChange={(e) =>
                      updateSelectedQuiz((q) => ({
                        ...q,
                        eventCrestUrl: e.target.value,
                      }))
                    }
                    placeholder={
                      selectedQuiz.eventCrestUrl?.startsWith('data:')
                        ? 'Uploaded crest ready (or paste image URL)'
                        : 'https://... or upload logo'
                    }
                    className="flex-1 min-w-[160px] rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white outline-none focus:border-[#d4af37]"
                  />
                  <label
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-2 text-xs font-bold text-[#f8e6a0] transition-colors ${
                      uploadingCrest
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer hover:bg-[#d4af37]/25'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingCrest ? 'Uploading...' : 'Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCrest}
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setUploadingCrest(true);
                        try {
                          const url = await uploadDqrMedia(f, 'live-quiz-crest');
                          updateSelectedQuiz((q) => ({
                            ...q,
                            eventCrestUrl: url,
                          }));
                          showToast('Event crest uploaded.');
                        } catch (err) {
                          showToast(
                            err instanceof Error
                              ? err.message
                              : 'Logo upload failed.',
                            'error'
                          );
                        } finally {
                          setUploadingCrest(false);
                        }
                      }}
                    />
                  </label>
                  {selectedQuiz.eventCrestUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedQuiz((q) => ({
                          ...q,
                          eventCrestUrl: '',
                        }))
                      }
                      title="Remove crest logo"
                      aria-label="Remove crest logo"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 3: Selected Round Config + Theme Tab + Separate Question Bank */}
      {selectedRound && (() => {
        const activeThemeId = resolveThemeForRound(selectedRound);
        const activeThemeMeta = getThemeMeta(activeThemeId);
        return (
        <div className="rounded-2xl border border-[#d4af37]/30 bg-[#101015] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-4">
              <LiveRoundEmblem
                preset={selectedRound.iconPreset}
                customEmoji={selectedRound.customIconEmoji}
                size={54}
              />
              <div>
                <p className="font-mono text-[11px] tracking-wider text-[#d4af37] uppercase">
                  Editing Round · {selectedRound.type} · Theme: {activeThemeMeta.name}
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {selectedRound.name}
                </h3>
              </div>
            </div>

            {/* Segmented Round Sub-Tabs: Rules & Icons | Theme | Questions */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-black/50 p-1">
              <button
                type="button"
                onClick={() => setRoundEditorTab('rules')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  roundEditorTab === 'rules'
                    ? 'bg-[#d4af37] text-black'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Rules &amp; Icons</span>
              </button>
              <button
                type="button"
                onClick={() => setRoundEditorTab('theme')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  roundEditorTab === 'theme'
                    ? 'bg-[#d4af37] text-black'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Theme</span>
              </button>
              <button
                type="button"
                onClick={() => setRoundEditorTab('questions')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  roundEditorTab === 'questions'
                    ? 'bg-[#d4af37] text-black'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>
                  Questions (
                  {selectedRound.type === 'rapid-fire'
                    ? `${selectedRound.rapidSets.length} sets`
                    : `${selectedRound.questions.length}/32`}
                  )
                </span>
              </button>
            </div>
          </div>

          {/* SUB-TAB 1: ROUND RULES, ICON & CUTSCENE CONTROLS */}
          {roundEditorTab === 'rules' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="font-mono text-[11px] text-neutral-400 uppercase">
                Round Name
              </label>
              <input
                type="text"
                value={selectedRound.name}
                onChange={(e) =>
                  updateSelectedRound((r) => ({ ...r, name: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white outline-none focus:border-[#d4af37]"
              />
            </div>

            <div>
              <label className="font-mono text-[11px] text-neutral-400 uppercase">
                Round Hub Icon Shape
              </label>
              <select
                value={selectedRound.iconPreset}
                onChange={(e) =>
                  updateSelectedRound((r) => ({
                    ...r,
                    iconPreset: e.target.value as LiveQuizIconPreset,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-xs text-white outline-none"
              >
                {ICON_PRESET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {selectedRound.iconPreset === 'custom' && (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Custom Emoji / Symbol
                </label>
                <input
                  type="text"
                  value={selectedRound.customIconEmoji || ''}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      customIconEmoji: e.target.value,
                    }))
                  }
                  placeholder="⚡ or 🧬 or 🏛️"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white outline-none"
                />
              </div>
            )}

            <div>
              <label className="font-mono text-[11px] text-neutral-400 uppercase">
                Entrance Cutscene Animation
              </label>
              <select
                value={selectedRound.cutscene}
                onChange={(e) =>
                  updateSelectedRound((r) => ({
                    ...r,
                    cutscene: e.target.value as LiveQuizCutsceneId,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/80 px-3 py-2 text-xs text-white outline-none"
              >
                {CUTSCENE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Marks & Timers */}
            {selectedRound.type !== 'gambling' && (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  {selectedRound.type === 'general' ||
                  selectedRound.type === 'audio-visual' ||
                  selectedRound.type === 'choose-your-own'
                    ? 'Marks (Own Qsn)'
                    : selectedRound.type === 'group-question'
                      ? 'Marks (All Right Teams)'
                      : 'Default Right Marks'}
                </label>
                <input
                  type="number"
                  value={selectedRound.ownMarks}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      ownMarks: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-sm text-white outline-none"
                />
              </div>
            )}

            {(selectedRound.type === 'general' ||
              selectedRound.type === 'audio-visual' ||
              selectedRound.type === 'choose-your-own') && (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Marks (Passed Qsn)
                </label>
                <input
                  type="number"
                  value={selectedRound.passMarks}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      passMarks: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-sm text-white outline-none"
                />
              </div>
            )}

            {(selectedRound.type === 'do-or-die' ||
              selectedRound.type === 'buzzer' ||
              selectedRound.type === 'hint-buzzer' ||
              selectedRound.type === 'rapid-fire') && (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Wrong Answer Deduction
                </label>
                <input
                  type="number"
                  value={selectedRound.wrongDeduction}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      wrongDeduction: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-sm text-white outline-none"
                />
              </div>
            )}

            {selectedRound.type === 'rapid-fire' ? (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  Set Clock (Seconds)
                </label>
                <input
                  type="number"
                  value={selectedRound.rapidFireSec}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      rapidFireSec: Number(e.target.value) || 60,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-sm text-white outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="font-mono text-[11px] text-neutral-400 uppercase">
                  1st Timer (Seconds)
                </label>
                <input
                  type="number"
                  value={selectedRound.firstTeamSec}
                  onChange={(e) =>
                    updateSelectedRound((r) => ({
                      ...r,
                      firstTeamSec: Number(e.target.value) || 30,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-sm text-white outline-none"
                />
              </div>
            )}

            {/* Buzzer Per-Hit Marks (Hit #1 .. Hit #4) */}
            {selectedRound.type === 'buzzer' && (() => {
              const hits = selectedRound.buzzerHitMarks && selectedRound.buzzerHitMarks.length > 0
                ? selectedRound.buzzerHitMarks
                : [selectedRound.ownMarks, Math.max(0, selectedRound.ownMarks - 5), 5, 5];
              return (
                <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-amber-400/25 bg-black/40 p-4 space-y-2.5">
                  <p className="font-mono text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                    Buzzer Per-Hit Marks (Different Points for 1st, 2nd, 3rd, 4th Buzzer Hit)
                  </p>
                  <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                    {[0, 1, 2, 3].map((hitIdx) => (
                      <div key={hitIdx}>
                        <label className="font-mono text-[10px] text-neutral-400 uppercase">
                          Hit #{hitIdx + 1} Marks
                        </label>
                        <input
                          type="number"
                          value={hits[hitIdx] ?? selectedRound.ownMarks}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            const nextHits = [
                              hits[0] ?? selectedRound.ownMarks,
                              hits[1] ?? Math.max(0, selectedRound.ownMarks - 5),
                              hits[2] ?? 5,
                              hits[3] ?? 5,
                            ];
                            nextHits[hitIdx] = val;
                            updateSelectedRound((r) => ({
                              ...r,
                              buzzerHitMarks: nextHits,
                            }));
                          }}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 font-mono text-xs text-emerald-300 outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Choose Your Own: Up to 10 Topic Categories Manager */}
            {selectedRound.type === 'choose-your-own' && (() => {
              const cats = selectedRound.chooseCategories || [];
              return (
                <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-sky-400/25 bg-black/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] font-bold tracking-wider text-sky-300 uppercase">
                        Choose Your Own Topics ({cats.length} / 10 Max)
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        Add up to 10 topic categories (e.g. History, Geography, IT, Movies) that teams vote/choose on stage.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {cats.map((cat) => (
                      <div
                        key={cat.id}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: cat.colorHex }}
                        />
                        <span>{cat.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedRound((r) => ({
                              ...r,
                              chooseCategories: (r.chooseCategories || []).filter(
                                (c) => c.id !== cat.id
                              ),
                            }))
                          }
                          className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {cats.length < 10 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="Topic name (e.g. Mythology)"
                        className="flex-1 min-w-[180px] rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                      />
                      <input
                        type="color"
                        value={newCatColor}
                        onChange={(e) => setNewCatColor(e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-white/15 bg-black"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nm = newCatName.trim();
                          if (!nm) return;
                          updateSelectedRound((r) => {
                            const curr = r.chooseCategories || [];
                            if (curr.length >= 10) return r;
                            return {
                              ...r,
                              chooseCategories: [
                                ...curr,
                                {
                                  id: `cat-${Date.now()}`,
                                  name: nm,
                                  colorHex: newCatColor,
                                },
                              ],
                            };
                          });
                          setNewCatName('');
                        }}
                        className="rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-sky-400 cursor-pointer"
                      >
                        + Add Category
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Round Rules Modal Content Editor */}
            <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-white/10 bg-black/40 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-mono text-[11px] font-bold tracking-wider text-[#f8e6a0] uppercase">
                  Stage Rules Popup Text (Shown When Clicking Rules Button Beside Random Orb)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedRound((r) => ({
                      ...r,
                      rulesText: getDefaultRoundRules(r.type),
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-neutral-300 hover:border-[#d4af37] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Default Rules</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={
                  selectedRound.rulesText ??
                  getDefaultRoundRules(selectedRound.type)
                }
                onChange={(e) =>
                  updateSelectedRound((r) => ({
                    ...r,
                    rulesText: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-white/15 bg-black/70 px-3.5 py-2 text-xs leading-relaxed text-neutral-100 outline-none focus:border-[#d4af37]"
              />
            </div>

            {/* Gambling Tier Stakes Config */}
            {selectedRound.type === 'gambling' && (() => {
              const gCfg = selectedRound.gamblingConfig || {
                silverRight: 10,
                silverWrong: 5,
                goldRight: 20,
                goldWrong: 15,
                diamondRight: 35,
                diamondWrong: 25,
              };
              const updateGCfg = (patch: Partial<typeof gCfg>) =>
                updateSelectedRound((r) => ({
                  ...r,
                  gamblingConfig: {
                    silverRight: r.gamblingConfig?.silverRight ?? 10,
                    silverWrong: r.gamblingConfig?.silverWrong ?? 5,
                    goldRight: r.gamblingConfig?.goldRight ?? 20,
                    goldWrong: r.gamblingConfig?.goldWrong ?? 15,
                    diamondRight: r.gamblingConfig?.diamondRight ?? 35,
                    diamondWrong: r.gamblingConfig?.diamondWrong ?? 25,
                    ...patch,
                  },
                }));
              return (
                <div className="sm:col-span-2 lg:col-span-4 grid gap-3 rounded-2xl border border-amber-400/25 bg-black/45 p-4 md:grid-cols-3">
                  {/* Silver (Minecraft Iron Ingot) */}
                  <div className="rounded-xl border border-slate-300/25 bg-slate-900/50 p-3 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <MinecraftTierIcon tier="silver" size={30} />
                      <div>
                        <p className="font-display text-sm font-bold text-slate-100">
                          Silver Vault (Iron Ingot)
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          Easiest · Low Risk
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-mono text-[10px] text-emerald-300 uppercase">
                          Right (+)
                        </label>
                        <input
                          type="number"
                          value={gCfg.silverRight}
                          onChange={(e) =>
                            updateGCfg({ silverRight: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-emerald-300 outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] text-rose-300 uppercase">
                          Wrong (-)
                        </label>
                        <input
                          type="number"
                          value={gCfg.silverWrong}
                          onChange={(e) =>
                            updateGCfg({ silverWrong: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-rose-300 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Gold (Minecraft Gold Ingot) */}
                  <div className="rounded-xl border border-amber-400/30 bg-amber-950/35 p-3 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <MinecraftTierIcon tier="gold" size={30} />
                      <div>
                        <p className="font-display text-sm font-bold text-amber-200">
                          Gold Vault (Gold Ingot)
                        </p>
                        <p className="font-mono text-[10px] text-amber-300/75">
                          Medium · Balanced Stakes
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-mono text-[10px] text-emerald-300 uppercase">
                          Right (+)
                        </label>
                        <input
                          type="number"
                          value={gCfg.goldRight}
                          onChange={(e) =>
                            updateGCfg({ goldRight: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-emerald-300 outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] text-rose-300 uppercase">
                          Wrong (-)
                        </label>
                        <input
                          type="number"
                          value={gCfg.goldWrong}
                          onChange={(e) =>
                            updateGCfg({ goldWrong: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-rose-300 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Diamond (Minecraft Diamond Gem) */}
                  <div className="rounded-xl border border-cyan-400/35 bg-cyan-950/35 p-3 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <MinecraftTierIcon tier="diamond" size={30} />
                      <div>
                        <p className="font-display text-sm font-bold text-cyan-200">
                          Diamond Vault (Diamond)
                        </p>
                        <p className="font-mono text-[10px] text-cyan-300/75">
                          Hardest · High Risk
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-mono text-[10px] text-emerald-300 uppercase">
                          Right (+)
                        </label>
                        <input
                          type="number"
                          value={gCfg.diamondRight}
                          onChange={(e) =>
                            updateGCfg({ diamondRight: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-emerald-300 outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] text-rose-300 uppercase">
                          Wrong (-)
                        </label>
                        <input
                          type="number"
                          value={gCfg.diamondWrong}
                          onChange={(e) =>
                            updateGCfg({ diamondWrong: Number(e.target.value) || 0 })
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 font-mono text-xs text-rose-300 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          )}

          {/* SUB-TAB 2: LIVING ANIMATED ROUND STAGE THEME PICKER */}
          {roundEditorTab === 'theme' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-display text-xl font-bold text-[#f8e6a0]">
                    Round Presentation Backdrop Theme
                  </h4>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    The Rounds Hub stays pure cinema black; once this round opens, the entire stage transforms into your chosen animated theme.
                  </p>
                </div>
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1 font-mono text-xs font-bold text-white"
                  style={{ background: activeThemeMeta.bgGradient }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: activeThemeMeta.accentHex }}
                  />
                  <span>Active: {activeThemeMeta.name}</span>
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {LIVE_QUIZ_THEMES.map((theme) => {
                  const isSelected = activeThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        updateSelectedRound((r) => ({ ...r, theme: theme.id }));
                        showToast(`Assigned "${theme.name}" theme to ${selectedRound.name}.`);
                      }}
                      className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#f8e6a0] ring-2 ring-[#d4af37]/45 shadow-xl'
                          : 'border-white/10 hover:border-white/30'
                      }`}
                      style={{ background: theme.bgGradient }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-4 w-4 rounded-full border border-white/30 shadow-sm"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                          <span className="font-display text-base font-bold text-white">
                            {theme.name}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f8e6a0] text-black">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-neutral-200/80">
                        {theme.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* NEW FEATURE 6: CUSTOM CUTSCENE & MUSIC MIXER STUDIO */}
              <div className="mt-6 rounded-2xl border border-[#d4af37]/30 bg-black/55 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-lg font-bold text-[#f8e6a0] flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#d4af37]" />
                      <span>Custom Cutscene &amp; Music Mixer Studio</span>
                    </h4>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      Override this round&apos;s entrance cutscene visual, intro fanfare SFX, and background suspense loop. Leave blank to use the built-in cinematic synthesizer &amp; theme animations.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Custom Intro SFX */}
                  <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-mono text-[11px] font-bold text-amber-200 uppercase flex items-center gap-1.5">
                        <Volume2 className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>Custom Intro SFX (Plays on Cutscene)</span>
                      </label>
                      {selectedRound.customIntroAudioUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedRound((r) => ({
                              ...r,
                              customIntroAudioUrl: '',
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={selectedRound.customIntroAudioUrl || ''}
                      onChange={(e) =>
                        updateSelectedRound((r) => ({
                          ...r,
                          customIntroAudioUrl: e.target.value,
                        }))
                      }
                      placeholder="https://.../round-intro-whoosh.mp3"
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#d4af37]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:bg-white/10 cursor-pointer">
                        <Upload className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>
                          {uploadingRoundStudioAsset === 'intro'
                            ? 'Uploading...'
                            : 'Upload MP3 / WAV'}
                        </span>
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          disabled={uploadingRoundStudioAsset !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadRoundStudioAudio('intro', f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          liveQuizAudio.playCutsceneSfx(
                            selectedRound.customIntroAudioUrl
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Preview Intro</span>
                      </button>
                    </div>
                  </div>

                  {/* Custom Round Background Loop */}
                  <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-mono text-[11px] font-bold text-amber-200 uppercase flex items-center gap-1.5">
                        <Music className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>Custom Background Suspense Loop</span>
                      </label>
                      {selectedRound.customBgAudioUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedRound((r) => ({
                              ...r,
                              customBgAudioUrl: '',
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={selectedRound.customBgAudioUrl || ''}
                      onChange={(e) =>
                        updateSelectedRound((r) => ({
                          ...r,
                          customBgAudioUrl: e.target.value,
                        }))
                      }
                      placeholder="https://.../custom-round-suspense.mp3"
                      className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#d4af37]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:bg-white/10 cursor-pointer">
                        <Upload className="h-3.5 w-3.5 text-[#d4af37]" />
                        <span>
                          {uploadingRoundStudioAsset === 'bg'
                            ? 'Uploading...'
                            : 'Upload Loop MP3'}
                        </span>
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          disabled={uploadingRoundStudioAsset !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadRoundStudioAudio('bg', f);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          liveQuizAudio.testKbcPreview(
                            selectedRound.customBgAudioUrl ||
                              config.customKbcAudioUrl
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Test 3s Loop</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Custom Cutscene GIF / Image / MP4 Overlay */}
                <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-mono text-[11px] font-bold text-amber-200 uppercase flex items-center gap-1.5">
                      <ImageIcon className="h-3.5 w-3.5 text-[#d4af37]" />
                      <span>Custom Cutscene Visual (GIF / Image / Video)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedRound.customCutsceneMediaType || 'image'}
                        onChange={(e) =>
                          updateSelectedRound((r) => ({
                            ...r,
                            customCutsceneMediaType: e.target.value as
                              | 'image'
                              | 'video',
                          }))
                        }
                        className="rounded-lg border border-white/15 bg-black/80 px-2.5 py-1 font-mono text-[11px] text-white outline-none"
                      >
                        <option value="image">GIF / Image</option>
                        <option value="video">MP4 / Video</option>
                      </select>
                      {selectedRound.customCutsceneMediaUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedRound((r) => ({
                              ...r,
                              customCutsceneMediaUrl: '',
                              customCutsceneMediaType: undefined,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>Reset to Default</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[1fr_auto] items-center">
                    <div className="space-y-2.5">
                      <input
                        type="url"
                        value={
                          selectedRound.customCutsceneMediaUrl?.startsWith(
                            'data:'
                          )
                            ? ''
                            : selectedRound.customCutsceneMediaUrl || ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          const looksLikeVideo = /\.(mp4|webm|mov)(\?|$)/i.test(
                            val
                          );
                          updateSelectedRound((r) => ({
                            ...r,
                            customCutsceneMediaUrl: val,
                            customCutsceneMediaType: looksLikeVideo
                              ? 'video'
                              : r.customCutsceneMediaType || 'image',
                          }));
                        }}
                        placeholder={
                          selectedRound.customCutsceneMediaUrl?.startsWith(
                            'data:'
                          )
                            ? 'Uploaded cutscene media ready (or paste URL)...'
                            : 'Paste GIF / Image / MP4 URL or upload below...'
                        }
                        className="w-full rounded-xl border border-white/15 bg-black/70 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#d4af37]"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:bg-white/10 cursor-pointer">
                          <ImageIcon className="h-3.5 w-3.5 text-cyan-300" />
                          <span>
                            {uploadingRoundStudioAsset === 'media'
                              ? 'Uploading...'
                              : 'Upload GIF / Image'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingRoundStudioAsset !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) handleUploadRoundCutsceneMedia('image', f);
                            }}
                          />
                        </label>
                        <label className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:bg-white/10 cursor-pointer">
                          <Video className="h-3.5 w-3.5 text-rose-300" />
                          <span>Upload MP4 Video</span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/*"
                            className="hidden"
                            disabled={uploadingRoundStudioAsset !== null}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) handleUploadRoundCutsceneMedia('video', f);
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {selectedRound.customCutsceneMediaUrl && (
                      <div className="h-24 w-40 overflow-hidden rounded-xl border border-[#d4af37]/35 bg-black/80 flex items-center justify-center shrink-0">
                        {selectedRound.customCutsceneMediaType === 'video' ? (
                          <video
                            src={selectedRound.customCutsceneMediaUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={selectedRound.customCutsceneMediaUrl}
                            alt="Custom cutscene preview"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: RAPID FIRE 12-QUESTION SETS MANAGER OR STANDARD QUESTION BUILDER */}
          {roundEditorTab === 'questions' && (
          <div className="space-y-4">
            {/* Shared Bulk CSV / Text Importer Drawer (Works for Standard & Rapid Fire) */}
            {bulkOpen && (
              <div className="rounded-2xl border border-sky-400/35 bg-sky-950/20 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-lg font-bold text-sky-200 flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-sky-300" />
                      <span>Bulk CSV / Text Question Importer</span>
                    </h4>
                    <p className="mt-0.5 font-mono text-[11px] text-neutral-300">
                      {selectedRound.type === 'do-or-die'
                        ? 'Format per line: Question | Opt A | Opt B | Opt C | Opt D | Correct (A/B/C/D)'
                        : selectedRound.type === 'gambling'
                          ? 'Format per line: Question | Answer | Tier (silver / gold / diamond)'
                          : selectedRound.type === 'audio-visual'
                            ? 'Format per line: Question | Answer | ImageURL | VideoURL'
                            : selectedRound.type === 'hint-buzzer'
                              ? 'Format per line: Question | Answer | Hint1 ; Hint2 ; Hint3'
                              : 'Format per line (comma or pipe): Question | Answer'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Load .CSV / .TXT</span>
                      <input
                        type="file"
                        accept=".csv,.tsv,.txt,text/csv,text/plain"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const reader = new FileReader();
                          reader.onload = () =>
                            setBulkRawText(String(reader.result || ''));
                          reader.readAsText(f);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setBulkOpen(false)}
                      className="rounded-lg p-1.5 text-neutral-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={5}
                  value={bulkRawText}
                  onChange={(e) => setBulkRawText(e.target.value)}
                  placeholder={
                    selectedRound.type === 'do-or-die'
                      ? 'What is the SI unit of Force? | Joule | Newton | Watt | Pascal | B'
                      : selectedRound.type === 'gambling'
                        ? 'Capital of Australia? | Canberra | silver\nYear DNA structure discovered? | 1953 | diamond'
                        : 'What is the fastest land animal? | Cheetah\nWho wrote Muna Madan? | Laxmi Prasad Devkota'
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/70 px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-sky-400"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bulkReplaceMode}
                      onChange={(e) => setBulkReplaceMode(e.target.checked)}
                      className="accent-sky-400"
                    />
                    <span>Replace existing questions instead of appending</span>
                  </label>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-sky-300">
                      {parsedBulkPreview.length} valid row(s) detected
                    </span>
                    <button
                      type="button"
                      disabled={parsedBulkPreview.length === 0}
                      onClick={handleBulkImportExecute}
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2 text-xs font-extrabold text-black hover:bg-sky-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Import {parsedBulkPreview.length} Questions</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {selectedRound.type === 'rapid-fire' ? (
            <div className="border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Rapid Fire Packs (12 Questions Per Set)
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Bulk CSV Import</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShuffleRoundQuestions}
                    disabled={!activeRapidSet}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-neutral-200 hover:border-[#d4af37] disabled:opacity-40 cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span>Shuffle Set</span>
                  </button>
                  <input
                    type="text"
                    value={newSetName}
                    onChange={(e) => setNewSetName(e.target.value)}
                    placeholder="Pack Name (e.g. Set C)"
                    className="rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateRapidSet}
                    className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-extrabold text-black cursor-pointer"
                  >
                    + New 12-Q Set
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {selectedRound.rapidSets.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setSelectedSetId(s.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      activeRapidSet?.id === s.id
                        ? 'border-[#f8e6a0] bg-[#d4af37]/20 text-[#f8e6a0]'
                        : 'border-white/10 bg-black/40 text-neutral-300'
                    }`}
                  >
                    <span>{s.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateSelectedRound((r) => ({
                          ...r,
                          rapidSets: r.rapidSets.filter((x) => x.id !== s.id),
                        }));
                      }}
                      className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>

              {activeRapidSet && (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="font-mono text-xs text-neutral-400">
                      Set Title:
                    </label>
                    <input
                      type="text"
                      value={activeRapidSet.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateSelectedRound((r) => ({
                          ...r,
                          rapidSets: r.rapidSets.map((s) =>
                            s.id === activeRapidSet.id ? { ...s, name: val } : s
                          ),
                        }));
                      }}
                      className="rounded-lg border border-white/15 bg-black/60 px-3 py-1.5 text-sm font-bold text-white outline-none"
                    />
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {activeRapidSet.questions.map((rq, idx) => (
                      <div
                        key={rq.id}
                        className="rounded-xl border border-white/10 bg-black/40 p-3 space-y-2"
                      >
                        <p className="font-mono text-[11px] font-bold text-[#d4af37]">
                          Question #{idx + 1}
                        </p>
                        <input
                          type="text"
                          value={rq.question}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateSelectedRound((r) => ({
                              ...r,
                              rapidSets: r.rapidSets.map((s) =>
                                s.id === activeRapidSet.id
                                  ? {
                                      ...s,
                                      questions: s.questions.map((qItem) =>
                                        qItem.id === rq.id
                                          ? { ...qItem, question: val }
                                          : qItem
                                      ),
                                    }
                                  : s
                              ),
                            }));
                          }}
                          placeholder={`Prompt ${idx + 1}...`}
                          className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <input
                          type="text"
                          value={rq.answer}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateSelectedRound((r) => ({
                              ...r,
                              rapidSets: r.rapidSets.map((s) =>
                                s.id === activeRapidSet.id
                                  ? {
                                      ...s,
                                      questions: s.questions.map((qItem) =>
                                        qItem.id === rq.id
                                          ? { ...qItem, answer: val }
                                          : qItem
                                      ),
                                    }
                                  : s
                              ),
                            }));
                          }}
                          placeholder={`Answer ${idx + 1}...`}
                          className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-emerald-300 outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* STANDARD / AV / DO-OR-DIE / BUZZER / HINT BUZZER QUESTION BUILDER (UP TO 32 Qs) */
            <div className="border-t border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-display text-xl font-bold text-[#f8e6a0]">
                  Round Questions ({selectedRound.questions.length} / 32 Max)
                </h4>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Bulk CSV / Text Import</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShuffleRoundQuestions}
                    disabled={selectedRound.questions.length < 2}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-neutral-200 hover:border-[#d4af37] disabled:opacity-40 cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#d4af37]" />
                    <span>Shuffle Order</span>
                  </button>
                  {editingQId && (
                    <button
                      type="button"
                      onClick={clearQuestionForm}
                      className="text-xs font-semibold text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4 space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="font-mono text-[11px] text-neutral-400 uppercase">
                      Question / Mystery Prompt
                    </label>
                    <textarea
                      rows={2}
                      value={qPrompt}
                      onChange={(e) => setQPrompt(e.target.value)}
                      placeholder={
                        selectedRound.type === 'hint-buzzer'
                          ? 'e.g. Who is this legendary inventor?'
                          : 'Enter question...'
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-black/70 px-3.5 py-2 text-sm text-white outline-none focus:border-[#d4af37]"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[11px] text-neutral-400 uppercase">
                      Official Answer
                    </label>
                    <textarea
                      rows={2}
                      value={qAnswer}
                      onChange={(e) => setQAnswer(e.target.value)}
                      placeholder="Correct answer revealed on stage..."
                      className="mt-1 w-full rounded-xl border border-white/15 bg-black/70 px-3.5 py-2 text-sm text-emerald-300 outline-none focus:border-[#d4af37]"
                    />
                  </div>
                </div>

                {/* Gambling Risk Vault Tier Picker */}
                {selectedRound.type === 'gambling' && (
                  <div className="border-t border-white/10 pt-4">
                    <label className="font-mono text-[11px] text-amber-300 uppercase">
                      Select Gambling Vault Tier for This Question
                    </label>
                    <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                      {(['silver', 'gold', 'diamond'] as LiveQuizGamblingTier[]).map(
                        (tier) => {
                          const active = qGamblingTier === tier;
                          const label =
                            tier === 'silver'
                              ? 'Silver (Iron Ingot — Easy)'
                              : tier === 'gold'
                                ? 'Gold (Gold Ingot — Medium)'
                                : 'Diamond (Diamond — Hard)';
                          const toneClass =
                            tier === 'silver'
                              ? active
                                ? 'border-slate-200 bg-slate-500/25 text-white'
                                : 'border-white/10 bg-black/50 text-slate-300 hover:border-slate-300/40'
                              : tier === 'gold'
                                ? active
                                  ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                                  : 'border-white/10 bg-black/50 text-amber-200/80 hover:border-amber-300/40'
                                : active
                                  ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                                  : 'border-white/10 bg-black/50 text-cyan-200/80 hover:border-cyan-300/40';
                          return (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => setQGamblingTier(tier)}
                              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${toneClass}`}
                            >
                              <MinecraftTierIcon tier={tier} size={24} />
                              <span>{label}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                )}

                {/* Choose Your Own Category Tag Picker */}
                {selectedRound.type === 'choose-your-own' && (
                  <div className="border-t border-white/10 pt-4">
                    <label className="font-mono text-[11px] text-sky-300 uppercase">
                      Topic Category for This Question
                    </label>
                    <select
                      value={qCategoryId}
                      onChange={(e) => setQCategoryId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-xs text-white outline-none"
                    >
                      <option value="">-- Unassigned / Any Category --</option>
                      {(selectedRound.chooseCategories || []).map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Group Question Format Toggle & Match-the-Following Pairs Builder */}
                {selectedRound.type === 'group-question' && (
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[11px] text-emerald-300 uppercase">
                        Question Layout Format:
                      </span>
                      {(['normal', 'match-following'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setQFormat(fmt)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                            qFormat === fmt
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/15 bg-black/50 text-neutral-300'
                          }`}
                        >
                          {fmt === 'normal'
                            ? 'Standard All-Team Prompt'
                            : 'Match the Following Grid'}
                        </button>
                      ))}
                    </div>

                    {qFormat === 'match-following' && (
                      <div className="space-y-2 rounded-xl border border-white/10 bg-black/50 p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-neutral-300 uppercase">
                            Column A ↔ Column B Matched Pairs
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQMatchPairs((prev) => [
                                ...prev,
                                {
                                  id: `mp-${Date.now()}`,
                                  left: '',
                                  right: '',
                                },
                              ])
                            }
                            className="rounded-lg border border-emerald-400/40 px-2.5 py-1 text-[11px] font-bold text-emerald-200 cursor-pointer"
                          >
                            + Add Pair
                          </button>
                        </div>
                        {qMatchPairs.map((pair, pi) => (
                          <div key={pair.id} className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[#d4af37]">
                              {pi + 1}.
                            </span>
                            <input
                              type="text"
                              value={pair.left}
                              onChange={(e) => {
                                const v = e.target.value;
                                setQMatchPairs((prev) =>
                                  prev.map((x, idx) =>
                                    idx === pi ? { ...x, left: v } : x
                                  )
                                );
                              }}
                              placeholder={`Item ${pi + 1} (Left)`}
                              className="flex-1 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                            />
                            <span className="text-neutral-500">↔</span>
                            <input
                              type="text"
                              value={pair.right}
                              onChange={(e) => {
                                const v = e.target.value;
                                setQMatchPairs((prev) =>
                                  prev.map((x, idx) =>
                                    idx === pi ? { ...x, right: v } : x
                                  )
                                );
                              }}
                              placeholder={`Match ${pi + 1} (Right)`}
                              className="flex-1 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-emerald-200 outline-none"
                            />
                            {qMatchPairs.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQMatchPairs((prev) =>
                                    prev.filter((_, idx) => idx !== pi)
                                  )
                                }
                                className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Audio Visual & Group Question Media Inputs (Image, Video, Audio) */}
                {(selectedRound.type === 'audio-visual' ||
                  selectedRound.type === 'group-question') && (
                  <div className="grid gap-4 border-t border-white/10 pt-4 lg:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 font-mono text-[11px] text-sky-300 uppercase">
                          <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>Question Image</span>
                        </label>
                        {qImageUrl && (
                          <button
                            type="button"
                            onClick={() => setQImageUrl('')}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        {qImageUrl && (
                          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-sky-400/35 bg-black/75 p-1 flex items-center justify-center">
                            <img
                              src={qImageUrl}
                              alt="Question media preview"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        )}
                        <div className="flex flex-1 min-w-0 flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={
                              qImageUrl.startsWith('data:') ? '' : qImageUrl
                            }
                            onChange={(e) => setQImageUrl(e.target.value)}
                            placeholder={
                              qImageUrl.startsWith('data:')
                                ? 'Uploaded image ready (or paste URL)'
                                : 'https://... image link'
                            }
                            className="flex-1 min-w-[120px] rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                          />
                          <label
                            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-200 transition-colors ${
                              uploadingMedia
                                ? 'cursor-not-allowed opacity-60'
                                : 'cursor-pointer hover:bg-sky-500/25'
                            }`}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{uploadingMedia ? '...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingMedia}
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                setUploadingMedia(true);
                                try {
                                  const url = await uploadDqrMedia(
                                    f,
                                    'live-quiz-av'
                                  );
                                  setQImageUrl(url);
                                  showToast('Question image uploaded.');
                                } catch (err) {
                                  showToast(
                                    err instanceof Error
                                      ? err.message
                                      : 'Image upload failed.',
                                    'error'
                                  );
                                } finally {
                                  setUploadingMedia(false);
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 font-mono text-[11px] text-amber-300 uppercase">
                          <Video className="h-3.5 w-3.5 shrink-0" />
                          <span>Video URL / MP4</span>
                        </label>
                        {qVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setQVideoUrl('')}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={
                            qVideoUrl.startsWith('data:') ? '' : qVideoUrl
                          }
                          onChange={(e) => setQVideoUrl(e.target.value)}
                          placeholder={
                            qVideoUrl.startsWith('data:')
                              ? 'Uploaded video ready (or paste URL)'
                              : 'YouTube or .mp4 link'
                          }
                          className="flex-1 min-w-[120px] rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                        />
                        <label
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition-colors ${
                            uploadingMedia
                              ? 'cursor-not-allowed opacity-60'
                              : 'cursor-pointer hover:bg-amber-500/25'
                          }`}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploadingMedia ? '...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="video/*"
                            disabled={uploadingMedia}
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setUploadingMedia(true);
                              try {
                                const url = await uploadDqrVideo(
                                  f,
                                  'live-quiz-av'
                                );
                                setQVideoUrl(url);
                                showToast('Question video uploaded.');
                              } catch (err) {
                                showToast(
                                  err instanceof Error
                                    ? err.message
                                    : 'Video upload failed.',
                                  'error'
                                );
                              } finally {
                                setUploadingMedia(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300 uppercase">
                          <Music className="h-3.5 w-3.5 shrink-0" />
                          <span>Audio URL / MP3</span>
                        </label>
                        {qAudioUrl && (
                          <button
                            type="button"
                            onClick={() => setQAudioUrl('')}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>Clear</span>
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={
                            qAudioUrl.startsWith('data:') ? '' : qAudioUrl
                          }
                          onChange={(e) => setQAudioUrl(e.target.value)}
                          placeholder={
                            qAudioUrl.startsWith('data:')
                              ? 'Uploaded audio ready (or paste URL)'
                              : 'Direct .mp3 audio link'
                          }
                          className="flex-1 min-w-[120px] rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                        />
                        <label
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 transition-colors ${
                            uploadingMedia
                              ? 'cursor-not-allowed opacity-60'
                              : 'cursor-pointer hover:bg-emerald-500/25'
                          }`}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{uploadingMedia ? '...' : 'MP3'}</span>
                          <input
                            type="file"
                            accept="audio/*"
                            disabled={uploadingMedia}
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setUploadingMedia(true);
                              try {
                                const url = await uploadDqrAudio(
                                  f,
                                  'live-quiz-av-audio'
                                );
                                setQAudioUrl(url);
                                showToast('Question audio uploaded.');
                              } catch (err) {
                                showToast(
                                  err instanceof Error
                                    ? err.message
                                    : 'Audio upload failed.',
                                  'error'
                                );
                              } finally {
                                setUploadingMedia(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* Do or Die: 4 Options + Per-Question Right/Wrong Marks */}
                {selectedRound.type === 'do-or-die' && (
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[0, 1, 2, 3].map((optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="dod-correct"
                            checked={qCorrectIdx === optIdx}
                            onChange={() =>
                              setQCorrectIdx(optIdx as 0 | 1 | 2 | 3)
                            }
                            className="accent-emerald-400"
                          />
                          <span className="font-mono text-xs font-bold text-[#f8e6a0]">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <input
                            type="text"
                            value={qOptions[optIdx]}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQOptions((prev) => {
                                const next: [string, string, string, string] = [
                                  ...prev,
                                ] as [string, string, string, string];
                                next[optIdx] = val;
                                return next;
                              });
                            }}
                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                            className="flex-1 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="font-mono text-[10px] text-neutral-400 uppercase">
                          Custom Right Marks (optional, defaults to round:{' '}
                          {selectedRound.ownMarks})
                        </label>
                        <input
                          type="number"
                          value={qRightMarks}
                          onChange={(e) => setQRightMarks(e.target.value)}
                          placeholder={String(selectedRound.ownMarks)}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="font-mono text-[10px] text-neutral-400 uppercase">
                          Custom Wrong Deduction (optional, defaults to round:{' '}
                          {selectedRound.wrongDeduction})
                        </label>
                        <input
                          type="number"
                          value={qWrongDeduct}
                          onChange={(e) => setQWrongDeduct(e.target.value)}
                          placeholder={String(selectedRound.wrongDeduction)}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Hint Buzzer Ordered Clues Builder */}
                {selectedRound.type === 'hint-buzzer' && (
                  <div className="space-y-2.5 border-t border-white/10 pt-4">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-[11px] font-bold text-amber-300 uppercase">
                        Ordered Hints (Each Hint Has Its Own Timer &amp; Marks)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setQHints((prev) => [
                            ...prev,
                            {
                              id: `h-${Date.now()}`,
                              text: '',
                              timerSec: 15,
                              marks: 10,
                            },
                          ])
                        }
                        className="rounded-lg border border-amber-400/40 px-2.5 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
                      >
                        + Add Hint
                      </button>
                    </div>
                    {qHints.map((h, i) => (
                      <div key={h.id} className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#f8e6a0]">
                          {i + 1})
                        </span>
                        <input
                          type="text"
                          value={h.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQHints((prev) =>
                              prev.map((x, idx) =>
                                idx === i ? { ...x, text: val } : x
                              )
                            );
                          }}
                          placeholder={`Hint clue #${i + 1}...`}
                          className="flex-1 min-w-[200px] rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <input
                          type="number"
                          value={h.timerSec}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 15;
                            setQHints((prev) =>
                              prev.map((x, idx) =>
                                idx === i ? { ...x, timerSec: val } : x
                              )
                            );
                          }}
                          title="Seconds for this hint"
                          className="w-16 rounded-lg border border-white/15 bg-black/70 px-2 py-1.5 font-mono text-xs text-white outline-none"
                        />
                        <span className="font-mono text-[10px] text-neutral-400">
                          sec
                        </span>
                        <input
                          type="number"
                          value={h.marks}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 10;
                            setQHints((prev) =>
                              prev.map((x, idx) =>
                                idx === i ? { ...x, marks: val } : x
                              )
                            );
                          }}
                          title="Marks awarded on this hint"
                          className="w-16 rounded-lg border border-white/15 bg-black/70 px-2 py-1.5 font-mono text-xs text-emerald-300 outline-none"
                        />
                        <span className="font-mono text-[10px] text-neutral-400">
                          pts
                        </span>
                        {qHints.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setQHints((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveQuestion}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#f8e6a0] px-5 py-2.5 text-xs font-extrabold text-black hover:brightness-105 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {editingQId ? 'Update Question' : 'Add Question to Round'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Saved Questions List */}
              <div className="mt-5 space-y-2.5">
                {selectedRound.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[#d4af37]">
                          #{idx + 1}
                        </span>
                        {selectedRound.type === 'choose-your-own' && q.categoryId && (() => {
                          const cat = (selectedRound.chooseCategories || []).find(
                            (c) => c.id === q.categoryId
                          );
                          return cat ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/50 px-2 py-0.5 font-mono text-[10px] font-bold"
                              style={{ color: cat.colorHex }}
                            >
                              {cat.name}
                            </span>
                          ) : null;
                        })()}
                        {selectedRound.type === 'group-question' && q.questionFormat === 'match-following' && (
                          <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200 uppercase">
                            Match Grid ({q.matchPairs?.length || 0})
                          </span>
                        )}
                        {q.audioUrl && (
                          <span className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200 uppercase">
                            Audio
                          </span>
                        )}
                        {selectedRound.type === 'gambling' && (() => {
                          const tier = q.gamblingTier || 'silver';
                          const badgeCls =
                            tier === 'diamond'
                              ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                              : tier === 'gold'
                                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                                : 'border-slate-300/30 bg-slate-400/15 text-slate-200';
                          return (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeCls}`}
                            >
                              <MinecraftTierIcon tier={tier} size={14} />
                              <span>{tier}</span>
                            </span>
                          );
                        })()}
                        <p className="text-sm font-semibold text-white">
                          {q.question}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-emerald-300">
                        Answer: {q.answer}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadQuestionIntoForm(q)}
                        className="rounded-lg border border-white/15 px-3 py-1 text-xs font-semibold text-neutral-200 hover:border-[#d4af37] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedRound((r) => ({
                            ...r,
                            questions: r.questions.filter((x) => x.id !== q.id),
                          }))
                        }
                        className="rounded-lg p-1.5 text-neutral-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
          )}
        </div>
        );
      })()}
    </div>
  );
}
