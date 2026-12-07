import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  Filter,
  ImagePlus,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  ConnectAssignment,
  ConnectAssignmentStatus,
  ConnectGlobalSettings,
  ConnectSubmission,
  DqrUser,
  SystemConfig,
} from '../../types';
import { uploadConnectImage } from '../../lib/connectSupabase';
import {
  computeAssignmentDqrRewards,
  formatCountdownHms,
  formatShortDate,
} from '../../utils/connectHelpers';
import { getLocalDayKey } from '../../utils/yearEndHelpers';
import {
  AssignmentStatusLabel,
  ConnectAvatar,
  ConnectImageLightbox,
} from './ConnectSharedUi';
import { useClubTheme } from '../../utils/clubTheme';
import { hasPermission } from '../../utils/rbac';

interface ConnectAssignmentsViewProps {
  currentUser: DqrUser;
  users: DqrUser[];
  assignments: ConnectAssignment[];
  submissions: ConnectSubmission[];
  settings: ConnectGlobalSettings;
  systemConfig: SystemConfig;
  onCreateAssignments: (
    items: Omit<
      ConnectAssignment,
      'id' | 'createdAt' | 'updatedAt' | 'issuedAt' | 'issuedBy' | 'xpAwarded' | 'streakDelta' | 'rewardTxId'
    >[]
  ) => Promise<void>;
  onUpdateAssignmentBeforeIssue: (
    assignmentId: string,
    patch: Partial<
      Pick<
        ConnectAssignment,
        'title' | 'instructions' | 'questionCount' | 'assignedDate' | 'imagePath' | 'imageUrl'
      >
    >
  ) => Promise<void>;
  onDeleteAssignment: (assignmentId: string) => Promise<void>;
  onMarkQuestionsAsGiven: (assignmentId: string) => Promise<string | null>;
  onMemberUpdateStatus: (
    assignmentId: string,
    status: ConnectAssignmentStatus
  ) => Promise<void>;
  onMemberSubmitAnswer: (
    assignmentId: string,
    answerText: string,
    imagePath: string | null,
    imageUrl: string | null
  ) => Promise<void>;
  onAdminReviewSubmission: (
    submissionId: string,
    assignmentId: string,
    feedback: string
  ) => Promise<void>;
  onAdminCompleteAssignment: (assignmentId: string) => Promise<void>;
}

