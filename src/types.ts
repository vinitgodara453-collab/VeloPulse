export const MAX_ACCOUNTS = 20;
export const MAX_PLUS_ACCOUNTS = 30;
export const PLUS_MONTHLY_PRICE = 259;
export const PLUS_YEARLY_PRICE = 1300;

export type ThemeMode = 'dark' | 'light';
export type WallpaperMode = 'pattern' | 'grid' | 'plain' | 'aurora' | 'doodle' | 'sunset';
export type AccentTheme = 'ocean' | 'emerald' | 'amber' | 'crimson' | 'violet' | 'slate';
export type BubbleStyle = 'classic' | 'rounded' | 'sharp';
export type BadgeIcon = 'crown' | 'gem' | 'star' | 'zap';
export type PremiumPlan = 'monthly' | 'yearly';

export type ChatType = 'saved' | 'direct' | 'group' | 'channel';
export type FolderFilter = 'all' | 'personal' | 'groups' | 'channels' | 'unread';

export interface PremiumSubscription {
  active: boolean;
  plan: PremiumPlan;
  priceInr: number;
  startedAt: number;
  expiresAt: number;
  badgeIcon: BadgeIcon;
}

export interface Account {
  id: string;
  slot: number; // 1..30 display index
  name: string;
  username: string;
  phoneLabel: string;
  bio: string;
  color: string;
  avatarDataUrl?: string;
  statusText: string;
  archivedChatIds: string[];
  mutedChatIds: string[];
  pinnedChatIds: string[];
  createdAt: number;
}

export interface MessageAttachment {
  kind: 'image' | 'file';
  name: string;
  dataUrl: string;
  sizeLabel: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string; // Account ID
  text: string;
  createdAt: number;
  editedAt?: number;
  replyToId?: string;
  forwardedFrom?: string;
  reactions: Record<string, string[]>; // emoji -> accountIds
  readBy: string[]; // accountIds that have read this message
  attachment?: MessageAttachment;
}

export interface Chat {
  id: string;
  type: ChatType;
  title: string;
  description?: string;
  color: string;
  memberIds: string[];
  adminIds: string[];
  pinnedMessageId?: string;
  createdAt: number;
}

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentTheme;
  wallpaper: WallpaperMode;
  bubbleStyle: BubbleStyle;
  fontSize: 'sm' | 'md' | 'lg';
  enterToSend: boolean;
}

export interface AppState {
  version: number;
  accounts: Account[];
  activeAccountId: string;
  activeChatId: string | null;
  chats: Chat[];
  messages: Message[];
  drafts: Record<string, string>;
  settings: AppSettings;
  premium?: PremiumSubscription | null;
}
