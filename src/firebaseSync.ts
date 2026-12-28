import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from './firebase';
import { detectDeviceInfo, getOrCreateSessionId } from './security';
import type {
  Account,
  AppSettings,
  Chat,
  Message,
  PremiumSubscription,
} from './types';

export interface UserSecurityProfile {
  ownerId: string;
  email: string;
  displayName: string;
  photoURL?: string;
  activeAccountId?: string;
  activeChatId?: string | null;
  passcodeEnabled: boolean;
  passcodeHash?: string;
  passcodeSalt?: string;
  autoLockMinutes: number;
  seeded: boolean;
  settings: AppSettings;
  premium?: PremiumSubscription | null;
}

export interface SessionRecord {
  id: string;
  ownerId: string;
  deviceLabel: string;
  browserLabel: string;
  revoked: boolean;
  lastActiveAt: number;
  createdAt: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  accent: 'ocean',
  wallpaper: 'pattern',
  bubbleStyle: 'classic',
  fontSize: 'md',
  enterToSend: true,
};

function sanitizeUsername(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);
  return clean || 'velopulse_id';
}

function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return clean || 'id_default';
}

function toAccountDoc(uid: string, a: Account) {
  return {
    ownerId: uid,
    slot: Math.min(30, Math.max(1, Math.round(a.slot))),
    name: (a.name || 'Workspace ID').slice(0, 80),
    username: sanitizeUsername(a.username || a.name),
    phoneLabel: (a.phoneLabel || '').slice(0, 60),
    bio: (a.bio || '').slice(0, 300),
    color: (a.color || '#22d3ee').slice(0, 20),
    statusText: (a.statusText || 'Online').slice(0, 60),
    archivedChatIds: (a.archivedChatIds || []).slice(0, 100),
    mutedChatIds: (a.mutedChatIds || []).slice(0, 100),
    pinnedChatIds: (a.pinnedChatIds || []).slice(0, 50),
  };
}

function toChatDoc(uid: string, c: Chat) {
  const base: Record<string, unknown> = {
    ownerId: uid,
    type: c.type,
    title: (c.title || 'Chat').slice(0, 120),
    description: (c.description || '').slice(0, 300),
    color: (c.color || '#0891b2').slice(0, 20),
    memberIds: (c.memberIds || []).slice(0, 35),
    adminIds: (c.adminIds || []).slice(0, 35),
  };
  if (c.pinnedMessageId) {
    base.pinnedMessageId = sanitizeId(c.pinnedMessageId);
  }
  return base;
}

function toMessageDoc(uid: string, m: Message) {
  const boundedReactions: Record<string, string[]> = {};
  const keys = Object.keys(m.reactions || {}).slice(0, 20);
  for (const k of keys) {
    boundedReactions[k] = (m.reactions[k] || []).slice(0, 35);
  }
  const base: Record<string, unknown> = {
    ownerId: uid,
    chatId: sanitizeId(m.chatId),
    senderId: sanitizeId(m.senderId),
    text: (m.text || '').slice(0, 4000),
    reactions: boundedReactions,
    readBy: (m.readBy || []).slice(0, 35),
    clientCreatedAt: Number.isFinite(m.createdAt) ? m.createdAt : Date.now(),
  };
  if (m.replyToId) base.replyToId = sanitizeId(m.replyToId);
  if (m.forwardedFrom) base.forwardedFrom = m.forwardedFrom.slice(0, 120);
  if (typeof m.editedAt === 'number') base.editedAt = m.editedAt;
  return base;
}

function tsToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function loadOrCreateWorkspace(user: User): Promise<{
  profile: UserSecurityProfile;
  accounts: Account[];
  chats: Chat[];
  messages: Message[];
  sessionId: string;
  sessionRevoked: boolean;
}> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let profile: UserSecurityProfile;
  if (!snap.exists()) {
    const primaryName = (user.displayName || user.email?.split('@')[0] || 'VeloPulse User').slice(0, 80);
    const primaryHandle = sanitizeUsername(primaryName);
    const primaryAcc: Account = {
      id: 'acc_1',
      slot: 1,
      name: primaryName,
      username: primaryHandle,
      phoneLabel: 'Primary Verified ID',
      bio: 'Verified VeloPulse workspace owner',
      color: '#0891b2',
      statusText: 'Online',
      archivedChatIds: [],
      mutedChatIds: [],
      pinnedChatIds: ['saved_acc_1'],
      createdAt: Date.now(),
    };
    const savedChat: Chat = {
      id: 'saved_acc_1',
      type: 'saved',
      title: 'Saved Messages',
      description: 'Personal notes, links & forwarded messages',
      color: '#0891b2',
      memberIds: ['acc_1'],
      adminIds: ['acc_1'],
      createdAt: Date.now(),
    };
    const hubChat: Chat = {
      id: 'grp_team_hub',
      type: 'group',
      title: 'VeloPulse Team Hub',
      description: 'Central group shared by all your connected workspace IDs.',
      color: '#10b981',
      memberIds: ['acc_1'],
      adminIds: ['acc_1'],
      createdAt: Date.now(),
    };
    const welcomeMsg: Message = {
      id: 'msg_welcome_1',
      chatId: 'saved_acc_1',
      senderId: 'acc_1',
      text: `Welcome to VeloPulse, ${primaryName}! Your account is protected by verified Google Sign-In. Open Privacy & Security anytime to enable Passcode App Lock or manage active devices.`,
      createdAt: Date.now(),
      reactions: {},
      readBy: ['acc_1'],
    };

    profile = {
      ownerId: uid,
      email: (user.email || '').slice(0, 200),
      displayName: primaryName.slice(0, 100),
      photoURL: (user.photoURL || '').slice(0, 600),
      activeAccountId: 'acc_1',
      activeChatId: 'saved_acc_1',
      passcodeEnabled: false,
      passcodeHash: '',
      passcodeSalt: '',
      autoLockMinutes: 5,
      seeded: true,
      settings: DEFAULT_SETTINGS,
      premium: null,
    };

    try {
      const batch = writeBatch(db);
      batch.set(userRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const subBatch = writeBatch(db);
      subBatch.set(doc(db, 'users', uid, 'accounts', primaryAcc.id), {
        ...toAccountDoc(uid, primaryAcc),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      subBatch.set(doc(db, 'users', uid, 'chats', savedChat.id), {
        ...toChatDoc(uid, savedChat),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      subBatch.set(doc(db, 'users', uid, 'chats', hubChat.id), {
        ...toChatDoc(uid, hubChat),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await subBatch.commit();

      await setDoc(doc(db, 'users', uid, 'messages', welcomeMsg.id), {
        ...toMessageDoc(uid, welcomeMsg),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }
  } else {
    const d = snap.data();
    profile = {
      ownerId: uid,
      email: String(d.email || user.email || ''),
      displayName: String(d.displayName || user.displayName || 'VeloPulse User'),
      photoURL: typeof d.photoURL === 'string' ? d.photoURL : undefined,
      activeAccountId: typeof d.activeAccountId === 'string' ? d.activeAccountId : 'acc_1',
      activeChatId: typeof d.activeChatId === 'string' ? d.activeChatId : null,
      passcodeEnabled: Boolean(d.passcodeEnabled),
      passcodeHash: typeof d.passcodeHash === 'string' ? d.passcodeHash : '',
      passcodeSalt: typeof d.passcodeSalt === 'string' ? d.passcodeSalt : '',
      autoLockMinutes: typeof d.autoLockMinutes === 'number' ? d.autoLockMinutes : 5,
      seeded: Boolean(d.seeded),
      settings: {
        ...DEFAULT_SETTINGS,
        ...(d.settings || {}),
      },
      premium: d.premium || null,
    };
  }

  // Register or refresh current browser session
  const sessionId = getOrCreateSessionId();
  const device = detectDeviceInfo();
  const sessionRef = doc(db, 'users', uid, 'sessions', sessionId);
  let sessionRevoked = false;
  try {
    const sessSnap = await getDoc(sessionRef);
    if (sessSnap.exists()) {
      const sData = sessSnap.data();
      if (sData.revoked) {
        sessionRevoked = true;
      } else {
        await updateDoc(sessionRef, {
          deviceLabel: device.deviceLabel,
          browserLabel: device.browserLabel,
          lastActiveAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(sessionRef, {
        ownerId: uid,
        deviceLabel: device.deviceLabel,
        browserLabel: device.browserLabel,
        revoked: false,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/sessions/${sessionId}`);
  }

  // Load bounded subcollections scoped strictly to ownerId
  let accounts: Account[] = [];
  let chats: Chat[] = [];
  let messages: Message[] = [];

  try {
    const [accSnap, chatSnap, msgSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'accounts'), where('ownerId', '==', uid), limit(35))),
      getDocs(query(collection(db, 'users', uid, 'chats'), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'messages'), where('ownerId', '==', uid), limit(250))),
    ]);

    accounts = accSnap.docs.map((docItem) => {
      const x = docItem.data();
      return {
        id: docItem.id,
        slot: Number(x.slot || 1),
        name: String(x.name || 'ID'),
        username: String(x.username || 'id'),
        phoneLabel: String(x.phoneLabel || ''),
        bio: String(x.bio || ''),
        color: String(x.color || '#0891b2'),
        statusText: String(x.statusText || 'Online'),
        archivedChatIds: Array.isArray(x.archivedChatIds) ? x.archivedChatIds : [],
        mutedChatIds: Array.isArray(x.mutedChatIds) ? x.mutedChatIds : [],
        pinnedChatIds: Array.isArray(x.pinnedChatIds) ? x.pinnedChatIds : [],
        createdAt: tsToMs(x.createdAt),
      };
    });

    chats = chatSnap.docs.map((docItem) => {
      const x = docItem.data();
      return {
        id: docItem.id,
        type: (x.type || 'direct') as Chat['type'],
        title: String(x.title || 'Chat'),
        description: String(x.description || ''),
        color: String(x.color || '#0891b2'),
        memberIds: Array.isArray(x.memberIds) ? x.memberIds : [],
        adminIds: Array.isArray(x.adminIds) ? x.adminIds : [],
        pinnedMessageId: typeof x.pinnedMessageId === 'string' ? x.pinnedMessageId : undefined,
        createdAt: tsToMs(x.createdAt),
      };
    });

    messages = msgSnap.docs.map((docItem) => {
      const x = docItem.data();
      return {
        id: docItem.id,
        chatId: String(x.chatId || ''),
        senderId: String(x.senderId || ''),
        text: String(x.text || ''),
        createdAt: Number(x.clientCreatedAt || tsToMs(x.createdAt)),
        editedAt: typeof x.editedAt === 'number' ? x.editedAt : undefined,
        replyToId: typeof x.replyToId === 'string' ? x.replyToId : undefined,
        forwardedFrom: typeof x.forwardedFrom === 'string' ? x.forwardedFrom : undefined,
        reactions: (x.reactions && typeof x.reactions === 'object' ? x.reactions : {}) as Record<string, string[]>,
        readBy: Array.isArray(x.readBy) ? x.readBy : [],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }

  return { profile, accounts, chats, messages, sessionId, sessionRevoked };
}

export async function syncProfilePatch(
  uid: string,
  patch: Partial<Pick<UserSecurityProfile, 'activeAccountId' | 'activeChatId' | 'settings' | 'premium' | 'seeded' | 'displayName' | 'photoURL'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncPasscodeSettings(
  uid: string,
  payload: {
    passcodeEnabled: boolean;
    passcodeHash: string;
    passcodeSalt: string;
    autoLockMinutes: number;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      passcodeEnabled: payload.passcodeEnabled,
      passcodeHash: payload.passcodeHash.slice(0, 128),
      passcodeSalt: payload.passcodeSalt.slice(0, 64),
      autoLockMinutes: Math.min(60, Math.max(0, Math.round(payload.autoLockMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertCloudAccount(uid: string, a: Account, isCreate: boolean): Promise<void> {
  const id = sanitizeId(a.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    const ref = doc(db, 'users', uid, 'accounts', id);
    if (isCreate) {
      await setDoc(ref, {
        ...toAccountDoc(uid, a),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: (a.name || 'Workspace ID').slice(0, 80),
        username: sanitizeUsername(a.username || a.name),
        phoneLabel: (a.phoneLabel || '').slice(0, 60),
        bio: (a.bio || '').slice(0, 300),
        color: (a.color || '#22d3ee').slice(0, 20),
        statusText: (a.statusText || 'Online').slice(0, 60),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function syncAccountChatLists(uid: string, a: Account): Promise<void> {
  const id = sanitizeId(a.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'accounts', id), {
      archivedChatIds: (a.archivedChatIds || []).slice(0, 100),
      mutedChatIds: (a.mutedChatIds || []).slice(0, 100),
      pinnedChatIds: (a.pinnedChatIds || []).slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudAccount(uid: string, accountId: string): Promise<void> {
  const id = sanitizeId(accountId);
  const path = `users/${uid}/accounts/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'accounts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createCloudChat(uid: string, c: Chat): Promise<void> {
  const id = sanitizeId(c.id);
  const path = `users/${uid}/chats/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'chats', id), {
      ...toChatDoc(uid, c),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudChatMembers(uid: string, chatId: string, memberIds: string[], adminIds: string[]): Promise<void> {
  const id = sanitizeId(chatId);
  const path = `users/${uid}/chats/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'chats', id), {
      memberIds: memberIds.slice(0, 35),
      adminIds: adminIds.slice(0, 35),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateCloudChatPin(uid: string, chatId: string, pinnedMessageId?: string): Promise<void> {
  const id = sanitizeId(chatId);
  const path = `users/${uid}/chats/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'chats', id), {
      pinnedMessageId: pinnedMessageId ? sanitizeId(pinnedMessageId) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createCloudMessage(uid: string, m: Message): Promise<void> {
  const id = sanitizeId(m.id);
  const path = `users/${uid}/messages/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'messages', id), {
      ...toMessageDoc(uid, m),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudMessageText(uid: string, messageId: string, text: string, editedAt: number): Promise<void> {
  const id = sanitizeId(messageId);
  const path = `users/${uid}/messages/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'messages', id), {
      text: text.slice(0, 4000),
      editedAt,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateCloudMessageReactions(uid: string, messageId: string, reactions: Record<string, string[]>): Promise<void> {
  const id = sanitizeId(messageId);
  const path = `users/${uid}/messages/${id}`;
  const bounded: Record<string, string[]> = {};
  for (const k of Object.keys(reactions).slice(0, 20)) {
    bounded[k] = (reactions[k] || []).slice(0, 35);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'messages', id), {
      reactions: bounded,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudMessage(uid: string, messageId: string): Promise<void> {
  const id = sanitizeId(messageId);
  const path = `users/${uid}/messages/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'messages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listUserSessions(uid: string): Promise<SessionRecord[]> {
  const path = `users/${uid}/sessions`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'sessions'), where('ownerId', '==', uid), limit(30)),
    );
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          ownerId: uid,
          deviceLabel: String(x.deviceLabel || 'Web Device'),
          browserLabel: String(x.browserLabel || 'Browser'),
          revoked: Boolean(x.revoked),
          lastActiveAt: tsToMs(x.lastActiveAt),
          createdAt: tsToMs(x.createdAt),
        };
      })
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function revokeUserSession(uid: string, sessionId: string): Promise<void> {
  const id = sanitizeId(sessionId);
  const path = `users/${uid}/sessions/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'sessions', id), {
      revoked: true,
      lastActiveAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function batchSeedAccounts(uid: string, accounts: Account[], savedChats: Chat[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const acc of accounts) {
      batch.set(doc(db, 'users', uid, 'accounts', sanitizeId(acc.id)), {
        ...toAccountDoc(uid, acc),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const chat of savedChats) {
      batch.set(doc(db, 'users', uid, 'chats', sanitizeId(chat.id)), {
        ...toChatDoc(uid, chat),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/accounts`);
  }
}
