import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Newspaper, Settings, X } from 'lucide-react';
import type {
  Account,
  AppSettings,
  AppState,
  BadgeIcon,
  Chat,
  Message,
  MessageAttachment,
  PremiumPlan,
} from './types';
import { MAX_PLUS_ACCOUNTS, PLUS_MONTHLY_PRICE, PLUS_YEARLY_PRICE } from './types';
import { buildAutoFillAccounts, createSeedState } from './seed';
import { verifyPasscode } from './security';
import {
  AVATAR_COLORS,
  downloadJson,
  draftKey,
  findOrCreateDirectChat,
  findOrCreateSavedChat,
  formatInr,
  getChatMessages,
  getMaxAccounts,
  getMaxAttachmentBytes,
  getUnreadCountForAccount,
  isPlusActive,
  loadState,
  saveState,
  uid,
} from './store';
import { AccountRail } from './components/AccountRail';
import { Avatar } from './components/Avatar';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatArea } from './components/ChatArea';
import { InfoDrawer } from './components/InfoDrawer';
import { LockScreen } from './components/LockScreen';
import type { LocalLockConfig } from './components/SecurityModal';
import { SecurityModal } from './components/SecurityModal';
import { SettingsHub } from './components/SettingsHub';
import {
  AccountFormModal,
  AccountManagerModal,
  ForwardModal,
  NewChatModal,
  SettingsModal,
} from './components/Modals';
import { PremiumModal } from './components/PremiumModal';

const LOCK_STORAGE_KEY = 'velopulse_lock_v1';

const DEFAULT_LOCK_CONFIG: LocalLockConfig = {
  passcodeEnabled: false,
  passcodeHash: '',
  passcodeSalt: '',
  autoLockMinutes: 0,
};

function loadLockConfig(): LocalLockConfig {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LocalLockConfig>;
    return {
      passcodeEnabled: Boolean(parsed.passcodeEnabled && parsed.passcodeHash && parsed.passcodeSalt),
      passcodeHash: typeof parsed.passcodeHash === 'string' ? parsed.passcodeHash : '',
      passcodeSalt: typeof parsed.passcodeSalt === 'string' ? parsed.passcodeSalt : '',
      autoLockMinutes: typeof parsed.autoLockMinutes === 'number' ? parsed.autoLockMinutes : 0,
    };
  } catch {
    return DEFAULT_LOCK_CONFIG;
  }
}

