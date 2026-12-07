import React, { useState } from 'react';
import {
  ShieldCheck,
  ScanLine,
  Map as MapIcon,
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
  Play,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { CurrencyCode } from '../types/larga';
import { LargaSelect, PillToggle } from '../components/ui/Primitives';

export const AuthPage: React.FC<{ onReplayIntro?: () => void }> = ({ onReplayIntro }) => {
  const {
    state,
    accounts,
    authScreenMode,
    setTheme,
    loginWithCredentials,
    loginAsDemo,
    loginWithPolygonWallet,
    registerAccount,
    switchAccount,
  } = useLarga();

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
  const [submitting, setSubmitting] = useState(false);

  const isDark = state.settings.theme === 'dark';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await loginWithCredentials(identifier, password);
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not sign in.');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
    if (!res.ok) setError(res.error || 'Could not create account.');
  };

  const handlePolygonSignIn = async () => {
    setError(null);
    setSubmitting(true);
    const res = await loginWithPolygonWallet();
    setSubmitting(false);
    if (!res.ok) setError(res.error || 'Could not connect Polygon wallet.');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Minimal Branded Top Bar */}
      <header className="h-16 px-5 sm:px-8 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-lg leading-none">
            L!
          </div>
          <span className="font-sketch text-2xl font-bold tracking-tight leading-none">
            Larga!
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Replay Intro
            </button>
          )}
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
            aria-label="Toggle Light/Dark theme"
            className="w-9 h-9 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main 2-Column Editorial Auth Studio */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left (5 cols): Inverted Black Brand Card + Saved Device Accounts */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-3xl p-6 sm:p-7 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] shadow-[4px_5px_0px_var(--border-hairline)] space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold uppercase tracking-wider border border-current/25">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  SHA-256 &amp; Polygon Passport
                </span>
                <h1 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                  Every ride, stamped &amp; verified.
                </h1>
                <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                  Scan bus, ferry, train, and flight tickets, map every city you explore, track
                  your transit budget, and lock your travel history into a tamper-proof chain.
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-current/15 text-xs">
                <div className="flex items-center gap-2.5">
                  <ScanLine className="w-4 h-4 shrink-0" />
                  <span>Smart Ticket Scanner with instant fare extraction</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapIcon className="w-4 h-4 shrink-0" />
                  <span>World-to-street Explore map &amp; Discover wishlist</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Private per-account storage &amp; optional Polygon Wallet</span>
                </div>
              </div>
            </div>

            {/* Saved Accounts on This Device */}
            {accounts.length > 0 && (
              <div className="larga-surface rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Saved Accounts on This Device
                  </span>
                  <span className="text-[10px] font-mono-code text-[var(--text-muted)]">
                    {accounts.length} profile{accounts.length > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="space-y-2">
                  {accounts.map((acct) => (
                    <button
                      key={acct.id}
                      type="button"
                      onClick={() => switchAccount(acct.id)}
                      className="w-full p-2.5 rounded-2xl border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-bold shrink-0">
                          {acct.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                            {acct.name}
                            {acct.isDemo && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono-code bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                                DEMO
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">
                            {acct.username} · {acct.homeCity}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right (7 cols): Branded Login / Create Account Form */}
          <div className="lg:col-span-7 larga-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div>
                  <h2 className="font-sketch text-3xl font-bold text-[var(--text-primary)] leading-tight">
                    <span className="ink-highlight">
                      {mode === 'login' ? 'Welcome back' : 'Create Travel Account'}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {mode === 'login'
                      ? 'Sign in with your email, @username, or Polygon wallet.'
                      : 'Set up your personal Travel Passport, currency, and SHA-256 chain.'}
                  </p>
                </div>

                <PillToggle
                  value={mode}
                  onChange={(v) => {
                    setMode(v as 'login' | 'signup');
                    setError(null);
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
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="larga-input w-full px-3.5 py-2.5 pr-10 rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="larga-btn-primary w-full py-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {submitting ? 'Signing in...' : 'Log In to Larga'}
                  </button>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[var(--border-hairline)]" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-[var(--bg-surface)] px-3 text-[11px] text-[var(--text-muted)] font-medium">
                        or continue with
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handlePolygonSignIn()}
                      className="larga-btn-secondary py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Polygon Wallet (Viem)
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
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
