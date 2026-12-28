import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Bookmark,
  Check,
  CheckCheck,
  CornerUpLeft,
  Forward,
  Info,
  Paperclip,
  Pencil,
  Pin,
  Search,
  Send,
  Smile,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  Account,
  BadgeIcon,
  BubbleStyle,
  Chat,
  Message,
  MessageAttachment,
  WallpaperMode,
} from '../types';
import {
  APP_LOGO_URL,
  EMOJI_PICKER_LIST,
  PLUS_EXTRA_REACTIONS,
  QUICK_REACTIONS,
  formatDateLabel,
  formatTime,
  getChatDisplay,
  sameCalendarDay,
} from '../store';
import { Avatar } from './Avatar';
import { PlusBadge } from './PremiumModal';

interface ChatAreaProps {
  chat: Chat | null;
  activeAccount: Account;
  accounts: Account[];
  messages: Message[];
  draft: string;
  wallpaper: WallpaperMode;
  bubbleStyle: BubbleStyle;
  isPlus: boolean;
  badgeIcon?: BadgeIcon;
  maxAttachmentBytes: number;
  fontSize: 'sm' | 'md' | 'lg';
  enterToSend: boolean;
  isMuted: boolean;
  infoOpen: boolean;
  onBackMobile: () => void;
  onToggleInfo: () => void;
  onToggleMute: () => void;
  onChangeDraft: (text: string) => void;
  onSendMessage: (text: string, replyToId?: string, attachment?: MessageAttachment) => void;
  onEditMessage: (messageId: string, newText: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onTogglePin: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onSaveMessage: (message: Message) => void;
  onOpenForward: (message: Message) => void;
  onSwitchAccount: (accountId: string) => void;
  onOpenImage: (dataUrl: string, title: string) => void;
  jumpTargetId: string | null;
  onClearJumpTarget: () => void;
  onNotify: (msg: string) => void;
}

const FONT_CLASS: Record<ChatAreaProps['fontSize'], string> = {
  sm: 'text-[13px]',
  md: 'text-[14px]',
  lg: 'text-[15.5px]',
};

export const ChatArea: React.FC<ChatAreaProps> = ({
  chat,
  activeAccount,
  accounts,
  messages,
  draft,
  wallpaper,
  bubbleStyle,
  isPlus,
  badgeIcon,
  maxAttachmentBytes,
  fontSize,
  enterToSend,
  isMuted,
  infoOpen,
  onBackMobile,
  onToggleInfo,
  onToggleMute,
  onChangeDraft,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onTogglePin,
  onToggleReaction,
  onSaveMessage,
  onOpenForward,
  onSwitchAccount,
  onOpenImage,
  jumpTargetId,
  onClearJumpTarget,
  onNotify,
}) => {
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [pendingAttachment, setPendingAttachment] = useState<MessageAttachment | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [openActionMsgId, setOpenActionMsgId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setReplyTo(null);
    setEditingMsg(null);
    setPendingAttachment(null);
    setShowEmoji(false);
    setSearchOpen(false);
    setSearchTerm('');
    setOpenActionMsgId(null);
  }, [chat?.id, activeAccount.id]);