function saveLockConfig(config: LocalLockConfig): void {
  try {
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [lockConfig, setLockConfig] = useState<LocalLockConfig>(() => loadLockConfig());
  const [isLocked, setIsLocked] = useState<boolean>(() => loadLockConfig().passcodeEnabled);

  const [state, setState] = useState<AppState>(() => loadState(createSeedState()));
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);
  const [jumpTargetId, setJumpTargetId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [showManager, setShowManager] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSettingsHub, setShowSettingsHub] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showPlus, setShowPlus] = useState(false);
  const [accountModal, setAccountModal] = useState<{ open: boolean; editing?: Account }>({
    open: false,
  });
  const [forwardMsg, setForwardMsg] = useState<Message | null>(null);
  const [lightbox, setLightbox] = useState<{ dataUrl: string; title: string } | null>(null);

  const lastActivityRef = useRef<number>(Date.now());

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist workspace directly to localStorage on every update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Idle auto-lock timer
  useEffect(() => {
    if (!lockConfig.passcodeEnabled || !lockConfig.autoLockMinutes || isLocked) {
      return undefined;
    }
    const touch = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', touch, { passive: true });
    window.addEventListener('keydown', touch, { passive: true });
    const interval = window.setInterval(() => {
      const limitMs = lockConfig.autoLockMinutes * 60 * 1000;
      if (Date.now() - lastActivityRef.current >= limitMs) {
        setIsLocked(true);
      }
    }, 15000);
    return () => {
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
      window.clearInterval(interval);
    };
  }, [lockConfig.passcodeEnabled, lockConfig.autoLockMinutes, isLocked]);

  // Sync Tailwind dark class & Plus accent theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const accentToApply = isPlusActive(state.premium) ? state.settings.accent || 'ocean' : 'ocean';
    root.dataset.accent = accentToApply;
  }, [state.settings.theme, state.settings.accent, state.premium]);

  // Keyboard shortcuts: Escape closes modals, Alt+1..9 switches accounts
  useEffect(() => {
    if (isLocked) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null);
        setForwardMsg(null);
        setAccountModal({ open: false });
        setShowManager(false);
        setShowNewChat(false);
        setShowSettings(false);
        setShowSecurity(false);
        setShowPlus(false);
      } else if (e.altKey && /^[1-9]$/.test(e.key)) {
        const slot = Number(e.key);
        const match = state.accounts.find((a) => a.slot === slot);
        if (match) {
          e.preventDefault();
          handleSelectAccount(match.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleResetLock = () => {
    saveLockConfig(DEFAULT_LOCK_CONFIG);
    setLockConfig(DEFAULT_LOCK_CONFIG);
    setIsLocked(false);
    setShowSecurity(false);
    notify('Passcode lock reset.');
  };

  const handleVerifyUnlock = async (pin: string): Promise<boolean> => {
    if (!lockConfig.passcodeHash || !lockConfig.passcodeSalt) return true;
    const ok = await verifyPasscode(pin, lockConfig.passcodeSalt, lockConfig.passcodeHash);
    if (ok) {
      lastActivityRef.current = Date.now();
      setIsLocked(false);
    }
    return ok;
  };

  const handleUpdatePasscode = (payload: LocalLockConfig) => {
    saveLockConfig(payload);
    setLockConfig(payload);
  };

  const activeAccount =
    state.accounts.find((a) => a.id === state.activeAccountId) || state.accounts[0];

  const activeChat = useMemo(() => {
    if (!state.activeChatId) return null;
    const found = state.chats.find(
      (c) => c.id === state.activeChatId && c.memberIds.includes(activeAccount.id),
    );
    return found || null;
  }, [state.chats, state.activeChatId, activeAccount.id]);

  const activeMessages = useMemo(
    () => (activeChat ? getChatMessages(state.messages, activeChat.id) : []),
    [state.messages, activeChat],
  );

  // Mark messages in activeChat as read for activeAccount
  const markChatRead = (prev: AppState, chatId: string, accountId: string): Message[] =>
    prev.messages.map((m) =>
      m.chatId === chatId && m.senderId !== accountId && !m.readBy.includes(accountId)
        ? { ...m, readBy: [...m.readBy, accountId] }
        : m,
    );

  const handleSelectAccount = (accountId: string) => {
    setState((prev) => {
      const stillVisible =
        prev.activeChatId &&
        prev.chats.some((c) => c.id === prev.activeChatId && c.memberIds.includes(accountId));
      const fallbackChat = stillVisible
        ? prev.activeChatId
        : prev.chats.find((c) => c.memberIds.includes(accountId))?.id || null;
      return {
        ...prev,
        activeAccountId: accountId,
        activeChatId: fallbackChat,
        messages: fallbackChat ? markChatRead(prev, fallbackChat, accountId) : prev.messages,
      };
    });
  };

  const handleSelectChat = (chatId: string) => {
    setMobileShowChat(true);
    setState((prev) => ({
      ...prev,
      activeChatId: chatId,
      messages: markChatRead(prev, chatId, prev.activeAccountId),
    }));
  };

  const handleChangeDraft = (text: string) => {
    if (!activeChat) return;
    const key = draftKey(activeAccount.id, activeChat.id);
    setState((prev) => ({
      ...prev,
      drafts: { ...prev.drafts, [key]: text },
    }));
  };

  const handleSendMessage = (text: string, replyToId?: string, attachment?: MessageAttachment) => {
    if (!activeChat) return;
    const msg: Message = {
      id: uid('msg'),
      chatId: activeChat.id,
      senderId: activeAccount.id,
      text,
      createdAt: Date.now(),
      replyToId,
      attachment,
      reactions: {},
      readBy: [activeAccount.id],
    };
    const key = draftKey(activeAccount.id, activeChat.id);
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
      drafts: { ...prev.drafts, [key]: '' },
    }));
  };

  const handleEditMessage = (messageId: string, newText: string) => {
    const editedAt = Date.now();
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId ? { ...m, text: newText, editedAt } : m,
      ),
    }));
    notify('Message updated');
  };

  const handleDeleteMessage = (messageId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.filter((m) => m.id !== messageId),
      chats: prev.chats.map((c) =>
        c.pinnedMessageId === messageId ? { ...c, pinnedMessageId: undefined } : c,
      ),
    }));
  };

  const handleTogglePin = (messageId: string) => {
    if (!activeChat) return;
    const nextPin = activeChat.pinnedMessageId === messageId ? undefined : messageId;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === activeChat.id ? { ...c, pinnedMessageId: nextPin } : c,
      ),
    }));
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        const current = m.reactions[emoji] || [];
        const next = current.includes(prev.activeAccountId)
          ? current.filter((id) => id !== prev.activeAccountId)
          : [...current, prev.activeAccountId];
        const reactions = { ...m.reactions };
        if (next.length === 0) delete reactions[emoji];
        else reactions[emoji] = next;
        return { ...m, reactions };
      }),
    }));
  };

  const handleSaveMessage = (msg: Message) => {
    setState((prev) => {
      const { chat, created } = findOrCreateSavedChat(prev, prev.activeAccountId);
      const sender = prev.accounts.find((a) => a.id === msg.senderId);
      const copy: Message = {
        id: uid('msg'),
        chatId: chat.id,
        senderId: prev.activeAccountId,
        text: msg.text,
        attachment: msg.attachment,
        forwardedFrom: sender?.name || 'Chat',
        createdAt: Date.now(),
        reactions: {},
        readBy: [prev.activeAccountId],
      };
      return {
        ...prev,
        chats: created ? [...prev.chats, chat] : prev.chats,
        messages: [...prev.messages, copy],
      };
    });
    notify('Saved to Saved Messages');
  };

  const handleForwardToChat = (targetChatId: string) => {
    if (!forwardMsg) return;
    setState((prev) => {
      const sender = prev.accounts.find((a) => a.id === forwardMsg.senderId);
      const fwd: Message = {
        id: uid('msg'),
        chatId: targetChatId,
        senderId: prev.activeAccountId,
        text: forwardMsg.text,
        attachment: forwardMsg.attachment,
        forwardedFrom: sender?.name || 'VeloPulse',
        createdAt: Date.now(),
        reactions: {},
        readBy: [prev.activeAccountId],
      };
      return {
        ...prev,
        activeChatId: targetChatId,
        messages: [...prev.messages, fwd],
      };
    });
    setMobileShowChat(true);
    notify('Message forwarded');
  };

  const isPlus = isPlusActive(state.premium);
  const maxAccounts = getMaxAccounts(state.premium);
  const maxAttachmentBytes = getMaxAttachmentBytes(state.premium);

  const handleActivatePlan = (plan: PremiumPlan) => {
    const priceInr = plan === 'yearly' ? PLUS_YEARLY_PRICE : PLUS_MONTHLY_PRICE;
    const days = plan === 'yearly' ? 365 : 30;
    const now = Date.now();
    const premiumObj = {
      active: true,
      plan,
      priceInr,
      startedAt: now,
      expiresAt: now + days * 24 * 60 * 60 * 1000,
      badgeIcon: state.premium?.badgeIcon || ('crown' as BadgeIcon),
    };
    setState((prev) => ({ ...prev, premium: premiumObj }));
    notify(`VeloPulse Plus (${plan === 'yearly' ? 'Annual' : 'Monthly'} · ${formatInr(priceInr)}) activated!`);
  };

  const handleCancelPlan = () => {
    const nextSettings: AppSettings = {
      ...state.settings,
      accent: 'ocean',
      bubbleStyle: 'classic',
      wallpaper: ['aurora', 'doodle', 'sunset'].includes(state.settings.wallpaper)
        ? 'pattern'
        : state.settings.wallpaper,
    };
    setState((prev) => ({
      ...prev,
      premium: null,
      settings: nextSettings,
    }));
    notify('VeloPulse Plus canceled. Reverted to Free theme.');
  };

  const handleChangeBadge = (badge: BadgeIcon) => {
    setState((prev) => {
      if (!prev.premium) return prev;
      const nextPremium = { ...prev.premium, badgeIcon: badge };
      return { ...prev, premium: nextPremium };
    });
  };

  const handleSaveAccount = (data: {
    name: string;
    username: string;
    phoneLabel: string;
    bio: string;
    color: string;
    avatarDataUrl?: string;
  }) => {
    const editing = accountModal.editing;
    if (editing) {
      const updated = { ...editing, ...data };
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) => (a.id === editing.id ? updated : a)),
      }));
      notify('Account updated');
    } else {
      if (state.accounts.length >= maxAccounts) {
        notify(`Maximum ${maxAccounts} accounts reached`);
        setAccountModal({ open: false });
        return;
      }
      const usedSlots = new Set(state.accounts.map((a) => a.slot));
      let slot = 1;
      while (usedSlots.has(slot) && slot <= maxAccounts) slot += 1;
      const newAcc: Account = {
        id: uid('acc'),
        slot,
        ...data,
        statusText: 'Online',
        archivedChatIds: [],
        mutedChatIds: [],
        pinnedChatIds: [],
        createdAt: Date.now(),
      };
      const savedChat: Chat = {
        id: `saved_${newAcc.id}`,
        type: 'saved',
        title: 'Saved Messages',
        color: '#2481cc',
        memberIds: [newAcc.id],
        adminIds: [newAcc.id],
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAcc],
        chats: [...prev.chats, savedChat],
        activeAccountId: newAcc.id,
        activeChatId: savedChat.id,
      }));
      notify(`Added ID ${String(slot).padStart(2, '0')} · @${newAcc.username}`);
    }
    setAccountModal({ open: false });
  };

  const handleDeleteAccount = (id: string) => {
    setState((prev) => {
      if (prev.accounts.length <= 1) return prev;
      const remaining = prev.accounts.filter((a) => a.id !== id);
      const nextActive = prev.activeAccountId === id ? remaining[0].id : prev.activeAccountId;
      const nextChats = prev.chats
        .filter((c) => !(c.type === 'saved' && c.memberIds.includes(id)))
        .map((c) => ({
          ...c,
          memberIds: c.memberIds.filter((m) => m !== id),
          adminIds: c.adminIds.filter((m) => m !== id),
        }))
        .filter((c) => c.memberIds.length > 0 && (c.type !== 'direct' || c.memberIds.length === 2));
      return {
        ...prev,
        accounts: remaining,
        chats: nextChats,
        activeAccountId: nextActive,
        activeChatId: nextChats.find((c) => c.memberIds.includes(nextActive))?.id || null,
      };
    });
    notify('Account removed');
  };

  const handleAutoFillTwenty = () => {
    setState((prev) => {
      const limit = getMaxAccounts(prev.premium);
      const additions = buildAutoFillAccounts(prev.accounts, limit);
      if (additions.length === 0) return prev;
      const savedChats: Chat[] = additions.map((acc) => ({
        id: `saved_${acc.id}`,
        type: 'saved',
        title: 'Saved Messages',
        color: '#2481cc',
        memberIds: [acc.id],
        adminIds: [acc.id],
        createdAt: Date.now(),
      }));
      const newIds = additions.map((a) => a.id);
      const updatedChats = prev.chats.map((c) =>
        c.id === 'grp_team_hub' || c.id === 'ch_announcements'
          ? { ...c, memberIds: Array.from(new Set([...c.memberIds, ...newIds])) }
          : c,
      );
      return {
        ...prev,
        accounts: [...prev.accounts, ...additions],
        chats: [...updatedChats, ...savedChats],
      };
    });
    notify(`Workspace filled to ${maxAccounts}/${maxAccounts} accounts!`);
  };

  const handleBroadcastFromActive = (targetIds: string[], text: string) => {
    setState((prev) => {
      const chats = [...prev.chats];
      const messages = [...prev.messages];
      const senderId = prev.activeAccountId;
      for (const targetId of targetIds) {
        const tempState = { ...prev, chats };
        const { chat, created } = findOrCreateDirectChat(tempState, senderId, targetId);
        if (created) chats.push(chat);
        const msg: Message = {
          id: uid('msg'),
          chatId: chat.id,
          senderId,
          text,
          createdAt: Date.now(),
          reactions: {},
          readBy: [senderId],
        };
        messages.push(msg);
      }
      return { ...prev, chats, messages };
    });
    notify(`Sent to ${targetIds.length} account${targetIds.length === 1 ? '' : 's'}`);
  };

  const handleStartDirect = (peerId: string) => {
    setState((prev) => {
      const { chat, created } = findOrCreateDirectChat(prev, prev.activeAccountId, peerId);
      return {
        ...prev,
        chats: created ? [...prev.chats, chat] : prev.chats,
        activeChatId: chat.id,
        messages: markChatRead(prev, chat.id, prev.activeAccountId),
      };
    });
    setMobileShowChat(true);
  };

  const handleOpenSaved = () => {
    setState((prev) => {
      const { chat, created } = findOrCreateSavedChat(prev, prev.activeAccountId);
      return {
        ...prev,
        chats: created ? [...prev.chats, chat] : prev.chats,
        activeChatId: chat.id,
      };
    });
    setMobileShowChat(true);
  };

  const handleCreateRoom = (
    type: 'group' | 'channel',
    title: string,
    description: string,
    memberIds: string[],
  ) => {
    const newChat: Chat = {
      id: uid(type === 'group' ? 'grp' : 'ch'),
      type,
      title,
      description,
      color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      memberIds: Array.from(new Set(memberIds)),
      adminIds: [activeAccount.id],
      createdAt: Date.now(),
    };
    const intro: Message = {
      id: uid('msg'),
      chatId: newChat.id,
      senderId: activeAccount.id,
      text:
        type === 'group'
          ? `Group "${title}" created with ${newChat.memberIds.length} workspace IDs.`
          : `Channel "${title}" launched. Subscribe & react from any account.`,
      createdAt: Date.now(),
      reactions: {},
      readBy: [activeAccount.id],
    };
    setState((prev) => ({
      ...prev,
      chats: [...prev.chats, newChat],
      messages: [...prev.messages, intro],
      activeChatId: newChat.id,
    }));
    setMobileShowChat(true);
    notify(`${type === 'group' ? 'Group' : 'Channel'} created`);
  };

  const handleToggleAccountChatList = (field: 'mutedChatIds' | 'archivedChatIds', chatId: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id !== prev.activeAccountId) return a;
        const list = a[field];
        const next = list.includes(chatId) ? list.filter((x) => x !== chatId) : [...list, chatId];
        return { ...a, [field]: next };
      }),
    }));
  };

  const handleAddMember = (chatId: string, accountId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => {
        if (c.id !== chatId || c.memberIds.includes(accountId)) return c;
        return { ...c, memberIds: [...c.memberIds, accountId] };
      }),
    }));
    notify('Member added');
  };

  const handleRemoveMember = (chatId: string, accountId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          memberIds: c.memberIds.filter((id) => id !== accountId),
          adminIds: c.adminIds.filter((id) => id !== accountId),
        };
      }),
    }));
    notify('Member removed');
  };

  const handleClearHistory = (chatId: string) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.filter((m) => m.chatId !== chatId),
      chats: prev.chats.map((c) =>
        c.id === chatId ? { ...c, pinnedMessageId: undefined } : c,
      ),
    }));
    notify('Chat history cleared');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleExportBackup = () => {
    downloadJson(`velopulse_backup_${new Date().toISOString().slice(0, 10)}.json`, state);
    notify('Backup JSON downloaded');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as AppState;
        if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
          notify('Invalid backup file');
          return;
        }
        setState({
          ...createSeedState(),
          ...parsed,
          accounts: parsed.accounts.slice(0, MAX_PLUS_ACCOUNTS),
        });
        setShowSettings(false);
        notify(`Imported ${Math.min(parsed.accounts.length, MAX_PLUS_ACCOUNTS)} accounts`);
      } catch {
        notify('Could not read backup file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetWorkspace = () => {
    const fresh = createSeedState();
    setState(fresh);
    setShowSettings(false);
    notify('Workspace reset to default');
  };

  const nextSlot = (() => {
    const used = new Set(state.accounts.map((a) => a.slot));
    let s = 1;
    while (used.has(s) && s <= maxAccounts) s += 1;
    return Math.min(s, maxAccounts);
  })();

  const isMuted = !!activeChat && activeAccount.mutedChatIds.includes(activeChat.id);
  const isArchived = !!activeChat && activeAccount.archivedChatIds.includes(activeChat.id);
  const activeDraft = activeChat
    ? state.drafts[draftKey(activeAccount.id, activeChat.id)] || ''
    : '';

  const totalUnread = state.accounts.reduce(
    (sum, acc) => sum + getUnreadCountForAccount(state.chats, state.messages, acc.id),
    0,
  );

  const handleUpdateAvatar = (accountId: string, dataUrl: string) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, avatarDataUrl: dataUrl } : a,
      ),
    }));
  };

  const handleGoNews = () => {
    setShowSettingsHub(false);
    const channel = state.chats.find(
      (c) => c.type === 'channel' && c.memberIds.includes(activeAccount.id),
    );
    if (channel) {
      handleSelectChat(channel.id);
    } else {
      setShowNewChat(true);
    }
  };

  if (isLocked && lockConfig.passcodeEnabled) {
    return (
      <LockScreen
        userName={activeAccount.name}
        onVerify={handleVerifyUnlock}
        onSignOut={handleResetLock}
      />
    );
  }

  return (
    <div className="relative h-full w-full flex flex-col md:flex-row overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-main)]">
      {/* 1. Left 20-Account Switcher Rail */}
      <div className={mobileShowChat || showSettingsHub ? 'hidden md:flex md:h-full' : 'flex md:h-full shrink-0'}>
        <AccountRail
          accounts={state.accounts}
          maxAccounts={maxAccounts}
          isPlus={isPlus}
          passcodeEnabled={lockConfig.passcodeEnabled}
          activeAccountId={activeAccount.id}
          chats={state.chats}
          messages={state.messages}
          onSelectAccount={(id) => {
            handleSelectAccount(id);
            setShowSettingsHub(false);
          }}
          onAddAccount={() => setAccountModal({ open: true })}
          onOpenManager={() => setShowManager(true)}
          onOpenPlus={() => setShowPlus(true)}
          onOpenSecurity={() => setShowSecurity(true)}
          onLockNow={() => setIsLocked(true)}
          onOpenSettings={() => setShowSettingsHub((v) => !v)}
        />
      </div>

      {showSettingsHub ? (
        <SettingsHub
          accounts={state.accounts}
          activeAccount={activeAccount}
          maxAccounts={maxAccounts}
          isPlus={isPlus}
          passcodeEnabled={lockConfig.passcodeEnabled}
          chats={state.chats}
          messages={state.messages}
          totalUnread={totalUnread}
          onSelectAccount={handleSelectAccount}
          onAddAccount={() => setAccountModal({ open: true })}
          onEditAccount={(acc) => setAccountModal({ open: true, editing: acc })}
          onUpdateAvatar={handleUpdateAvatar}
          onOpenManager={() => setShowManager(true)}
          onOpenChatSettings={() => setShowSettings(true)}
          onOpenSecurity={() => setShowSecurity(true)}
          onOpenStorage={() => setShowSettings(true)}
          onOpenPlus={() => setShowPlus(true)}
          onLockNow={() => setIsLocked(true)}
          onGoChats={() => {
            setShowSettingsHub(false);
            setMobileShowChat(false);
          }}
          onGoNews={handleGoNews}
          onGoProfile={() => setAccountModal({ open: true, editing: activeAccount })}
          onNotify={notify}
        />
      ) : (
        <>
          {/* 2. Chat List & Folders Sidebar */}
          <div
            className={`${
              mobileShowChat ? 'hidden md:flex' : 'flex'
            } flex-1 md:flex-none min-h-0 h-full`}
          >
            <ChatSidebar
              activeAccount={activeAccount}
              accounts={state.accounts}
              chats={state.chats}
              messages={state.messages}
              activeChatId={activeChat?.id || null}
              drafts={state.drafts}
              isPlus={isPlus}
              badgeIcon={state.premium?.badgeIcon}
              onSelectChat={handleSelectChat}
              onOpenMenu={() => setShowSettingsHub(true)}
              onOpenNewChat={() => setShowNewChat(true)}
              onOpenManager={() => setShowManager(true)}
              onOpenPlus={() => setShowPlus(true)}
            />
          </div>

          {/* Floating Mobile Bottom Navigation Bar */}
          {!mobileShowChat && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-28px)] max-w-[440px] h-[64px] rounded-full bg-[#15202e]/92 border border-white/[0.09] backdrop-blur-xl shadow-[0_14px_38px_rgba(0,0,0,0.5)] px-2 grid grid-cols-4 items-center gap-1 z-30"
            >
              <button
                type="button"
                onClick={handleGoNews}
                className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] cursor-pointer"
              >
                <Newspaper size={20} />
                <span className="text-[11px] font-medium leading-none">News</span>
              </button>
              <button
                type="button"
                aria-current="page"
                className="relative h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 bg-[#1b9df0]/18 text-[#5bb7f7] cursor-pointer"
              >
                <span className="relative">
                  <MessageSquare size={20} />
                  {totalUnread > 0 && (
                    <span className="font-mono-num absolute -top-2 -right-3.5 min-w-[18px] h-[16px] px-1 rounded-full bg-[#1b9df0] text-white text-[10px] font-bold flex items-center justify-center">
                      {totalUnread > 99 ? '99+' : totalUnread}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold leading-none">Chats</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsHub(true)}
                className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] cursor-pointer"
              >
                <Settings size={20} />
                <span className="text-[11px] font-medium leading-none">Settings</span>
              </button>
              <button
                type="button"
                onClick={() => setAccountModal({ open: true, editing: activeAccount })}
                className="h-[52px] rounded-full flex flex-col items-center justify-center gap-0.5 text-slate-300 hover:bg-white/[0.06] cursor-pointer"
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
          )}

          {/* 3. Main Chat Area */}
          <div
            className={`${
              mobileShowChat ? 'flex' : 'hidden md:flex'
            } flex-1 min-w-0 min-h-0 h-full`}
          >
        <ChatArea
          chat={activeChat}
          activeAccount={activeAccount}
          accounts={state.accounts}
          messages={activeMessages}
          draft={activeDraft}
          wallpaper={state.settings.wallpaper}
          bubbleStyle={state.settings.bubbleStyle}
          isPlus={isPlus}
          badgeIcon={state.premium?.badgeIcon}
          maxAttachmentBytes={maxAttachmentBytes}
          fontSize={state.settings.fontSize}
          enterToSend={state.settings.enterToSend}
          isMuted={isMuted}
          infoOpen={infoOpen}
          onBackMobile={() => setMobileShowChat(false)}
          onToggleInfo={() => setInfoOpen((v) => !v)}
          onToggleMute={() => activeChat && handleToggleAccountChatList('mutedChatIds', activeChat.id)}
          onChangeDraft={handleChangeDraft}
          onSendMessage={handleSendMessage}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
          onTogglePin={handleTogglePin}
          onToggleReaction={handleToggleReaction}
          onSaveMessage={handleSaveMessage}
          onOpenForward={(m) => setForwardMsg(m)}
          onSwitchAccount={handleSelectAccount}
          onOpenImage={(dataUrl, title) => setLightbox({ dataUrl, title })}
          jumpTargetId={jumpTargetId}
          onClearJumpTarget={() => setJumpTargetId(null)}
          onNotify={notify}
        />

        {/* 4. Right Info Drawer */}
        {activeChat && infoOpen && (
          <div className="hidden lg:flex h-full">
            <InfoDrawer
              chat={activeChat}
              activeAccount={activeAccount}
              accounts={state.accounts}
              messages={activeMessages}
              isMuted={isMuted}
              isArchived={isArchived}
              onClose={() => setInfoOpen(false)}
              onToggleMute={() => handleToggleAccountChatList('mutedChatIds', activeChat.id)}
              onToggleArchive={() => handleToggleAccountChatList('archivedChatIds', activeChat.id)}
              onSwitchAccount={handleSelectAccount}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
              onClearHistory={handleClearHistory}
              onJumpToMessage={(id) => setJumpTargetId(id)}
              onOpenImage={(dataUrl, title) => setLightbox({ dataUrl, title })}
            />
          </div>
        )}
      </div>
        </>
      )}

      {/* Modals */}
      {accountModal.open && (
        <AccountFormModal
          initial={accountModal.editing}
          nextSlot={accountModal.editing?.slot || nextSlot}
          maxAccounts={maxAccounts}
          onClose={() => setAccountModal({ open: false })}
          onSave={handleSaveAccount}
        />
      )}

      {showManager && (
        <AccountManagerModal
          accounts={state.accounts}
          maxAccounts={maxAccounts}
          activeAccountId={activeAccount.id}
          onClose={() => setShowManager(false)}
          onSwitchAccount={handleSelectAccount}
          onAddNew={() => {
            setShowManager(false);
            setAccountModal({ open: true });
          }}
          onEditAccount={(acc) => {
            setShowManager(false);
            setAccountModal({ open: true, editing: acc });
          }}
          onDeleteAccount={handleDeleteAccount}
          onAutoFillTwenty={handleAutoFillTwenty}
          onBroadcastFromActive={handleBroadcastFromActive}
        />
      )}

      {showNewChat && (
        <NewChatModal
          accounts={state.accounts}
          activeAccountId={activeAccount.id}
          onClose={() => setShowNewChat(false)}
          onStartDirect={handleStartDirect}
          onOpenSaved={handleOpenSaved}
          onCreateRoom={handleCreateRoom}
        />
      )}

      {forwardMsg && (
        <ForwardModal
          message={forwardMsg}
          chats={state.chats}
          activeAccountId={activeAccount.id}
          accounts={state.accounts}
          onClose={() => setForwardMsg(null)}
          onForwardToChat={handleForwardToChat}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={state.settings}
          isPlus={isPlus}
          onClose={() => setShowSettings(false)}
          onOpenPlus={() => setShowPlus(true)}
          onUpdateSettings={handleUpdateSettings}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetWorkspace={handleResetWorkspace}
        />
      )}

      {showPlus && (
        <PremiumModal
          settings={state.settings}
          premium={state.premium}
          onClose={() => setShowPlus(false)}
          onActivatePlan={handleActivatePlan}
          onCancelPlan={handleCancelPlan}
          onChangeBadge={handleChangeBadge}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {showSecurity && (
        <SecurityModal
          lockConfig={lockConfig}
          onClose={() => setShowSecurity(false)}
          onUpdatePasscode={handleUpdatePasscode}
          onLockNow={() => setIsLocked(true)}
          onNotify={notify}
        />
      )}

      {/* Image Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <X size={20} />
          </button>
          <img
            src={lightbox.dataUrl}
            alt={lightbox.title}
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Toast feedback */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-full bg-[var(--bg-sidebar)] border border-[var(--border-line)] shadow-xl text-xs font-medium text-[var(--text-main)]">
          {toast}
        </div>
      )}
    </div>
  );
}
