import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRightLeft,
  Download,
  Pin,
  Trash2,
  UserMinus,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Account, Chat, Message } from '../types';
import { downloadJson, formatTime, getChatDisplay } from '../store';
import { Avatar } from './Avatar';

interface InfoDrawerProps {
  chat: Chat;
  activeAccount: Account;
  accounts: Account[];
  messages: Message[];
  isMuted: boolean;
  isArchived: boolean;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onSwitchAccount: (accountId: string) => void;
  onAddMember: (chatId: string, accountId: string) => void;
  onRemoveMember: (chatId: string, accountId: string) => void;
  onClearHistory: (chatId: string) => void;
  onJumpToMessage: (messageId: string) => void;
  onOpenImage: (dataUrl: string, title: string) => void;
}

export const InfoDrawer: React.FC<InfoDrawerProps> = ({
  chat,
  activeAccount,
  accounts,
  messages,
  isMuted,
  isArchived,
  onClose,
  onToggleMute,
  onToggleArchive,
  onSwitchAccount,
  onAddMember,
  onRemoveMember,
  onClearHistory,
  onJumpToMessage,
  onOpenImage,
}) => {
  const [tab, setTab] = useState<'members' | 'media' | 'pins'>('members');
  const display = getChatDisplay(chat, activeAccount.id, accounts);

  const members = useMemo(
    () =>
      chat.memberIds
        .map((id) => accounts.find((a) => a.id === id))
        .filter((a): a is Account => Boolean(a)),
    [chat.memberIds, accounts],
  );

  const nonMembers = useMemo(
    () => accounts.filter((a) => !chat.memberIds.includes(a.id)),
    [accounts, chat.memberIds],
  );

  const mediaItems = useMemo(
    () => messages.filter((m) => m.attachment?.kind === 'image'),
    [messages],
  );

  const pinnedMsg = chat.pinnedMessageId
    ? messages.find((m) => m.id === chat.pinnedMessageId)
    : undefined;

  const canManageMembers =
    (chat.type === 'group' || chat.type === 'channel') &&
    chat.adminIds.includes(activeAccount.id);

  return (
    <aside
      aria-label="Chat info"
      className="w-full lg:w-[300px] h-full glass-panel border-l border-[var(--border-line)] flex flex-col shrink-0 overflow-hidden"
    >
      {/* Header */}
      <div className="h-[60px] px-4 flex items-center justify-between glass-header shrink-0">
        <h2 className="text-sm font-semibold text-[var(--text-main)]">
          {chat.type === 'channel'
            ? 'Channel Info'
            : chat.type === 'group'
              ? 'Group Info'
              : chat.type === 'saved'
                ? 'Saved Info'
                : 'Profile Info'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close info panel"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll">
        {/* Identity section */}
        <div className="relative p-5 flex flex-col items-center text-center border-b border-[var(--border-line)] overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-10 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full blur-3xl opacity-30 pointer-events-none"
            style={{ background: 'var(--accent-grad)' }}
          />
          <div className="relative rounded-full p-1" style={{ boxShadow: '0 0 24px var(--accent-glow)' }}>
            <Avatar
              name={display.title}
              color={display.color}
              dataUrl={display.avatarDataUrl}
              chatType={chat.type}
              size="xl"
            />
          </div>
          <h3 className="relative mt-3 text-base font-semibold text-[var(--text-main)]">{display.title}</h3>
          <p className="relative text-xs text-[var(--text-muted)] mt-0.5">{display.subtitle}</p>
          {(chat.description || display.peer?.bio) && (
            <p className="relative text-xs text-[var(--text-muted)] mt-3 leading-relaxed">
              {display.peer?.bio || chat.description}
            </p>
          )}

          {display.peer && (
            <button
              type="button"
              onClick={() => onSwitchAccount(display.peer!.id)}
              className="relative mt-4 w-full py-2.5 px-3 rounded-xl sheen-btn text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowRightLeft size={14} />
              Switch to @{display.peer.username}
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="py-2 border-b border-[var(--border-line)]">
          <button
            type="button"
            onClick={onToggleMute}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            {isMuted ? <Volume2 size={17} className="text-[var(--text-muted)]" /> : <VolumeX size={17} className="text-[var(--text-muted)]" />}
            <span>{isMuted ? 'Unmute notifications' : 'Mute notifications'}</span>
          </button>

          {chat.type !== 'saved' && (
            <button
              type="button"
              onClick={onToggleArchive}
              className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <Archive size={17} className="text-[var(--text-muted)]" />
              <span>{isArchived ? 'Move out of Archive' : 'Archive chat'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              downloadJson(`${display.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_chat.json`, {
                chat,
                messages,
              })
            }
            className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <Download size={17} className="text-[var(--text-muted)]" />
            <span>Export chat JSON</span>
          </button>

          <button
            type="button"
            onClick={() => onClearHistory(chat.id)}
            className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-red-400 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <Trash2 size={17} />
            <span>Clear message history</span>
          </button>
        </div>

        {/* Content tabs */}
        <div className="flex border-b border-[var(--border-line)]">
          {(
            [
              { id: 'members', label: `Members (${members.length})` },
              { id: 'media', label: `Media (${mediaItems.length})` },
              { id: 'pins', label: 'Pinned' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab body */}
        <div className="p-3">
          {tab === 'members' && (
            <div className="space-y-1">
              {members.map((m) => {
                const isAdmin = chat.adminIds.includes(m.id);
                const isSelf = m.id === activeAccount.id;
                return (
                  <div
                    key={m.id}
                    className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-[var(--bg-hover)]"
                  >
                    <Avatar name={m.name} color={m.color} dataUrl={m.avatarDataUrl} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                        {m.name} {isSelf ? '(You)' : ''}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        @{m.username} {isAdmin && (chat.type === 'group' || chat.type === 'channel') ? '· Admin' : ''}
                      </p>
                    </div>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => onSwitchAccount(m.id)}
                        title={`Switch to ${m.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                      >
                        <ArrowRightLeft size={13} />
                      </button>
                    )}
                    {canManageMembers && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(chat.id, m.id)}
                        title={`Remove ${m.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                      >
                        <UserMinus size={13} />
                      </button>
                    )}
                  </div>
                );
              })}

              {canManageMembers && nonMembers.length > 0 && (
                <div className="pt-3 mt-3 border-t border-[var(--border-line)]">
                  <p className="px-2 text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
                    Add your other IDs
                  </p>
                  {nonMembers.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-hover)]"
                    >
                      <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="xs" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[var(--text-main)] truncate">{acc.name}</p>
                        <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          ID {String(acc.slot).padStart(2, '0')} · @{acc.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAddMember(chat.id, acc.id)}
                        title={`Add ${acc.name}`}
                        className="p-1.5 rounded-lg text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                      >
                        <UserPlus size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'media' && (
            mediaItems.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-8">
                Shared photos will appear here.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {mediaItems.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenImage(m.attachment!.dataUrl, m.attachment!.name)}
                    className="aspect-square rounded-lg overflow-hidden bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <img
                      src={m.attachment!.dataUrl}
                      alt={m.attachment!.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )
          )}

          {tab === 'pins' && (
            !pinnedMsg ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-8">
                No pinned message yet.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => onJumpToMessage(pinnedMsg.id)}
                className="w-full text-left p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent)] mb-1">
                  <Pin size={12} />
                  Pinned · {formatTime(pinnedMsg.createdAt)}
                </div>
                <p className="text-xs text-[var(--text-main)] line-clamp-4">{pinnedMsg.text}</p>
              </button>
            )
          )}
        </div>
      </div>
    </aside>
  );
};
