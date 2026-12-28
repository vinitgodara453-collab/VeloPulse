import React from 'react';
import { Crown, LayoutGrid, Lock, Plus, Settings, ShieldCheck } from 'lucide-react';
import type { Account, Chat, Message } from '../types';
import { APP_LOGO_URL, getUnreadCountForAccount } from '../store';
import { Avatar } from './Avatar';

interface AccountRailProps {
  accounts: Account[];
  maxAccounts: number;
  isPlus: boolean;
  passcodeEnabled: boolean;
  activeAccountId: string;
  chats: Chat[];
  messages: Message[];
  onSelectAccount: (accountId: string) => void;
  onAddAccount: () => void;
  onOpenManager: () => void;
  onOpenPlus: () => void;
  onOpenSecurity: () => void;
  onLockNow: () => void;
  onOpenSettings: () => void;
}

export const AccountRail: React.FC<AccountRailProps> = ({
  accounts,
  maxAccounts,
  isPlus,
  passcodeEnabled,
  activeAccountId,
  chats,
  messages,
  onSelectAccount,
  onAddAccount,
  onOpenManager,
  onOpenPlus,
  onOpenSecurity,
  onLockNow,
  onOpenSettings,
}) => {
  const canAdd = accounts.length < maxAccounts;
  const sorted = [...accounts].sort((a, b) => a.slot - b.slot);

  return (
    <aside
      aria-label="Workspace accounts"
      className="glass-rail flex md:flex-col items-center border-b md:border-b-0 md:border-r border-[var(--border-line)] px-2 py-2 md:py-3 md:px-0 md:w-[76px] shrink-0 gap-2 overflow-x-auto md:overflow-x-hidden"
    >
      {/* VeloPulse Luminous Brand Mark */}
      <button
        type="button"
        onClick={onOpenManager}
        title={`VeloPulse — Manage ${maxAccounts} accounts`}
        className="flex flex-col items-center justify-center shrink-0 w-12 md:w-14 gap-1.5 rounded-2xl py-1 hover:bg-[var(--bg-hover)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
      >
        <img
          src={APP_LOGO_URL}
          alt="VeloPulse"
          className="w-10 h-10 rounded-[13px] object-cover logo-halo transition-transform duration-150 hover:scale-105"
        />
        <span className="font-mono-num text-[10px] font-semibold leading-none text-[var(--text-muted)] inline-flex items-center gap-0.5">
          <LayoutGrid size={9} />
          {accounts.length}/{maxAccounts}
        </span>
      </button>

      <div className="w-px h-7 md:w-9 md:h-px bg-[var(--border-line)] shrink-0" />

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
              className="group relative flex flex-col items-center justify-center shrink-0 w-12 md:w-full py-1 focus-visible:outline-none cursor-pointer"
            >
              {/* Luminous active edge indicator */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-7 rounded-r-full"
                  style={{
                    backgroundImage: 'var(--accent-grad)',
                    boxShadow: '0 0 10px var(--accent-glow)',
                  }}
                />
              )}

              <div
                className={`relative rounded-full p-[2px] transition-all duration-150 ${
                  isActive
                    ? 'scale-[1.06]'
                    : 'opacity-80 hover:opacity-100 hover:scale-[1.05]'
                }`}
                style={
                  isActive
                    ? {
                        backgroundImage: 'var(--accent-grad)',
                        boxShadow: '0 0 14px var(--accent-glow)',
                      }
                    : undefined
                }
              >
                <div className={isActive ? 'rounded-full p-[1.5px] bg-[var(--bg-canvas)]' : ''}>
                  <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="md" />
                </div>
                <span className="font-mono-num absolute -bottom-1 -left-1 min-w-[18px] h-[16px] px-1 rounded-full text-[9px] font-semibold flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-main)] border border-[var(--border-line)] shadow-sm">
                  {String(acc.slot).padStart(2, '0')}
                </span>
                {unread > 0 && (
                  <span
                    className="font-mono-num absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center sheen-btn"
                  >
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
            className="flex flex-col items-center justify-center shrink-0 w-11 h-11 rounded-full border border-dashed border-[var(--text-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer mt-0.5"
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      <div className="hidden md:block w-9 h-px bg-[var(--border-line)] shrink-0" />

      <button
        type="button"
        onClick={onOpenPlus}
        title={isPlus ? 'VeloPulse Plus (Active) — Theme Studio' : 'Upgrade to VeloPulse Plus'}
        className={`flex items-center justify-center shrink-0 w-10 h-10 rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer ${
          isPlus
            ? 'bg-gradient-to-br from-amber-500/25 to-yellow-400/15 text-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.28)] border border-amber-400/35'
            : 'text-amber-500/85 hover:text-amber-400 hover:bg-amber-500/10'
        }`}
      >
        <Crown size={19} />
      </button>

      {passcodeEnabled && (
        <button
          type="button"
          onClick={onLockNow}
          title="Lock VeloPulse"
          className="flex items-center justify-center shrink-0 w-10 h-10 rounded-xl text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
        >
          <Lock size={18} />
        </button>
      )}

      <button
        type="button"
        onClick={onOpenSecurity}
        title="Privacy & Security"
        className="flex items-center justify-center shrink-0 w-10 h-10 rounded-xl text-emerald-400/90 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
      >
        <ShieldCheck size={19} />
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
