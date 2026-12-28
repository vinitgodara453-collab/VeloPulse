import React, { useRef, useState } from 'react';
import {
  Camera,
  ChevronRight,
  Crown,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  MoreVertical,
  Newspaper,
  PieChart,
  Plus,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import type { Account, Chat, Message } from '../types';
import { getUnreadCountForAccount } from '../store';
import { Avatar } from './Avatar';

interface SettingsHubProps {
  accounts: Account[];
  activeAccount: Account;
  maxAccounts: number;
  isPlus: boolean;
  passcodeEnabled: boolean;
  verifiedEmail: string;
  chats: Chat[];
  messages: Message[];
  totalUnread: number;
  onSelectAccount: (accountId: string) => void;
  onAddAccount: () => void;
  onEditAccount: (acc: Account) => void;
  onUpdateAvatar: (accountId: string, dataUrl: string) => void;
  onOpenManager: () => void;
  onOpenChatSettings: () => void;
  onOpenSecurity: () => void;
  onOpenStorage: () => void;
  onOpenPlus: () => void;
  onLockNow: () => void;
  onSignOut: () => void;
  onGoChats: () => void;
  onGoNews: () => void;
  onGoProfile: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsHub: React.FC<SettingsHubProps> = ({
  accounts,
  activeAccount,
  maxAccounts,
  isPlus,
  passcodeEnabled,
  verifiedEmail,
  chats,
  messages,
  totalUnread,
  onSelectAccount,
  onAddAccount,
  onEditAccount,
  onUpdateAvatar,
  onOpenManager,
  onOpenChatSettings,
  onOpenSecurity,
  onOpenStorage,
  onOpenPlus,
  onLockNow,
  onSignOut,
  onGoChats,
  onGoNews,
  onGoProfile,
  onNotify,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const sorted = [...accounts].sort((a, b) => a.slot - b.slot);
  const q = query.trim().toLowerCase();

  const filteredAccounts = q
    ? sorted.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.username.toLowerCase().includes(q) ||
          a.phoneLabel.toLowerCase().includes(q),
      )
    : sorted;

  const menuItems = [
    {
      id: 'account',
      title: 'Account',
      subtitle: 'Country code, Username, Bio',
      icon: UserIcon,
      bg: 'bg-[#1b9df0]',
      onClick: () => onEditAccount(activeAccount),
    },
    {
      id: 'chat',
      title: 'Chat Settings',
      subtitle: 'Wallpaper, Night Mode, Bubbles',
      icon: MessageSquare,
      bg: 'bg-[#f5a623]',
      onClick: onOpenChatSettings,
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      subtitle: passcodeEnabled ? 'Passcode Lock On, Devices, Sessions' : 'App Lock, Devices, Passcode',
      icon: KeyRound,
      bg: 'bg-[#2fb344]',
      onClick: onOpenSecurity,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'Badges, Mute controls, Alerts',
      icon: Volume2,
      bg: 'bg-[#ee4b4b]',
      onClick: () => onNotify('Unread badges & per-chat mute are active on all accounts.'),
    },
    {
      id: 'storage',
      title: 'Data and Storage',
      subtitle: 'Export JSON, Cloud Sync, Reset',
      icon: PieChart,
      bg: 'bg-[#3b82f6]',
      onClick: onOpenStorage,
    },
    {
      id: 'plus',
      title: 'VeloPulse Plus',
      subtitle: isPlus ? 'Active · Theme Studio & 30 IDs' : '₹259/mo or ₹1,300/yr · Themes & 30 IDs',
      icon: Crown,
      bg: 'bg-gradient-to-br from-amber-400 to-orange-500',
      onClick: onOpenPlus,
    },
  ].filter((item) => {
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q)
    );
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 800 * 1024) {
      onNotify('Choose a profile photo under 800 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateAvatar(activeAccount.id, reader.result);
        onNotify('Profile photo updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative flex-1 h-full flex flex-col bg-[#0f1722] dark:bg-[#0d141e] text-[var(--text-main)] overflow-hidden">
      {/* Subtle top ambient sheen matching screenshot mood */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[480px] h-[220px] rounded-full bg-sky-500/10 blur-3xl"
      />

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scroll pb-28">
        <div className="max-w-lg mx-auto px-4 pt-4 space-y-5">
          {/* Top floating circular utility row */}
          <div className="relative flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Profile QR card"
              className="w-11 h-11 rounded-full bg-[var(--bg-sidebar)]/85 border border-[var(--border-line)] backdrop-blur-md flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-hover)] shadow-md cursor-pointer"
            >
              <QrCode size={19} />
            </button>

            <div className="flex items-center gap-1 px-1.5 h-11 rounded-full bg-[var(--bg-sidebar)]/85 border border-[var(--border-line)] backdrop-blur-md shadow-md">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  setQuery('');
                }}
                aria-label="Search accounts or settings"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                {searchOpen ? <X size={18} /> : <Search size={18} />}
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="More options"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <MoreVertical size={18} />
              </button>
            </div>

            {menuOpen && (
              <div
                onClick={() => setMenuOpen(false)}
                className="absolute right-0 top-13 z-30 w-52 rounded-2xl glass-card p-1.5 space-y-0.5 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={onOpenManager}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  Manage All IDs ({accounts.length}/{maxAccounts})
                </button>
                {passcodeEnabled && (
                  <button
                    type="button"
                    onClick={onLockNow}
                    className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                  >
                    <Lock size={13} />
                    Lock App Now
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut size={13} />
                  Sign Out Safely
                </button>
              </div>
            )}
          </div>

          {/* Optional search bar */}
          {searchOpen && (
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search accounts, handles, or settings..."
              className="w-full h-11 px-4 rounded-2xl bg-[var(--bg-sidebar)] border border-[var(--border-line)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          )}

          {/* Hero Profile Avatar + Floating Camera + Name/Phone/Handle */}
          <div className="relative flex flex-col items-center text-center pt-1 pb-2">
            <div className="relative">
              <div className="w-[104px] h-[104px] rounded-full overflow-hidden ring-2 ring-white/10 shadow-2xl">
                <Avatar
                  name={activeAccount.name}
                  color={activeAccount.color}
                  dataUrl={activeAccount.avatarDataUrl}
                  size="xl"
                  className="!w-full !h-full !text-3xl"
                />
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#1b9df0] hover:bg-[#33abff] text-white border-2 border-[#0f1722] flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
              >
                <Camera size={16} />
              </button>
            </div>

            <h1 className="mt-4 text-xl font-bold tracking-tight text-white max-w-[90%] truncate">
              {activeAccount.name}
            </h1>
            <p className="font-mono-num text-[13px] text-slate-400 mt-0.5 max-w-[95%] truncate">
              {activeAccount.phoneLabel || `ID ${String(activeAccount.slot).padStart(2, '0')}`} · @{activeAccount.username}
            </p>
          </div>

          {/* Telegram-style Accounts Card */}
          <div className="rounded-3xl bg-[#16202e]/95 border border-white/[0.06] shadow-xl overflow-hidden">
            <div className="px-5 pt-4 pb-2 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#5bb7f7]">Accounts</span>
              <span className="font-mono-num text-[11px] text-slate-400">
                {accounts.length}/{maxAccounts}
              </span>
            </div>

            <div className="divide-y divide-white/[0.04]">
              {filteredAccounts.map((acc) => {
                const isActive = acc.id === activeAccount.id;
                const unread = getUnreadCountForAccount(chats, messages, acc.id);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onSelectAccount(acc.id);
                      onGoChats();
                    }}
                    className={`w-full px-5 py-3 flex items-center gap-3.5 text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-[#1f9cf0]/12' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <Avatar
                      name={acc.name}
                      color={acc.color}
                      dataUrl={acc.avatarDataUrl}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-white truncate flex items-center gap-2">
                        <span className="truncate">{acc.name}</span>
                        {isActive && (
                          <span className="text-[10px] font-semibold text-[#5bb7f7] shrink-0">
                            Active
                          </span>
                        )}
                      </p>
                      <p className="font-mono-num text-[11px] text-slate-400 truncate mt-0.5">
                        {acc.phoneLabel || `ID ${String(acc.slot).padStart(2, '0')}`} · @{acc.username}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {unread > 0 && (
                        <span className="font-mono-num min-w-[24px] h-[22px] px-2 rounded-full bg-[#1b9df0] text-white text-[12px] font-bold flex items-center justify-center shadow-[0_0_12px_rgba(27,157,240,0.4)]">
                          {unread > 999 ? '999+' : unread}
                        </span>
                      )}
                      <ChevronRight size={17} className="text-slate-500" />
                    </div>
                  </button>
                );
              })}

              {accounts.length < maxAccounts && (
                <button
                  type="button"
                  onClick={onAddAccount}
                  className="w-full px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-[#1b9df0]/15 text-[#5bb7f7] flex items-center justify-center shrink-0">
                    <Plus size={19} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-[#5bb7f7]">Add Account</p>
                    <p className="text-[11px] text-slate-400">
                      Choose from 70+ country codes ({maxAccounts - accounts.length} slots left)
                    </p>
                  </div>
                </button>
              )}
            </div>

            <div className="px-5 py-2.5 bg-white/[0.02] border-t border-white/[0.05] flex items-center gap-2 text-[11px] text-emerald-400/90">
              <ShieldCheck size={14} className="shrink-0" />
              <span className="truncate">
                Only you have access · Locked to {verifiedEmail}
              </span>
            </div>
          </div>

          {/* Telegram-style Settings Menu Card */}
          <div className="rounded-3xl bg-[#16202e]/95 border border-white/[0.06] shadow-xl overflow-hidden divide-y divide-white/[0.04]">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full px-5 py-3.5 flex items-center gap-4 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-full ${item.bg} text-white flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <Icon size={19} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-white leading-tight">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-slate-400 mt-0.5 truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <ChevronRight size={17} className="text-slate-600 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Glass Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-28px)] max-w-[440px] h-[64px] rounded-full bg-[#15202e]/90 border border-white/[0.09] backdrop-blur-xl shadow-[0_14px_38px_rgba(0,0,0,0.5)] px-2 grid grid-cols-4 items-center gap-1 z-20"
      >
        <button
          type="button"
          onClick={onGoNews}
          className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <Newspaper size={20} />
          <span className="text-[11px] font-medium leading-none">News</span>
        </button>

        <button
          type="button"
          onClick={onGoChats}
          className="relative h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <span className="relative">
            <MessageSquare size={20} />
            {totalUnread > 0 && (
              <span className="font-mono-num absolute -top-2 -right-3.5 min-w-[18px] h-[16px] px-1 rounded-full bg-[#1b9df0] text-white text-[10px] font-bold flex items-center justify-center">
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </span>
          <span className="text-[11px] font-medium leading-none">Chats</span>
        </button>

        <button
          type="button"
          aria-current="page"
          className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 bg-[#1b9df0]/18 text-[#5bb7f7] cursor-pointer"
        >
          <Settings size={20} />
          <span className="text-[11px] font-semibold leading-none">Settings</span>
        </button>

        <button
          type="button"
          onClick={onGoProfile}
          className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full overflow-hidden ring-1 ring-white/20">
            <Avatar
              name={activeAccount.name}
              color={activeAccount.color}
              dataUrl={activeAccount.avatarDataUrl}
              className="!w-full !h-full !text-[10px]"
            />
          </span>
          <span className="text-[11px] font-medium leading-none">Profile</span>
        </button>
      </nav>

      {/* Clean Profile Card / Handle Modal */}
      {qrOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setQrOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl glass-card p-6 text-center space-y-4"
          >
            <div className="w-16 h-16 mx-auto rounded-full overflow-hidden ring-2 ring-[var(--accent)]">
              <Avatar
                name={activeAccount.name}
                color={activeAccount.color}
                dataUrl={activeAccount.avatarDataUrl}
                size="xl"
                className="!w-full !h-full !text-xl"
              />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{activeAccount.name}</h3>
              <p className="font-mono-num text-xs text-[#5bb7f7] mt-0.5">@{activeAccount.username}</p>
              <p className="font-mono-num text-[11px] text-slate-400 mt-1">{activeAccount.phoneLabel}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/95 mx-auto w-40 h-40 grid grid-cols-5 grid-rows-5 gap-1.5">
              {Array.from({ length: 25 }).map((_, i) => (
                <span
                  key={i}
                  className={`rounded-sm ${
                    (i * 7 + activeAccount.slot * 3) % 3 !== 0 ? 'bg-slate-900' : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] text-slate-400">
              Private VeloPulse workspace card · Visible only to you.
            </p>
            <button
              type="button"
              onClick={() => setQrOpen(false)}
              className="w-full py-2.5 rounded-xl sheen-btn text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
