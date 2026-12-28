import React, { useEffect, useState } from 'react';
import { Delete, Lock, LogOut } from 'lucide-react';
import { APP_LOGO_URL } from '../store';

interface LockScreenProps {
  userName: string;
  onVerify: (pin: string) => Promise<boolean>;
  onSignOut: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const LockScreen: React.FC<LockScreenProps> = ({ userName, onVerify, onSignOut }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const submitPin = async (value: string) => {
    if (value.length < 4 || checking) return;
    setChecking(true);
    setError('');
    try {
      const ok = await onVerify(value);
      if (!ok) {
        setError('Incorrect passcode. Please try again.');
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  const appendDigit = (digit: string) => {
    if (pin.length >= 6 || checking) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  const backspace = () => {
    if (checking) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        backspace();
      } else if (e.key === 'Enter' && pin.length >= 4) {
        void submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center chat-wallpaper-aurora backdrop-blur-xl p-4">
      <div className="w-full max-w-[340px] rounded-3xl glass-card p-7 flex flex-col items-center text-center space-y-5">
        <div className="relative">
          <img
            src={APP_LOGO_URL}
            alt="VeloPulse"
            className="w-16 h-16 rounded-2xl object-cover logo-halo"
          />
          <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[var(--bg-sidebar)] border border-[var(--border-line)] flex items-center justify-center text-[var(--accent)] shadow">
            <Lock size={13} />
          </span>
        </div>

        <div>
          <h1 className="text-lg font-bold brand-text-glow">VeloPulse Locked</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Enter passcode for <span className="text-[var(--text-main)] font-medium">{userName}</span>
          </p>
        </div>

        {/* Glowing passcode dots */}
        <div className="flex items-center justify-center gap-3 h-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  filled
                    ? 'bg-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)] scale-110'
                    : 'bg-[var(--bg-input)] border border-[var(--border-line)]'
                }`}
              />
            );
          })}
        </div>

        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2.5 w-full pt-1">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => appendDigit(k)}
              className="h-13 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-line)] text-lg font-semibold font-mono-num text-[var(--text-main)] active:scale-95 transition-all cursor-pointer"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={backspace}
            aria-label="Delete digit"
            className="h-13 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-line)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] active:scale-95 transition-all cursor-pointer"
          >
            <Delete size={19} />
          </button>
          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="h-13 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-line)] text-lg font-semibold font-mono-num text-[var(--text-main)] active:scale-95 transition-all cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => submitPin(pin)}
            disabled={pin.length < 4 || checking}
            className="h-13 rounded-2xl sheen-btn text-xs font-bold disabled:opacity-35 disabled:shadow-none cursor-pointer"
          >
            {checking ? '...' : 'Unlock'}
          </button>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/35 text-xs font-semibold text-red-400 hover:bg-red-500/25 cursor-pointer"
            >
              Confirm reset lock
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-line)] text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-red-400 transition-colors pt-1 cursor-pointer"
          >
            <LogOut size={13} />
            Forgot passcode? Reset lock
          </button>
        )}
      </div>
    </div>
  );
};