export function ConnectAssignmentsView({
  currentUser,
  users,
  assignments,
  submissions,
  settings,
  systemConfig,
  onCreateAssignments,
  onUpdateAssignmentBeforeIssue,
  onDeleteAssignment,
  onMarkQuestionsAsGiven,
  onMemberUpdateStatus,
  onMemberSubmitAnswer,
  onAdminReviewSubmission,
  onAdminCompleteAssignment,
}: ConnectAssignmentsViewProps) {
  const { theme } = useClubTheme();
  const isAdmin = hasPermission(currentUser, 'connect.manage_assignments');
  const [now, setNow] = useState(() => Date.now());
  const [statusFilter, setStatusFilter] = useState<'all' | ConnectAssignmentStatus>('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [mobileFilterSheetOpen, setMobileFilterSheetOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(
    null
  );

  // Admin Create Builder
  const [builderOpen, setBuilderOpen] = useState(isAdmin);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [perMemberCounts, setPerMemberCounts] = useState<Record<string, number>>({});
  const [assignedDate, setAssignedDate] = useState(() => getLocalDayKey());
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [draftImagePath, setDraftImagePath] = useState<string | null>(null);
  const [draftImageUrl, setDraftImageUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [builderError, setBuilderError] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Admin Edit before issuance
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCount, setEditCount] = useState(15);
  const [editDate, setEditDate] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [editImagePath, setEditImagePath] = useState<string | null>(null);
  const [editImageUrl, setEditImageUrl] = useState<string | null>(null);
  const [editUploadPct, setEditUploadPct] = useState(0);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Confirmation modal for MARK QUESTIONS AS GIVEN & Delete
  const [confirmGiveAssignment, setConfirmGiveAssignment] =
    useState<ConnectAssignment | null>(null);
  const [confirmDeleteAssignment, setConfirmDeleteAssignment] =
    useState<ConnectAssignment | null>(null);
  const [deletingAssignment, setDeletingAssignment] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [markingGiven, setMarkingGiven] = useState(false);
  const [markGivenError, setMarkGivenError] = useState('');
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [completeError, setCompleteError] = useState<{ id: string; message: string } | null>(null);

  // Member Answer Submission state
  const [activeSubmitAssignmentId, setActiveSubmitAssignmentId] = useState<string | null>(
    null
  );
  const [answerText, setAnswerText] = useState('');
  const [answerImgPath, setAnswerImgPath] = useState<string | null>(null);
  const [answerImgUrl, setAnswerImgUrl] = useState<string | null>(null);
  const [answerUploadPct, setAnswerUploadPct] = useState(0);
  const [answerError, setAnswerError] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  // Admin Review state
  const [reviewTextBySubId, setReviewTextBySubId] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!mobileFilterSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFilterSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileFilterSheetOpen]);

  useEffect(() => {
    if (!confirmGiveAssignment) {
      setMarkGivenError('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !markingGiven) {
        setConfirmGiveAssignment(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmGiveAssignment, markingGiven]);

  useEffect(() => {
    if (!confirmDeleteAssignment) {
      setDeleteError('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingAssignment) {
        setConfirmDeleteAssignment(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeleteAssignment, deletingAssignment]);

  const assignableMembers = useMemo(
    () => users.filter((u) => u.role !== 'admin'),
    [users]
  );

  const visibleAssignments = useMemo(() => {
    return assignments
      .filter((a) => (isAdmin ? true : a.userId === currentUser.id))
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) =>
        isAdmin && memberFilter !== 'all' ? a.userId === memberFilter : true
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [assignments, isAdmin, currentUser.id, statusFilter, memberFilter]);

  const toggleMemberSelection = (uid: string) => {
    setSelectedMemberIds((prev) => {
      if (prev.includes(uid)) {
        return prev.filter((id) => id !== uid);
      }
      setPerMemberCounts((counts) => ({
        ...counts,
        [uid]: counts[uid] ?? settings.defaultQuestionCount,
      }));
      return [...prev, uid];
    });
  };

  const selectAllMembers = () => {
    const allIds = assignableMembers.map((m) => m.id);
    setSelectedMemberIds(allIds);
    setPerMemberCounts((prev) => {
      const next = { ...prev };
      for (const uid of allIds) {
        if (!next[uid]) next[uid] = settings.defaultQuestionCount;
      }
      return next;
    });
  };

  const uploadBuilderImageFile = async (file: File) => {
    setBuilderError('');
    setUploading(true);
    setUploadProgress(5);
    try {
      const res = await uploadConnectImage(
        file,
        'assignments',
        settings.maxImageSizeMb,
        setUploadProgress
      );
      setDraftImagePath(res.imagePath);
      setDraftImageUrl(res.imageUrl);
    } catch (err) {
      setBuilderError(
        err instanceof Error ? err.message : 'Image upload failed.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleBuilderImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadBuilderImageFile(file);
  };

  const handlePublishAssignments = async (e: FormEvent) => {
    e.preventDefault();
    setBuilderError('');
    if (selectedMemberIds.length === 0) {
      setBuilderError('Select at least one member to assign.');
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setBuilderError('Enter an assignment title.');
      return;
    }

    const windowMs =
      (settings.dailyWindowHours || 25) * 60 * 60 * 1000;
    const dueAt = Date.now() + windowMs;

    const batch = selectedMemberIds.map((uid) => ({
      userId: uid,
      title: cleanTitle,
      instructions: instructions.trim(),
      questionCount: Math.max(
        1,
        Math.round(perMemberCounts[uid] || settings.defaultQuestionCount)
      ),
      assignedDate,
      dueAt,
      imagePath: draftImagePath,
      imageUrl: draftImageUrl,
      status: 'not_issued' as ConnectAssignmentStatus,
      createdBy: currentUser.id,
    }));

    setPublishing(true);
    try {
      await onCreateAssignments(batch);
      setTitle('');
      setInstructions('');
      setDraftImagePath(null);
      setDraftImageUrl(null);
      setUploadProgress(0);
      setSelectedMemberIds([]);
    } catch (err) {
      setBuilderError(
        err instanceof Error ? err.message : 'Failed to publish assignments.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const startEditing = (a: ConnectAssignment) => {
    setEditingId(a.id);
    setEditTitle(a.title);
    setEditCount(a.questionCount);
    setEditDate(a.assignedDate);
    setEditInstructions(a.instructions);
    setEditImagePath(a.imagePath);
    setEditImageUrl(a.imageUrl);
    setEditUploadPct(0);
    setEditError('');
  };

  const handleEditImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditUploadPct(8);
    try {
      const res = await uploadConnectImage(
        file,
        'assignments',
        settings.maxImageSizeMb,
        setEditUploadPct
      );
      setEditImagePath(res.imagePath);
      setEditImageUrl(res.imageUrl);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Image upload failed.'
      );
      setEditUploadPct(0);
    }
  };

  const uploadAnswerImageFile = async (file: File) => {
    setAnswerError('');
    setAnswerUploadPct(8);
    try {
      const res = await uploadConnectImage(
        file,
        'submissions',
        settings.maxImageSizeMb,
        setAnswerUploadPct
      );
      setAnswerImgPath(res.imagePath);
      setAnswerImgUrl(res.imageUrl);
    } catch (err) {
      setAnswerError(
        err instanceof Error ? err.message : 'Answer image upload failed.'
      );
      setAnswerUploadPct(0);
    }
  };

  const handleAnswerImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadAnswerImageFile(file);
  };

  const handleConfirmMarkGiven = async () => {
    if (!confirmGiveAssignment || markingGiven) return;
    setMarkGivenError('');
    setMarkingGiven(true);
    try {
      const err = await onMarkQuestionsAsGiven(confirmGiveAssignment.id);
      if (err) {
        setMarkGivenError(err);
        return;
      }
      setConfirmGiveAssignment(null);
    } catch (e) {
      setMarkGivenError(
        e instanceof Error ? e.message : 'Failed to issue questions.'
      );
    } finally {
      setMarkingGiven(false);
    }
  };

  const confirmRewardPreview = useMemo(() => {
    if (!confirmGiveAssignment) return null;
    const target = users.find((u) => u.id === confirmGiveAssignment.userId);
    if (!target) return null;
    return {
      target,
      rewards: computeAssignmentDqrRewards(target, systemConfig),
    };
  }, [confirmGiveAssignment, users, systemConfig]);

  const emeraldText = theme.isLight ? 'text-emerald-700' : 'text-emerald-400';
  const amberText = theme.isLight ? 'text-amber-700' : 'text-amber-300';
  const roseText = theme.isLight ? 'text-rose-700' : 'text-rose-300';
  const roseBox = theme.isLight
    ? 'border-rose-600/35 bg-rose-50 text-rose-800'
    : 'border-rose-500/40 bg-rose-500/10 text-rose-300';
  const emeraldBox = theme.isLight
    ? 'border-emerald-600/35 bg-emerald-50 text-emerald-900'
    : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200';
  const activeMemberObj = assignableMembers.find((m) => m.id === memberFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${theme.panelClass}`}>
        <div>
          <p className={`font-mono text-[11px] font-semibold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
            Personalized Daily Practice
          </p>
          <h2 className={`mt-1 text-xl font-bold sm:text-2xl ${theme.headingClass}`}>
            Daily Question Assignments
          </h2>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            {isAdmin
              ? 'Assign independent question counts, issue sheets via MARK QUESTIONS AS GIVEN, and unlock XP, Streak & Report Card questions once completed.'
              : `Each assignment has a ${settings.dailyWindowHours}-hour active window. Complete & submit your questions to unlock XP, Streak, and Report Card updates.`}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setBuilderOpen((v) => !v)}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
          >
            <Plus className="h-4 w-4" />
            <span>{builderOpen ? 'Hide Assignment Builder' : 'New Assignment'}</span>
          </button>
        )}
      </div>

      {/* ADMIN ASSIGNMENT BUILDER */}
      {isAdmin && builderOpen && (
        <form
          onSubmit={handlePublishAssignments}
          className={`space-y-5 rounded-2xl border p-5 ${theme.panelClass}`}
        >
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${theme.sectionDividerClass}`}>
            <div>
              <h3 className={`text-base font-bold ${theme.headingClass}`}>
                Create Personalized Assignments
              </h3>
              <p className={`text-xs ${theme.mutedTextClass}`}>
                Select one, multiple, or all members and customize each member&apos;s question count individually.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllMembers}
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}
              >
                Select All ({assignableMembers.length})
              </button>
              {selectedMemberIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedMemberIds([])}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Member Selection & Per-Member Independent Question Counts */}
          <div>
            <p className={`mb-2 text-xs font-semibold ${theme.bodyTextClass}`}>
              1. Select Members &amp; Individual Question Counts
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {assignableMembers.map((m) => {
                const selected = selectedMemberIds.includes(m.id);
                const count =
                  perMemberCounts[m.id] ?? settings.defaultQuestionCount;
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                      selected
                        ? `ring-1 ${theme.badgeClass}`
                        : theme.panelAltClass
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMemberSelection(m.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? theme.primaryCtaClass
                            : theme.panelClass
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <ConnectAvatar user={m} size="xs" />
                      <div className="min-w-0">
                        <p className={`truncate text-xs font-semibold ${theme.headingClass}`}>
                          {m.fullName}
                        </p>
                        <p className={`font-mono text-[10px] tabular-nums ${theme.mutedTextClass}`}>
                          @{m.username} · {m.streak}d
                        </p>
                      </div>
                    </button>

                    {selected && (
                      <label className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 ${theme.inputClass}`}>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={count}
                          onChange={(e) =>
                            setPerMemberCounts((prev) => ({
                              ...prev,
                              [m.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          aria-label={`${m.fullName} question count`}
                          className={`w-12 bg-transparent text-right font-mono text-xs font-bold tabular-nums focus:outline-none ${theme.accentTextClass}`}
                        />
                        <span className={`text-[10px] ${theme.mutedTextClass}`}>Qs</span>
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assignment Details & Image Upload */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
                2. Assignment Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Daily Current Affairs & Science Drill #14"
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3.5 py-2.5 text-sm sm:min-h-0 ${theme.inputClass}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
                Assignment Date (25h active cycle)
              </label>
              <input
                type="date"
                value={assignedDate}
                onChange={(e) => setAssignedDate(e.target.value)}
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm sm:min-h-0 ${theme.inputClass}`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={`block text-xs font-semibold ${theme.bodyTextClass}`}>
                Optional Instructions
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Add solving instructions, topic focus, or deadline guidance..."
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm ${theme.inputClass}`}
              />
            </div>
          </div>

          {/* Question Sheet Image Upload */}
          <div
            tabIndex={0}
            onDragOver={(e) => {
              if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer?.files?.[0];
              if (f && f.type.startsWith('image/')) {
                void uploadBuilderImageFile(f);
              }
            }}
            onPaste={(e) => {
              const items = e.clipboardData?.items;
              if (!items) return;
              for (let i = 0; i < items.length; i++) {
                if (
                  items[i].kind === 'file' &&
                  items[i].type.startsWith('image/')
                ) {
                  const f = items[i].getAsFile();
                  if (f) {
                    e.preventDefault();
                    void uploadBuilderImageFile(f);
                    break;
                  }
                }
              }
            }}
            className={`rounded-xl border p-4 outline-none ${theme.panelAltClass}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs font-semibold ${theme.headingClass}`}>
                  3. Question Sheet Image (Click, Drop, or Paste)
                </p>
                <p className={`text-[11px] ${theme.mutedTextClass}`}>
                  JPG, JPEG, PNG, and WebP only · Compressed automatically to private storage ({settings.maxImageSizeMb} MB max).
                </p>
              </div>
              <label className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}>
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                <span>{draftImageUrl ? 'Replace Image' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleBuilderImageChange}
                  className="hidden"
                />
              </label>
            </div>

            {(uploading || uploadProgress > 0) && (
              <div className="mt-3 space-y-1">
                <div className={`flex justify-between font-mono text-[10px] ${theme.mutedTextClass}`}>
                  <span>{uploading ? 'Compressing & Uploading...' : 'Ready'}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className={`h-1.5 w-full overflow-hidden rounded-full ${theme.isLight ? 'bg-black/10' : 'bg-white/10'}`}>
                  <div
                    style={{ width: `${uploadProgress}%` }}
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all"
                  />
                </div>
              </div>
            )}

            {draftImageUrl && (
              <div className="mt-3 flex items-start gap-3">
                <img
                  src={draftImageUrl}
                  alt="Assignment preview"
                  referrerPolicy="no-referrer"
                  onClick={() =>
                    setLightbox({
                      src: draftImageUrl,
                      title: title || 'Draft Assignment Image',
                    })
                  }
                  className="h-28 w-40 cursor-zoom-in rounded-lg border border-white/15 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDraftImagePath(null);
                    setDraftImageUrl(null);
                    setUploadProgress(0);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${theme.secondaryCtaClass}`}
                >
                  Remove Image
                </button>
              </div>
            )}
          </div>

          {builderError && (
            <p className={`rounded-xl border px-3.5 py-2 text-xs ${roseBox}`}>
              {builderError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={`text-xs ${theme.mutedTextClass}`}>
              Publishing creates assignments in <span className={`font-semibold ${amberText}`}>Not yet issued</span> state so you can review before clicking <span className={`font-semibold ${theme.headingClass}`}>MARK QUESTIONS AS GIVEN</span>.
            </p>
            <button
              type="submit"
              disabled={publishing || uploading}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ClipboardCheck className="h-4 w-4" />
              )}
              <span>
                Publish Assignment{selectedMemberIds.length > 1 ? `s (${selectedMemberIds.length})` : ''}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* FILTER BAR — DESIGN 4: Single-line horizontal scrollable strip + mobile filter sheet */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'not_issued', label: 'Not yet issued' },
              { id: 'issued', label: 'Issued' },
              { id: 'in_progress', label: 'In progress' },
              { id: 'submitted', label: 'Submitted' },
              { id: 'reviewed', label: 'Reviewed' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:min-h-0 sm:rounded-lg sm:px-3 sm:py-1.5 ${
                statusFilter === f.id
                  ? theme.primaryCtaClass
                  : `border ${theme.secondaryCtaClass}`
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isAdmin && (
          <>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className={`hidden rounded-xl border px-3 py-1.5 text-xs sm:block ${theme.inputClass}`}
            >
              <option value="all">All Members</option>
              {assignableMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} (@{m.username})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setMobileFilterSheetOpen(true)}
              className={`min-h-[44px] inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold sm:hidden cursor-pointer ${
                memberFilter !== 'all' ? theme.badgeClass : theme.secondaryCtaClass
              }`}
              aria-label="Filter by member"
            >
              <Filter className="h-3.5 w-3.5" />
              <span className="max-w-[88px] truncate">
                {activeMemberObj ? activeMemberObj.fullName : 'Member'}
              </span>
            </button>
          </>
        )}
      </div>

      {/* MOBILE MEMBER FILTER BOTTOM SHEET */}
      {isAdmin && mobileFilterSheetOpen && (
        <div
          onClick={() => setMobileFilterSheetOpen(false)}
          className="fixed inset-0 z-[95] flex items-end bg-black/70 backdrop-blur-sm sm:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[75vh] overflow-y-auto rounded-t-3xl border-t p-5 pb-8 shadow-2xl ${theme.panelClass}`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className={`text-base font-bold ${theme.headingClass}`}>
                Filter by Member
              </h3>
              <button
                type="button"
                onClick={() => setMobileFilterSheetOpen(false)}
                aria-label="Close member filter"
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl ${theme.mutedTextClass}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMemberFilter('all');
                  setMobileFilterSheetOpen(false);
                }}
                className={`min-h-[44px] flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-semibold ${
                  memberFilter === 'all' ? theme.primaryCtaClass : theme.panelAltClass
                }`}
              >
                <span>All Members</span>
                {memberFilter === 'all' && <Check className="h-4 w-4" />}
              </button>
              {assignableMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMemberFilter(m.id);
                    setMobileFilterSheetOpen(false);
                  }}
                  className={`min-h-[44px] flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-semibold ${
                    memberFilter === m.id ? theme.primaryCtaClass : theme.panelAltClass
                  }`}
                >
                  <span className="truncate">
                    {m.fullName} (@{m.username})
                  </span>
                  {memberFilter === m.id && <Check className="h-4 w-4 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNMENT CARDS */}
      {visibleAssignments.length === 0 ? (
        <div className={`rounded-2xl border border-dashed p-10 text-center ${theme.panelAltClass}`}>
          <ClipboardCheck className={`mx-auto h-9 w-9 ${theme.mutedTextClass}`} />
          <p className={`mt-2 text-sm font-semibold ${theme.headingClass}`}>
            No assignments match this filter
          </p>
          <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
            {isAdmin
              ? 'Use the Assignment Builder above to assign independent question sets.'
              : 'Your daily question assignments from Admin will appear right here.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleAssignments.map((a) => {
            const member = users.find((u) => u.id === a.userId);
            const statusInfo = AssignmentStatusLabel(a.status, theme.isLight);
            const sub = submissions.find((s) => s.assignmentId === a.id);
            const timeRemainingMs = Math.max(0, a.dueAt - now);
            const isEditingThis = editingId === a.id;

            return (
              <div
                key={a.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${theme.panelClass}`}
              >
                {isEditingThis ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className={`text-sm font-bold ${theme.headingClass}`}>
                        Edit Assignment Before Issuance
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={`text-xs cursor-pointer ${theme.mutedTextClass}`}
                      >
                        Cancel
                      </button>
                    </div>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-sm ${theme.inputClass}`}
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className={`block text-xs ${theme.mutedTextClass}`}>
                        Questions
                        <input
                          type="number"
                          min={1}
                          value={editCount}
                          onChange={(e) =>
                            setEditCount(Math.max(1, Number(e.target.value) || 1))
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-1.5 font-mono text-sm ${theme.inputClass}`}
                        />
                      </label>
                      <label className={`block text-xs ${theme.mutedTextClass}`}>
                        Date
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className={`mt-1 w-full rounded-xl border px-3 py-1.5 font-mono text-sm ${theme.inputClass}`}
                        />
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      value={editInstructions}
                      onChange={(e) => setEditInstructions(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <label className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}>
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>
                          {editUploadPct > 0 && editUploadPct < 100
                            ? `${editUploadPct}%`
                            : 'Change Image'}
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          onChange={handleEditImageChange}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={async () => {
                          setSavingEdit(true);
                          setEditError('');
                          try {
                            await onUpdateAssignmentBeforeIssue(a.id, {
                              title: editTitle.trim() || a.title,
                              questionCount: editCount,
                              assignedDate: editDate || a.assignedDate,
                              instructions: editInstructions.trim(),
                              imagePath: editImagePath,
                              imageUrl: editImageUrl,
                            });
                            setEditingId(null);
                          } catch (err) {
                            setEditError(
                              err instanceof Error
                                ? err.message
                                : 'Failed to save corrections.'
                            );
                          } finally {
                            setSavingEdit(false);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold disabled:opacity-50 cursor-pointer ${theme.primaryCtaClass}`}
                      >
                        {savingEdit && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        <span>Save Corrections</span>
                      </button>
                    </div>
                    {editError && (
                      <p className={`text-xs ${roseText}`}>{editError}</p>
                    )}
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <ConnectAvatar user={member} size="sm" />
                          <div className="min-w-0">
                            <p className={`truncate text-sm font-bold ${theme.headingClass}`}>
                              {a.title}
                            </p>
                            <p className={`font-mono text-[11px] tabular-nums ${theme.mutedTextClass}`}>
                              {member?.fullName || 'Member'} · {a.questionCount} Qs ·{' '}
                              {formatShortDate(a.assignedDate)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-full ${statusInfo.dotClass}`}
                            />
                            <span
                              className={`text-xs font-semibold whitespace-nowrap ${statusInfo.textClass}`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAssignment(a)}
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${theme.secondaryCtaClass}`}
                              title="Delete assignment"
                              aria-label={`Delete assignment ${a.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {a.instructions && (
                        <p className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${theme.panelAltClass} ${theme.bodyTextClass}`}>
                          {a.instructions}
                        </p>
                      )}

                      {a.imageUrl && (
                        <div className={`group relative mt-3 overflow-hidden rounded-xl border ${theme.panelAltClass}`}>
                          <img
                            src={a.imageUrl}
                            alt={a.title}
                            referrerPolicy="no-referrer"
                            onClick={() =>
                              setLightbox({
                                src: a.imageUrl!,
                                title: `${a.title} (${a.questionCount} Qs)`,
                              })
                            }
                            className="max-h-60 w-full cursor-zoom-in object-contain"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                src: a.imageUrl!,
                                title: `${a.title} (${a.questionCount} Qs)`,
                              })
                            }
                            className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/80 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:border-blue-400 cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5 text-blue-300" />
                            <span>Zoom Sheet</span>
                          </button>
                        </div>
                      )}

                      {/* Metadata Bar */}
                      <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 font-mono text-[11px] tabular-nums ${theme.sectionDividerClass} ${theme.mutedTextClass}`}>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className={`h-3.5 w-3.5 ${amberText}`} />
                          <span>
                            {a.status === 'submitted' || a.status === 'reviewed'
                              ? 'Window closed on submit'
                              : timeRemainingMs > 0
                                ? `${formatCountdownHms(timeRemainingMs)} left (25h window)`
                                : '25h window elapsed'}
                          </span>
                        </span>

                        {a.rewardTxId ? (
                          <span className={emeraldText}>
                            Completed · +{a.xpAwarded} XP · +{a.streakDelta}d Streak · +{a.questionCount} Qs
                          </span>
                        ) : (
                          a.issuedAt && (
                            <span className={amberText}>
                              Issued · Rewards unlock on completion
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    {/* ADMIN ACTION AREA */}
                    {isAdmin && (
                      <div className={`mt-4 space-y-3 border-t pt-4 ${theme.sectionDividerClass}`}>
                        {a.status === 'not_issued' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmGiveAssignment(a)}
                              className="min-h-[42px] inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-2.5 text-xs font-bold tracking-wide text-white hover:opacity-95 cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="h-4 w-4" />
                              <span>MARK QUESTIONS AS GIVEN</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditing(a)}
                              className={`min-h-[42px] inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
                              title="Edit before issuing"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAssignment(a)}
                              className={`min-h-[42px] inline-flex items-center gap-1 rounded-xl border px-3 py-2.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
                              title="Delete assignment"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}

                        {(a.status === 'issued' || a.status === 'in_progress') && (
                          <div className={`space-y-2 rounded-xl border p-3 ${theme.panelAltClass}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className={`text-xs ${theme.bodyTextClass}`}>
                                Awaiting completion — unlocks XP, Streak, Report Card &amp; 100% of 1 Daily Quest day.
                              </span>
                              <button
                                type="button"
                                disabled={completingId === a.id}
                                onClick={async () => {
                                  setCompletingId(a.id);
                                  setCompleteError(null);
                                  try {
                                    await onAdminCompleteAssignment(a.id);
                                  } catch (err) {
                                    setCompleteError({
                                      id: a.id,
                                      message:
                                        err instanceof Error
                                          ? err.message
                                          : 'Failed to mark assignment completed.',
                                    });
                                  } finally {
                                    setCompletingId(null);
                                  }
                                }}
                                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                {completingId === a.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                <span>Mark Completed &amp; Award</span>
                              </button>
                            </div>
                            {completeError?.id === a.id && (
                              <p className={`text-xs ${roseText}`}>
                                {completeError.message}
                              </p>
                            )}
                          </div>
                        )}

                        {sub && (
                          <div className={`space-y-2.5 rounded-xl border p-3.5 ${emeraldBox}`}>
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-semibold ${emeraldText}`}>
                                Member Submission
                              </span>
                              <span className={`font-mono text-[10px] ${theme.mutedTextClass}`}>
                                {formatShortDate(sub.createdAt)}
                              </span>
                            </div>
                            {sub.answerText && (
                              <p className={`text-xs leading-relaxed whitespace-pre-wrap ${theme.bodyTextClass}`}>
                                {sub.answerText}
                              </p>
                            )}
                            {sub.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightbox({
                                    src: sub.imageUrl!,
                                    title: `${member?.fullName || 'Member'} Answer Image`,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View Submitted Image</span>
                              </button>
                            )}

                            {a.status === 'submitted' ? (
                              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                                <input
                                  type="text"
                                  value={reviewTextBySubId[sub.id] || ''}
                                  onChange={(e) =>
                                    setReviewTextBySubId((prev) => ({
                                      ...prev,
                                      [sub.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional admin feedback..."
                                  className={`flex-1 rounded-lg border px-3 py-1.5 text-xs ${theme.inputClass}`}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onAdminReviewSubmission(
                                      sub.id,
                                      a.id,
                                      reviewTextBySubId[sub.id] || 'Reviewed by Admin.'
                                    )
                                  }
                                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${theme.primaryCtaClass}`}
                                >
                                  Mark Reviewed
                                </button>
                              </div>
                            ) : (
                              sub.adminFeedback && (
                                <p className={`border-t pt-2 text-xs ${theme.sectionDividerClass} ${theme.bodyTextClass}`}>
                                  <span className={`font-semibold ${theme.accentTextClass}`}>
                                    Feedback:{' '}
                                  </span>
                                  {sub.adminFeedback}
                                </p>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* MEMBER ACTION AREA */}
                    {!isAdmin && a.userId === currentUser.id && (
                      <div className={`mt-4 space-y-3 border-t pt-4 ${theme.sectionDividerClass}`}>
                        {a.status === 'not_issued' && (
                          <p className={`text-xs ${amberText}`}>
                            Scheduled by Admin — awaiting official issuance.
                          </p>
                        )}

                        {(a.status === 'issued' || a.status === 'in_progress') && (
                          <div className="space-y-3">
                            <div className="flex flex-wrap gap-2">
                              {a.status === 'issued' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onMemberUpdateStatus(a.id, 'in_progress')
                                  }
                                  className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${theme.badgeClass}`}
                                >
                                  Mark In Progress
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeSubmitAssignmentId === a.id) {
                                    setActiveSubmitAssignmentId(null);
                                  } else {
                                    setActiveSubmitAssignmentId(a.id);
                                    setAnswerText(sub?.answerText || '');
                                    setAnswerImgPath(sub?.imagePath || null);
                                    setAnswerImgUrl(sub?.imageUrl || null);
                                    setAnswerError('');
                                  }
                                }}
                                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${theme.primaryCtaClass}`}
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>
                                  {activeSubmitAssignmentId === a.id
                                    ? 'Close Answer Form'
                                    : 'Submit Answers'}
                                </span>
                              </button>
                            </div>

                            {activeSubmitAssignmentId === a.id && (
                              <div
                                onDragOver={(e) => {
                                  if (e.dataTransfer?.types?.includes('Files'))
                                    e.preventDefault();
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  const f = e.dataTransfer?.files?.[0];
                                  if (f && f.type.startsWith('image/')) {
                                    void uploadAnswerImageFile(f);
                                  }
                                }}
                                className={`space-y-3 rounded-xl border p-3.5 ${theme.panelAltClass}`}
                              >
                                <textarea
                                  rows={3}
                                  value={answerText}
                                  onChange={(e) => setAnswerText(e.target.value)}
                                  onPaste={(e) => {
                                    const items = e.clipboardData?.items;
                                    if (!items) return;
                                    for (let i = 0; i < items.length; i += 1) {
                                      if (
                                        items[i].kind === 'file' &&
                                        items[i].type.startsWith('image/')
                                      ) {
                                        const f = items[i].getAsFile();
                                        if (f) {
                                          e.preventDefault();
                                          void uploadAnswerImageFile(f);
                                          break;
                                        }
                                      }
                                    }
                                  }}
                                  placeholder="Type your answers, or paste / drop a solution photo..."
                                  className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <label className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}>
                                    <ImagePlus className="h-3.5 w-3.5" />
                                    <span>
                                      {answerUploadPct > 0 && answerUploadPct < 100
                                        ? `Uploading ${answerUploadPct}%`
                                        : 'Attach Solution Image (JPG/PNG/WebP)'}
                                    </span>
                                    <input
                                      type="file"
                                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                      onChange={handleAnswerImageChange}
                                      className="hidden"
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    disabled={submittingAnswer}
                                    onClick={async () => {
                                      if (!answerText.trim() && !answerImgUrl) {
                                        setAnswerError(
                                          'Provide written answers or attach an image.'
                                        );
                                        return;
                                      }
                                      setSubmittingAnswer(true);
                                      setAnswerError('');
                                      try {
                                        await onMemberSubmitAnswer(
                                          a.id,
                                          answerText.trim(),
                                          answerImgPath,
                                          answerImgUrl
                                        );
                                        setActiveSubmitAssignmentId(null);
                                        setAnswerText('');
                                        setAnswerImgPath(null);
                                        setAnswerImgUrl(null);
                                        setAnswerUploadPct(0);
                                      } catch (err) {
                                        setAnswerError(
                                          err instanceof Error
                                            ? err.message
                                            : 'Failed to submit assignment. Please try again.'
                                        );
                                      } finally {
                                        setSubmittingAnswer(false);
                                      }
                                    }}
                                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                                  >
                                    {submittingAnswer ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    )}
                                    <span>Submit Assignment</span>
                                  </button>
                                </div>
                                {answerImgUrl && (
                                  <div className="flex items-start gap-2.5">
                                    <img
                                      src={answerImgUrl}
                                      alt="Answer attachment"
                                      referrerPolicy="no-referrer"
                                      onClick={() =>
                                        setLightbox({
                                          src: answerImgUrl,
                                          title: `${a.title} · Solution Preview`,
                                        })
                                      }
                                      className="h-24 w-32 cursor-zoom-in rounded-lg border border-white/15 object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAnswerImgPath(null);
                                        setAnswerImgUrl(null);
                                        setAnswerUploadPct(0);
                                      }}
                                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer ${theme.secondaryCtaClass}`}
                                    >
                                      Remove Image
                                    </button>
                                  </div>
                                )}
                                {answerError && (
                                  <p className={`text-xs ${roseText}`}>{answerError}</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {(a.status === 'submitted' || a.status === 'reviewed') &&
                          sub && (
                            <div className={`space-y-1.5 rounded-xl border p-3 text-xs ${emeraldBox}`}>
                              <p className={`font-semibold ${emeraldText}`}>
                                Your answer was submitted
                                {a.status === 'reviewed' ? ' & reviewed' : ''}.
                              </p>
                              {sub.answerText && <p>{sub.answerText}</p>}
                              {sub.adminFeedback && (
                                <p className={`border-t pt-1.5 ${theme.sectionDividerClass} ${theme.accentTextClass}`}>
                                  Admin Feedback: {sub.adminFeedback}
                                </p>
                              )}
                            </div>
                          )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CONFIRMATION MODAL: MARK QUESTIONS AS GIVEN */}
      {confirmGiveAssignment && confirmRewardPreview && (
        <div
          onClick={() => !markingGiven && setConfirmGiveAssignment(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${theme.panelClass}`}
          >
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2.5 ${emeraldBox}`}>
                <ShieldAlert className={`h-5 w-5 ${emeraldText}`} />
              </div>
              <div>
                <h3 className={`text-base font-bold ${theme.headingClass}`}>
                  Confirm: MARK QUESTIONS AS GIVEN
                </h3>
                <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
                  Issues <span className={`font-semibold ${theme.headingClass}`}>{confirmGiveAssignment.title}</span> to{' '}
                  <span className={`font-semibold ${theme.accentTextClass}`}>
                    {confirmRewardPreview.target.fullName}
                  </span>{' '}
                  and starts the {settings.dailyWindowHours}-hour timer. Rewards below unlock ONLY after the daily questions are completed.
                </p>
              </div>
            </div>

            <div className={`mt-4 space-y-2 rounded-xl border p-3.5 font-mono text-xs tabular-nums ${theme.panelAltClass}`}>
              <div className="flex justify-between">
                <span className={theme.mutedTextClass}>Questions Studied (On Complete)</span>
                <span className={`font-bold ${theme.headingClass}`}>
                  +{confirmGiveAssignment.questionCount} Qs
                </span>
              </div>
              <div className="flex justify-between">
                <span className={theme.mutedTextClass}>DQR XP Award (On Complete)</span>
                <span className={`font-bold ${theme.accentTextClass}`}>
                  +{confirmRewardPreview.rewards.xpDelta} XP
                  {confirmRewardPreview.rewards.xpFrozen ? ' (Frozen)' : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={theme.mutedTextClass}>DQR Streak Update (On Complete)</span>
                <span className={`font-bold ${emeraldText}`}>
                  +{confirmRewardPreview.rewards.streakDelta}d
                  {confirmRewardPreview.rewards.streakFrozen ? ' (Frozen)' : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className={theme.mutedTextClass}>Active Window</span>
                <span className={amberText}>
                  {settings.dailyWindowHours} Hours
                </span>
              </div>
            </div>

            {markGivenError && (
              <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${roseBox}`}>
                {markGivenError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={markingGiven}
                onClick={() => setConfirmGiveAssignment(null)}
                className={`min-h-[40px] rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={markingGiven}
                onClick={handleConfirmMarkGiven}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
              >
                {markingGiven ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>Confirm &amp; Issue Questions</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: DELETE ASSIGNMENT */}
      {confirmDeleteAssignment && (
        <div
          onClick={() =>
            !deletingAssignment && setConfirmDeleteAssignment(null)
          }
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${theme.panelClass}`}
          >
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2.5 ${roseBox}`}>
                <Trash2 className={`h-5 w-5 ${roseText}`} />
              </div>
              <div>
                <h3 className={`text-base font-bold ${theme.headingClass}`}>
                  Delete Assignment?
                </h3>
                <p className={`mt-1 text-xs leading-relaxed ${theme.bodyTextClass}`}>
                  Permanently remove{' '}
                  <span className={`font-semibold ${theme.headingClass}`}>
                    {confirmDeleteAssignment.title}
                  </span>{' '}
                  (status:{' '}
                  <span className={`font-mono ${amberText}`}>
                    {AssignmentStatusLabel(confirmDeleteAssignment.status, theme.isLight).label}
                  </span>
                  )? Attached submission entries and sheet images for this
                  assignment will also be removed.
                </p>
                {confirmDeleteAssignment.rewardTxId && (
                  <p className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${theme.panelAltClass} ${amberText}`}>
                    Already-awarded XP and streak counts on the member profile
                    remain untouched.
                  </p>
                )}
              </div>
            </div>

            {deleteError && (
              <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${roseBox}`}>
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingAssignment}
                onClick={() => setConfirmDeleteAssignment(null)}
                className={`min-h-[40px] rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAssignment}
                onClick={async () => {
                  const target = confirmDeleteAssignment;
                  if (!target) return;
                  setDeletingAssignment(true);
                  setDeleteError('');
                  try {
                    await onDeleteAssignment(target.id);
                    setConfirmDeleteAssignment(null);
                  } catch (err) {
                    setDeleteError(
                      err instanceof Error
                        ? err.message
                        : 'Failed to delete assignment.'
                    );
                  } finally {
                    setDeletingAssignment(false);
                  }
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
              >
                {deletingAssignment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                <span>Delete Assignment</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConnectImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
