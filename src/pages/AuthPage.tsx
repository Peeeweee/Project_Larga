import React, { useState } from 'react';
import {
  ShieldCheck,
  Sun,
  Moon,
  Eye,
  EyeOff,
  ArrowRight,
  Link2,
  UserPlus,
  LogIn,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Bus,
  TramFront,
  TrainFront,
  Ship,
  Plane,
  Compass,
  MapPin,
  Mail,
  Trash2,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { CurrencyCode } from '../types/larga';
import { ConfirmDialog, LargaSelect, Modal, PillToggle } from '../components/ui/Primitives';
import { WalletPickerModal } from '../components/ui/WalletPickerModal';
import type { LargaAccount } from '../utils/accounts';

/** Monochrome ink Google 'G' mark matching Larga's pure Black & White aesthetic */
const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 3v2.49h3.18c1.86-1.71 2.93-4.24 2.93-7.24 0-.4-.04-.79-.23-1.17z" />
    <path d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.18-2.49c-.88.59-2 .94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.38v2.56C5 19.79 8.33 22 12.17 22z" />
    <path d="M6.66 14.02c-.2-.59-.31-1.22-.31-1.87s.11-1.28.31-1.87V7.72H3.38A9.85 9.85 0 0 0 2.33 12.15c0 1.6.38 3.11 1.05 4.43l3.28-2.56z" />
    <path d="M12.17 6.23c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 3.29 14.82 2.3 12.17 2.3 8.33 2.3 5 4.51 3.38 7.72l3.28 2.56c.78-2.32 2.95-4.05 5.51-4.05z" />
  </svg>
);

