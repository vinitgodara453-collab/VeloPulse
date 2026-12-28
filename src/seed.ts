import type { Account, AppState, Chat, Message } from './types';
import { MAX_ACCOUNTS } from './types';
import { AVATAR_COLORS, uid } from './store';

const NOW = Date.now();
const MIN = 60 * 1000;
const HR = 60 * MIN;
const DAY = 24 * HR;

const AUTO_FILL_PRESETS = [
  { name: 'Vinit Main', username: 'vinit_main', bio: 'Primary workspace ID' },
  { name: 'Vinit Business', username: 'vinit_biz', bio: 'Client inquiries & orders' },
  { name: 'Support Desk', username: 'support_desk', bio: 'Fast replies & customer help' },
  { name: 'Marketing Ops', username: 'mkt_ops', bio: 'Campaigns & updates' },
  { name: 'Store Admin', username: 'store_admin', bio: 'Catalog & inventory control' },
  { name: 'Media Team', username: 'media_team', bio: 'Design drafts & creatives' },
  { name: 'Aarav Sharma', username: 'aarav_s', bio: 'Sales coordinator' },
  { name: 'Priya Verma', username: 'priya_v', bio: 'Community manager' },
  { name: 'Rohan Patel', username: 'rohan_p', bio: 'Partnerships & growth' },
  { name: 'Neha Singh', username: 'neha_singh', bio: 'Quality & operations' },
  { name: 'Kabir Mehta', username: 'kabir_m', bio: 'Content & announcements' },
  { name: 'Ananya Rao', username: 'ananya_r', bio: 'Design reviews' },
  { name: 'Vikram Joshi', username: 'vikram_j', bio: 'Logistics & tracking' },
  { name: 'Simran Kaur', username: 'simran_k', bio: 'Member onboarding' },
  { name: 'Arjun Nair', username: 'arjun_n', bio: 'Analytics & reports' },
  { name: 'Pooja Iyer', username: 'pooja_i', bio: 'Billing & invoices' },
  { name: 'Dev Kulkarni', username: 'dev_k', bio: 'Tech & automation' },
  { name: 'Riya Gupta', username: 'riya_g', bio: 'Regional outreach' },
  { name: 'Karan Malhotra', username: 'karan_m', bio: 'Channel moderator' },
  { name: 'Sanya Kapoor', username: 'sanya_k', bio: 'Events & broadcasts' },
];

