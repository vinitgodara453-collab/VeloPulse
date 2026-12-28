import React, { useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Camera,
  Crown,
  Download,
  Megaphone,
  Moon,
  Plus,
  RotateCcw,
  Send,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { Account, AppSettings, Chat, Message, WallpaperMode } from '../types';
import { PLUS_MONTHLY_PRICE, PLUS_YEARLY_PRICE } from '../types';
import { AVATAR_COLORS, WALLPAPER_OPTIONS, formatInr, getChatDisplay, sanitizeHandle } from '../store';
import { COUNTRIES } from '../countries';
import { Avatar } from './Avatar';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, subtitle, onClose, wide, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className={`w-full ${
        wide ? 'max-w-2xl' : 'max-w-md'
      } max-h-[88vh] flex flex-col rounded-3xl glass-card shadow-2xl overflow-hidden`}
    >
      <div className="px-5 py-4 glass-header flex items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-main)]">{title}</h2>
          {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto thin-scroll p-5">{children}</div>
    </div>
  </div>
);

/* ---------- 1. Add / Edit Account Modal ---------- */
interface AccountFormModalProps {
  initial?: Account;
  nextSlot: number;
  maxAccounts: number;
  onClose: () => void;
  onSave: (data: {
    name: string;
    username: string;
    phoneLabel: string;
    bio: string;
    color: string;
    avatarDataUrl?: string;
  }) => void;
}

export const AccountFormModal: React.FC<AccountFormModalProps> = ({
  initial,
  nextSlot,
  maxAccounts,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name || '');
  const [username, setUsername] = useState(initial?.username || '');
  const [countryCode, setCountryCode] = useState('IN');
  const [countryQuery, setCountryQuery] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [phoneLabel, setPhoneLabel] = useState(
    initial?.phoneLabel || '',
  );
  const [bio, setBio] = useState(initial?.bio || '');
  const [color, setColor] = useState(
    initial?.color || AVATAR_COLORS[(nextSlot - 1) % AVATAR_COLORS.length],
  );
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(initial?.avatarDataUrl);
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
  const filteredCountries = COUNTRIES.filter((c) => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.dial.includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || file.size > 800 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || `Account ${nextSlot}`;
    const finalHandle = sanitizeHandle(username || finalName);
    const trimmedLabel = phoneLabel.trim();
    const formattedLabel = trimmedLabel
      ? trimmedLabel.startsWith(selectedCountry.flag) || trimmedLabel.startsWith('+')
        ? trimmedLabel
        : `${selectedCountry.flag} ${selectedCountry.dial} ${trimmedLabel}`
      : `${selectedCountry.flag} ${selectedCountry.name} (${selectedCountry.dial})`;
    onSave({
      name: finalName,
      username: finalHandle,
      phoneLabel: formattedLabel.slice(0, 60),
      bio: bio.trim(),
      color,
      avatarDataUrl,
    });
  };

  return (
    <ModalShell
      title={initial ? `Edit ID ${String(initial.slot).padStart(2, '0')}` : `Add New ID (${nextSlot}/${maxAccounts})`}
      subtitle="Protected under your verified VeloPulse login. No extra OTP required."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar name={name || `ID ${nextSlot}`} color={color} dataUrl={avatarDataUrl} size="xl" />
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="Upload avatar photo"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow cursor-pointer"
            >
              <Camera size={13} />
            </button>
          </div>
          <div className="flex-1">
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Avatar color</p>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                    color === c ? 'ring-2 ring-offset-2 ring-[var(--text-main)] scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--text-muted)]">Display name</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sales Desk"
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--text-muted)]">Username handle</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. sales_desk"
            className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] text-sm font-mono-num text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>

        <div className="space-y-1.5 relative">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Country code & region label (safe tag · no OTP)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowCountryPicker((v) => !v)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-mono-num text-[var(--text-main)] flex items-center gap-1.5 shrink-0 hover:border-[var(--accent)] cursor-pointer"
            >
              <span>{selectedCountry.flag}</span>
              <span>{selectedCountry.dial}</span>
            </button>
            <input
              type="text"
              value={phoneLabel}
              onChange={(e) => setPhoneLabel(e.target.value)}
              placeholder={`e.g. ${selectedCountry.name} Line ${String(nextSlot).padStart(2, '0')}`}
              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
          {showCountryPicker && (
            <div className="mt-1.5 rounded-2xl border border-[var(--border-line)] bg-[var(--bg-surface)] p-2 space-y-2 shadow-xl">
              <input
                type="text"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder="Search country or code (+91, +1, +44...)"
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-input)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
              <div className="max-h-40 overflow-y-auto thin-scroll space-y-0.5">
                {filteredCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCountryCode(c.code);
                      setShowCountryPicker(false);
                      setCountryQuery('');
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs hover:bg-[var(--bg-hover)] cursor-pointer ${
                      c.code === countryCode
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'text-[var(--text-main)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span>{c.flag}</span>
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono-num shrink-0">{c.dial}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[var(--text-muted)]">Bio (optional)</span>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Short note about what this ID is used for"
            className="w-full p-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            {initial ? 'Save Changes' : 'Add Account'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------- 2. 20-IDs Manager & Broadcast Modal ---------- */
interface AccountManagerModalProps {
  accounts: Account[];
  maxAccounts: number;
  activeAccountId: string;
  onClose: () => void;
  onSwitchAccount: (id: string) => void;
  onAddNew: () => void;
  onEditAccount: (acc: Account) => void;
  onDeleteAccount: (id: string) => void;
  onAutoFillTwenty: () => void;
  onBroadcastFromActive: (targetIds: string[], text: string) => void;
}

export const AccountManagerModal: React.FC<AccountManagerModalProps> = ({
  accounts,
  maxAccounts,
  activeAccountId,
  onClose,
  onSwitchAccount,
  onAddNew,
  onEditAccount,
  onDeleteAccount,
  onAutoFillTwenty,
  onBroadcastFromActive,
}) => {
  const [tab, setTab] = useState<'ids' | 'broadcast'>('ids');
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [broadcastText, setBroadcastText] = useState('');
  const remaining = maxAccounts - accounts.length;
  const sorted = [...accounts].sort((a, b) => a.slot - b.slot);
  const others = sorted.filter((a) => a.id !== activeAccountId);

  const toggleTarget = (id: string) => {
    setSelectedTargets((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <ModalShell
      wide
      title={`Manage Accounts (${accounts.length}/${maxAccounts})`}
      subtitle="Add, switch, edit, or broadcast messages across your local workspace IDs."
      onClose={onClose}
    >
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--border-line)]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-input)]">
          <button
            type="button"
            onClick={() => setTab('ids')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'ids'
                ? 'bg-[var(--bg-sidebar)] text-[var(--text-main)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            All IDs ({accounts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('broadcast')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'broadcast'
                ? 'bg-[var(--bg-sidebar)] text-[var(--text-main)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Multi-ID Send
          </button>
        </div>

        {tab === 'ids' && remaining > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAutoFillTwenty}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              Fill All {maxAccounts} IDs (+{remaining})
            </button>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
            >
              <Plus size={14} />
              Add ID
            </button>
          </div>
        )}
      </div>

      {tab === 'ids' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {sorted.map((acc) => {
            const isActive = acc.id === activeAccountId;
            return (
              <div
                key={acc.id}
                className={`p-3 rounded-xl border transition-colors flex items-center gap-3 ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-line)] bg-[var(--bg-surface)]'
                }`}
              >
                <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-main)] truncate">
                    {String(acc.slot).padStart(2, '0')}. {acc.name}
                  </p>
                  <p className="font-mono-num text-[11px] text-[var(--text-muted)] truncate">
                    @{acc.username} · {acc.phoneLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchAccount(acc.id);
                        onClose();
                      }}
                      title="Switch to this ID"
                      className="p-1.5 rounded-lg text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                    >
                      <ArrowRightLeft size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditAccount(acc)}
                    className="px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    Edit
                  </button>
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      title="Remove ID"
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              Select target IDs to send a direct message from your active account:
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedTargets(
                  selectedTargets.length === others.length ? [] : others.map((a) => a.id),
                )
              }
              className="text-[var(--accent)] font-medium hover:underline cursor-pointer"
            >
              {selectedTargets.length === others.length ? 'Clear all' : 'Select all'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[200px] overflow-y-auto thin-scroll">
            {others.map((acc) => {
              const checked = selectedTargets.includes(acc.id);
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => toggleTarget(acc.id)}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    checked
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-line)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="xs" />
                  <span className="text-xs font-medium text-[var(--text-main)] truncate">
                    {acc.name}
                  </span>
                </button>
              );
            })}
          </div>

          <textarea
            rows={3}
            value={broadcastText}
            onChange={(e) => setBroadcastText(e.target.value)}
            placeholder="Write a message to deliver to all selected IDs..."
            className="w-full p-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={selectedTargets.length === 0 || !broadcastText.trim()}
              onClick={() => {
                onBroadcastFromActive(selectedTargets, broadcastText.trim());
                setBroadcastText('');
                setSelectedTargets([]);
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 cursor-pointer"
            >
              <Send size={14} />
              Send to {selectedTargets.length} ID{selectedTargets.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};

/* ---------- 3. New Chat / Group / Channel Modal ---------- */
interface NewChatModalProps {
  accounts: Account[];
  activeAccountId: string;
  onClose: () => void;
  onStartDirect: (peerId: string) => void;
  onOpenSaved: () => void;
  onCreateRoom: (type: 'group' | 'channel', title: string, description: string, memberIds: string[]) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  accounts,
  activeAccountId,
  onClose,
  onStartDirect,
  onOpenSaved,
  onCreateRoom,
}) => {
  const [mode, setMode] = useState<'direct' | 'group' | 'channel'>('direct');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const others = accounts.filter((a) => a.id !== activeAccountId);
  const [members, setMembers] = useState<string[]>(others.map((a) => a.id));

  const toggleMember = (id: string) => {
    setMembers((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <ModalShell title="New Conversation" onClose={onClose}>
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-input)] mb-4">
        {(
          [
            { id: 'direct', label: 'Direct Chat' },
            { id: 'group', label: 'New Group' },
            { id: 'channel', label: 'New Channel' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              mode === m.id
                ? 'bg-[var(--bg-sidebar)] text-[var(--text-main)] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'direct' ? (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenSaved();
              onClose();
            }}
            className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-left cursor-pointer"
          >
            <Avatar name="Saved" color="#2481cc" chatType="saved" size="sm" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">Saved Messages</p>
              <p className="text-xs text-[var(--text-muted)]">Private notes for this ID</p>
            </div>
          </button>
          <div className="h-px bg-[var(--border-line)] my-2" />
          {others.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => {
                onStartDirect(acc.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-left cursor-pointer"
            >
              <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-main)] truncate">
                  {String(acc.slot).padStart(2, '0')}. {acc.name}
                </p>
                <p className="font-mono-num text-xs text-[var(--text-muted)] truncate">
                  @{acc.username}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onCreateRoom(mode, title.trim(), desc.trim(), [activeAccountId, ...members]);
            onClose();
          }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            {mode === 'group' ? <Users size={15} /> : <Megaphone size={15} />}
            <span>
              {mode === 'group'
                ? 'All selected IDs can send messages and react.'
                : 'Only your active ID (admin) can publish posts.'}
            </span>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {mode === 'group' ? 'Group name' : 'Channel name'}
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={mode === 'group' ? 'e.g. Sales Team' : 'e.g. Price Alerts'}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--text-muted)]">Description (optional)</span>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="What is this space about?"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </label>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-[var(--text-muted)]">
                Include workspace IDs ({members.length}/{others.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setMembers(members.length === others.length ? [] : others.map((a) => a.id))
                }
                className="text-[var(--accent)] hover:underline cursor-pointer"
              >
                {members.length === others.length ? 'Clear' : 'Add all'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-[180px] overflow-y-auto thin-scroll">
              {others.map((acc) => {
                const picked = members.includes(acc.id);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => toggleMember(acc.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left cursor-pointer ${
                      picked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-line)]'
                    }`}
                  >
                    <Avatar name={acc.name} color={acc.color} dataUrl={acc.avatarDataUrl} size="xs" />
                    <span className="text-xs text-[var(--text-main)] truncate">{acc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Create {mode === 'group' ? 'Group' : 'Channel'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
};

/* ---------- 4. Forward Message Modal ---------- */
interface ForwardModalProps {
  message: Message;
  chats: Chat[];
  activeAccountId: string;
  accounts: Account[];
  onClose: () => void;
  onForwardToChat: (targetChatId: string) => void;
}

export const ForwardModal: React.FC<ForwardModalProps> = ({
  message,
  chats,
  activeAccountId,
  accounts,
  onClose,
  onForwardToChat,
}) => {
  const memberChats = chats.filter((c) => c.memberIds.includes(activeAccountId));
  return (
    <ModalShell
      title="Forward Message"
      subtitle={message.text ? `"${message.text.slice(0, 60)}"` : message.attachment?.name}
      onClose={onClose}
    >
      <div className="space-y-1.5">
        {memberChats.map((c) => {
          const d = getChatDisplay(c, activeAccountId, accounts);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onForwardToChat(c.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-left cursor-pointer"
            >
              <Avatar name={d.title} color={d.color} dataUrl={d.avatarDataUrl} chatType={c.type} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-main)] truncate">{d.title}</p>
                <p className="text-xs text-[var(--text-muted)] truncate">{d.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
};

/* ---------- 5. Settings & Backup Modal ---------- */
interface SettingsModalProps {
  settings: AppSettings;
  isPlus: boolean;
  onClose: () => void;
  onOpenPlus: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetWorkspace: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isPlus,
  onClose,
  onOpenPlus,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onResetWorkspace,
}) => {
  const importRef = useRef<HTMLInputElement>(null);

  return (
    <ModalShell title="Settings & Local Backup" onClose={onClose}>
      <div className="space-y-5">
        {/* VeloPulse Plus Banner */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenPlus();
          }}
          className="w-full p-3.5 rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Crown size={20} className="text-amber-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-main)]">
                {isPlus ? 'VeloPulse Plus · Active' : 'Upgrade to VeloPulse Plus'}
              </p>
              <p className="font-mono-num text-xs text-[var(--text-muted)] truncate">
                {isPlus
                  ? 'Open Theme Studio, Wallpapers & Badge'
                  : `${formatInr(PLUS_MONTHLY_PRICE)}/mo · ${formatInr(PLUS_YEARLY_PRICE)}/yr (Save 58%)`}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-amber-500 shrink-0">
            {isPlus ? 'Customize' : 'View'}
          </span>
        </button>

        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Appearance</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                settings.theme === 'dark'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-line)] text-[var(--text-main)]'
              }`}
            >
              <Moon size={15} />
              Dark Night
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                settings.theme === 'light'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-line)] text-[var(--text-main)]'
              }`}
            >
              <Sun size={15} />
              Light Day
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Chat background</p>
          <div className="grid grid-cols-3 gap-2">
            {WALLPAPER_OPTIONS.map((w) => {
              const locked = w.plusOnly && !isPlus;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      onClose();
                      onOpenPlus();
                      return;
                    }
                    onUpdateSettings({ wallpaper: w.id });
                  }}
                  className={`py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                    settings.wallpaper === w.id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-line)] text-[var(--text-main)]'
                  }`}
                >
                  {w.label}
                  {locked ? ' · Plus' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Message text size</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'sm', label: 'Compact' },
                { id: 'md', label: 'Normal' },
                { id: 'lg', label: 'Large' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onUpdateSettings({ fontSize: s.id })}
                className={`py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                  settings.fontSize === s.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-line)] text-[var(--text-main)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between py-2 border-y border-[var(--border-line)] cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--text-main)]">Press Enter to send</p>
            <p className="text-xs text-[var(--text-muted)]">Shift + Enter adds a new line</p>
          </div>
          <input
            type="checkbox"
            checked={settings.enterToSend}
            onChange={(e) => onUpdateSettings({ enterToSend: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent)]"
          />
        </label>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-muted)]">Data backup (all 20 IDs & chats)</p>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onImportBackup(f);
            }}
            className="hidden"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-line)] text-xs font-semibold text-[var(--text-main)] cursor-pointer"
            >
              <Download size={14} />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-line)] text-xs font-semibold text-[var(--text-main)] cursor-pointer"
            >
              <Upload size={14} />
              Import JSON
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetWorkspace}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw size={14} />
          Reset demo workspace
        </button>
      </div>
    </ModalShell>
  );
};