  useEffect(() => {
    if (jumpTargetId) {
      const el = document.getElementById(`msg_${jumpTargetId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightId(jumpTargetId);
        const timer = window.setTimeout(() => setHighlightId(null), 1600);
        onClearJumpTarget();
        return () => window.clearTimeout(timer);
      }
      onClearJumpTarget();
    }
    return undefined;
  }, [jumpTargetId, onClearJumpTarget]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [chat?.id, messages.length]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
  }, [draft]);

  const visibleMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => m.text.toLowerCase().includes(q));
  }, [messages, searchTerm]);

  const pinnedMsg = chat?.pinnedMessageId
    ? messages.find((m) => m.id === chat.pinnedMessageId)
    : undefined;

  if (!chat) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center chat-wallpaper-pattern text-center p-8">
        <div className="px-6 py-5 rounded-2xl bg-[var(--bg-sidebar)]/90 border border-[var(--border-line)] max-w-sm flex flex-col items-center">
          <img
            src={APP_LOGO_URL}
            alt="VeloPulse"
            className="w-16 h-16 rounded-2xl object-cover shadow-md mb-3"
          />
          <h2 className="text-base font-semibold text-[var(--text-main)]">
            Welcome to VeloPulse
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
            Switch between up to 20–30 workspace IDs on the left rail, send messages, share images, or manage groups and channels.
          </p>
        </div>
      </main>
    );
  }

  const display = getChatDisplay(chat, activeAccount.id, accounts);
  const canPost =
    chat.type !== 'channel' || chat.adminIds.includes(activeAccount.id);

  const wallpaperClass =
    wallpaper === 'grid'
      ? 'chat-wallpaper-grid'
      : wallpaper === 'plain'
        ? 'chat-wallpaper-plain'
        : wallpaper === 'aurora'
          ? 'chat-wallpaper-aurora'
          : wallpaper === 'doodle'
            ? 'chat-wallpaper-doodle'
            : wallpaper === 'sunset'
              ? 'chat-wallpaper-sunset'
              : 'chat-wallpaper-pattern';

  const bubbleShapeClass = (isOut: boolean) => {
    if (bubbleStyle === 'rounded') return 'rounded-3xl';
    if (bubbleStyle === 'sharp') return isOut ? 'rounded-md rounded-br-none' : 'rounded-md rounded-bl-none';
    return isOut ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl rounded-bl-sm';
  };

  const quickReactionRow = isPlus
    ? [...QUICK_REACTIONS.slice(0, 3), ...PLUS_EXTRA_REACTIONS.slice(0, 3)]
    : QUICK_REACTIONS.slice(0, 4);

  const emojiList = isPlus ? [...PLUS_EXTRA_REACTIONS, ...EMOJI_PICKER_LIST] : EMOJI_PICKER_LIST;

  const maxMbLabel = (maxAttachmentBytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (editingMsg) {
      if (!trimmed) return;
      onEditMessage(editingMsg.id, trimmed);
      setEditingMsg(null);
      onChangeDraft('');
      return;
    }
    if (!trimmed && !pendingAttachment) return;
    onSendMessage(trimmed, replyTo?.id, pendingAttachment || undefined);
    setReplyTo(null);
    setPendingAttachment(null);
    setShowEmoji(false);
    onChangeDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (enterToSend && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > maxAttachmentBytes) {
      onNotify(`Max attachment size is ${maxMbLabel} MB${isPlus ? '' : ' (VeloPulse Plus allows 5 MB)'}.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const kb = Math.max(1, Math.round(file.size / 1024));
      setPendingAttachment({
        kind: file.type.startsWith('image/') ? 'image' : 'file',
        name: file.name,
        dataUrl: result,
        sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
      });
    };
    reader.readAsDataURL(file);
  };

  const startEdit = (m: Message) => {
    setEditingMsg(m);
    setReplyTo(null);
    onChangeDraft(m.text);
    setOpenActionMsgId(null);
    textareaRef.current?.focus();
  };

  const startReply = (m: Message) => {
    setReplyTo(m);
    setEditingMsg(null);
    setOpenActionMsgId(null);
    textareaRef.current?.focus();
  };

  const jumpToMsg = (id: string) => {
    const el = document.getElementById(`msg_${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightId(id);
      window.setTimeout(() => setHighlightId(null), 1600);
    }
  };

  return (
    <main className={`flex-1 flex flex-col min-w-0 h-full relative ${wallpaperClass}`}>
      {/* Chat Header */}
      <header className="h-[58px] px-3 sm:px-4 bg-[var(--bg-header)] border-b border-[var(--border-line)] flex items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Back to chats"
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>

          <button
            type="button"
            onClick={onToggleInfo}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
          >
            <Avatar
              name={display.title}
              color={display.color}
              dataUrl={display.avatarDataUrl}
              chatType={chat.type}
              size="sm"
            />
            <div className="min-w-0">
              <h1 className="text-[14px] font-semibold text-[var(--text-main)] truncate leading-tight">
                {display.title}
              </h1>
              <p className="text-[12px] text-[var(--text-muted)] truncate leading-tight mt-0.5">
                {display.subtitle}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {display.peer && (
            <button
              type="button"
              onClick={() => onSwitchAccount(display.peer!.id)}
              title={`Switch active account to @${display.peer.username}`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer mr-1"
            >
              <ArrowRightLeft size={13} />
              Reply as @{display.peer.username}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchTerm('');
            }}
            aria-label="Search in chat"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute chat' : 'Mute chat'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <button
            type="button"
            onClick={onToggleInfo}
            aria-label="Toggle info panel"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              infoOpen
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <Info size={18} />
          </button>
        </div>
      </header>

      {/* Optional in-chat search bar */}
      {searchOpen && (
        <div className="px-4 py-2 bg-[var(--bg-header)] border-b border-[var(--border-line)] flex items-center gap-2 shrink-0">
          <Search size={15} className="text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoFocus
            placeholder="Find message in this chat..."
            className="flex-1 bg-transparent text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <span className="font-mono-num text-xs text-[var(--text-muted)]">
            {visibleMessages.length} found
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setSearchTerm('');
            }}
            aria-label="Close message search"
            className="text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Pinned message strip */}
      {pinnedMsg && (
        <div className="px-4 py-2 bg-[var(--bg-header)]/95 border-b border-[var(--border-line)] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => jumpToMsg(pinnedMsg.id)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <Pin size={15} className="text-[var(--accent)] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[var(--accent)] leading-tight">
                Pinned message
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                {pinnedMsg.text || pinnedMsg.attachment?.name || 'Attachment'}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onTogglePin(pinnedMsg.id)}
            title="Unpin message"
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Message stream */}
      <div
        className="flex-1 overflow-y-auto thin-scroll px-3 sm:px-6 lg:px-10 py-4 space-y-2"
        onClick={() => {
          setShowEmoji(false);
          setOpenActionMsgId(null);
        }}
      >
        {visibleMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="px-5 py-3 rounded-2xl bg-[var(--bg-sidebar)]/85 text-xs text-[var(--text-muted)] text-center">
              {searchTerm
                ? 'No messages match your search.'
                : 'No messages yet. Say hello to start this conversation!'}
            </div>
          </div>
        ) : (
          visibleMessages.map((m, idx) => {
            const prev = idx > 0 ? visibleMessages[idx - 1] : null;
            const showDate = !prev || !sameCalendarDay(prev.createdAt, m.createdAt);
            const isOut = m.senderId === activeAccount.id;
            const sender = accounts.find((a) => a.id === m.senderId);
            const replyTarget = m.replyToId
              ? messages.find((x) => x.id === m.replyToId)
              : undefined;
            const replySender = replyTarget
              ? accounts.find((a) => a.id === replyTarget.senderId)
              : undefined;
            const readByOthers = m.readBy.some((id) => id !== activeAccount.id);
            const reactionEntries = Object.entries(m.reactions || {}).filter(
              ([, ids]) => ids.length > 0,
            );
            const showSenderMeta =
              chat.type === 'group' && !isOut && (!prev || prev.senderId !== m.senderId || showDate);
            const isHighlighted = highlightId === m.id;
            const isActionsOpen = openActionMsgId === m.id;

            return (
              <React.Fragment key={m.id}>
                {showDate && (
                  <div className="flex justify-center my-3">
                    <span className="px-3 py-1 rounded-full bg-[var(--bg-sidebar)]/85 text-[11px] font-medium text-[var(--text-muted)]">
                      {formatDateLabel(m.createdAt)}
                    </span>
                  </div>
                )}

                <div
                  id={`msg_${m.id}`}
                  className={`group flex items-end gap-2 ${isOut ? 'justify-end' : 'justify-start'} ${
                    isHighlighted ? 'scale-[1.01] transition-transform' : ''
                  }`}
                >
                  {chat.type === 'group' && !isOut && (
                    <div className="w-7 shrink-0">
                      {showSenderMeta && sender && (
                        <Avatar
                          name={sender.name}
                          color={sender.color}
                          dataUrl={sender.avatarDataUrl}
                          size="xs"
                        />
                      )}
                    </div>
                  )}

                  <div
                    className={`relative max-w-[82%] sm:max-w-[68%] lg:max-w-[62%] px-3.5 py-2 ${
                      isOut ? 'bubble-out' : 'bubble-in'
                    } ${bubbleShapeClass(isOut)} ${isHighlighted ? 'ring-2 ring-[var(--accent)]' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenActionMsgId((cur) => (cur === m.id ? null : m.id));
                    }}
                  >
                    {/* Hover / tap message toolbar */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute -top-9 ${
                        isOut ? 'right-0' : 'left-0'
                      } z-20 flex items-center gap-0.5 px-1.5 py-1 rounded-xl bg-[var(--bg-sidebar)] border border-[var(--border-line)] shadow-lg transition-opacity duration-150 ${
                        isActionsOpen
                          ? 'opacity-100 pointer-events-auto'
                          : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
                      }`}
                    >
                      {quickReactionRow.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            onToggleReaction(m.id, em);
                            setOpenActionMsgId(null);
                          }}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-sm flex items-center justify-center cursor-pointer"
                          title={`React ${em}`}
                        >
                          {em}
                        </button>
                      ))}
                      <div className="w-px h-4 bg-[var(--border-line)] mx-0.5" />
                      <button
                        type="button"
                        onClick={() => startReply(m)}
                        className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer"
                        title="Reply"
                      >
                        <CornerUpLeft size={14} />
                      </button>
                      {isOut && (
                        <button
                          type="button"
                          onClick={() => startEdit(m)}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onOpenForward(m);
                          setOpenActionMsgId(null);
                        }}
                        className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer"
                        title="Forward"
                      >
                        <Forward size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onTogglePin(m.id);
                          setOpenActionMsgId(null);
                        }}
                        className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer"
                        title={chat.pinnedMessageId === m.id ? 'Unpin' : 'Pin'}
                      >
                        <Pin size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSaveMessage(m);
                          setOpenActionMsgId(null);
                        }}
                        className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center cursor-pointer"
                        title="Save to Saved Messages"
                      >
                        <Bookmark size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMessage(m.id);
                          setOpenActionMsgId(null);
                        }}
                        className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] text-red-400 flex items-center justify-center cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {/* Group sender label */}
                    {showSenderMeta && sender && (
                      <p
                        className="text-[12px] font-semibold mb-0.5 leading-snug"
                        style={{ color: sender.color }}
                      >
                        {sender.name}
                      </p>
                    )}

                    {/* Forwarded indicator */}
                    {m.forwardedFrom && (
                      <p className="text-[11px] text-[var(--accent)] mb-1 flex items-center gap-1">
                        <Forward size={11} />
                        Forwarded from {m.forwardedFrom}
                      </p>
                    )}

                    {/* Reply preview */}
                    {replyTarget && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          jumpToMsg(replyTarget.id);
                        }}
                        className="w-full text-left mb-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <p className="text-[11px] font-semibold text-[var(--accent)] truncate">
                          {replySender?.name || 'Message'}
                        </p>
                        <p className="text-[12px] text-[var(--text-muted)] truncate">
                          {replyTarget.text || replyTarget.attachment?.name || 'Attachment'}
                        </p>
                      </button>
                    )}

                    {/* Attachment */}
                    {m.attachment && m.attachment.kind === 'image' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenImage(m.attachment!.dataUrl, m.attachment!.name);
                        }}
                        className="block mb-1.5 rounded-xl overflow-hidden max-w-[300px] cursor-pointer"
                      >
                        <img
                          src={m.attachment.dataUrl}
                          alt={m.attachment.name}
                          className="w-full max-h-[260px] object-cover block"
                        />
                      </button>
                    )}
                    {m.attachment && m.attachment.kind === 'file' && (
                      <a
                        href={m.attachment.dataUrl}
                        download={m.attachment.name}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2.5 mb-1.5 px-3 py-2 rounded-xl bg-[var(--accent-soft)] hover:opacity-90"
                      >
                        <Paperclip size={15} className="text-[var(--accent)] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--text-main)] truncate">
                            {m.attachment.name}
                          </p>
                          <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                            {m.attachment.sizeLabel}
                          </p>
                        </div>
                      </a>
                    )}

                    {/* Body text + inline timestamp */}
                    {m.text && (
                      <p
                        className={`${FONT_CLASS[fontSize]} text-[var(--text-main)] whitespace-pre-wrap break-words leading-relaxed`}
                      >
                        {m.text}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 mt-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {reactionEntries.map(([em, ids]) => {
                          const mine = ids.includes(activeAccount.id);
                          return (
                            <button
                              key={em}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleReaction(m.id, em);
                              }}
                              className={`font-mono-num inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] transition-colors cursor-pointer ${
                                mine
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                  : 'bg-black/10 dark:bg-white/10 text-[var(--text-main)] hover:bg-[var(--accent-soft)]'
                              }`}
                            >
                              <span>{em}</span>
                              <span>{ids.length}</span>
                            </button>
                          );
                        })}
                      </div>

                      <span className="font-mono-num text-[10px] text-[var(--text-muted)] flex items-center gap-1 shrink-0 ml-auto">
                        {isOut && isPlus && <PlusBadge icon={badgeIcon} size={11} />}
                        {m.editedAt && <span>edited</span>}
                        <span>{formatTime(m.createdAt)}</span>
                        {isOut && (
                          readByOthers || chat.type === 'saved' ? (
                            <CheckCheck size={13} className="text-[var(--accent)]" />
                          ) : (
                            <Check size={13} />
                          )
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <footer className="bg-[var(--bg-header)] border-t border-[var(--border-line)] shrink-0 relative">
        {/* Reply / Edit banner */}
        {(replyTo || editingMsg || pendingAttachment) && (
          <div className="px-4 py-2 border-b border-[var(--border-line)] flex items-center justify-between gap-3 bg-[var(--bg-surface)]">
            <div className="flex items-center gap-2.5 min-w-0">
              {editingMsg ? (
                <Pencil size={15} className="text-[var(--accent)] shrink-0" />
              ) : replyTo ? (
                <CornerUpLeft size={15} className="text-[var(--accent)] shrink-0" />
              ) : (
                <Paperclip size={15} className="text-[var(--accent)] shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[var(--accent)]">
                  {editingMsg
                    ? 'Edit message'
                    : replyTo
                      ? `Reply to ${accounts.find((a) => a.id === replyTo.senderId)?.name || 'Message'}`
                      : `Attachment · ${pendingAttachment?.sizeLabel}`}
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {editingMsg?.text || replyTo?.text || pendingAttachment?.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (editingMsg) onChangeDraft('');
                setEditingMsg(null);
                setReplyTo(null);
                setPendingAttachment(null);
              }}
              aria-label="Cancel"
              className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Emoji popover */}
        {showEmoji && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-[68px] left-3 z-30 w-[290px] p-2.5 rounded-2xl bg-[var(--bg-sidebar)] border border-[var(--border-line)] shadow-xl grid grid-cols-8 gap-1"
          >
            {emojiList.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => onChangeDraft(draft + em)}
                className="h-8 rounded-lg hover:bg-[var(--bg-hover)] text-lg flex items-center justify-center cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {!canPost ? (
          <div className="px-4 py-3.5 text-center text-xs text-[var(--text-muted)]">
            Only channel admins can post in this channel. Switch to an admin ID from the left rail to publish.
          </div>
        ) : (
          <div className="px-3 py-2.5 flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.txt,.pdf,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image or file"
              title="Attach image or file (max 1.5 MB)"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
            >
              <Paperclip size={19} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowEmoji((v) => !v);
              }}
              aria-label="Insert emoji"
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                showEmoji
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Smile size={20} />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => onChangeDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message as ${activeAccount.name}...`}
              className="flex-1 resize-none max-h-[130px] px-3.5 py-2.5 rounded-2xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] leading-snug"
            />

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!draft.trim() && !pendingAttachment}
              aria-label={editingMsg ? 'Save edit' : 'Send message'}
              className="w-10 h-10 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {editingMsg ? <Check size={19} /> : <Send size={18} />}
            </button>
          </div>
        )}
      </footer>
    </main>
  );
};
