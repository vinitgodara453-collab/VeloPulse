import React, { useState } from 'react';
import { Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { APP_LOGO_URL } from '../store';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onSignIn, error }) => {
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    setBusy(true);
    try {
      await onSignIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative h-full w-full flex items-center justify-center chat-wallpaper-aurora overflow-hidden p-4">
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-cyan-500/18 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/16 blur-3xl pointer-events-none"
      />

      <div className="relative w-full max-w-[420px] rounded-3xl glass-card p-7 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <img
            src={APP_LOGO_URL}
            alt="VeloPulse"
            className="w-20 h-20 rounded-2xl object-cover logo-halo mb-4"
          />
          <h1 className="text-2xl font-bold tracking-tight brand-text-glow">VeloPulse</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed max-w-xs">
            Sign in safely to unlock your private multi-account workspace with up to 30 IDs, cloud sync, and device security.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
            <ShieldCheck size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">Verified OAuth Sign-In</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Protected by Google verification. VeloPulse never asks for or stores your password or Telegram OTP.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
            <Lock size={18} className="text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">Strict Private Isolation</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Your IDs, chats, and settings are locked to your verified account with optional Passcode App Lock.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
            <Smartphone size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[var(--text-main)]">Active Sessions Control</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                View logged-in browsers and revoke any other device anytime from Privacy & Security.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-500/12 border border-red-500/30 text-xs text-red-400 text-center leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogin}
          disabled={busy}
          className="w-full py-3.5 px-4 rounded-2xl sheen-btn text-sm font-bold flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-wait cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-white text-slate-900 font-bold text-xs flex items-center justify-center shadow-sm">
            G
          </span>
          <span>{busy ? 'Opening secure sign-in...' : 'Continue with Google'}</span>
        </button>

        <p className="text-[11px] text-center text-[var(--text-subtle)] leading-relaxed">
          Independent encrypted workspace · Safe sign-in powered by verified Google authentication.
        </p>
      </div>
    </div>
  );
};
