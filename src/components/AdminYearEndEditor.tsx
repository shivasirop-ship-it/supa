import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, RotateCcw, Save, Sparkles, UserCheck } from 'lucide-react';
import {
  DqrUser,
  QuizRecord,
  RankDef,
  SystemConfig,
  Territory,
  YearEndConfig,
} from '../types';
import {
  buildYearEndLetterData,
  DEFAULT_YEAR_END_CONFIG,
  parseReportQuestionsStudied,
  resolveYearEndConfig,
  YearlyUserRecord,
} from '../utils/yearEndHelpers';
import { YearEndLetterCard, YearEndLetterModal } from './YearEndLetterModal';

interface AdminYearEndEditorProps {
  users: DqrUser[];
  quizzes: QuizRecord[];
  territories: Territory[];
  ranks: RankDef[];
  bsYears: string[];
  yearlyRecords: Record<string, YearlyUserRecord>;
  systemConfig: SystemConfig;
  onSaveSystemConfig: (next: SystemConfig) => void;
  onToast: (msg: string) => void;
}

const TEMPLATE_TOKENS = [
  '{name}',
  '{firstName}',
  '{year}',
  '{quizzes}',
  '{questions}',
  '{rankSummary}',
  '{territories}',
  '{resilience}',
  '{streak}',
  '{startRank}',
  '{endRank}',
] as const;

