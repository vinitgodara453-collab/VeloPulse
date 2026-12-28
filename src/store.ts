import type {
  AccentTheme,
  Account,
  AppState,
  BadgeIcon,
  BubbleStyle,
  Chat,
  Message,
  PremiumSubscription,
  WallpaperMode,
} from './types';
import {
  MAX_ACCOUNTS,
  MAX_PLUS_ACCOUNTS,
  PLUS_MONTHLY_PRICE,
  PLUS_YEARLY_PRICE,
} from './types';

export const STORAGE_KEY = 'velopulse_state_v1';
const LEGACY_STORAGE_KEY = 'pulsechat20_state_v1';
export const APP_LOGO_URL = '/assets/aistudio/Gemini_Generated_Image_b00ee650.png';

export const AVATAR_COLORS = [
  '#2b7de9',
  '#0f9d58',
  '#db4437',
  '#8e44ad',
  '#e67e22',
  '#00897b',
  '#d81b60',
  '#3949ab',
  '#5e35b1',
  '#039be5',
  '#7cb342',
  '#f4511e',
];

export const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '👏', '🎉'];
export const PLUS_EXTRA_REACTIONS = ['👑', '💎', '🌟', '⚡', '🏆', '🎯'];

export const EMOJI_PICKER_LIST = [
  '😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😎',
  '🤝', '👍', '👎', '👏', '🙌', '🙏', '🔥', '✨',
  '❤️', '💙', '💚', '💜', '💯', '🎉', '🚀', '⚡',
  '✅', '❌', '⭐', '💬', '📌', '📷', '🎯', '💡',
  '🇮🇳', '🌍', '📞', '🔒', '📝', '📂', '🕒', '🔔',
];

export const ACCENT_THEMES: Array<{
  id: AccentTheme;
  label: string;
  swatch: string;
  plusOnly: boolean;
}> = [
  { id: 'ocean', label: 'Ocean Blue', swatch: '#2481cc', plusOnly: false },
  { id: 'emerald', label: 'Emerald', swatch: '#10b981', plusOnly: true },
  { id: 'amber', label: 'Royal Amber', swatch: '#f59e0b', plusOnly: true },
  { id: 'crimson', label: 'Crimson', swatch: '#e11d48', plusOnly: true },
  { id: 'violet', label: 'Midnight Violet', swatch: '#8b5cf6', plusOnly: true },
  { id: 'slate', label: 'Obsidian Slate', swatch: '#64748b', plusOnly: true },
];

export const WALLPAPER_OPTIONS: Array<{
  id: WallpaperMode;
  label: string;
  plusOnly: boolean;
  previewClass: string;
}> = [
  { id: 'pattern', label: 'Pattern', plusOnly: false, previewClass: 'chat-wallpaper-pattern' },
  { id: 'grid', label: 'Grid', plusOnly: false, previewClass: 'chat-wallpaper-grid' },
  { id: 'plain', label: 'Plain', plusOnly: false, previewClass: 'chat-wallpaper-plain' },
  { id: 'aurora', label: 'Aurora', plusOnly: true, previewClass: 'chat-wallpaper-aurora' },
  { id: 'doodle', label: 'Doodle', plusOnly: true, previewClass: 'chat-wallpaper-doodle' },
  { id: 'sunset', label: 'Sunset', plusOnly: true, previewClass: 'chat-wallpaper-sunset' },
];

export const BUBBLE_STYLES: Array<{
  id: BubbleStyle;
  label: string;
  plusOnly: boolean;
}> = [
  { id: 'classic', label: 'Classic', plusOnly: false },
  { id: 'rounded', label: 'Soft Pill', plusOnly: true },
  { id: 'sharp', label: 'Minimal Sharp', plusOnly: true },
];

export const BADGE_OPTIONS: Array<{ id: BadgeIcon; label: string }> = [
  { id: 'crown', label: 'Crown' },
  { id: 'gem', label: 'Diamond' },
  { id: 'star', label: 'Star' },
  { id: 'zap', label: 'Bolt' },
];

export function isPlusActive(premium?: PremiumSubscription | null): boolean {
  return Boolean(premium && premium.active && premium.expiresAt > Date.now());
}

export function getMaxAccounts(premium?: PremiumSubscription | null): number {
  return isPlusActive(premium) ? MAX_PLUS_ACCOUNTS : MAX_ACCOUNTS;
}

export function getMaxAttachmentBytes(premium?: PremiumSubscription | null): number {
  return isPlusActive(premium) ? 5 * 1024 * 1024 : 1.5 * 1024 * 1024;
}