export function createSeedState(): AppState {
  const accounts: Account[] = AUTO_FILL_PRESETS.slice(0, 6).map((p, idx) => ({
    id: `acc_${idx + 1}`,
    slot: idx + 1,
    name: p.name,
    username: p.username,
    phoneLabel: `Workspace ID ${String(idx + 1).padStart(2, '0')}`,
    bio: p.bio,
    color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
    statusText: 'Online',
    archivedChatIds: [],
    mutedChatIds: [],
    pinnedChatIds: [`saved_acc_${idx + 1}`],
    createdAt: NOW - (30 - idx) * DAY,
  }));

  const savedChats: Chat[] = accounts.map((acc) => ({
    id: `saved_${acc.id}`,
    type: 'saved',
    title: 'Saved Messages',
    description: 'Personal notes, links & forwarded messages',
    color: '#2481cc',
    memberIds: [acc.id],
    adminIds: [acc.id],
    createdAt: acc.createdAt,
  }));

  const groupMain: Chat = {
    id: 'grp_team_hub',
    type: 'group',
    title: 'VeloPulse Team Hub',
    description: 'Central group shared by all connected workspace IDs.',
    color: '#0f9d58',
    memberIds: accounts.map((a) => a.id),
    adminIds: ['acc_1', 'acc_2'],
    pinnedMessageId: 'msg_pin_1',
    createdAt: NOW - 14 * DAY,
  };

  const channelUpdates: Chat = {
    id: 'ch_announcements',
    type: 'channel',
    title: 'Daily Updates Channel',
    description: 'Broadcast channel for announcements across all accounts.',
    color: '#8e44ad',
    memberIds: accounts.map((a) => a.id),
    adminIds: ['acc_1'],
    createdAt: NOW - 10 * DAY,
  };

  const dm12: Chat = {
    id: 'dm_1_2',
    type: 'direct',
    title: 'Vinit Business',
    color: accounts[1].color,
    memberIds: ['acc_1', 'acc_2'],
    adminIds: ['acc_1', 'acc_2'],
    createdAt: NOW - 5 * DAY,
  };

  const dm13: Chat = {
    id: 'dm_1_3',
    type: 'direct',
    title: 'Support Desk',
    color: accounts[2].color,
    memberIds: ['acc_1', 'acc_3'],
    adminIds: ['acc_1', 'acc_3'],
    createdAt: NOW - 4 * DAY,
  };

  const dm14: Chat = {
    id: 'dm_1_4',
    type: 'direct',
    title: 'Marketing Ops',
    color: accounts[3].color,
    memberIds: ['acc_1', 'acc_4'],
    adminIds: ['acc_1', 'acc_4'],
    createdAt: NOW - 3 * DAY,
  };

  const allMemberIds = accounts.map((a) => a.id);

  const messages: Message[] = [
    {
      id: 'msg_s1',
      chatId: 'saved_acc_1',
      senderId: 'acc_1',
      text: 'Welcome to VeloPulse! Keep important notes, links, and forwarded messages right here in Saved Messages.',
      createdAt: NOW - 2 * DAY,
      reactions: { '📌': ['acc_1'] },
      readBy: ['acc_1'],
    },
    {
      id: 'msg_pin_1',
      chatId: 'grp_team_hub',
      senderId: 'acc_1',
      text: 'Reminder: You can add up to 20 separate IDs from the left rail (+ button or Manage 20 IDs) and switch between them in one click.',
      createdAt: NOW - 1 * DAY - 3 * HR,
      reactions: { '👍': ['acc_2', 'acc_3', 'acc_4'], '🔥': ['acc_5'] },
      readBy: ['acc_1', 'acc_2', 'acc_3', 'acc_4', 'acc_5', 'acc_6'],
    },
    {
      id: 'msg_g2',
      chatId: 'grp_team_hub',
      senderId: 'acc_2',
      text: 'All client updates from Vinit Business are organized in this group now.',
      createdAt: NOW - 3 * HR,
      reactions: {},
      readBy: ['acc_1', 'acc_2', 'acc_3'],
    },
    {
      id: 'msg_g3',
      chatId: 'grp_team_hub',
      senderId: 'acc_3',
      text: 'Support Desk is online — switch to ID 03 anytime to reply directly.',
      createdAt: NOW - 52 * MIN,
      reactions: { '❤️': ['acc_1'] },
      readBy: ['acc_2', 'acc_3'],
    },
    {
      id: 'msg_c1',
      chatId: 'ch_announcements',
      senderId: 'acc_1',
      text: 'Welcome to Daily Updates Channel. Only channel admins can publish posts here; all 20 workspace IDs can subscribe and react.',
      createdAt: NOW - 1 * DAY,
      reactions: { '🚀': ['acc_1', 'acc_2', 'acc_3', 'acc_6'] },
      readBy: allMemberIds,
    },
    {
      id: 'msg_c2',
      chatId: 'ch_announcements',
      senderId: 'acc_1',
      text: 'Tip: Open Settings -> Export Backup JSON anytime to save all 20 accounts and chat history safely.',
      createdAt: NOW - 2 * HR,
      reactions: { '👍': ['acc_2', 'acc_4'] },
      readBy: ['acc_1', 'acc_2'],
    },
    {
      id: 'msg_d1',
      chatId: 'dm_1_2',
      senderId: 'acc_1',
      text: 'Hey! Check the updated pricing sheet before posting today.',
      createdAt: NOW - 4 * HR,
      reactions: {},
      readBy: ['acc_1', 'acc_2'],
    },
    {
      id: 'msg_d2',
      chatId: 'dm_1_2',
      senderId: 'acc_2',
      text: 'Got it, sending the final summary in a few minutes. Tap "Reply as @vinit_biz" to switch right into this ID!',
      createdAt: NOW - 28 * MIN,
      reactions: { '👍': ['acc_1'] },
      readBy: ['acc_2'],
    },
    {
      id: 'msg_d3',
      chatId: 'dm_1_3',
      senderId: 'acc_3',
      text: '3 new inquiries waiting in Support Desk queue.',
      createdAt: NOW - 19 * MIN,
      reactions: {},
      readBy: ['acc_3'],
    },
    {
      id: 'msg_d4',
      chatId: 'dm_1_4',
      senderId: 'acc_4',
      text: 'Banner draft is ready whenever you want to review it.',
      createdAt: NOW - 6 * HR,
      reactions: {},
      readBy: ['acc_1', 'acc_4'],
    },
  ];

  return {
    version: 1,
    accounts,
    activeAccountId: 'acc_1',
    activeChatId: 'grp_team_hub',
    chats: [...savedChats, groupMain, channelUpdates, dm12, dm13, dm14],
    messages,
    drafts: {},
    settings: {
      theme: 'dark',
      accent: 'ocean',
      wallpaper: 'pattern',
      bubbleStyle: 'classic',
      fontSize: 'md',
      enterToSend: true,
    },
    premium: null,
  };
}

export function buildAutoFillAccounts(existing: Account[], maxLimit: number = MAX_ACCOUNTS): Account[] {
  const remaining = maxLimit - existing.length;
  if (remaining <= 0) return [];

  const usedHandles = new Set(existing.map((a) => a.username.toLowerCase()));
  const usedSlots = new Set(existing.map((a) => a.slot));
  const created: Account[] = [];

  let presetCursor = 0;
  for (let i = 0; i < remaining; i += 1) {
    let slot = 1;
    while (usedSlots.has(slot) && slot <= maxLimit) slot += 1;
    usedSlots.add(slot);

    let preset = AUTO_FILL_PRESETS[presetCursor % AUTO_FILL_PRESETS.length];
    presetCursor += 1;
    let handle = preset.username;
    let suffix = 2;
    while (usedHandles.has(handle.toLowerCase())) {
      handle = `${preset.username}_${suffix}`;
      suffix += 1;
    }
    usedHandles.add(handle.toLowerCase());

    const uniqueName =
      existing.some((a) => a.name.toLowerCase() === preset.name.toLowerCase()) ||
      created.some((a) => a.name.toLowerCase() === preset.name.toLowerCase())
        ? `${preset.name} ${slot}`
        : preset.name;

    created.push({
      id: uid('acc'),
      slot,
      name: uniqueName,
      username: handle,
      phoneLabel: `Workspace ID ${String(slot).padStart(2, '0')}`,
      bio: preset.bio,
      color: AVATAR_COLORS[(slot - 1) % AVATAR_COLORS.length],
      statusText: 'Online',
      archivedChatIds: [],
      mutedChatIds: [],
      pinnedChatIds: [],
      createdAt: Date.now(),
    });
  }

  return created;
}
