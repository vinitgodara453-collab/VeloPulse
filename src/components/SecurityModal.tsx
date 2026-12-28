import React, { useState } from 'react';
import { Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { generateSaltHex, hashPasscode } from '../security';

export interface LocalLockConfig {
  passcodeEnabled: boolean;
  passcodeHash: string;
  passcodeSalt: string;
  autoLockMinutes: number;
}

interface SecurityModalProps {
  lockConfig: LocalLockConfig;
  onClose: () => void;
  onUpdatePasscode: (payload: LocalLockConfig) => void;
  onLockNow: () => void;
  onNotify: (msg: string) => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({
  lockConfig,
  onClose,
  onUpdatePasscode,
  onLockNow,
  onNotify,
}) => {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);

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
      onUpdatePasscode({
        passcodeEnabled: true,
        passcodeHash: hash,
        passcodeSalt: salt,
        autoLockMinutes: lockConfig.autoLockMinutes || 5,
      });
      setNewPin('');
      setConfirmPin('');
      onNotify('Passcode App Lock enabled.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDisablePin = () => {
    onUpdatePasscode({
      passcodeEnabled: false,
      passcodeHash: '',
      passcodeSalt: '',
      autoLockMinutes: 0,
    });
    onNotify('Passcode App Lock disabled.');
  };

  const handleAutoLock = (minutes: number) => {
    if (!lockConfig.passcodeEnabled) return;
    onUpdatePasscode({
      ...lockConfig,
      autoLockMinutes: minutes,
    });
    onNotify(minutes === 0 ? 'Auto-lock turned off' : `Auto-lock set to ${minutes} min`);
  };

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
              <p className="text-xs text-[var(--text-muted)]">Direct on-device access & Passcode Lock</p>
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
          {/* Device-only Privacy Summary */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-main)]">
                Private on this device
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                No Google login required. Your accounts and chats stay saved directly inside this browser&apos;s local storage so only you can access them here.
              </p>
            </div>
          </div>

          {/* Passcode Lock */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-[var(--accent)]" />
                <span className="text-sm font-semibold text-[var(--text-main)]">Passcode App Lock</span>
              </div>
              <span
                className={`text-xs font-semibold ${
                  lockConfig.passcodeEnabled ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                }`}
              >
                {lockConfig.passcodeEnabled ? 'Enabled' : 'Off'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Stored only as a salted SHA-256 hash — your raw passcode is never saved anywhere.
            </p>

            {lockConfig.passcodeEnabled && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {[0, 1, 5, 15].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleAutoLock(m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        lockConfig.autoLockMinutes === m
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
                    onClick={handleDisablePin}
                    className="px-3.5 py-2 rounded-xl border border-red-500/35 text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
                  >
                    Disable Lock
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSavePin} className="space-y-2.5 pt-2 border-t border-[var(--border-line)]">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {lockConfig.passcodeEnabled ? 'Change passcode (4–6 digits)' : 'Set new passcode (4–6 digits)'}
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
                {savingPin ? 'Saving...' : lockConfig.passcodeEnabled ? 'Update Passcode' : 'Enable Passcode Lock'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
