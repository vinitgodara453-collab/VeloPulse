import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type { SessionRecord, UserSecurityProfile } from '../firebaseSync';
import { listUserSessions, revokeUserSession } from '../firebaseSync';
import { generateSaltHex, hashPasscode } from '../security';

interface SecurityModalProps {
  profile: UserSecurityProfile;
  currentSessionId: string;
  onClose: () => void;
  onUpdatePasscode: (payload: {
    passcodeEnabled: boolean;
    passcodeHash: string;
    passcodeSalt: string;
    autoLockMinutes: number;
  }) => Promise<void>;
  onLockNow: () => void;
  onSignOut: () => void;
  onNotify: (msg: string) => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({
  profile,
  currentSessionId,
  onClose,
  onUpdatePasscode,
  onLockNow,
  onSignOut,
  onNotify,
}) => {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const list = await listUserSessions(profile.ownerId);
      setSessions(list);
    } catch {
      onNotify('Could not load active sessions.');
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, [profile.ownerId]);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (!/^\d{4,6}$/.test(newPin)) {
      setPinError('Use 4 to 6 digits for your passcode.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Passcodes do not match.');
      return;
    }
    setSavingPin(true);
    try {
      const salt = generateSaltHex(16);
      const hash = await hashPasscode(newPin, salt);
      await onUpdatePasscode({
        passcodeEnabled: true,
        passcodeHash: hash,
        passcodeSalt: salt,
        autoLockMinutes: profile.autoLockMinutes || 5,
      });
      setNewPin('');
      setConfirmPin('');
      onNotify('Passcode App Lock enabled.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDisablePin = async () => {
    setSavingPin(true);
    try {
      await onUpdatePasscode({
        passcodeEnabled: false,
        passcodeHash: '',
        passcodeSalt: '',
        autoLockMinutes: 0,
      });
      onNotify('Passcode App Lock disabled.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleAutoLock = async (minutes: number) => {
    if (!profile.passcodeEnabled) return;
    await onUpdatePasscode({
      passcodeEnabled: true,
      passcodeHash: profile.passcodeHash || '',
      passcodeSalt: profile.passcodeSalt || '',
      autoLockMinutes: minutes,
    });
    onNotify(minutes === 0 ? 'Auto-lock turned off' : `Auto-lock set to ${minutes} min`);
  };

  const handleRevoke = async (sessionId: string) => {
    await revokeUserSession(profile.ownerId, sessionId);
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, revoked: true } : s)));
    onNotify('Device session signed out.');
  };

  const handleRevokeOthers = async () => {
    const others = sessions.filter((s) => s.id !== currentSessionId && !s.revoked);
    for (const s of others) {
      await revokeUserSession(profile.ownerId, s.id);
    }
    setSessions((prev) =>
      prev.map((s) => (s.id !== currentSessionId ? { ...s, revoked: true } : s)),
    );
    onNotify(`Revoked ${others.length} other session${others.length === 1 ? '' : 's'}.`);
  };

  const otherActiveCount = sessions.filter((s) => s.id !== currentSessionId && !s.revoked).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl glass-card shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 glass-header flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-emerald-400" />
            <div>
              <h2 className="text-base font-semibold text-[var(--text-main)]">Privacy & Security</h2>
              <p className="text-xs text-[var(--text-muted)]">Verified account, App Lock & active devices</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-5 space-y-5">
          {/* Verified Google Account */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  className="w-11 h-11 rounded-full object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full sheen-btn flex items-center justify-center font-bold text-sm shrink-0">
                  {profile.displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-main)] truncate flex items-center gap-1.5">
                  <span className="truncate">{profile.displayName}</span>
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">{profile.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/35 text-red-400 hover:bg-red-500/10 text-xs font-semibold shrink-0 cursor-pointer"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>

          {/* Passcode Lock */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-[var(--accent)]" />
                <span className="text-sm font-semibold text-[var(--text-main)]">Passcode App Lock</span>
              </div>
              <span className={`text-xs font-semibold ${profile.passcodeEnabled ? 'text-emerald-400' : 'text-[var(--text-muted)]'}`}>
                {profile.passcodeEnabled ? 'Enabled' : 'Off'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Stored only as a salted SHA-256 hash — your raw passcode is never saved or transmitted.
            </p>

            {profile.passcodeEnabled && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {[0, 1, 5, 15].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => void handleAutoLock(m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        profile.autoLockMinutes === m
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-line)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {m === 0 ? 'Auto-lock Off' : `Auto ${m}m`}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLockNow();
                    }}
                    className="px-4 py-2 rounded-xl sheen-btn text-xs font-bold cursor-pointer"
                  >
                    Lock Now
                  </button>
                  <button
                    type="button"
                    disabled={savingPin}
                    onClick={() => void handleDisablePin()}
                    className="px-3.5 py-2 rounded-xl border border-red-500/35 text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
                  >
                    Disable Lock
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSavePin} className="space-y-2.5 pt-2 border-t border-[var(--border-line)]">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {profile.passcodeEnabled ? 'Change passcode (4–6 digits)' : 'Set new passcode (4–6 digits)'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter PIN"
                  className="h-9 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-mono-num text-[var(--text-main)] focus:outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Confirm PIN"
                  className="h-9 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-line)] text-sm font-mono-num text-[var(--text-main)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
              {pinError && <p className="text-xs text-red-400">{pinError}</p>}
              <button
                type="submit"
                disabled={savingPin || newPin.length < 4}
                className="px-4 py-2 rounded-xl sheen-btn text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                {savingPin ? 'Saving...' : profile.passcodeEnabled ? 'Update Passcode' : 'Enable Passcode Lock'}
              </button>
            </form>
          </div>

          {/* Active Sessions */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone size={16} className="text-amber-400" />
                <span className="text-sm font-semibold text-[var(--text-main)]">Active Sessions</span>
              </div>
              {otherActiveCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleRevokeOthers()}
                  className="text-xs font-semibold text-red-400 hover:underline cursor-pointer"
                >
                  Log out others ({otherActiveCount})
                </button>
              )}
            </div>

            {loadingSessions ? (
              <p className="text-xs text-[var(--text-muted)]">Checking active devices...</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No session history recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => {
                  const isCurrent = s.id === currentSessionId;
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-line)]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                          {s.deviceLabel}
                          {isCurrent ? ' · This device' : ''}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {s.browserLabel} ·{' '}
                          {s.revoked
                            ? 'Signed out'
                            : new Date(s.lastActiveAt).toLocaleString([], {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                        </p>
                      </div>
                      {!isCurrent && !s.revoked && (
                        <button
                          type="button"
                          onClick={() => void handleRevoke(s.id)}
                          title="Revoke device session"
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
