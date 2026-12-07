import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileText,
  KeyRound,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { WrittenWorksheet, WrittenWorksheetQuestion } from '../types';

interface AdminWrittenWorksheetStudioProps {
  worksheets: WrittenWorksheet[];
  onSaveWorksheets: (next: WrittenWorksheet[]) => void;
  onToast: (msg: string) => void;
}

function makeDefaultWorksheet(): WrittenWorksheet {
  const now = Date.now();
  return {
    id: `ws-${now}`,
    title: 'DQR Selection Written Round — Paper I',
    subtitle: 'Preliminary Screening & General Knowledge Assessment',
    organization: 'Dijan Quiz Rankings (DQR)',
    examDate: new Date().toISOString().slice(0, 10),
    durationMinutes: 45,
    totalMarks: 7,
    instructions:
      'Attempt all questions neatly in the space provided. Darken or circle one option for Multiple Choice Questions. No electronic devices or external assistance permitted.',
    questions: [
      {
        id: `wq-${now}-1`,
        kind: 'mcq',
        prompt:
          'Which atmospheric layer contains the majority of Earth’s protective ozone concentration?',
        marks: 2,
        options: ['Troposphere', 'Stratosphere', 'Mesosphere', 'Thermosphere'],
        correctIndex: 1,
      },
      {
        id: `wq-${now}-2`,
        kind: 'written',
        prompt:
          'Briefly explain the significance of the Strait of Malacca in global maritime trade.',
        marks: 5,
        answerLineCount: 4,
        modelAnswer:
          'Connects the Indian Ocean (Andaman Sea) and Pacific Ocean (South China Sea) between the Malay Peninsula and Sumatra; one of the busiest shipping lanes in the world.',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function AdminWrittenWorksheetStudio({
  worksheets,
  onSaveWorksheets,
  onToast,
}: AdminWrittenWorksheetStudioProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    worksheets[0]?.id || null
  );
  const [draft, setDraft] = useState<WrittenWorksheet>(
    () => worksheets[0] || makeDefaultWorksheet()
  );
  const [printMode, setPrintMode] = useState<'questions' | 'key'>('questions');
  const [previewAnswerKey, setPreviewAnswerKey] = useState(false);

  useEffect(() => {
    if (selectedId) {
      const found = worksheets.find((w) => w.id === selectedId);
      if (found) setDraft(found);
    }
  }, [selectedId, worksheets]);

  const computedTotalMarks = useMemo(
    () =>
      draft.questions.reduce(
        (acc, q) => acc + Math.max(0, Number(q.marks) || 0),
        0
      ),
    [draft.questions]
  );

  const updateQuestion = (
    qId: string,
    patch: Partial<WrittenWorksheetQuestion>
  ) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === qId ? { ...q, ...patch } : q
      ),
    }));
  };

  const addQuestion = (kind: 'mcq' | 'written') => {
    const newQ: WrittenWorksheetQuestion =
      kind === 'mcq'
        ? {
            id: `wq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'mcq',
            prompt: '',
            marks: 2,
            options: ['Option A', 'Option B', 'Option C', 'Option D'],
            correctIndex: 0,
          }
        : {
            id: `wq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'written',
            prompt: '',
            marks: 5,
            answerLineCount: 4,
            modelAnswer: '',
          };
    setDraft((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
    }));
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((prev) => {
      const copy = [...prev.questions];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, questions: copy };
    });
  };

  const removeQuestion = (qId: string) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== qId),
    }));
  };

  const handleSaveWorksheet = () => {
    const cleanTitle = draft.title.trim() || 'DQR Selection Written Round';
    const nextWs: WrittenWorksheet = {
      ...draft,
      title: cleanTitle,
      totalMarks: computedTotalMarks,
      updatedAt: Date.now(),
    };
    const exists = worksheets.some((w) => w.id === nextWs.id);
    const nextList = exists
      ? worksheets.map((w) => (w.id === nextWs.id ? nextWs : w))
      : [nextWs, ...worksheets];
    onSaveWorksheets(nextList);
    setSelectedId(nextWs.id);
    setDraft(nextWs);
    onToast(`Saved "${cleanTitle}" (${nextWs.questions.length} Qs).`);
  };

  const handleCreateNew = () => {
    const fresh = makeDefaultWorksheet();
    setSelectedId(null);
    setDraft(fresh);
  };

  const handleDeleteWorksheet = (id: string) => {
    const nextList = worksheets.filter((w) => w.id !== id);
    onSaveWorksheets(nextList);
    if (selectedId === id || draft.id === id) {
      if (nextList[0]) {
        setSelectedId(nextList[0].id);
        setDraft(nextList[0]);
      } else {
        setSelectedId(null);
        setDraft(makeDefaultWorksheet());
      }
    }
    onToast('Worksheet removed.');
  };

  const printTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
      }
    };
  }, []);

  const triggerPrint = (mode: 'questions' | 'key') => {
    setPrintMode(mode);
    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current);
    }
    printTimerRef.current = window.setTimeout(() => {
      printTimerRef.current = null;
      window.print();
    }, 120);
  };

  const mcqList = draft.questions.filter((q) => q.kind === 'mcq');
  const writtenList = draft.questions.filter((q) => q.kind === 'written');

  return (
    <div className="mt-7 space-y-6">
      {/* Studio Top Bar (Hidden when printing) */}
      <div className="dqr-worksheet-no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/30 bg-[#100f0c] p-5">
        <div>
          <p className="font-mono text-[11px] tracking-[0.22em] text-[#d4af37] uppercase">
            Selection Round Assessment Studio
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#f8e6a0]">
            Written Selection Test Paper Builder
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Craft printable selection papers with MCQ &amp; Written questions. Print clean Questions-Only sheets for candidates or a full Answer Key for evaluators.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:border-[#d4af37]/45 hover:text-[#f8e6a0] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Paper</span>
          </button>
          <button
            type="button"
            onClick={handleSaveWorksheet}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#d4af37]/15 px-3.5 py-2 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Paper</span>
          </button>
          <button
            type="button"
            onClick={() => triggerPrint('questions')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b8891f] px-4 py-2 text-xs font-bold text-[#08080a] hover:brightness-105 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Questions Only</span>
          </button>
          <button
            type="button"
            onClick={() => triggerPrint('key')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Print Answer Key</span>
          </button>
        </div>
      </div>

      {/* Saved Papers Selector Strip (Hidden when printing) */}
      {worksheets.length > 0 && (
        <div className="dqr-worksheet-no-print flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#100f0c] p-3">
          <span className="px-2 font-mono text-[11px] text-neutral-400 uppercase">
            Saved Papers:
          </span>
          {worksheets.map((ws) => {
            const active = ws.id === draft.id;
            return (
              <div
                key={ws.id}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs ${
                  active
                    ? 'border-[#d4af37] bg-[#d4af37]/15 text-[#f8e6a0] font-bold'
                    : 'border-white/10 bg-[#16140f] text-neutral-300 hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(ws.id);
                    setDraft(ws);
                  }}
                  className="cursor-pointer"
                >
                  {ws.title} ({ws.questions.length} Qs · {ws.totalMarks}m)
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteWorksheet(ws.id)}
                  className="ml-1 text-neutral-500 hover:text-red-300 cursor-pointer"
                  title="Delete paper"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Builder + Live Printable A4 Sheet Grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* LEFT: Question & Header Editor (Hidden when printing) */}
        <div className="dqr-worksheet-no-print space-y-5 xl:col-span-6">
          {/* Paper Header Fields */}
          <div className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#f8e6a0]">
                <FileText className="h-4 w-4 text-[#d4af37]" />
                <span>Paper Header &amp; Metadata</span>
              </h3>
              <span className="font-mono text-xs tabular-nums text-emerald-300">
                {draft.questions.length} Qs · {computedTotalMarks} Marks
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[11px] text-neutral-400 sm:col-span-2">
                Worksheet Title
                <input
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, title: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-sm font-semibold text-white"
                />
              </label>

              <label className="block text-[11px] text-neutral-400">
                Organization / Banner
                <input
                  value={draft.organization}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, organization: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                />
              </label>

              <label className="block text-[11px] text-neutral-400">
                Subtitle / Track
                <input
                  value={draft.subtitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                />
              </label>

              <label className="block text-[11px] text-neutral-400">
                Exam Date
                <input
                  type="date"
                  value={draft.examDate}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, examDate: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                />
              </label>

              <label className="block text-[11px] text-neutral-400">
                Duration (Minutes)
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={draft.durationMinutes}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      durationMinutes: Math.max(5, Number(e.target.value) || 30),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 font-mono text-xs text-white"
                />
              </label>

              <label className="block text-[11px] text-neutral-400 sm:col-span-2">
                Candidate Instructions
                <textarea
                  rows={2}
                  value={draft.instructions}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, instructions: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
                />
              </label>
            </div>
          </div>

          {/* Question Builder List */}
          <div className="space-y-3 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#f8e6a0]">
                <ClipboardList className="h-4 w-4 text-[#d4af37]" />
                <span>
                  Questions ({mcqList.length} MCQ · {writtenList.length} Written)
                </span>
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addQuestion('mcq')}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add MCQ</span>
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion('written')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-1.5 text-xs font-bold text-[#f8e6a0] hover:bg-[#d4af37]/25 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Written Qsn</span>
                </button>
              </div>
            </div>

            {draft.questions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#16140f] p-8 text-center text-xs text-neutral-400">
                Add MCQ or Written questions to compose your printable test paper.
              </div>
            ) : (
              <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-1">
                {draft.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="space-y-3 rounded-xl border border-white/10 bg-[#16140f] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[#d4af37]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#f8e6a0]">
                          Q{idx + 1}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            q.kind === 'mcq'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {q.kind === 'mcq' ? 'MCQ (4 Options)' : 'Written Response'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <label className="flex items-center gap-1 text-[11px] text-neutral-400">
                          Marks
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={q.marks}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                marks: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-14 rounded-lg border border-white/15 bg-[#0e0d0a] px-2 py-1 font-mono text-xs text-white"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, -1)}
                          disabled={idx === 0}
                          className="rounded-lg border border-white/10 p-1.5 text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(idx, 1)}
                          disabled={idx === draft.questions.length - 1}
                          className="rounded-lg border border-white/10 p-1.5 text-neutral-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeQuestion(q.id)}
                          className="rounded-lg border border-red-500/30 p-1.5 text-red-300 hover:bg-red-500/15 cursor-pointer"
                          title="Remove question"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) =>
                        updateQuestion(q.id, { prompt: e.target.value })
                      }
                      placeholder="Enter question stem..."
                      className="w-full rounded-xl border border-white/15 bg-[#0e0d0a] px-3 py-2 text-xs text-white placeholder-neutral-500"
                    />

                    {q.kind === 'mcq' ? (
                      <div className="space-y-2">
                        <p className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                          Options (Select the Correct Answer Key)
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(['A', 'B', 'C', 'D'] as const).map((letter, oi) => {
                            const opts = q.options || ['', '', '', ''];
                            const isCorrect = (q.correctIndex ?? 0) === oi;
                            return (
                              <div
                                key={letter}
                                className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${
                                  isCorrect
                                    ? 'border-emerald-500/50 bg-emerald-500/10'
                                    : 'border-white/10 bg-[#0e0d0a]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuestion(q.id, {
                                      correctIndex: oi as 0 | 1 | 2 | 3,
                                    })
                                  }
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold cursor-pointer ${
                                    isCorrect
                                      ? 'bg-emerald-500 text-[#08080a]'
                                      : 'border border-white/25 text-neutral-300'
                                  }`}
                                  title="Mark as correct answer"
                                >
                                  {letter}
                                </button>
                                <input
                                  value={opts[oi] || ''}
                                  onChange={(e) => {
                                    const nextOpts: [
                                      string,
                                      string,
                                      string,
                                      string,
                                    ] = [
                                      opts[0] || '',
                                      opts[1] || '',
                                      opts[2] || '',
                                      opts[3] || '',
                                    ];
                                    nextOpts[oi] = e.target.value;
                                    updateQuestion(q.id, { options: nextOpts });
                                  }}
                                  placeholder={`Option ${letter}`}
                                  className="w-full bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-3">
                        <label className="block text-[11px] text-neutral-400">
                          Ruled Answer Lines
                          <input
                            type="number"
                            min={2}
                            max={12}
                            value={q.answerLineCount ?? 4}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                answerLineCount: Math.max(
                                  2,
                                  Math.min(12, Number(e.target.value) || 4)
                                ),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0e0d0a] px-2.5 py-1.5 font-mono text-xs text-white"
                          />
                        </label>
                        <label className="block text-[11px] text-neutral-400 sm:col-span-2">
                          Model Answer (Key Only — Hidden on Candidate Sheet)
                          <input
                            value={q.modelAnswer || ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                modelAnswer: e.target.value,
                              })
                            }
                            placeholder="Expected points for Answer Key printout..."
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#0e0d0a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Live Printable Worksheet Sheet */}
        <div className="xl:col-span-6 space-y-3">
          <div className="dqr-worksheet-no-print flex items-center justify-between rounded-xl border border-white/10 bg-[#100f0c] px-4 py-2.5">
            <span className="flex items-center gap-2 text-xs font-semibold text-neutral-300">
              <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>A4 Print Sheet Preview</span>
            </span>
            <button
              type="button"
              onClick={() => setPreviewAnswerKey((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                previewAnswerKey
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-[#16140f] text-neutral-300'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>
                {previewAnswerKey
                  ? 'Previewing With Answer Key'
                  : 'Previewing Questions Only'}
              </span>
            </button>
          </div>

          {/* Printable Root */}
          <div className="dqr-worksheet-print-root rounded-2xl border border-[#d4af37]/35 bg-[#fdfcf8] p-4 text-[#161513] shadow-2xl sm:p-7 print:p-7">
            {/* Attractive Royal Header */}
            <div className="border-b-2 border-[#b8891f] pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:gap-4">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-[0.25em] text-[#8f6814] uppercase">
                    {draft.organization || 'Dijan Quiz Rankings (DQR)'}
                  </p>
                  <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
                    {draft.title || 'Selection Written Examination'}
                  </h1>
                  {draft.subtitle && (
                    <p className="mt-0.5 text-xs font-medium text-[#4b5563]">
                      {draft.subtitle}
                    </p>
                  )}
                </div>

                <div className="shrink-0 rounded-xl border-2 border-[#b8891f] bg-[#fbf6e9] px-3.5 py-2 text-right font-mono">
                  <p className="text-[10px] font-bold tracking-wider text-[#8f6814] uppercase">
                    Total Marks
                  </p>
                  <p className="text-xl font-black tabular-nums text-[#111827]">
                    {computedTotalMarks}
                  </p>
                  <p className="text-[10px] text-[#4b5563]">
                    {draft.durationMinutes} Mins · {draft.examDate}
                  </p>
                </div>
              </div>

              {/* Candidate Meta Strip */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-lg border border-[#d1d5db] bg-white px-3.5 py-2.5 text-xs sm:grid-cols-12 sm:gap-3 print:grid-cols-12">
                <div className="flex items-baseline gap-2 sm:col-span-6 print:col-span-6">
                  <span className="font-semibold text-[#374151]">Name:</span>
                  <span className="flex-1 border-b border-dotted border-[#9ca3af]" />
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-3 print:col-span-3">
                  <span className="font-semibold text-[#374151]">Seat/ID:</span>
                  <span className="flex-1 border-b border-dotted border-[#9ca3af]" />
                </div>
                <div className="flex items-baseline gap-2 sm:col-span-3 print:col-span-3">
                  <span className="font-semibold text-[#374151]">Score:</span>
                  <span className="flex-1 border-b border-dotted border-[#9ca3af] text-right font-mono text-[10px] text-[#6b7280]">
                    / {computedTotalMarks}
                  </span>
                </div>
              </div>

              {draft.instructions && (
                <div className="mt-3 rounded-lg border-l-4 border-[#b8891f] bg-[#f8f3e3] px-3 py-2 text-[11px] leading-relaxed text-[#374151]">
                  <span className="font-bold text-[#111827]">
                    Instructions:{' '}
                  </span>
                  {draft.instructions}
                </div>
              )}
            </div>

            {/* Mode Banner for Answer Key */}
            {(printMode === 'key' || previewAnswerKey) && (
              <div
                className={`mt-3 flex items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 ${
                  printMode === 'questions' ? 'dqr-worksheet-no-print' : ''
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>EVALUATOR ANSWER KEY INCLUDED</span>
              </div>
            )}

            {/* Questions Body */}
            <div className="mt-5 space-y-5">
              {draft.questions.map((q, idx) => {
                const showKeyInDom =
                  printMode === 'key' || previewAnswerKey;
                const hideKeyOnPrint =
                  printMode === 'questions' ? 'dqr-worksheet-no-print' : '';

                return (
                  <div
                    key={q.id}
                    className="dqr-worksheet-question-card rounded-xl border border-[#e5e7eb] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-snug text-[#111827]">
                        <span className="mr-2 font-mono font-bold text-[#8f6814]">
                          {idx + 1}.
                        </span>
                        {q.prompt || '[Untitled Question]'}
                      </p>
                      <span className="shrink-0 rounded-md border border-[#d4af37]/50 bg-[#fbf6e9] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#8f6814]">
                        [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                      </span>
                    </div>

                    {q.kind === 'mcq' ? (
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(['A', 'B', 'C', 'D'] as const).map((letter, oi) => {
                          const optText = q.options?.[oi] || '';
                          const isKey = (q.correctIndex ?? 0) === oi;
                          return (
                            <div
                              key={letter}
                              className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                                showKeyInDom && isKey
                                  ? 'border-emerald-600 bg-emerald-50 font-bold text-emerald-900'
                                  : 'border-[#e5e7eb] text-[#1f2937]'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${
                                  showKeyInDom && isKey
                                    ? 'border-emerald-700 bg-emerald-600 text-white'
                                    : 'border-[#9ca3af] text-[#374151]'
                                }`}
                              >
                                {letter}
                              </span>
                              <span>{optText || `Option ${letter}`}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-4">
                        {Array.from({
                          length: Math.max(2, q.answerLineCount ?? 4),
                        }).map((_, li) => (
                          <div
                            key={li}
                            className="h-4 border-b border-dashed border-[#cbd5e1]"
                          />
                        ))}
                        {showKeyInDom && q.modelAnswer && (
                          <div
                            className={`rounded-lg border border-emerald-600/35 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ${hideKeyOnPrint}`}
                          >
                            <span className="font-bold">Model Answer: </span>
                            {q.modelAnswer}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#e5e7eb] pt-3 font-mono text-[10px] text-[#6b7280]">
              <span>{draft.organization || 'DQR'} · Selection Round</span>
              <span>Best of Luck</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
