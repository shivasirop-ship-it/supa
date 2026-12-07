import {
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Ban,
  BellOff,
  CheckCheck,
  ChevronDown,
  Clock,
  Flag,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquarePlus,
  Reply,
  Search,
  Send,
  Smile,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ConnectConversation,
  ConnectMessage,
  ConnectStateBundle,
  DqrUser,
} from '../../types';
import { uploadConnectImage } from '../../lib/connectSupabase';
import {
  CONNECT_GLOBAL_CONVERSATION_ID,
  formatExpiryRemaining,
  formatShortTime,
  getUnreadCountForConversation,
  isBlockedBetween,
} from '../../utils/connectHelpers';
import { ConnectAvatar, ConnectImageLightbox } from './ConnectSharedUi';
import {
  getRoleBadgeMeta,
  hasPermission,
  normalizeUserRole,
} from '../../utils/rbac';

interface ConnectChatsViewProps {
  currentUser: DqrUser;
  users: DqrUser[];
  state: ConnectStateBundle;
  initialConversationId?: string | null;
  onStartDirectChat: (targetUserId: string) => Promise<string | null>;
  onSendMessage: (payload: {
    conversationId: string;
    body: string;
    replyToId: string | null;
    imagePath: string | null;
    imageUrl: string | null;
    imageWidth?: number | null;
    imageHeight?: number | null;
    imageSizeBytes?: number | null;
  }) => Promise<string | null>;
  onMarkConversationRead: (conversationId: string) => Promise<void>;
  onToggleMuteConversation: (conversationId: string) => Promise<void>;
  onToggleBlockUser: (targetUserId: string) => Promise<void>;
  onReportMessage: (msg: ConnectMessage, reason: string) => Promise<void>;
  onAdminDeleteMessage: (msg: ConnectMessage) => Promise<void>;
  onAdminClearConversation: (conversationId: string) => Promise<void>;
  onAdminToggleGlobalMember: (
    userId: string,
    remove: boolean
  ) => Promise<void>;
}

const SENDER_NAME_COLORS = [
  'text-[#53bdeb]',
  'text-[#00a884]',
  'text-[#fbbf24]',
  'text-[#f472b6]',
  'text-[#a78bfa]',
  'text-[#34d399]',
  'text-[#fb923c]',
];

const QUICK_EMOJIS = [
  '👍',
  '❤️',
  '😂',
  '🔥',
  '🎉',
  '👏',
  '🧠',
  '🏆',
  '⚡',
  '💯',
  '👀',
  '🙏',
  '✨',
  '😎',
  '🤔',
  '✅',
  '📚',
  '🎯',
];

function getSenderColorClass(senderId: string): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i += 1) {
    hash = (hash * 31 + senderId.charCodeAt(i)) | 0;
  }
  return SENDER_NAME_COLORS[Math.abs(hash) % SENDER_NAME_COLORS.length];
}

function getCalendarDayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDateDividerLabel(ts: number): string {
  const target = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return target.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ConnectChatsView({
  currentUser,
  users,
  state,
  initialConversationId,
  onStartDirectChat,
  onSendMessage,
  onMarkConversationRead,
  onToggleMuteConversation,
  onToggleBlockUser,
  onReportMessage,
  onAdminDeleteMessage,
  onAdminClearConversation,
  onAdminToggleGlobalMember,
}: ConnectChatsViewProps) {
  const isAdmin = hasPermission(currentUser, 'connect.moderate_chats');
  const [now, setNow] = useState(() => Date.now());
  const [activeConvId, setActiveConvId] = useState<string>(
    initialConversationId || CONNECT_GLOBAL_CONVERSATION_ID
  );
  const [mobilePane, setMobilePane] = useState<'list' | 'thread'>(
    initialConversationId ? 'thread' : 'list'
  );
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [messageText, setMessageText] = useState('');
  const [replyTo, setReplyTo] = useState<ConnectMessage | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Staged image preview before sending
  const [stagedImage, setStagedImage] = useState<{
    imagePath: string | null;
    imageUrl: string;
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [autoSendImages, setAutoSendImages] = useState(true);
  const [isDraggingImg, setIsDraggingImg] = useState(false);

  // Report modal & Group member drawer & Lightbox & Safe Clear Chat
  const [reportingMsg, setReportingMsg] = useState<ConnectMessage | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [groupPanelOpen, setGroupPanelOpen] = useState(false);
  const [confirmClearConvId, setConfirmClearConvId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(
    null
  );

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const emojiContainerRef = useRef<HTMLDivElement | null>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const initialReadAtRef = useRef<Record<string, number>>({});
  const jumpHighlightTimerRef = useRef<number | null>(null);
  const jumpDelayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (jumpHighlightTimerRef.current !== null) {
        window.clearTimeout(jumpHighlightTimerRef.current);
      }
      if (jumpDelayTimerRef.current !== null) {
        window.clearTimeout(jumpDelayTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (initialConversationId) {
      setActiveConvId(initialConversationId);
      setMobilePane('thread');
    }
  }, [initialConversationId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!emojiOpen && !reportingMsg && !newChatOpen && !threadSearchOpen) return;
    const handlePointer = (e: PointerEvent) => {
      if (
        emojiOpen &&
        emojiContainerRef.current &&
        !emojiContainerRef.current.contains(e.target as Node)
      ) {
        setEmojiOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEmojiOpen(false);
        setReportingMsg(null);
        setNewChatOpen(false);
        setThreadSearchOpen(false);
        setThreadSearch('');
      }
    };
    document.addEventListener('pointerdown', handlePointer);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [emojiOpen, reportingMsg, newChatOpen, threadSearchOpen]);

  const visibleConversations = useMemo(() => {
    return state.conversations
      .filter((conv) => {
        if (isAdmin) return true;
        return state.participants.some(
          (p) =>
            p.conversationId === conv.id &&
            p.userId === currentUser.id &&
            !p.removedAt
        );
      })
      .filter((conv) => {
        if (!chatSearch.trim()) return true;
        const q = chatSearch.trim().toLowerCase();
        if ((conv.title || '').toLowerCase().includes(q)) return true;
        const peer = state.participants
          .filter(
            (p) => p.conversationId === conv.id && p.userId !== currentUser.id
          )
          .map((p) => users.find((u) => u.id === p.userId))
          .find(Boolean);
        return (
          peer?.fullName.toLowerCase().includes(q) ||
          peer?.username.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.type === 'global_group' && b.type !== 'global_group') return -1;
        if (b.type === 'global_group' && a.type !== 'global_group') return 1;
        return (b.lastMessageAt || b.createdAt) - (a.lastMessageAt || a.createdAt);
      });
  }, [
    state.conversations,
    state.participants,
    isAdmin,
    currentUser.id,
    chatSearch,
    users,
  ]);

  const activeConv: ConnectConversation | undefined =
    state.conversations.find((c) => c.id === activeConvId) ||
    visibleConversations[0];

  useEffect(() => {
    if (!activeConv) return;
    const convId = activeConv.id;
    if (initialReadAtRef.current[convId] === undefined) {
      const currentPart = state.participants.find(
        (p) => p.conversationId === convId && p.userId === currentUser.id
      );
      initialReadAtRef.current[convId] = currentPart?.lastReadAt || 0;
    }
    void onMarkConversationRead(convId);
    return () => {
      initialReadAtRef.current[convId] = Date.now();
    };
  }, [activeConv?.id, onMarkConversationRead, state.participants, currentUser.id]);

  useEffect(() => {
    setThreadSearchOpen(false);
    setThreadSearch('');
    setGroupPanelOpen(false);
    setEmojiOpen(false);
    setChatError('');
    setConfirmClearConvId(null);
  }, [activeConv?.id]);

  useEffect(() => {
    if (!confirmClearConvId) return;
    const id = window.setTimeout(() => setConfirmClearConvId(null), 3500);
    return () => window.clearTimeout(id);
  }, [confirmClearConvId]);

  const activeParticipantRecord = useMemo(
    () =>
      activeConv
        ? state.participants.find(
            (p) =>
              p.conversationId === activeConv.id &&
              p.userId === currentUser.id
          )
        : undefined,
    [activeConv, state.participants, currentUser.id]
  );

  const peerUser = useMemo(() => {
    if (!activeConv || activeConv.type === 'global_group') return null;
    const otherPart = state.participants.find(
      (p) => p.conversationId === activeConv.id && p.userId !== currentUser.id
    );
    return otherPart
      ? users.find((u) => u.id === otherPart.userId) || null
      : null;
  }, [activeConv, state.participants, currentUser.id, users]);

  const isPairBlocked = useMemo(() => {
    if (!peerUser) return false;
    return isBlockedBetween(state.blocks, currentUser.id, peerUser.id);
  }, [peerUser, state.blocks, currentUser.id]);

  const iBlockedPeer = useMemo(() => {
    if (!peerUser) return false;
    return state.blocks.some(
      (b) => b.blockerId === currentUser.id && b.blockedId === peerUser.id
    );
  }, [peerUser, state.blocks, currentUser.id]);

  const allConvMessages = useMemo(() => {
    if (!activeConv) return [];
    return state.messages
      .filter(
        (m) =>
          m.conversationId === activeConv.id &&
          !m.deletedAt &&
          m.expiresAt > now
      )
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [activeConv, state.messages, now]);

  const activeMessages = useMemo(() => {
    if (!threadSearch.trim()) return allConvMessages;
    const q = threadSearch.trim().toLowerCase();
    return allConvMessages.filter((m) => m.body.toLowerCase().includes(q));
  }, [allConvMessages, threadSearch]);

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  useEffect(() => {
    if (!threadSearch.trim()) {
      scrollToBottom(true);
    }
  }, [activeMessages.length, activeConv?.id, threadSearch, scrollToBottom]);

  const handleTimelineScroll = () => {
    const el = timelineRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  const jumpToMessage = (messageId: string) => {
    if (jumpDelayTimerRef.current !== null) {
      window.clearTimeout(jumpDelayTimerRef.current);
      jumpDelayTimerRef.current = null;
    }
    const scrollAndPulse = () => {
      const el = messageRefs.current[messageId];
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(messageId);
      if (jumpHighlightTimerRef.current !== null) {
        window.clearTimeout(jumpHighlightTimerRef.current);
      }
      jumpHighlightTimerRef.current = window.setTimeout(() => {
        setHighlightedMsgId((prev) => (prev === messageId ? null : prev));
        jumpHighlightTimerRef.current = null;
      }, 1500);
    };
    if (threadSearch.trim()) {
      setThreadSearch('');
      jumpDelayTimerRef.current = window.setTimeout(() => {
        jumpDelayTimerRef.current = null;
        scrollAndPulse();
      }, 60);
      return;
    }
    scrollAndPulse();
  };

  const processChatImageFile = async (file: File) => {
    if (!activeConv) return;
    setChatError('');
    setUploading(true);
    setUploadPct(6);
    try {
      const res = await uploadConnectImage(
        file,
        'chats',
        state.settings.maxImageSizeMb,
        setUploadPct
      );
      if (
        autoSendImages &&
        !activeParticipantRecord?.removedAt &&
        !isPairBlocked
      ) {
        setSending(true);
        const err = await onSendMessage({
          conversationId: activeConv.id,
          body: messageText.trim(),
          replyToId: replyTo?.id || null,
          imagePath: res.imagePath,
          imageUrl: res.imageUrl,
          imageWidth: res.width,
          imageHeight: res.height,
          imageSizeBytes: res.sizeBytes,
        });
        setSending(false);
        if (err) {
          setChatError(err);
          setStagedImage({
            imagePath: res.imagePath,
            imageUrl: res.imageUrl,
            width: res.width,
            height: res.height,
            sizeBytes: res.sizeBytes,
          });
        } else {
          setMessageText('');
          setReplyTo(null);
          setStagedImage(null);
          setUploadPct(0);
        }
      } else {
        setStagedImage({
          imagePath: res.imagePath,
          imageUrl: res.imageUrl,
          width: res.width,
          height: res.height,
          sizeBytes: res.sizeBytes,
        });
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Image upload failed.'
      );
      setUploadPct(0);
    } finally {
      setUploading(false);
    }
  };

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processChatImageFile(file);
  };

  const handleComposerPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          void processChatImageFile(f);
          break;
        }
      }
    }
  };

  const handleThreadDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingImg(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('image/')) {
      void processChatImageFile(f);
    }
  };

  const handleSendSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || sending || uploading) return;
    setChatError('');

    const cleanBody = messageText.trim();
    if (!cleanBody && !stagedImage) return;

    if (activeParticipantRecord?.removedAt) {
      setChatError('You were removed from this group by Admin.');
      return;
    }

    if (isPairBlocked) {
      setChatError('Cannot send messages while a block is active between members.');
      return;
    }

    setSending(true);
    try {
      const err = await onSendMessage({
        conversationId: activeConv.id,
        body: cleanBody,
        replyToId: replyTo?.id || null,
        imagePath: stagedImage?.imagePath || null,
        imageUrl: stagedImage?.imageUrl || null,
        imageWidth: stagedImage?.width || null,
        imageHeight: stagedImage?.height || null,
        imageSizeBytes: stagedImage?.sizeBytes || null,
      });
      if (err) {
        setChatError(err);
      } else {
        setMessageText('');
        setReplyTo(null);
        setStagedImage(null);
        setUploadPct(0);
        setEmojiOpen(false);
      }
    } finally {
      setSending(false);
    }
  };

  const globalParticipants = useMemo(
    () =>
      users.map((u) => {
        const part = state.participants.find(
          (p) =>
            p.conversationId === CONNECT_GLOBAL_CONVERSATION_ID &&
            p.userId === u.id
        );
        return {
          user: u,
          removed: Boolean(part?.removedAt),
        };
      }),
    [users, state.participants]
  );

  const resolveConvLabel = (conv: ConnectConversation) => {
    if (conv.type === 'global_group') {
      return {
        name: conv.title || 'DQR GLOBAL COMMUNITY',
        sub: `${globalParticipants.filter((g) => !g.removed).length} participants`,
        user: null,
        isGlobal: true,
      };
    }
    const participants = state.participants.filter(
      (p) => p.conversationId === conv.id
    );
    const other =
      participants
        .filter((p) => p.userId !== currentUser.id)
        .map((p) => users.find((u) => u.id === p.userId))
        .find(Boolean) ||
      participants.map((p) => users.find((u) => u.id === p.userId)).find(Boolean) ||
      null;

    if (isAdmin && !participants.some((p) => p.userId === currentUser.id)) {
      const pairNames = participants
        .map((p) => users.find((u) => u.id === p.userId)?.fullName || 'Member')
        .join(' ↔ ');
      return {
        name: pairNames || 'Member Conversation',
        sub: 'Staff moderation view',
        user: other,
        isGlobal: false,
      };
    }

    return {
      name: other?.fullName || 'Direct Message',
      sub: other?.isOnline
        ? 'online'
        : conv.type === 'admin_dm'
          ? `Admin · ${other?.lastLoggedIn || 'offline'}`
          : `@${other?.username || 'member'}${other?.lastLoggedIn ? ` · ${other.lastLoggedIn}` : ''}`,
      user: other,
      isGlobal: false,
    };
  };

  const otherPeerLastReadAt = useMemo(() => {
    if (!activeConv || activeConv.type === 'global_group') return 0;
    const otherPart = state.participants.find(
      (p) => p.conversationId === activeConv.id && p.userId !== currentUser.id
    );
    return otherPart?.lastReadAt || 0;
  }, [activeConv, state.participants, currentUser.id]);

  const handleSelectConversation = (convId: string) => {
    setActiveConvId(convId);
    setMobilePane('thread');
  };

  return (
    <div className="grid h-[calc(100dvh-14.75rem)] min-h-[420px] max-h-[820px] overflow-hidden rounded-2xl border border-[#222d34] bg-[#111b21] text-[#e9edef] shadow-[0_24px_64px_rgba(0,0,0,0.62)] lg:h-[78vh] lg:min-h-[560px] lg:grid-cols-12">
      {/* LEFT CONVERSATION LIST (WHATSAPP SIDEBAR) */}
      <div
        className={`${
          mobilePane === 'list' ? 'flex' : 'hidden'
        } min-h-0 flex-col border-[#222d34] bg-[#111b21] lg:col-span-4 lg:flex lg:border-r`}
      >
        {/* Top WhatsApp User Header */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 bg-[#202c33] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <ConnectAvatar
              user={currentUser}
              size="sm"
              dotBorderClassName="border-[#202c33]"
              avatarBorderClassName="border-[#2a3942]"
            />
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-bold tracking-tight text-[#e9edef]">
                Chats
              </h2>
              <p className="truncate text-[11px] text-[#8696a0]">
                Disappearing · {state.settings.messageExpirationHours}h
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewChatOpen((v) => !v)}
            title="Start a new chat"
            aria-label="Start a new chat"
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              newChatOpen
                ? 'bg-[#00a884] text-[#111b21]'
                : 'bg-[#2a3942] text-[#d1d7db] hover:bg-[#374852] hover:text-white'
            }`}
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* WhatsApp Search Input Row */}
        <div className="border-b border-[#222d34] bg-[#111b21] px-3 py-2">
          <div className="relative flex items-center rounded-lg bg-[#202c33] px-3 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-[#8696a0]" />
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search or start new chat"
              className="w-full bg-transparent px-3 text-[13px] text-[#e9edef] placeholder-[#8696a0] focus:outline-none"
            />
            {chatSearch && (
              <button
                type="button"
                onClick={() => setChatSearch('')}
                aria-label="Clear search"
                className="rounded-full p-0.5 text-[#8696a0] hover:text-[#e9edef] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <AnimatePresence>
            {newChatOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl border border-[#2a3942] bg-[#182229] p-2 shadow-xl"
              >
                <div className="flex items-center justify-between px-2 py-1">
                  <p className="text-[11px] font-semibold tracking-wider text-[#00a884] uppercase">
                    New Chat · Select Member
                  </p>
                  <button
                    type="button"
                    onClick={() => setNewChatOpen(false)}
                    className="rounded p-0.5 text-[#8696a0] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {users
                  .filter((u) => u.id !== currentUser.id)
                  .map((u) => {
                    const blocked = isBlockedBetween(
                      state.blocks,
                      currentUser.id,
                      u.id
                    );
                    return (
                      <button
                        key={u.id}
                        type="button"
                        disabled={blocked}
                        onClick={async () => {
                          const convId = await onStartDirectChat(u.id);
                          if (convId) {
                            handleSelectConversation(convId);
                            setNewChatOpen(false);
                          }
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#202c33] disabled:opacity-45 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <ConnectAvatar
                            user={u}
                            size="sm"
                            dotBorderClassName="border-[#182229]"
                            avatarBorderClassName="border-[#2a3942]"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-[#e9edef]">
                              {u.fullName}
                            </p>
                            <p className="truncate text-[11px] text-[#8696a0]">
                              {normalizeUserRole(u.role) !== 'member'
                                ? `${getRoleBadgeMeta(u.role).shortLabel} · @${u.username}`
                                : `@${u.username}`}
                            </p>
                          </div>
                        </div>
                        {blocked && (
                          <span className="text-[11px] text-rose-400">
                            Blocked
                          </span>
                        )}
                      </button>
                    );
                  })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Conversation Rows */}
        <div className="flex-1 overflow-y-auto bg-[#111b21]">
          {visibleConversations.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-[#8696a0]">
              No chats match your search.
            </div>
          ) : (
            visibleConversations.map((conv) => {
              const meta = resolveConvLabel(conv);
              const unread = getUnreadCountForConversation(
                conv.id,
                currentUser.id,
                state.participants,
                state.messages,
                now
              );
              const isSelected = activeConv?.id === conv.id;
              const part = state.participants.find(
                (p) =>
                  p.conversationId === conv.id && p.userId === currentUser.id
              );

              const latestMsg = state.messages
                .filter(
                  (m) =>
                    m.conversationId === conv.id &&
                    !m.deletedAt &&
                    m.expiresAt > now
                )
                .sort((a, b) => b.createdAt - a.createdAt)[0];
              const lastSentByMe = latestMsg?.senderId === currentUser.id;
              const otherPartForConv =
                conv.type !== 'global_group'
                  ? state.participants.find(
                      (p) =>
                        p.conversationId === conv.id &&
                        p.userId !== currentUser.id
                    )
                  : null;
              const latestRead = Boolean(
                lastSentByMe &&
                  latestMsg &&
                  otherPartForConv &&
                  (otherPartForConv.lastReadAt || 0) >= latestMsg.createdAt
              );

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  className={`group flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                  }`}
                >
                  {meta.isGlobal ? (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00a884] to-[#007a5f] text-[#111b21] shadow-sm">
                      <Users className="h-5 w-5" />
                    </div>
                  ) : (
                    <ConnectAvatar
                      user={meta.user}
                      size="md"
                      dotBorderClassName={
                        isSelected ? 'border-[#2a3942]' : 'border-[#111b21]'
                      }
                      avatarBorderClassName="border-[#2a3942]"
                    />
                  )}

                  <div className="min-w-0 flex-1 border-b border-[#222d34] pb-2.5 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[14px] font-medium text-[#e9edef]">
                        {meta.name}
                      </p>
                      {conv.lastMessageAt && (
                        <span
                          className={`shrink-0 font-mono text-[11px] tabular-nums ${
                            unread > 0
                              ? 'font-semibold text-[#00a884]'
                              : 'text-[#8696a0]'
                          }`}
                        >
                          {formatShortTime(conv.lastMessageAt)}
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-1 truncate text-[12.5px] text-[#8696a0]">
                        {lastSentByMe && (
                          <CheckCheck
                            className={`h-3.5 w-3.5 shrink-0 ${
                              latestRead ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                            }`}
                          />
                        )}
                        <span className="truncate">
                          {conv.lastMessagePreview || meta.sub}
                        </span>
                      </p>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {part?.muted && (
                          <BellOff className="h-3.5 w-3.5 text-[#8696a0]" />
                        )}
                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00a884] px-1.5 font-mono text-[11px] font-bold tabular-nums text-[#111b21]">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT ACTIVE THREAD (WHATSAPP CHAT CANVAS) */}
      <div
        onDragOver={(e) => {
          if (activeConv && e.dataTransfer?.types?.includes('Files')) {
            e.preventDefault();
            setIsDraggingImg(true);
          }
        }}
        onDragLeave={() => setIsDraggingImg(false)}
        onDrop={handleThreadDrop}
        className={`${
          mobilePane === 'thread' ? 'flex' : 'hidden'
        } relative min-h-0 flex-col bg-[#0b141a] lg:col-span-8 lg:flex ${
          isDraggingImg ? 'ring-2 ring-inset ring-[#00a884]' : ''
        }`}
      >
        {/* Subtle WhatsApp-style SVG Doodle Wallpaper */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-[0.045]"
        >
          <defs>
            <pattern
              id="dqr-wa-doodle"
              width="120"
              height="120"
              patternUnits="userSpaceOnUse"
            >
              <g
                fill="none"
                stroke="#e9edef"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 24h22a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H26l-8 6v-6h0a4 4 0 0 1-4-4V28a4 4 0 0 1 4-4z" />
                <circle cx="88" cy="26" r="10" />
                <path d="M84 26l3 3 6-6" />
                <path d="M22 86l7-14 7 14-7-3z" />
                <path d="M74 78c0-5 5-8 10-4 5-4 10-1 10 4 0 7-10 13-10 13S74 85 74 78z" />
                <path d="M56 54l3-7 3 7 7 3-7 3-3 7-3-7-7-3z" />
                <path d="M104 98h10M109 93v10" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dqr-wa-doodle)" />
        </svg>

        {isDraggingImg && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#0b141a]/85 backdrop-blur-xs">
            <div className="rounded-2xl border border-[#00a884]/60 bg-[#202c33] px-7 py-5 text-center shadow-2xl">
              <ImagePlus className="mx-auto h-8 w-8 text-[#00a884]" />
              <p className="mt-2 text-sm font-bold text-[#e9edef]">
                Drop photo to send in chat
              </p>
              <p className="mt-0.5 text-xs text-[#8696a0]">
                JPG, PNG, or WebP supported
              </p>
            </div>
          </div>
        )}

        {!activeConv ? (
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#202c33] text-[#00a884]">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-medium text-[#e9edef]">
              DQR Connect Web
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#8696a0]">
              Select a conversation on the left or start a new chat. Messages and
              images stay private and auto-expire after{' '}
              {state.settings.messageExpirationHours} hours.
            </p>
          </div>
        ) : (
          <>
            {/* Thread Top Bar */}
            {(() => {
              const headerMeta = resolveConvLabel(activeConv);
              const isPeerOnline = Boolean(peerUser?.isOnline);
              return (
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#222d34] bg-[#202c33] px-3 py-2.5 sm:px-4">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMobilePane('list')}
                      aria-label="Back to chats list"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#aebac1] hover:bg-[#2a3942] hover:text-white lg:hidden cursor-pointer"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>

                    {headerMeta.isGlobal ? (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00a884] to-[#007a5f] text-[#111b21]">
                        <Users className="h-5 w-5" />
                      </div>
                    ) : (
                      <ConnectAvatar
                        user={headerMeta.user}
                        size="sm"
                        dotBorderClassName="border-[#202c33]"
                        avatarBorderClassName="border-[#2a3942]"
                      />
                    )}

                    <div className="min-w-0">
                      <h3 className="truncate text-[14.5px] font-semibold text-[#e9edef]">
                        {headerMeta.name}
                      </h3>
                      <p
                        className={`truncate text-[11.5px] ${
                          isPeerOnline ? 'font-medium text-[#00a884]' : 'text-[#8696a0]'
                        }`}
                      >
                        {headerMeta.sub}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setThreadSearchOpen((v) => !v)}
                      title="Search messages in this chat"
                      aria-label="Search messages in this chat"
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        threadSearchOpen
                          ? 'bg-[#00a884] text-[#111b21]'
                          : 'text-[#aebac1] hover:bg-[#2a3942] hover:text-white'
                      }`}
                    >
                      <Search className="h-4 w-4" />
                    </button>

                    {activeConv.type === 'global_group' && (
                      <button
                        type="button"
                        onClick={() => setGroupPanelOpen((v) => !v)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          groupPanelOpen
                            ? 'bg-[#00a884] text-[#111b21]'
                            : 'bg-[#2a3942] text-[#d1d7db] hover:bg-[#374852]'
                        }`}
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Members</span>
                      </button>
                    )}

                    {activeParticipantRecord && (
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleMuteConversation(activeConv.id)
                        }
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          activeParticipantRecord.muted
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-[#2a3942] text-[#d1d7db] hover:bg-[#374852]'
                        }`}
                      >
                        <BellOff className="h-3.5 w-3.5" />
                        <span>
                          {activeParticipantRecord.muted ? 'Muted' : 'Mute'}
                        </span>
                      </button>
                    )}

                    {peerUser && (
                      <button
                        type="button"
                        onClick={() => void onToggleBlockUser(peerUser.id)}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          iBlockedPeer
                            ? 'bg-rose-500/25 text-rose-200'
                            : 'bg-[#2a3942] text-[#d1d7db] hover:bg-rose-500/20 hover:text-rose-200'
                        }`}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>{iBlockedPeer ? 'Unblock' : 'Block'}</span>
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmClearConvId === activeConv.id) {
                            setConfirmClearConvId(null);
                            void onAdminClearConversation(activeConv.id);
                          } else {
                            setConfirmClearConvId(activeConv.id);
                          }
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          confirmClearConvId === activeConv.id
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                        }`}
                        title="Admin: Clear all messages and images"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>
                          {confirmClearConvId === activeConv.id
                            ? 'Confirm Clear?'
                            : 'Clear'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* In-Thread Search Bar */}
            <AnimatePresence>
              {threadSearchOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="relative z-10 overflow-hidden border-b border-[#222d34] bg-[#182229] px-4 py-2"
                >
                  <div className="flex items-center gap-2 rounded-lg bg-[#202c33] px-3 py-1.5">
                    <Search className="h-3.5 w-3.5 text-[#8696a0]" />
                    <input
                      type="text"
                      autoFocus
                      value={threadSearch}
                      onChange={(e) => setThreadSearch(e.target.value)}
                      placeholder="Search messages in this conversation..."
                      className="flex-1 bg-transparent text-xs text-[#e9edef] placeholder-[#8696a0] focus:outline-none"
                    />
                    {threadSearch && (
                      <span className="font-mono text-[10px] tabular-nums text-[#00a884]">
                        {activeMessages.length} found
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setThreadSearch('');
                        setThreadSearchOpen(false);
                      }}
                      className="text-[#8696a0] hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Global Community Member List Drawer */}
            <AnimatePresence>
              {groupPanelOpen && activeConv.type === 'global_group' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="relative z-10 max-h-52 overflow-y-auto border-b border-[#222d34] bg-[#182229] p-3.5"
                >
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#e9edef]">
                      DQR GLOBAL COMMUNITY Roster
                    </p>
                    <span className="font-mono text-[11px] text-[#8696a0]">
                      {globalParticipants.filter((g) => !g.removed).length} active members
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {globalParticipants.map(({ user, removed }) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#222d34] bg-[#202c33] px-2.5 py-1.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ConnectAvatar
                            user={user}
                            size="xs"
                            dotBorderClassName="border-[#202c33]"
                            avatarBorderClassName="border-[#2a3942]"
                          />
                          <span
                            className={`truncate text-xs font-medium ${
                              removed
                                ? 'text-[#8696a0] line-through'
                                : 'text-[#e9edef]'
                            }`}
                          >
                            {user.fullName}
                          </span>
                        </div>
                        {isAdmin && user.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() =>
                              void onAdminToggleGlobalMember(user.id, !removed)
                            }
                            className="rounded p-1 text-[#8696a0] hover:text-white cursor-pointer"
                            title={
                              removed
                                ? 'Restore member to global chat'
                                : 'Remove member from global chat'
                            }
                          >
                            {removed ? (
                              <UserPlus className="h-3.5 w-3.5 text-[#00a884]" />
                            ) : (
                              <UserMinus className="h-3.5 w-3.5 text-rose-400" />
                            )}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages Timeline */}
            <div
              ref={timelineRef}
              onScroll={handleTimelineScroll}
              className="relative z-10 flex-1 overflow-y-auto px-3 py-4 sm:px-6"
            >
              {/* Authentic WhatsApp Disappearing Messages Notice Chip */}
              <div className="mb-4 flex justify-center">
                <div className="inline-flex max-w-md items-center gap-1.5 rounded-lg bg-[#182229]/95 px-3 py-1.5 text-center text-[11.5px] leading-snug text-[#ffd279] shadow-sm">
                  <Lock className="h-3 w-3 shrink-0" />
                  <span>
                    Disappearing messages are on. Chats and images auto-delete
                    after {state.settings.messageExpirationHours} hours.
                  </span>
                </div>
              </div>

              {activeMessages.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                  <div className="rounded-2xl bg-[#182229]/90 px-6 py-5 shadow-lg">
                    <p className="text-sm font-medium text-[#e9edef]">
                      {threadSearch.trim()
                        ? 'No matching messages'
                        : 'Say hello!'}
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[#8696a0]">
                      {threadSearch.trim()
                        ? 'Try a different search keyword.'
                        : 'Send a message, emoji, or drop/paste an image to get started.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {activeMessages.map((msg, msgIdx) => {
                    const isMine = msg.senderId === currentUser.id;
                    const prevMsg = msgIdx > 0 ? activeMessages[msgIdx - 1] : null;
                    const showDateDivider =
                      !prevMsg ||
                      getCalendarDayKey(prevMsg.createdAt) !==
                        getCalendarDayKey(msg.createdAt);

                    const isGroupedWithPrev =
                      Boolean(prevMsg) &&
                      !showDateDivider &&
                      prevMsg!.senderId === msg.senderId &&
                      msg.createdAt - prevMsg!.createdAt < 180_000;

                    const convSnapshotReadAt =
                      initialReadAtRef.current[activeConv.id] || 0;
                    const firstUnreadIdx = activeMessages.findIndex(
                      (m) =>
                        m.senderId !== currentUser.id &&
                        convSnapshotReadAt > 0 &&
                        m.createdAt > convSnapshotReadAt
                    );
                    const showUnreadMarker =
                      !threadSearch.trim() &&
                      firstUnreadIdx >= 0 &&
                      msgIdx === firstUnreadIdx;

                    const sender = users.find((u) => u.id === msg.senderId);
                    const quoted = msg.replyToId
                      ? allConvMessages.find((m) => m.id === msg.replyToId)
                      : null;
                    const quotedSender = quoted
                      ? users.find((u) => u.id === quoted.senderId)
                      : null;
                    const seenByPeer =
                      isMine &&
                      activeConv.type !== 'global_group' &&
                      otherPeerLastReadAt >= msg.createdAt;
                    const isHighlighted = highlightedMsgId === msg.id;

                    return (
                      <div
                        key={msg.id}
                        ref={(el) => {
                          messageRefs.current[msg.id] = el;
                        }}
                        className={isGroupedWithPrev ? 'pt-0.5' : 'pt-2.5'}
                      >
                        {showDateDivider && (
                          <div className="my-3 flex justify-center">
                            <span className="rounded-lg bg-[#182229] px-3 py-1 text-[11.5px] font-medium text-[#8696a0] shadow-sm">
                              {formatDateDividerLabel(msg.createdAt)}
                            </span>
                          </div>
                        )}

                        {showUnreadMarker && (
                          <div className="my-3 flex items-center gap-3">
                            <div className="h-px flex-1 bg-[#00a884]/30" />
                            <span className="rounded-full bg-[#182229] px-3.5 py-1 text-[11px] font-semibold text-[#00a884] shadow-sm">
                              Unread messages
                            </span>
                            <div className="h-px flex-1 bg-[#00a884]/30" />
                          </div>
                        )}

                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.14,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`group flex items-start gap-1.5 ${
                            isMine ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {/* Incoming Group Avatar */}
                          {!isMine && activeConv.type === 'global_group' && (
                            <div className="w-7 shrink-0 pt-0.5">
                              {!isGroupedWithPrev && (
                                <ConnectAvatar
                                  user={sender}
                                  size="xs"
                                  showOnline={false}
                                  avatarBorderClassName="border-[#2a3942]"
                                />
                              )}
                            </div>
                          )}

                          <div
                            className={`relative max-w-[85%] sm:max-w-[70%] rounded-lg px-2.5 py-1.5 shadow-[0_1px_1.5px_rgba(0,0,0,0.35)] transition-colors ${
                              isMine
                                ? `bg-[#005c4b] text-[#e9edef] ${
                                    !isGroupedWithPrev ? 'rounded-tr-none mr-2' : 'mr-2'
                                  }`
                                : `bg-[#202c33] text-[#e9edef] ${
                                    !isGroupedWithPrev ? 'rounded-tl-none ml-2' : 'ml-2'
                                  }`
                            } ${isHighlighted ? 'ring-2 ring-[#00a884]' : ''}`}
                          >
                            {/* Authentic WhatsApp Speech Tail on first bubble of group */}
                            {!isGroupedWithPrev && isMine && (
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 8 13"
                                width="8"
                                height="13"
                                className="absolute top-0 -right-2 text-[#005c4b]"
                              >
                                <path
                                  fill="currentColor"
                                  d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
                                />
                              </svg>
                            )}
                            {!isGroupedWithPrev && !isMine && (
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 8 13"
                                width="8"
                                height="13"
                                className="absolute top-0 -left-2 text-[#202c33]"
                              >
                                <path
                                  fill="currentColor"
                                  d="M1.533 3.568L8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z"
                                />
                              </svg>
                            )}

                            {/* Sender Name Header (only for incoming first bubble or global group) */}
                            {!isGroupedWithPrev && !isMine && (
                              <div className="mb-0.5 flex items-center justify-between gap-3">
                                <span
                                  className={`text-[12.5px] font-semibold ${getSenderColorClass(
                                    msg.senderId
                                  )}`}
                                >
                                  {sender?.fullName || 'Member'}
                                  {sender && normalizeUserRole(sender.role) !== 'member'
                                    ? ` · ${getRoleBadgeMeta(sender.role).shortLabel}`
                                    : ''}
                                </span>
                              </div>
                            )}

                            {/* Quoted Reply Preview */}
                            {quoted && (
                              <button
                                type="button"
                                onClick={() => jumpToMessage(quoted.id)}
                                className={`mb-1.5 flex w-full flex-col rounded-md border-l-[3px] border-[#00a884] px-2.5 py-1 text-left text-[12px] cursor-pointer ${
                                  isMine ? 'bg-[#025144]' : 'bg-[#182229]'
                                }`}
                              >
                                <span className="font-semibold text-[#00a884]">
                                  {quotedSender?.id === currentUser.id
                                    ? 'You'
                                    : quotedSender?.fullName || 'Member'}
                                </span>
                                <span className="truncate text-[#aebac1]">
                                  {quoted.body || '[Photo]'}
                                </span>
                              </button>
                            )}

                            {/* Image Attachment */}
                            {msg.imageUrl && (
                              <div className="relative mt-0.5 mb-1 overflow-hidden rounded-md bg-black/25">
                                <img
                                  src={msg.imageUrl}
                                  alt="Chat attachment"
                                  referrerPolicy="no-referrer"
                                  onClick={() =>
                                    setLightbox({
                                      src: msg.imageUrl!,
                                      title: `Shared by ${
                                        sender?.fullName || 'Member'
                                      }`,
                                    })
                                  }
                                  className="max-h-72 w-full cursor-zoom-in rounded-md object-contain"
                                />
                              </div>
                            )}

                            {/* Message Body + Inline WhatsApp Timestamp & Double Checkmarks */}
                            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-0.5">
                              {msg.body ? (
                                <p className="text-[14px] leading-[19px] text-[#e9edef] whitespace-pre-wrap break-words">
                                  {msg.body}
                                </p>
                              ) : (
                                <span />
                              )}

                              <span
                                title={`Expires in ${formatExpiryRemaining(
                                  msg.expiresAt,
                                  now
                                )}`}
                                className="ml-auto inline-flex shrink-0 items-center gap-1 pt-0.5 font-mono text-[10.5px] tabular-nums text-[#ffffff99]"
                              >
                                <span className="hidden items-center gap-0.5 text-[9.5px] text-[#ffd279]/85 sm:group-hover:inline-flex">
                                  <Clock className="h-2.5 w-2.5" />
                                  {formatExpiryRemaining(msg.expiresAt, now)}
                                  <span>·</span>
                                </span>
                                <span>{formatShortTime(msg.createdAt)}</span>
                                {isMine && (
                                  <CheckCheck
                                    className={`h-3.5 w-3.5 ${
                                      seenByPeer
                                        ? 'text-[#53bdeb]'
                                        : 'text-[#ffffff99]'
                                    }`}
                                  />
                                )}
                              </span>
                            </div>

                            {/* Quick Hover Actions (Reply / Report / Admin Delete) */}
                            <div
                              className={`mt-1 flex items-center gap-2.5 border-t border-white/10 pt-1 text-[10.5px] opacity-85 transition-opacity sm:mt-0 sm:border-t-0 sm:pt-0 sm:opacity-0 sm:group-hover:opacity-100 ${
                                isMine ? 'justify-end' : 'justify-start'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTo(msg);
                                  composerInputRef.current?.focus();
                                }}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[#aebac1] hover:text-white cursor-pointer"
                              >
                                <Reply className="h-3 w-3" />
                                <span>Reply</span>
                              </button>
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReportingMsg(msg);
                                    setReportReason('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[#aebac1] hover:text-amber-300 cursor-pointer"
                                >
                                  <Flag className="h-3 w-3" />
                                  <span>Report</span>
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => void onAdminDeleteMessage(msg)}
                                  className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[#aebac1] hover:text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Scroll-to-Bottom WhatsApp FAB */}
            <AnimatePresence>
              {showScrollBottom && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.85, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85, y: 8 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => scrollToBottom(true)}
                  aria-label="Scroll to latest messages"
                  className="absolute right-5 bottom-24 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#2a3942] bg-[#202c33] text-[#aebac1] shadow-xl hover:bg-[#2a3942] hover:text-white cursor-pointer"
                >
                  <ChevronDown className="h-5 w-5" />
                </motion.button>
              )}
            </AnimatePresence>

            {/* WHATSAPP BOTTOM COMPOSER BAR */}
            <form
              onSubmit={handleSendSubmit}
              className="relative z-20 border-t border-[#222d34] bg-[#202c33] px-3 py-2.5 space-y-2 sm:px-4"
            >
              {isPairBlocked && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  Messaging disabled because one of you has blocked the other.
                </p>
              )}

              {activeParticipantRecord?.removedAt && (
                <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  Admin removed you from DQR GLOBAL COMMUNITY.
                </p>
              )}

              {replyTo && (
                <div className="flex items-center justify-between gap-3 rounded-lg border-l-4 border-[#00a884] bg-[#111b21] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#00a884]">
                      {replyTo.senderId === currentUser.id
                        ? 'You'
                        : users.find((u) => u.id === replyTo.senderId)
                            ?.fullName || 'Member'}
                    </p>
                    <p className="truncate text-[#aebac1]">
                      {replyTo.body || '[Photo]'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="Cancel reply"
                    className="rounded-full p-1 text-[#8696a0] hover:bg-[#2a3942] hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {stagedImage && (
                <div className="flex items-center gap-3 rounded-xl border border-[#2a3942] bg-[#111b21] p-2">
                  <img
                    src={stagedImage.imageUrl}
                    alt="Staged preview"
                    referrerPolicy="no-referrer"
                    className="h-14 w-18 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs text-[#d1d7db]">
                    <p className="font-semibold text-[#e9edef]">
                      Photo ready to send
                    </p>
                    <p className="font-mono text-[10px] tabular-nums text-[#8696a0]">
                      {stagedImage.width}×{stagedImage.height} ·{' '}
                      {Math.round(stagedImage.sizeBytes / 1024)} KB · Expires in{' '}
                      {state.settings.messageExpirationHours}h
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStagedImage(null);
                      setUploadPct(0);
                    }}
                    aria-label="Remove staged photo"
                    className="rounded-lg p-1.5 text-[#8696a0] hover:text-rose-300 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {uploading && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111b21]">
                  <div
                    style={{ width: `${uploadPct}%` }}
                    className="h-full bg-[#00a884] transition-all duration-150"
                  />
                </div>
              )}

              {chatError && (
                <p className="text-xs text-rose-300">{chatError}</p>
              )}

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#8696a0]">
                <span className="truncate">
                  Paste screenshot (Ctrl+V) or drag &amp; drop a photo
                </span>
                <button
                  type="button"
                  onClick={() => setAutoSendImages((v) => !v)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    autoSendImages
                      ? 'bg-[#00a884]/15 text-[#00a884]'
                      : 'bg-[#111b21] text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                >
                  <Zap className="h-2.5 w-2.5" />
                  <span>
                    {autoSendImages
                      ? 'Instant Photo Send: ON'
                      : 'Preview Before Send'}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Emoji Popover Trigger */}
                <div ref={emojiContainerRef} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setEmojiOpen((v) => !v)}
                    disabled={
                      isPairBlocked ||
                      Boolean(activeParticipantRecord?.removedAt)
                    }
                    title="Insert emoji"
                    aria-label="Insert emoji"
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-45 ${
                      emojiOpen
                        ? 'bg-[#2a3942] text-[#00a884]'
                        : 'text-[#8696a0] hover:bg-[#2a3942] hover:text-[#e9edef]'
                    }`}
                  >
                    <Smile className="h-5 w-5" />
                  </button>

                  <AnimatePresence>
                    {emojiOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.14 }}
                        className="absolute bottom-12 left-0 z-30 max-h-[38dvh] w-64 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-2xl border border-[#2a3942] bg-[#233138] p-2.5 shadow-2xl"
                      >
                        <p className="mb-1.5 px-1 text-[10.5px] font-medium text-[#8696a0]">
                          Quick Reactions
                        </p>
                        <div className="grid grid-cols-6 gap-1">
                          {QUICK_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setMessageText((prev) => `${prev}${emoji}`);
                                composerInputRef.current?.focus();
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-lg transition-colors hover:bg-[#2a3942] cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Attach Photo Button */}
                <label
                  title="Attach JPG, PNG, or WebP photo"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#8696a0] transition-colors hover:bg-[#2a3942] hover:text-[#e9edef] cursor-pointer"
                >
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#00a884]" />
                  ) : (
                    <ImagePlus className="h-5 w-5" />
                  )}
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    disabled={
                      uploading ||
                      isPairBlocked ||
                      Boolean(activeParticipantRecord?.removedAt)
                    }
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>

                {/* Message Input */}
                <input
                  ref={composerInputRef}
                  type="text"
                  value={messageText}
                  disabled={
                    isPairBlocked || Boolean(activeParticipantRecord?.removedAt)
                  }
                  onChange={(e) => {
                    setMessageText(e.target.value);
                    if (chatError) setChatError('');
                  }}
                  onPaste={handleComposerPaste}
                  placeholder="Type a message"
                  className="h-10 flex-1 rounded-xl bg-[#2a3942] px-4 text-[14px] text-[#e9edef] placeholder-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/60 disabled:opacity-50"
                />

                {/* WhatsApp Emerald Circular Send Button */}
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={
                    sending ||
                    uploading ||
                    isPairBlocked ||
                    Boolean(activeParticipantRecord?.removedAt) ||
                    (!messageText.trim() && !stagedImage)
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-[#111b21] shadow-md transition-all hover:bg-[#06cf9c] disabled:bg-[#2a3942] disabled:text-[#8696a0] disabled:opacity-60 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 translate-x-[-1px]" />
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* REPORT MESSAGE MODAL */}
      <AnimatePresence>
        {reportingMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setReportingMsg(null)}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-2xl border border-[#2a3942] bg-[#202c33] p-5 text-[#e9edef] shadow-2xl"
            >
              <h3 className="text-base font-bold text-white">
                Report Message
              </h3>
              <p className="rounded-xl border border-[#2a3942] bg-[#111b21] p-3 text-xs text-[#d1d7db]">
                {reportingMsg.body || '[Photo message]'}
              </p>
              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Explain why you are reporting this message..."
                className="w-full rounded-xl border border-[#2a3942] bg-[#111b21] p-3 text-xs text-[#e9edef] placeholder-[#8696a0] focus:border-[#00a884] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportingMsg(null)}
                  className="rounded-full border border-[#2a3942] px-4 py-2 text-xs font-medium text-[#d1d7db] hover:bg-[#2a3942] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!reportReason.trim()}
                  onClick={async () => {
                    await onReportMessage(reportingMsg, reportReason.trim());
                    setReportingMsg(null);
                    setReportReason('');
                  }}
                  className="rounded-full bg-[#00a884] px-4 py-2 text-xs font-bold text-[#111b21] hover:bg-[#06cf9c] disabled:opacity-45 cursor-pointer"
                >
                  Submit Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConnectImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