export function AdminYearEndEditor({
  users,
  quizzes,
  territories,
  ranks,
  bsYears,
  yearlyRecords,
  systemConfig,
  onSaveSystemConfig,
  onToast,
}: AdminYearEndEditorProps) {
  const [draft, setDraft] = useState<YearEndConfig>(() =>
    resolveYearEndConfig(systemConfig.yearEndConfig)
  );
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!dirtyRef.current) {
      setDraft(resolveYearEndConfig(systemConfig.yearEndConfig));
    }
  }, [systemConfig.yearEndConfig]);

  const [previewUserId, setPreviewUserId] = useState<string>(
    () => users[0]?.id || ''
  );
  const [modalPreviewOpen, setModalPreviewOpen] = useState(false);

  const previewUser = useMemo(
    () => users.find((u) => u.id === previewUserId) || users[0] || null,
    [users, previewUserId]
  );

  const previewData = useMemo(() => {
    if (!previewUser) return null;
    return buildYearEndLetterData(
      previewUser,
      quizzes,
      territories,
      ranks,
      bsYears,
      yearlyRecords,
      draft
    );
  }, [previewUser, quizzes, territories, ranks, bsYears, yearlyRecords, draft]);

  const activeNote = previewUser ? draft.perUserNotes?.[previewUser.id] || '' : '';
  const autoQuestions = previewUser
    ? parseReportQuestionsStudied(previewUser.reportCard?.totalQuestionsStudied)
    : 0;
  const overrideQuestionsVal =
    previewUser &&
    typeof draft.perUserQuestions?.[previewUser.id] === 'number'
      ? String(draft.perUserQuestions[previewUser.id])
      : '';
  const customNotesCount = Object.values(draft.perUserNotes || {}).filter(
    (v) => v.trim().length > 0
  ).length;

  const updateField = <K extends keyof YearEndConfig>(
    key: K,
    value: YearEndConfig[K]
  ) => {
    dirtyRef.current = true;
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateUserNote = (userId: string, note: string) => {
    dirtyRef.current = true;
    setDraft((prev) => {
      const nextNotes = { ...(prev.perUserNotes || {}) };
      if (note.trim()) {
        nextNotes[userId] = note;
      } else {
        delete nextNotes[userId];
      }
      return { ...prev, perUserNotes: nextNotes };
    });
  };

  const updateUserQuestions = (userId: string, raw: string) => {
    dirtyRef.current = true;
    const trimmed = raw.trim();
    setDraft((prev) => {
      const nextQ = { ...(prev.perUserQuestions || {}) };
      if (!trimmed) {
        delete nextQ[userId];
      } else {
        const parsed = Math.max(0, Math.floor(Number(trimmed) || 0));
        nextQ[userId] = parsed;
      }
      return { ...prev, perUserQuestions: nextQ };
    });
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = resolveYearEndConfig(draft);
    dirtyRef.current = false;
    setDraft(cleaned);
    onSaveSystemConfig({
      ...systemConfig,
      yearEndConfig: cleaned,
    });
    onToast('Year-End Letter template and notes saved.');
  };

  const handleResetTemplates = () => {
    dirtyRef.current = true;
    setDraft((prev) => ({
      ...DEFAULT_YEAR_END_CONFIG,
      perUserNotes: prev.perUserNotes || {},
      perUserQuestions: prev.perUserQuestions || {},
    }));
    onToast('Restored default Year-End wording (click Save to apply).');
  };

  const insertToken = (token: string) => {
    dirtyRef.current = true;
    setDraft((prev) => ({
      ...prev,
      openingTemplate: prev.openingTemplate
        ? `${prev.openingTemplate.trimEnd()} ${token}`
        : token,
    }));
  };

  return (
    <div className="mt-7 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#d4af37] uppercase">
            December 31 Celebration · Admin Studio
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#f8e6a0]">
            Year-End Letter Editor &amp; Live Preview
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Customize the year-end message shown to members on December 31, add
            optional personal notes per member, and preview the exact modal
            before it goes live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!previewData}
            onClick={() => setModalPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#16130b] px-4 py-2 text-xs font-bold text-[#f8e6a0] hover:border-[#f0cb65] disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Open Full Modal Preview</span>
          </button>
          <button
            type="button"
            onClick={handleResetTemplates}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#100f0c] px-3.5 py-2 text-xs font-semibold text-neutral-300 hover:text-white whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Wording</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Template & Per-User Note Editor */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-[#d4af37]/25 bg-[#100f0c] p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#d4af37]" />
              <span className="font-mono text-xs font-bold text-[#f8e6a0] uppercase">
                Preview &amp; Personalize For Member
              </span>
            </div>
            <span className="font-mono text-[11px] text-neutral-400 tabular-nums">
              {customNotesCount} personal note{customNotesCount === 1 ? '' : 's'}
            </span>
          </div>

          <select
            value={previewUser?.id || ''}
            onChange={(e) => setPreviewUserId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2.5 text-xs font-semibold text-white"
          >
            {users.map((u) => {
              const hasNote = Boolean(draft.perUserNotes?.[u.id]?.trim());
              return (
                <option key={u.id} value={u.id}>
                  {u.fullName} (@{u.username})
                  {hasNote ? ' · ★ Has Personal Note' : ''}
                </option>
              );
            })}
          </select>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-neutral-400">
                Top Badge Label
              </label>
              <input
                value={draft.badgeLabel}
                onChange={(e) => updateField('badgeLabel', e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-400">
                Headline
              </label>
              <input
                value={draft.headlineTemplate}
                onChange={(e) => updateField('headlineTemplate', e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] text-neutral-400">
                Main Year-End Message Body
              </label>
              <span className="font-mono text-[10px] text-[#d4af37]">
                Click a tag below to insert
              </span>
            </div>
            <textarea
              rows={4}
              value={draft.openingTemplate}
              onChange={(e) => updateField('openingTemplate', e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3.5 py-2.5 text-sm leading-relaxed text-white"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TEMPLATE_TOKENS.map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => insertToken(tok)}
                  className="rounded-lg border border-[#d4af37]/30 bg-[#16130b] px-2 py-1 font-mono text-[10px] text-[#f5dc82] hover:border-[#d4af37] cursor-pointer"
                >
                  + {tok}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-neutral-400">
              Closing Appreciation Line
            </label>
            <input
              value={draft.closingTemplate}
              onChange={(e) => updateField('closingTemplate', e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
            />
          </div>

          {previewUser && (
            <div className="space-y-3 rounded-xl border border-[#d4af37]/30 bg-[#16130b]/60 p-3.5">
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="font-mono text-[10px] font-bold text-[#d4af37] uppercase">
                    Total Questions Studied for {previewUser.fullName}
                  </label>
                  {overrideQuestionsVal !== '' && (
                    <button
                      type="button"
                      onClick={() => updateUserQuestions(previewUser.id, '')}
                      className="font-mono text-[10px] text-neutral-300 underline hover:text-white cursor-pointer"
                    >
                      Reset to Report Card ({autoQuestions.toLocaleString()})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  value={overrideQuestionsVal}
                  onChange={(e) =>
                    updateUserQuestions(previewUser.id, e.target.value)
                  }
                  placeholder={`Auto from Report Card: ${autoQuestions}`}
                  className="w-full rounded-xl border border-white/15 bg-[#0d0c09] px-3 py-2 font-mono text-xs text-white placeholder:text-neutral-500 tabular-nums"
                />
                <p className="mt-1 text-[11px] text-neutral-400">
                  Shown in the Year-End Letter &amp; {'{questions}'} tag. Leave empty to use Report Card value ({autoQuestions.toLocaleString()}).
                </p>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-bold text-[#d4af37] uppercase">
                  Optional Personal Note for {previewUser.fullName} Only
                </label>
                <textarea
                  rows={2}
                  value={activeNote}
                  onChange={(e) => updateUserNote(previewUser.id, e.target.value)}
                  placeholder={`Write a personal P.S. message just for ${previewUser.fullName}... (leave empty for none)`}
                  className="w-full rounded-xl border border-white/15 bg-[#0d0c09] px-3 py-2 text-xs text-white placeholder:text-neutral-600"
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-neutral-400">
                Footer Motto
              </label>
              <input
                value={draft.footerMotto}
                onChange={(e) => updateField('footerMotto', e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-neutral-400">
                Close Button Text
              </label>
              <input
                value={draft.buttonLabel}
                onChange={(e) => updateField('buttonLabel', e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#16140f] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#08080a] hover:bg-[#f0cb65] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Save Year-End Letter</span>
          </button>
        </form>

        {/* Right: Live Embedded Preview */}
        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[#d4af37] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Live Member Preview
            </span>
            {previewData && (
              <span className="font-mono text-[11px] text-neutral-400">
                Showing stats for {previewData.fullName}
              </span>
            )}
          </div>

          {previewData ? (
            <YearEndLetterCard
              data={previewData}
              config={draft}
              personalNote={activeNote}
              previewBadge="LIVE PREVIEW"
              onClose={() => setModalPreviewOpen(true)}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-xs text-neutral-400">
              Create at least one member account to preview the Year-End Letter.
            </div>
          )}
        </div>
      </div>

      {/* Actual Modal Preview Overlay */}
      <YearEndLetterModal
        open={modalPreviewOpen}
        data={previewData}
        config={draft}
        userId={previewUser?.id}
        previewBadge="ADMIN MODAL PREVIEW"
        onClose={() => setModalPreviewOpen(false)}
      />
    </div>
  );
}
