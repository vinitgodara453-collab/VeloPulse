import React, { useState } from 'react';
import {
  Check,
  Crown,
  Gem,
  Lock,
  Moon,
  Star,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type {
  AccentTheme,
  AppSettings,
  BadgeIcon,
  BubbleStyle,
  PremiumPlan,
  PremiumSubscription,
  WallpaperMode,
} from '../types';
import {
  MAX_ACCOUNTS,
  MAX_PLUS_ACCOUNTS,
  PLUS_MONTHLY_PRICE,
  PLUS_YEARLY_PRICE,
} from '../types';
import {
  ACCENT_THEMES,
  APP_LOGO_URL,
  BADGE_OPTIONS,
  BUBBLE_STYLES,
  WALLPAPER_OPTIONS,
  formatInr,
  getYearlySavings,
  isPlusActive,
} from '../store';

export const PlusBadge: React.FC<{ icon?: BadgeIcon; size?: number; className?: string }> = ({
  icon = 'crown',
  size = 13,
  className = '',
}) => {
  const cls = `inline-block text-amber-400 shrink-0 ${className}`;
  if (icon === 'gem') return <Gem size={size} className={cls} aria-label="Plus member" />;
  if (icon === 'star') return <Star size={size} className={cls} aria-label="Plus member" />;
  if (icon === 'zap') return <Zap size={size} className={cls} aria-label="Plus member" />;
  return <Crown size={size} className={cls} aria-label="Plus member" />;
};

interface PremiumModalProps {
  settings: AppSettings;
  premium?: PremiumSubscription | null;
  onClose: () => void;
  onActivatePlan: (plan: PremiumPlan) => void;
  onCancelPlan: () => void;
  onChangeBadge: (badge: BadgeIcon) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  settings,
  premium,
  onClose,
  onActivatePlan,
  onCancelPlan,
  onChangeBadge,
  onUpdateSettings,
}) => {
  const active = isPlusActive(premium);
  const [selectedPlan, setSelectedPlan] = useState<PremiumPlan>(premium?.plan || 'yearly');
  const [view, setView] = useState<'plans' | 'studio'>(active ? 'studio' : 'plans');
  const savings = getYearlySavings();

  const expiryText =
    premium && active
      ? new Date(premium.expiresAt).toLocaleDateString([], {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';

  const comparison = [
    { feature: 'Workspace account IDs', free: `${MAX_ACCOUNTS} IDs`, plus: `${MAX_PLUS_ACCOUNTS} IDs` },
    { feature: 'Accent color themes', free: '1 theme (Ocean)', plus: '6 paired themes' },
    { feature: 'Chat wallpapers', free: '3 standard', plus: '6 (Aurora, Doodle, Sunset)' },
    { feature: 'Message bubble shapes', free: 'Classic', plus: 'Classic, Soft Pill, Sharp' },
    { feature: 'Max attachment size', free: '1.5 MB', plus: '5 MB per file' },
    { feature: 'Custom profile badge', free: 'None', plus: 'Crown, Diamond, Star, Bolt' },
    { feature: 'Extra reaction pack', free: '6 reactions', plus: '12 reactions (+Plus pack)' },
  ];

  const handlePickAccent = (id: AccentTheme, plusOnly: boolean) => {
    if (plusOnly && !active) {
      setView('plans');
      return;
    }
    onUpdateSettings({ accent: id });
  };

  const handlePickWallpaper = (id: WallpaperMode, plusOnly: boolean) => {
    if (plusOnly && !active) {
      setView('plans');
      return;
    }
    onUpdateSettings({ wallpaper: id });
  };

  const handlePickBubble = (id: BubbleStyle, plusOnly: boolean) => {
    if (plusOnly && !active) {
      setView('plans');
      return;
    }
    onUpdateSettings({ bubbleStyle: id });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl glass-card shadow-2xl overflow-hidden"
      >
        {/* Top Banner */}
        <div className="relative px-6 py-5 bg-gradient-to-br from-[#06101e] via-[#0b1f33] to-[#0a2f35] text-white flex items-start justify-between gap-4 border-b border-white/10 shrink-0 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-12 w-52 h-52 rounded-full bg-cyan-400/18 blur-3xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-16 left-20 w-48 h-48 rounded-full bg-emerald-400/14 blur-3xl pointer-events-none"
          />
          <div className="relative flex items-center gap-4">
            <img
              src={APP_LOGO_URL}
              alt="VeloPulse"
              className="w-13 h-13 rounded-2xl object-cover logo-halo shrink-0"
            />
            <div>
              <div className="flex items-center gap-2 text-amber-400">
                <Crown size={18} />
                <span className="text-lg font-bold tracking-tight text-white">VeloPulse Plus</span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-md leading-relaxed">
                {active
                  ? `Active ${premium?.plan === 'yearly' ? 'Annual' : 'Monthly'} plan · Valid until ${expiryText}`
                  : 'Unlock exclusive themes, wallpapers, bubble shapes, extra IDs, and a custom profile badge.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close VeloPulse Plus"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Switch */}
        <div className="px-6 pt-3 pb-2 border-b border-[var(--border-line)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-input)]">
            <button
              type="button"
              onClick={() => setView('plans')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                view === 'plans'
                  ? 'bg-[var(--bg-sidebar)] text-[var(--text-main)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Plans & Benefits
            </button>
            <button
              type="button"
              onClick={() => setView('studio')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                view === 'studio'
                  ? 'bg-[var(--bg-sidebar)] text-[var(--text-main)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Theme Studio
            </button>
          </div>

          <span className="font-mono-num text-xs text-[var(--text-muted)]">
            {active ? 'Status: Active' : 'Status: Free tier'}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto thin-scroll p-6 space-y-6">
          {view === 'plans' ? (
            <>
              {/* Monthly / Yearly selector cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedPlan('monthly')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPlan === 'monthly'
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-amber-500/50'
                  }`}
                >
                  <p className="text-xs font-medium text-[var(--text-muted)]">Monthly Plan</p>
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="font-mono-num text-2xl font-bold text-[var(--text-main)]">
                      {formatInr(PLUS_MONTHLY_PRICE)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">/ month</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-2">
                    Flexible 30-day access. Switch or cancel anytime.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPlan('yearly')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPlan === 'yearly'
                      ? 'border-amber-400 bg-gradient-to-br from-amber-500/18 via-amber-500/10 to-emerald-500/10 shadow-[0_6px_22px_rgba(245,158,11,0.18),inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-amber-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-amber-500">Annual Plan · Best value</p>
                    <span className="font-mono-num text-xs font-semibold text-emerald-500">
                      Save {savings.percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="font-mono-num text-2xl font-bold text-[var(--text-main)]">
                      {formatInr(PLUS_YEARLY_PRICE)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">/ year</span>
                  </div>
                  <p className="font-mono-num text-xs text-[var(--text-muted)] mt-2">
                    Just {formatInr(savings.perMonth)}/mo · Save {formatInr(savings.amount)} yearly
                  </p>
                </button>
              </div>

              {/* Action row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-line)]">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-main)]">
                    {active && premium?.plan === selectedPlan
                      ? `You are on the ${selectedPlan === 'yearly' ? 'Annual' : 'Monthly'} plan`
                      : `Activate ${selectedPlan === 'yearly' ? 'Annual' : 'Monthly'} Plus — ${formatInr(
                          selectedPlan === 'yearly' ? PLUS_YEARLY_PRICE : PLUS_MONTHLY_PRICE,
                        )}`}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Local workspace preview mode · Activates instantly with no real payment charge.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {active && (
                    <button
                      type="button"
                      onClick={onCancelPlan}
                      className="px-3.5 py-2.5 rounded-xl border border-red-500/35 text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Cancel Plus
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onActivatePlan(selectedPlan);
                      setView('studio');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:brightness-105 text-slate-950 text-xs font-bold shadow-[0_6px_20px_rgba(245,158,11,0.34),inset_0_1px_0_rgba(255,255,255,0.5)] cursor-pointer whitespace-nowrap transition-all active:scale-[0.97]"
                  >
                    {active && premium?.plan === selectedPlan
                      ? 'Open Theme Studio'
                      : `Activate ${formatInr(
                          selectedPlan === 'yearly' ? PLUS_YEARLY_PRICE : PLUS_MONTHLY_PRICE,
                        )}`}
                  </button>
                </div>
              </div>

              {/* Comparison matrix */}
              <div>
                <h3 className="text-xs font-semibold text-[var(--text-muted)] mb-2.5">
                  Free vs VeloPulse Plus
                </h3>
                <div className="border border-[var(--border-line)] rounded-xl overflow-hidden">
                  <div className="grid grid-cols-3 px-4 py-2.5 bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-muted)] border-b border-[var(--border-line)]">
                    <span>Feature</span>
                    <span>Free</span>
                    <span className="text-amber-500">VeloPulse Plus</span>
                  </div>
                  {comparison.map((row) => (
                    <div
                      key={row.feature}
                      className="grid grid-cols-3 px-4 py-2.5 text-xs border-b last:border-b-0 border-[var(--border-line)] items-center"
                    >
                      <span className="text-[var(--text-main)] font-medium">{row.feature}</span>
                      <span className="font-mono-num text-[var(--text-muted)]">{row.free}</span>
                      <span className="font-mono-num text-[var(--text-main)] font-semibold flex items-center gap-1.5">
                        <Check size={13} className="text-amber-500 shrink-0" />
                        {row.plus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {!active && (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                  <span className="text-[var(--text-main)]">
                    Locked themes & wallpapers require VeloPulse Plus ({formatInr(PLUS_MONTHLY_PRICE)}/mo or {formatInr(PLUS_YEARLY_PRICE)}/yr).
                  </span>
                  <button
                    type="button"
                    onClick={() => setView('plans')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold whitespace-nowrap cursor-pointer"
                  >
                    View Plans
                  </button>
                </div>
              )}

              {/* Light / Dark Mode */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">Base Mode</p>
                <div className="grid grid-cols-2 gap-2.5">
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

              {/* Accent Color Themes */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                  Accent Theme (applies across entire app)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ACCENT_THEMES.map((t) => {
                    const locked = t.plusOnly && !active;
                    const selected = settings.accent === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handlePickAccent(t.id, t.plusOnly)}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-main)] font-semibold'
                            : 'border-[var(--border-line)] hover:bg-[var(--bg-hover)] text-[var(--text-main)]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                            style={{ backgroundColor: t.swatch }}
                          />
                          <span className="truncate">{t.label}</span>
                        </span>
                        {locked ? (
                          <Lock size={12} className="text-amber-500 shrink-0" />
                        ) : selected ? (
                          <Check size={13} className="text-[var(--accent)] shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat Wallpapers */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">Chat Wallpaper</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {WALLPAPER_OPTIONS.map((w) => {
                    const locked = w.plusOnly && !active;
                    const selected = settings.wallpaper === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handlePickWallpaper(w.id, w.plusOnly)}
                        className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                            : 'border-[var(--border-line)] hover:border-[var(--text-subtle)]'
                        }`}
                      >
                        <div className={`h-14 w-full ${w.previewClass} relative`}>
                          {locked && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center">
                              <Lock size={11} className="text-amber-400" />
                            </span>
                          )}
                        </div>
                        <div className="px-2.5 py-1.5 flex items-center justify-between text-xs bg-[var(--bg-surface)]">
                          <span className="font-medium text-[var(--text-main)]">{w.label}</span>
                          {w.plusOnly && !active && (
                            <span className="text-[10px] text-amber-500 font-semibold">Plus</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bubble Shape */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">Message Bubble Style</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {BUBBLE_STYLES.map((b) => {
                    const locked = b.plusOnly && !active;
                    const selected = settings.bubbleStyle === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handlePickBubble(b.id, b.plusOnly)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                            : 'border-[var(--border-line)] text-[var(--text-main)]'
                        }`}
                      >
                        <span className="truncate">{b.label}</span>
                        {locked && <Lock size={12} className="text-amber-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Badge Icon Picker */}
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                  Profile Plus Badge Icon
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {BADGE_OPTIONS.map((b) => {
                    const selected = (premium?.badgeIcon || 'crown') === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={!active}
                        onClick={() => onChangeBadge(b.id)}
                        className={`flex flex-col items-center gap-1.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          selected && active
                            ? 'border-amber-500 bg-amber-500/10 text-[var(--text-main)]'
                            : 'border-[var(--border-line)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'
                        }`}
                      >
                        <PlusBadge icon={b.id} size={18} />
                        <span>{b.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
