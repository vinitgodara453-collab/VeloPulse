import React from 'react';
import { Crown, LayoutGrid, Plus, Settings } from 'lucide-react';
import type { Account, Chat, Message } from '../types';
import { APP_LOGO_URL, getUnreadCountForAccount } from '../store';
import { Avatar } from './Avatar';

interface AccountRailProps {
  accounts: Account[];
  maxAccounts: number;
  isPlus: boolean;
  activeAccountId: string;
  chats: Chat[];
  messages: Message[];
  onSelectAccount: (accountId: string) => void;
  onAddAccount: () => void;
  onOpenManager: () => void;
  onOpenPlus: () => void;
  onOpenSettings: () => void;
}

export const AccountRail: React.FC<AccountRailProps> = ({
  accounts,
  maxAccounts,
  isPlus,
  activeAccountId,
  chats,
  messages,
  onSelectAccount,
  onAddAccount,
  onOpenManager,
  onOpenPlus,
  onOpenSettings,
}) => {
  const canAdd = accounts.length < maxAccounts;
  const sorted = [...accounts].sort((a, b) => a.slot - b.slot);

  return (
    <aside
      aria-label="Workspace accounts"
      className="flex md:flex-col items-center bg-[var(--bg-rail)] border-b md:border-b-0 md:border-r border-[var(--border-line)] px-2 py-2 md:py-3 md:px-0 md:w-[74px] shrink-0 gap-2 overflow-x-auto md:overflow-x-hidden"
    >
      {/* VeloPulse Brand Mark */}
      <button
        type="button"
        onClick={onOpenManager}
        title={`VeloPulse — Manage ${maxAccounts} accounts`}
        className="flex flex-col items-center justify-center shrink-0 w-12 md:w-14 gap-1 rounded-xl py-1 hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
      >
        <img
          src={APP_LOGO_URL}
          alt="VeloPulse"
          className="w-9 h-9 rounded-xl object-cover shadow-sm"
        />
        <span className="font-mono-num text-[10px] font-semibold leading-none text-[var(--text-muted)] inline-flex items-center gap-0.5">
          <LayoutGrid size={9} />
          {accounts.length}/{maxAccounts}
        </span>
      </button>

      <div className="w-px h-7 md:w-8 md:h-px bg-[var(--border-line)] shrink-0" />

      {/* Scrollable list of up to 20/30 account avatars */}
      <div className="flex md:flex-col items-center gap-2 overflow-x-auto md:overflow-y-auto md:overflow-x-hidden flex-1 thin-scroll md:py-1 px-0.5 md:px-0 md:w-full">
        {sorted.map((acc) => {
          const isActive = acc.id === activeAccountId;
          const unread = getUnreadCountForAccount(chats, messages, acc.id);
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() => onSelectAccount(acc.id)}
              title={`${String(acc.slot).padStart(2, '0')}. ${acc.name} (@${acc.username})`}
              className="group relative flex flex-col items-center justify-center shrink-0 w-12 md:w-full py-0.5 focus-visible:outline-none cursor-pointer"
            >
              <div
                className={`relative rounded-full p-[2px] transition-all duration-150 ${
                  isActive
                    ? 'ring-2 ring-[var(--accent)] scale-[1.03]'
                    : 'opacity-85 hover:opacity-100 hover:scale-[1.04]'
                }`}
              >
                <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="md" />
                <span className="font-mono-num absolute -bottom-1 -left-1 min-w-[18px] h-[16px] px-1 rounded-full text-[9px] font-semibold flex items-center justify-center bg-[var(--bg-sidebar)] text-[var(--text-main)] border border-[var(--border-line)]">
                  {String(acc.slot).padStart(2, '0')}
                </span>
                {unread > 0 && (
                  <span className="font-mono-num absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center bg-[var(--accent)] text-white shadow-sm">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </div>
              <span
                className={`hidden md:block text-[10px] mt-1.5 max-w-[60px] truncate leading-tight ${
                  isActive ? 'text-[var(--text-main)] font-semibold' : 'text-[var(--text-muted)]'
                }`}
              >
                {acc.name.split(' ')[0]}
              </span>
            </button>
          );
        })}

        {canAdd && (
          <button
            type="button"
            onClick={onAddAccount}
            title={`Add new account (${maxAccounts - accounts.length} slots left)`}
            className="flex flex-col items-center justify-center shrink-0 w-11 h-11 rounded-full border border-dashed border-[var(--text-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer mt-0.5"
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      <div className="hidden md:block w-8 h-px bg-[var(--border-line)] shrink-0" />

      <button
        type="button"
        onClick={onOpenPlus}
        title={isPlus ? 'VeloPulse Plus (Active) — Theme Studio' : 'Upgrade to VeloPulse Plus'}
        className={`flex items-center justify-center shrink-0 w-10 h-10 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer ${
          isPlus
            ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
            : 'text-amber-500/80 hover:text-amber-400 hover:bg-amber-500/10'
        }`}
      >
        <Crown size={19} />
      </button>

      <button
        type="button"
        onClick={onOpenSettings}
        title="Settings & Backup"
        className="flex items-center justify-center shrink-0 w-10 h-10 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
      >
        <Settings size={19} />
      </button>
    </aside>
  );
};
