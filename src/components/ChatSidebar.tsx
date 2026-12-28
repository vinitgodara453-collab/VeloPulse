import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  CheckCheck,
  Edit3,
  Menu,
  Pin,
  Search,
  VolumeX,
  X,
} from 'lucide-react';
import type { Account, BadgeIcon, Chat, FolderFilter, Message } from '../types';
import {
  formatListTime,
  getChatDisplay,
  getChatMessages,
  getUnreadCountForChat,
} from '../store';
import { Avatar } from './Avatar';
import { PlusBadge } from './PremiumModal';

interface ChatSidebarProps {
  activeAccount: Account;
  accounts: Account[];
  chats: Chat[];
  messages: Message[];
  activeChatId: string | null;
  drafts: Record<string, string>;
  isPlus: boolean;
  badgeIcon?: BadgeIcon;
  onSelectChat: (chatId: string) => void;
  onOpenMenu: () => void;
  onOpenNewChat: () => void;
  onOpenManager: () => void;
  onOpenPlus: () => void;
}

const FOLDERS: Array<{ id: FolderFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'personal', label: 'Personal' },
  { id: 'groups', label: 'Groups' },
  { id: 'channels', label: 'Channels' },
  { id: 'unread', label: 'Unread' },
];

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  activeAccount,
  accounts,
  chats,
  messages,
  activeChatId,
  drafts,
  isPlus,
  badgeIcon,
  onSelectChat,
  onOpenMenu,
  onOpenNewChat,
  onOpenManager,
  onOpenPlus,
}) => {
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState<FolderFilter>('all');
  const [showArchived, setShowArchived] = useState(false);

  const memberChats = useMemo(
    () => chats.filter((c) => c.memberIds.includes(activeAccount.id)),
    [chats, activeAccount.id],
  );

  const archivedCount = useMemo(
    () => memberChats.filter((c) => activeAccount.archivedChatIds.includes(c.id)).length,
    [memberChats, activeAccount.archivedChatIds],
  );

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();

    const rows = memberChats
      .filter((c) => {
        const isArchived = activeAccount.archivedChatIds.includes(c.id);
        if (showArchived ? !isArchived : isArchived) return false;

        if (folder === 'personal' && c.type !== 'direct' && c.type !== 'saved') return false;
        if (folder === 'groups' && c.type !== 'group') return false;
        if (folder === 'channels' && c.type !== 'channel') return false;
        if (folder === 'unread' && getUnreadCountForChat(messages, c.id, activeAccount.id) === 0) {
          return false;
        }

        if (!q) return true;
        const display = getChatDisplay(c, activeAccount.id, accounts);
        if (display.title.toLowerCase().includes(q) || display.subtitle.toLowerCase().includes(q)) {
          return true;
        }
        return messages.some(
          (m) => m.chatId === c.id && m.text.toLowerCase().includes(q),
        );
      })
      .map((c) => {
        const chatMsgs = getChatMessages(messages, c.id);
        const lastMsg = chatMsgs[chatMsgs.length - 1];
        const unread = getUnreadCountForChat(messages, c.id, activeAccount.id);
        const pinned = activeAccount.pinnedChatIds.includes(c.id);
        const muted = activeAccount.mutedChatIds.includes(c.id);
        const draft = drafts[`${activeAccount.id}:${c.id}`] || '';
        return { chat: c, lastMsg, unread, pinned, muted, draft };
      });

    rows.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const ta = a.lastMsg?.createdAt ?? a.chat.createdAt;
      const tb = b.lastMsg?.createdAt ?? b.chat.createdAt;
      return tb - ta;
    });

    return rows;
  }, [memberChats, activeAccount, accounts, messages, search, folder, showArchived, drafts]);

  return (
    <section
      aria-label="Chats"
      className="relative flex flex-col w-full md:w-[320px] lg:w-[340px] h-full glass-panel border-r border-[var(--border-line)] shrink-0"
    >
      {/* Top header + search */}
      <div className="px-3 pt-3 pb-2 space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors shrink-0 cursor-pointer"
          >
            <Menu size={20} />
          </button>

          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats or messages"
              className="w-full h-9 pl-9 pr-8 rounded-full bg-[var(--bg-input)] border border-[var(--border-line)] text-[13px] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Active account identity line (unboxed metadata) */}
        <div className="flex items-center justify-between px-1.5 text-xs gap-2">
          <div className="flex items-center gap-1.5 min-w-0 text-[var(--text-muted)]">
            <span className="font-bold brand-text-glow tracking-tight shrink-0">VeloPulse</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[var(--text-main)] truncate">
              {activeAccount.name}
            </span>
            {isPlus && <PlusBadge icon={badgeIcon} size={13} />}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPlus}
              className="text-amber-500 hover:text-amber-400 hover:underline whitespace-nowrap shrink-0 font-semibold cursor-pointer transition-colors"
            >
              {isPlus ? 'Plus' : 'Get Plus'}
            </button>
            <button
              type="button"
              onClick={onOpenManager}
              className="font-mono-num text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 font-medium cursor-pointer"
            >
              ID {String(activeAccount.slot).padStart(2, '0')}
            </button>
          </div>
        </div>

        {/* Segmented folder tabs */}
        <div className="flex items-center gap-1 overflow-x-auto thin-scroll pb-0.5">
          {FOLDERS.map((f) => {
            const active = folder === f.id && !showArchived;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setShowArchived(false);
                  setFolder(f.id);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_0_0_1px_var(--accent-glow)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Archived chats switcher */}
      {(archivedCount > 0 || showArchived) && (
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className="flex items-center justify-between px-4 py-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] border-y border-[var(--border-line)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Archive size={15} />
            {showArchived ? 'Back to main chats' : 'Archived chats'}
          </span>
          {!showArchived && <span className="font-mono-num">{archivedCount}</span>}
        </button>
      )}

      {/* Scrollable chat list */}
      <div className="flex-1 overflow-y-auto thin-scroll py-1">
        {filteredChats.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--text-main)]">
              {search ? 'No matching chats' : showArchived ? 'No archived chats' : 'No conversations here yet'}
            </p>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {search
                ? 'Try a different name, username, or message keyword.'
                : 'Start a direct chat with any of your 20 IDs, or create a group or channel.'}
            </p>
            {!search && !showArchived && (
              <button
                type="button"
                onClick={onOpenNewChat}
                className="px-4 py-2 text-xs font-semibold rounded-lg sheen-btn cursor-pointer"
              >
                New Chat
              </button>
            )}
          </div>
        ) : (
          filteredChats.map(({ chat, lastMsg, unread, pinned, muted, draft }) => {
            const display = getChatDisplay(chat, activeAccount.id, accounts);
            const selected = chat.id === activeChatId;
            const lastSender = lastMsg
              ? accounts.find((a) => a.id === lastMsg.senderId)
              : undefined;
            const isOwnLast = lastMsg?.senderId === activeAccount.id;
            const readByOthers =
              !!lastMsg && lastMsg.readBy.some((id) => id !== activeAccount.id);

            let preview = 'No messages yet';
            if (draft) {
              preview = draft;
            } else if (lastMsg) {
              const body =
                lastMsg.text ||
                (lastMsg.attachment?.kind === 'image' ? 'Photo' : lastMsg.attachment?.name || 'Message');
              if (chat.type === 'group' && !isOwnLast && lastSender) {
                preview = `${lastSender.name.split(' ')[0]}: ${body}`;
              } else {
                preview = body;
              }
            }

            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={`w-[calc(100%-12px)] mx-1.5 mb-0.5 rounded-xl flex items-center gap-3 px-2.5 py-2.5 text-left transition-all cursor-pointer ${
                  selected
                    ? 'bg-[var(--bg-active)] text-[var(--text-main)] shadow-[inset_0_0_0_1px_var(--accent-glow)]'
                    : 'hover:bg-[var(--bg-hover)] text-[var(--text-main)]'
                }`}
              >
                <Avatar
                  name={display.title}
                  color={display.color}
                  dataUrl={display.avatarDataUrl}
                  chatType={chat.type}
                  size="lg"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0 text-[14px] font-semibold truncate">
                      <span className="truncate">{display.title}</span>
                      {muted && (
                        <VolumeX
                          size={13}
                          className={selected ? 'text-white/75 shrink-0' : 'text-[var(--text-muted)] shrink-0'}
                        />
                      )}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] shrink-0 flex items-center gap-1 ${
                        selected
                          ? 'text-[var(--text-main)]/80'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {isOwnLast && !draft && (
                        readByOthers ? (
                          <CheckCheck size={13} className="text-[var(--accent)]" />
                        ) : (
                          <Check size={13} />
                        )
                      )}
                      {lastMsg ? formatListTime(lastMsg.createdAt) : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span
                      className={`text-[13px] truncate ${
                        selected ? 'text-[var(--text-main)]/85' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {draft ? (
                        <>
                          <span className="text-red-400 font-medium">Draft: </span>
                          {draft}
                        </>
                      ) : (
                        preview
                      )}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {pinned && unread === 0 && (
                        <Pin size={13} className="text-[var(--text-muted)] rotate-45" />
                      )}
                      {unread > 0 && (
                        <span
                          className={`font-mono-num min-w-[20px] h-[20px] px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                            muted
                              ? 'bg-[var(--text-subtle)] text-white'
                              : 'sheen-btn'
                          }`}
                        >
                          {unread > 99 ? '99+' : unread}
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

      {/* Floating Compose Button */}
      <button
        type="button"
        onClick={onOpenNewChat}
        aria-label="New chat, group, or channel"
        title="New Chat / Group / Channel"
        className="absolute bottom-22 md:bottom-4 right-4 w-12 h-12 rounded-full sheen-btn flex items-center justify-center hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)] cursor-pointer"
      >
        <Edit3 size={19} />
      </button>
    </section>
  );
};