export function getYearlySavings(): { amount: number; percent: number; perMonth: number } {
  const fullYear = PLUS_MONTHLY_PRICE * 12;
  const amount = fullYear - PLUS_YEARLY_PRICE;
  const percent = Math.round((amount / fullYear) * 100);
  const perMonth = Math.round(PLUS_YEARLY_PRICE / 12);
  return { amount, percent, perMonth };
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitials(name: string): string {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatListTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return formatTime(ts);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return 'Yesterday';

  return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

export function formatDateLabel(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  ) {
    return 'Today';
  }
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === y.getFullYear() &&
    d.getMonth() === y.getMonth() &&
    d.getDate() === y.getDate()
  ) {
    return 'Yesterday';
  }
  return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
}

export function sameCalendarDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

export function getPeerAccount(chat: Chat, activeAccountId: string, accounts: Account[]): Account | undefined {
  if (chat.type !== 'direct') return undefined;
  const peerId = chat.memberIds.find((id) => id !== activeAccountId) ?? chat.memberIds[0];
  return accounts.find((a) => a.id === peerId);
}

export function getChatDisplay(
  chat: Chat,
  activeAccountId: string,
  accounts: Account[],
): { title: string; subtitle: string; color: string; avatarDataUrl?: string; peer?: Account } {
  if (chat.type === 'saved') {
    return {
      title: 'Saved Messages',
      subtitle: 'Private notes & forwarded items',
      color: '#2481cc',
    };
  }
  if (chat.type === 'direct') {
    const peer = getPeerAccount(chat, activeAccountId, accounts);
    return {
      title: peer?.name || chat.title || 'Unknown User',
      subtitle: peer ? `@${peer.username} · ${peer.statusText || 'Active in workspace'}` : 'Direct message',
      color: peer?.color || chat.color,
      avatarDataUrl: peer?.avatarDataUrl,
      peer,
    };
  }
  if (chat.type === 'channel') {
    return {
      title: chat.title,
      subtitle: `${chat.memberIds.length} subscriber${chat.memberIds.length === 1 ? '' : 's'}`,
      color: chat.color,
    };
  }
  return {
    title: chat.title,
    subtitle: `${chat.memberIds.length} member${chat.memberIds.length === 1 ? '' : 's'}`,
    color: chat.color,
  };
}

export function getChatMessages(messages: Message[], chatId: string): Message[] {
  return messages
    .filter((m) => m.chatId === chatId)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function getUnreadCountForChat(messages: Message[], chatId: string, accountId: string): number {
  let count = 0;
  for (const m of messages) {
    if (m.chatId === chatId && m.senderId !== accountId && !m.readBy.includes(accountId)) {
      count += 1;
    }
  }
  return count;
}

export function getUnreadCountForAccount(chats: Chat[], messages: Message[], accountId: string): number {
  const memberChatIds = new Set(
    chats.filter((c) => c.memberIds.includes(accountId)).map((c) => c.id),
  );
  let total = 0;
  for (const m of messages) {
    if (memberChatIds.has(m.chatId) && m.senderId !== accountId && !m.readBy.includes(accountId)) {
      total += 1;
    }
  }
  return total;
}

export function findOrCreateSavedChat(state: AppState, accountId: string): { chat: Chat; created: boolean } {
  const existing = state.chats.find(
    (c) => c.type === 'saved' && c.memberIds.includes(accountId),
  );
  if (existing) return { chat: existing, created: false };
  return {
    chat: {
      id: `saved_${accountId}`,
      type: 'saved',
      title: 'Saved Messages',
      description: 'Personal cloud notes for this account',
      color: '#2481cc',
      memberIds: [accountId],
      adminIds: [accountId],
      createdAt: Date.now(),
    },
    created: true,
  };
}

export function findOrCreateDirectChat(state: AppState, accountA: string, accountB: string): { chat: Chat; created: boolean } {
  const existing = state.chats.find(
    (c) =>
      c.type === 'direct' &&
      c.memberIds.length === 2 &&
      c.memberIds.includes(accountA) &&
      c.memberIds.includes(accountB),
  );
  if (existing) return { chat: existing, created: false };
  const peer = state.accounts.find((a) => a.id === accountB);
  return {
    chat: {
      id: uid('dm'),
      type: 'direct',
      title: peer?.name || 'Direct Chat',
      color: peer?.color || '#2b7de9',
      memberIds: [accountA, accountB],
      adminIds: [accountA, accountB],
      createdAt: Date.now(),
    },
    created: true,
  };
}

export function loadState(fallback: AppState): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
      return fallback;
    }
    return {
      ...fallback,
      ...parsed,
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
        accent: parsed.settings?.accent || 'ocean',
        bubbleStyle: parsed.settings?.bubbleStyle || 'classic',
      },
      drafts: parsed.drafts || {},
      premium: parsed.premium || null,
    };
  } catch {
    return fallback;
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function draftKey(accountId: string, chatId: string): string {
  return `${accountId}:${chatId}`;
}

export function sanitizeHandle(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '_');
  return cleaned || `id_${Math.floor(Math.random() * 900 + 100)}`;
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