export const AuthPage: React.FC = () => {
  const {
    state,
    accounts,
    authScreenMode,
    setTheme,
    loginWithCredentials,
    loginWithGoogle,
    requestPasswordReset,
    loginAsDemo,
    loginWithPolygonWallet,
    registerAccount,
    startSwitchAccountTransition,
    removeSavedAccount,
    isCloudEnabled,
  } = useLarga();

  // Saved passport removal (two-step verification)
  const [pendingRemoveAcct, setPendingRemoveAcct] = useState<LargaAccount | null>(null);
  const [verifyRemoveAcct, setVerifyRemoveAcct] = useState<LargaAccount | null>(null);
  const [removeConfirmText, setRemoveConfirmText] = useState('');

  const openSavedPassport = (acct: LargaAccount) => {
    setError(null);
    setNotice(null);
    startSwitchAccountTransition(acct);
  };

  const [mode, setMode] = useState<'login' | 'signup'>(authScreenMode);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sign Up / Onboarding form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [homeCity, setHomeCity] = useState('Manila');
  const [currency, setCurrency] = useState<CurrencyCode>('PHP');
  const [monthlyBudgetPhp, setMonthlyBudgetPhp] = useState('5000');
  const [includeSampleTrips, setIncludeSampleTrips] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

  const isDark = state.settings.theme === 'dark';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    const res = await loginWithCredentials(identifier, password);
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not sign in.');
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    const res = await loginWithGoogle();
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not start Google Sign-In.');
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    const res = await requestPasswordReset(resetEmail || identifier);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not send password reset email.');
    } else {
      setNotice(`Password reset link sent to ${(resetEmail || identifier).trim()}. Check your inbox.`);
      setForgotOpen(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    const res = await registerAccount({
      name,
      email,
      username,
      password: signupPassword,
      homeCity,
      currency,
      monthlyBudgetPhp: Math.max(500, Number(monthlyBudgetPhp) || 5000),
      includeSampleTrips,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not create account.');
    } else if (res.needsEmailConfirmation) {
      setNotice(`Verification link sent to ${email.trim()}. Confirm your email to activate your Cloud Passport.`);
      setMode('login');
    }
  };

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center relative p-3 sm:p-6 lg:p-8"
      style={{
        backgroundImage:
          'radial-gradient(color-mix(in srgb, var(--text-primary) 9%, transparent) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {/* Floating Corner Light/Dark Toggle */}
      <button
        type="button"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
        aria-label="Toggle Light/Dark theme"
        className="fixed top-4 right-4 z-20 w-9 h-9 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer transition-colors"
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Centered Passport-Cover Auth Spread */}
      <main className="w-full flex items-center justify-center">
        <div className="w-full max-w-md lg:max-w-5xl larga-surface rounded-3xl relative overflow-hidden p-5 sm:p-6 lg:p-8">
          {/* Double Hairline Passport Border + Corner Crop Marks (Desktop Spread) */}
          <div className="pointer-events-none hidden lg:block absolute inset-3 rounded-2xl border border-[var(--border-hairline)]" />
          <div className="pointer-events-none hidden lg:block absolute top-5 left-5 w-4 h-4 border-t-2 border-l-2 border-[var(--border-strong)] opacity-55" />
          <div className="pointer-events-none hidden lg:block absolute top-5 right-5 w-4 h-4 border-t-2 border-r-2 border-[var(--border-strong)] opacity-55" />
          <div className="pointer-events-none hidden lg:block absolute bottom-5 left-5 w-4 h-4 border-b-2 border-l-2 border-[var(--border-strong)] opacity-55" />
          <div className="pointer-events-none hidden lg:block absolute bottom-5 right-5 w-4 h-4 border-b-2 border-r-2 border-[var(--border-strong)] opacity-55" />

          {/* Subtle Radial Sunburst Ink Lines (Desktop) */}
          <svg
            viewBox="0 0 600 400"
            className="pointer-events-none hidden lg:block absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-[0.04]"
            fill="none"
          >
            <g stroke="currentColor" strokeWidth="1" strokeDasharray="4 6">
              <line x1="180" y1="160" x2="0" y2="0" />
              <line x1="180" y1="160" x2="600" y2="0" />
              <line x1="180" y1="160" x2="0" y2="160" />
              <line x1="180" y1="160" x2="600" y2="160" />
              <line x1="180" y1="160" x2="0" y2="400" />
              <line x1="180" y1="160" x2="600" y2="400" />
            </g>
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0 items-stretch">
            {/* MOBILE-ONLY COMPACT PASSPORT STRIP (Zero stretching on phones!) */}
            {accounts.length > 0 && (
              <div className="lg:hidden space-y-2 pb-4 border-b border-dashed border-[var(--border-hairline)]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)]">
                  <span>Quick Sign-In (Saved Passports)</span>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    {accounts.length}
                  </span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {accounts.map((acct) => (
                    <div
                      key={acct.id}
                      className="shrink-0 inline-flex items-center gap-1 pl-1 pr-1 py-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)]"
                    >
                      <button
                        type="button"
                        onClick={() => openSavedPassport(acct)}
                        className="inline-flex items-center gap-2 pl-1 pr-2 text-xs font-bold cursor-pointer"
                      >
                        <span className="w-6 h-6 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] flex items-center justify-center text-[10px] font-bold overflow-hidden">
                          {acct.avatarUrl ? (
                            <img src={acct.avatarUrl} alt={acct.name} className="w-full h-full object-cover" />
                          ) : (
                            acct.avatarInitials
                          )}
                        </span>
                        <span className="max-w-[120px] truncate">{acct.name}</span>
                      </button>
                      <button
                        type="button"
                        data-larga-logo-target="true"
                        onClick={() => setPendingRemoveAcct(acct)}
                        aria-label={`Remove ${acct.name} from this device`}
                        title="Remove from this device"
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LEFT (5 cols, Desktop Only): Ornate Larga! Passport Cover Emblem + Saved Device Accounts */}
            <div className="hidden lg:flex lg:col-span-5 lg:pr-7 lg:border-r-2 border-dashed border-[var(--border-hairline)] flex-col justify-between gap-6">
              {/* Top Mini Corner Stamps */}
              <div className="hidden sm:flex items-start justify-between gap-2">
                <div className="w-16 h-16 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)]/55 flex flex-col items-center justify-center text-[8px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-secondary)] -rotate-12 bg-[var(--bg-surface)]">
                  <span>DAVAO</span>
                  <span className="text-[7px] opacity-75">★ PH ★</span>
                  <span>ARRIVED</span>
                </div>

                <div className="px-2.5 py-1.5 rounded-xl border-[1.5px] border-[var(--border-strong)]/60 text-[8px] font-mono-code font-bold uppercase tracking-widest text-[var(--text-primary)] bg-[var(--bg-elevated)] rotate-3 text-center">
                  <div className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> SHA-256
                  </div>
                  <div className="text-[7px] text-[var(--text-secondary)]">POLYGON READY</div>
                </div>
              </div>

              {/* Center Astrolabe Compass L! Crest + Larga! Title */}
              <div className="flex flex-col items-center text-center space-y-3.5 py-1">
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 flex items-center justify-center">
                  <svg
                    viewBox="0 0 160 160"
                    className="animate-[spin_22s_linear_infinite] absolute inset-0 w-full h-full text-[var(--text-primary)] opacity-45"
                    fill="none"
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r="74"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeDasharray="4 6"
                    />
                    <circle cx="80" cy="6" r="3.5" fill="currentColor" />
                    <circle cx="154" cy="80" r="2.5" fill="currentColor" />
                    <circle cx="80" cy="154" r="3.5" fill="currentColor" />
                    <circle cx="6" cy="80" r="2.5" fill="currentColor" />
                  </svg>
                  <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[3px] border-[var(--border-strong)] shadow-[3px_5px_0px_var(--border-hairline)] flex items-center justify-center font-sketch font-bold text-2xl sm:text-4xl leading-none">
                    L!
                  </div>
                </div>

                <div className="space-y-1">
                  <h1 className="font-sketch text-4xl sm:text-5xl font-bold tracking-tight leading-none">
                    <span className="ink-highlight">Larga!</span>
                  </h1>
                  <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto leading-relaxed">
                    Every commute. Every island. Every ticket — stamped &amp; verified.
                  </p>
                </div>

                {/* 5-Mode Transit Pill Ribbon */}
                <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
                  {[
                    { icon: <Bus className="w-3 h-3" />, label: 'Bus' },
                    { icon: <TramFront className="w-3 h-3" />, label: 'Jeepney' },
                    { icon: <TrainFront className="w-3 h-3" />, label: 'Rail' },
                    { icon: <Ship className="w-3 h-3" />, label: 'Ferry' },
                    { icon: <Plane className="w-3 h-3" />, label: 'Flight' },
                  ].map((m) => (
                    <span
                      key={m.label}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)]"
                    >
                      {m.icon}
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Saved Accounts on This Device */}
              <div className="space-y-2.5">
                {accounts.length > 0 && (
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/65 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[var(--text-primary)]">
                        Saved Passports on This Device
                      </span>
                      <span className="text-[10px] font-mono-code text-[var(--text-muted)]">
                        {accounts.length} profile{accounts.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                      {accounts.map((acct) => (
                        <div
                          key={acct.id}
                          className="w-full rounded-xl border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center gap-1 pr-1.5 transition-colors"
                        >
                        <button
                          type="button"
                          onClick={() => openSavedPassport(acct)}
                          title={`Sign in as ${acct.name}`}
                          className="flex-1 min-w-0 p-2 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden">
                              {acct.avatarUrl ? (
                                <img
                                  src={acct.avatarUrl}
                                  alt={acct.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                acct.avatarInitials
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                                {acct.name}
                                {acct.isDemo && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[8px] font-mono-code bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                                    DEMO
                                  </span>
                                )}
                                {acct.authProvider === 'google' && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[8px] font-mono-code bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                                    GOOGLE
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)] truncate">
                                {acct.username} · {acct.homeCity}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                        </button>
                        <button
                          type="button"
                          data-larga-logo-target="true"
                          onClick={() => setPendingRemoveAcct(acct)}
                          aria-label={`Remove ${acct.name} from this device`}
                          title="Remove from this device"
                          className="w-7 h-7 shrink-0 rounded-lg border border-transparent hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bottom Passport Folio Coordinates */}
                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[9px] font-mono-code text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-2.5 h-2.5" /> DVO · CEB · MNL
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Compass className="w-2.5 h-2.5" /> PASSPORT 2026
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT (7 cols): Crisp Log In / Create Account Form */}
            <div className="lg:col-span-7 lg:pl-8 flex flex-col justify-center space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div className="min-w-0 flex-1">
                  <h2 className="font-sketch text-3xl font-bold text-[var(--text-primary)] leading-tight">
                    <span className="ink-highlight">
                      {mode === 'login' ? 'Welcome back' : 'Issue Travel Passport'}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {mode === 'login'
                      ? 'Sign in with Google, email, @username, or Polygon wallet.'
                      : 'Issue your cloud-synced Travel Passport, currency, and SHA-256 chain.'}
                  </p>
                </div>

                <PillToggle
                  value={mode}
                  onChange={(v) => {
                    setMode(v as 'login' | 'signup');
                    setError(null);
                    setNotice(null);
                    setForgotOpen(false);
                  }}
                  options={[
                    { value: 'login', label: 'Log In' },
                    { value: 'signup', label: 'Sign Up' },
                  ]}
                />
              </div>

              {error && (
                <div className="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
                  <span className="text-[var(--text-primary)] font-medium">{error}</span>
                </div>
              )}

              {notice && (
                <div className="rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 flex items-start gap-2.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
                  <span className="text-[var(--text-primary)] font-medium">{notice}</span>
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Email or @username
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="paulo@larga.ph or @paulomendoza"
                      className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block font-bold text-[var(--text-secondary)]">
                        Password
                      </label>
                      <button
                        type="button"
                        data-larga-logo-target="true"
                        onClick={() => {
                          setForgotOpen((v) => !v);
                          if (!resetEmail && identifier.includes('@')) setResetEmail(identifier);
                        }}
                        className="text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-2 cursor-pointer"
                      >
                        {forgotOpen ? 'Cancel reset' : 'Forgot password?'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={!forgotOpen}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="larga-input w-full px-3.5 py-2.5 pr-10 rounded-xl"
                      />
                      <button
                        type="button"
                        data-larga-logo-target="true"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="!absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {forgotOpen && (
                    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                        <Mail className="w-3.5 h-3.5" />
                        Send Password Reset Link
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="larga-input flex-1 px-3 py-2 rounded-xl"
                        />
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={(e) => void handlePasswordReset(e)}
                          className="larga-btn-primary px-4 py-2 rounded-full font-bold cursor-pointer shrink-0"
                        >
                          Send Link
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="larga-btn-primary w-full py-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {submitting ? 'Signing in...' : 'Log In to Larga'}
                  </button>

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[var(--border-hairline)]" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-[var(--bg-surface)] px-3 text-[11px] text-[var(--text-muted)] font-medium">
                        or continue with
                      </span>
                    </div>
                  </div>

                  {/* Primary Monochrome Google OAuth Button */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="larga-btn-secondary w-full py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <GoogleGIcon className="w-4 h-4" />
                    <span>Continue with Google</span>
                    <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono-code bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                      {isCloudEnabled ? 'CLOUD SYNC' : 'SETUP REQUIRED'}
                    </span>
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setWalletPickerOpen(true);
                      }}
                      className="larga-btn-secondary py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Connect Web3 Wallet
                    </button>
                    <button
                      type="button"
                      onClick={loginAsDemo}
                      className="larga-btn-secondary py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Try Demo Account
                    </button>
                  </div>

                  <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-4 py-2.5 text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2 flex-wrap">
                    <span>Demo Traveler credentials:</span>
                    <span className="font-mono-code font-bold text-[var(--text-primary)]">
                      paulo@larga.ph · larga2026
                    </span>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSignup} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Bianca Cruz"
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Username
                      </label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="@biancacruz"
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="bianca@example.com"
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Password (6+ characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Home City
                      </label>
                      <input
                        type="text"
                        value={homeCity}
                        onChange={(e) => setHomeCity(e.target.value)}
                        placeholder="Davao City"
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Currency
                      </label>
                      <LargaSelect
                        value={currency}
                        onChange={(v) => setCurrency(v as CurrencyCode)}
                        options={[
                          { value: 'PHP', label: 'PHP (₱)' },
                          { value: 'USD', label: 'USD ($)' },
                          { value: 'SGD', label: 'SGD (S$)' },
                          { value: 'JPY', label: 'JPY (¥)' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                        Monthly Budget
                      </label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={monthlyBudgetPhp}
                        onChange={(e) => setMonthlyBudgetPhp(e.target.value)}
                        className="larga-input w-full px-3.5 py-2.5 rounded-xl font-mono-code"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] cursor-pointer">
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">
                        Preload sample Philippine trips &amp; tickets
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Leave unchecked to start with a clean personal logbook and fresh SHA-256 Genesis block.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={includeSampleTrips}
                      onChange={(e) => setIncludeSampleTrips(e.target.checked)}
                      className="w-4 h-4 accent-black dark:accent-white shrink-0"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="larga-btn-primary w-full py-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    {submitting ? 'Creating Travel Pass...' : 'Create Account & Issue Travel Pass'}
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="larga-btn-secondary w-full py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <GoogleGIcon className="w-4 h-4" />
                    <span>Sign Up instantly with Google</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Step 1: Warning card */}
      <ConfirmDialog
        open={Boolean(pendingRemoveAcct)}
        onClose={() => setPendingRemoveAcct(null)}
        onConfirm={() => {
          if (!pendingRemoveAcct) return;
          setVerifyRemoveAcct(pendingRemoveAcct);
          setRemoveConfirmText('');
          setPendingRemoveAcct(null);
        }}
        actionType="delete"
        badge="REMOVE SAVED PASSPORT"
        title={`Remove ${pendingRemoveAcct?.name || 'this passport'} from this device?`}
        description={
          pendingRemoveAcct?.supabaseUserId
            ? 'This removes the saved passport from this device only. The Cloud Passport stays safe in Supabase, and you can sign back in with Google or email anytime.'
            : 'This permanently erases this local passport and ALL of its trips, tickets, receipts, badges, and SHA-256 chain from this device. This cannot be undone.'
        }
        confirmLabel="Continue"
        details={
          pendingRemoveAcct
            ? [
                { label: 'Traveler', value: pendingRemoveAcct.name },
                { label: 'Handle', value: pendingRemoveAcct.username },
                {
                  label: 'Type',
                  value: pendingRemoveAcct.isDemo
                    ? 'Demo account'
                    : pendingRemoveAcct.authProvider === 'google'
                      ? 'Google (cloud-synced)'
                      : pendingRemoveAcct.supabaseUserId
                        ? 'Email (cloud-synced)'
                        : pendingRemoveAcct.authProvider === 'wallet'
                          ? 'Polygon wallet (local)'
                          : 'Local only',
                },
              ]
            : undefined
        }
      />

      {/* Step 2: Type-to-confirm verification */}
      <Modal
        open={Boolean(verifyRemoveAcct)}
        onClose={() => {
          setVerifyRemoveAcct(null);
          setRemoveConfirmText('');
        }}
        title="Final verification"
        subtitle="One more step so nothing gets removed by accident."
        maxWidthClass="max-w-sm"
      >
        {verifyRemoveAcct && (
          <form
            className="space-y-4 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              if (removeConfirmText.trim().toLowerCase() !== verifyRemoveAcct.username.toLowerCase()) return;
              removeSavedAccount(verifyRemoveAcct.id);
              setVerifyRemoveAcct(null);
              setRemoveConfirmText('');
            }}
          >
            <div className="flex items-center gap-3 p-3 rounded-2xl border-[1.5px] border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <div className="w-10 h-10 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                {verifyRemoveAcct.avatarUrl ? (
                  <img src={verifyRemoveAcct.avatarUrl} alt={verifyRemoveAcct.name} className="w-full h-full object-cover" />
                ) : (
                  verifyRemoveAcct.avatarInitials
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[var(--text-primary)] truncate">{verifyRemoveAcct.name}</div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">{verifyRemoveAcct.email}</div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--text-primary)]" />
              <span>
                Type{' '}
                <span className="font-mono-code font-bold text-[var(--text-primary)]">
                  {verifyRemoveAcct.username}
                </span>{' '}
                below to confirm removal.
              </span>
            </div>

            <input
              type="text"
              autoFocus
              value={removeConfirmText}
              onChange={(e) => setRemoveConfirmText(e.target.value)}
              placeholder={verifyRemoveAcct.username}
              className="larga-input w-full px-3.5 py-2.5 rounded-xl font-mono-code"
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  setVerifyRemoveAcct(null);
                  setRemoveConfirmText('');
                }}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  removeConfirmText.trim().toLowerCase() !== verifyRemoveAcct.username.toLowerCase()
                }
                className="larga-btn-primary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Passport
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* EIP-6963 Multi-Wallet Picker (MetaMask, Coinbase, Rabby, Phantom, OKX, Trust, Brave) */}
      <WalletPickerModal
        open={walletPickerOpen}
        onClose={() => setWalletPickerOpen(false)}
        onSelectWallet={(provider, walletName) => loginWithPolygonWallet(provider, walletName)}
      />
    </div>
  );
};
