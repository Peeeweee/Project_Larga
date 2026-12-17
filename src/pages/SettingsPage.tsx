import React, { useRef, useState } from 'react';
import {
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Lock,
  Bell,
  Wallet,
  Sun,
  Moon,
  UserCircle2,
  LogOut,
  Trash2,
  KeyRound,
  UserPlus,
  Check,
  Download,
  Upload,
  Camera,
  X,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { CurrencyCode, LanguageCode } from '../types/larga';
import { getTranslations } from '../i18n/translations';
import { parseOpenTransitRoutes } from '../utils/commuterTools';
import {
  ConfirmDialog,
  LargaSelect,
  Modal,
  ToggleSwitch,
} from '../components/ui/Primitives';
import { compressAvatarFile, type LargaAccount } from '../utils/accounts';

type SettingsSection = 'account' | 'general' | 'privacy' | 'notifications' | 'pass';

const SECTIONS: { id: SettingsSection; label: string; desc: string; icon: React.ReactNode }[] = [
  {
    id: 'account',
    label: 'Account & Security',
    desc: 'Switch accounts, password, sign out',
    icon: <UserCircle2 className="w-4 h-4" />,
  },
  {
    id: 'general',
    label: 'General & Theme',
    desc: 'Appearance, currency, language & budget',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
  {
    id: 'privacy',
    label: 'Privacy & Sharing',
    desc: 'Location & friend visibility controls',
    icon: <Lock className="w-4 h-4" />,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    desc: 'Ticket, badge, friend & budget alerts',
    icon: <Bell className="w-4 h-4" />,
  },
  {
    id: 'pass',
    label: 'Travel Pass & Data',
    desc: 'Pass ID, tamper-proof stamps & reset',
    icon: <Wallet className="w-4 h-4" />,
  },
];

export const SettingsPage: React.FC = () => {
  const {
    state,
    accounts,
    currentAccount,
    setTheme,
    updateSettings,
    updateProfile,
    toggleWalletConnection,
    resetDemoData,
    wipeAllTravelData,
    importOpenTransitRoutes,
    openAuthScreen,
    startSwitchAccountTransition,
    startSignOutTransition,
    changePassword,
    deleteCurrentAccount,
    exportAccountBackup,
    importAccountBackup,
    isCloudEnabled,
    syncStatus,
    lastSyncedAt,
    syncNow,
    pushToast,
  } = useLarga();

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const gtfsInputRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);
  const [bioDraft, setBioDraft] = useState(state.profile.bio);
  const [confirmSaveBioOpen, setConfirmSaveBioOpen] = useState(false);
  const [pendingSwitchAcct, setPendingSwitchAcct] = useState<LargaAccount | null>(null);
  const [pendingAvatarPreview, setPendingAvatarPreview] = useState<string | null>(null);
  const [confirmRemoveAvatarOpen, setConfirmRemoveAvatarOpen] = useState(false);

  const handleSettingsAvatarUpload = async (file: File) => {
    try {
      const dataUrl = await compressAvatarFile(file);
      setPendingAvatarPreview(dataUrl);
    } catch {
      pushToast({
        title: 'Could not load profile picture',
        description: 'Please pick a valid JPG, PNG, or WebP image.',
        variant: 'warning',
      });
    }
  };
  const [pendingBackupImport, setPendingBackupImport] = useState<{
    raw: string;
    fileName: string;
    tripsCount: number;
    ticketsCount: number;
    blocksCount: number;
  } | null>(null);

  const handleExportBackup = () => {
    const json = exportAccountBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const cleanHandle = profile.username.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'traveler';
    a.href = url;
    a.download = `larga-backup-${cleanHandle}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Full Larga backup exported (.json)',
      description: 'Includes all trips, tickets, pinned places, and your SHA-256 Travel Chain.',
      variant: 'success',
    });
  };

  const handlePickBackupFile = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      const candidate = parsed?.state ? parsed.state : parsed;
      if (
        !candidate ||
        !candidate.profile ||
        !Array.isArray(candidate.journeys) ||
        !Array.isArray(candidate.tickets)
      ) {
        pushToast({
          title: 'Invalid backup file',
          description: 'Please choose a valid Larga JSON backup exported from Settings.',
          variant: 'warning',
        });
        return;
      }
      setPendingBackupImport({
        raw,
        fileName: file.name,
        tripsCount: candidate.journeys.length,
        ticketsCount: candidate.tickets.length,
        blocksCount: Array.isArray(candidate.ledgerBlocks) ? candidate.ledgerBlocks.length : 0,
      });
    } catch {
      pushToast({
        title: 'Could not read backup file',
        description: 'File is not valid JSON.',
        variant: 'warning',
      });
    }
  };

  const { settings, profile } = state;
  const [activeSection, setActiveSection] = useState<SettingsSection>('account');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmWipeAllOpen, setConfirmWipeAllOpen] = useState(false);
  const [newHiddenZone, setNewHiddenZone] = useState('');
  const [confirmPassToggleOpen, setConfirmPassToggleOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);
  const [confirmChangePasswordOpen, setConfirmChangePasswordOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword || newPassword.length < 6) {
      setPasswordError('Enter your current password and a new password (at least 6 characters).');
      return;
    }
    setConfirmChangePasswordOpen(true);
  };

  const executeChangePassword = async () => {
    const res = await changePassword(currentPassword, newPassword);
    if (!res.ok) {
      setPasswordError(res.error || 'Could not update password.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPasswordError(null);
  };

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div>
        <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
          <span className="ink-highlight">{getTranslations(settings.language).pages.settingsTitle}</span>
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {getTranslations(settings.language).pages.settingsSubtitle}
        </p>
      </div>

      {/* 2-Column Settings Studio (Left Section Rail + Right Focused Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation Rail (4 cols) */}
        <div className="lg:col-span-4 space-y-2">
          {SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`w-full text-left rounded-2xl p-3.5 border-[1.5px] transition-all cursor-pointer flex items-center gap-3 ${
                  active
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)] shadow-[2px_3px_0px_var(--border-hairline)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  {sec.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{sec.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'opacity-75' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {sec.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Active Settings Card (8 cols) — overflow-visible so dropdown menus never clip */}
        <div className="lg:col-span-8 larga-surface rounded-3xl overflow-visible">
          {activeSection === 'account' && (
            <div className="divide-y divide-[var(--border-hairline)]">
              {/* Signed-In Account Summary */}
              <div className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative group">
                      <div className="w-14 h-14 rounded-2xl bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex items-center justify-center font-sketch font-bold text-xl shrink-0 overflow-hidden">
                        {profile.avatarUrl ? (
                          <img
                            src={profile.avatarUrl}
                            alt={profile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          profile.avatarInitials
                        )}
                      </div>
                      <input
                        ref={avatarFileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleSettingsAvatarUpload(file);
                          e.target.value = '';
                        }}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {profile.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono-code font-bold uppercase bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          {currentAccount?.isDemo
                            ? 'DEMO ACCOUNT'
                            : currentAccount?.authProvider === 'google'
                              ? 'GOOGLE ACCOUNT'
                              : currentAccount?.authProvider === 'wallet'
                                ? 'POLYGON WALLET'
                                : currentAccount?.supabaseUserId
                                  ? 'SUPABASE EMAIL'
                                  : 'LOCAL ACCOUNT'}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {currentAccount?.email} · {profile.username}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <button
                          type="button"
                          onClick={() => avatarFileInputRef.current?.click()}
                          className="larga-btn-secondary px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Camera className="w-3 h-3" />
                          {profile.avatarUrl ? 'Change Photo' : 'Add Photo'}
                        </button>
                        {profile.avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveAvatarOpen(true)}
                            className="larga-btn-secondary px-2 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openAuthScreen('signup')}
                      className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      New Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSignOutOpen(true)}
                      className="larga-btn-primary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>

                {/* Supabase Cloud Sync Status Bar */}
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0 mt-0.5">
                      <Cloud className="w-4 h-4 text-[var(--text-primary)]" />
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          Supabase Cloud Sync
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono-code font-bold uppercase border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
                          {!isCloudEnabled
                            ? 'NOT CONFIGURED'
                            : !currentAccount?.supabaseUserId
                              ? 'LOCAL ONLY'
                              : syncStatus === 'syncing'
                                ? 'SYNCING...'
                                : syncStatus === 'synced'
                                  ? 'SYNCED'
                                  : syncStatus === 'error'
                                    ? 'RETRY NEEDED'
                                    : 'READY'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {!isCloudEnabled
                          ? 'Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to .env.local to sync trips and SHA-256 blocks across devices.'
                          : !currentAccount?.supabaseUserId
                            ? 'Sign in with Google or a Supabase email account to enable automatic cross-device Postgres sync.'
                            : lastSyncedAt
                              ? `Last synced to Postgres · ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                              : 'Automatic 800ms cloud sync is active for this Travel Passport.'}
                      </p>
                    </div>
                  </div>

                  {isCloudEnabled && currentAccount?.supabaseUserId && (
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing'}
                      onClick={() => void syncNow()}
                      className="larga-btn-secondary px-3.5 py-2 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      {syncStatus === 'syncing' ? 'Syncing...' : 'Sync Now'}
                    </button>
                  )}
                </div>

                {/* Switch Accounts on This Device */}
                {accounts.length > 1 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-bold text-[var(--text-secondary)]">
                      Switch Account on This Device
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {accounts.map((acct) => {
                        const isCurrent = acct.id === currentAccount?.id;
                        return (
                          <button
                            key={acct.id}
                            type="button"
                            onClick={() => !isCurrent && setPendingSwitchAcct(acct)}
                            className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{acct.name}</div>
                              <div className={`text-[10px] truncate ${isCurrent ? 'opacity-75' : 'text-[var(--text-muted)]'}`}>
                                {acct.email}
                              </div>
                            </div>
                            {isCurrent && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Bio Editor */}
              <div className="p-6 space-y-3">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Traveler Bio</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Shown on your Digital Travel Passport and to connected friends.
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="Write a short bio about your travels..."
                  className="larga-input w-full px-3.5 py-2.5 rounded-xl text-xs"
                />
                <button
                  type="button"
                  onClick={() => setConfirmSaveBioOpen(true)}
                  className="larga-btn-secondary px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                >
                  Save Bio
                </button>
              </div>

              {/* Change Password */}
              <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    Change Password
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Passwords are protected with a salted SHA-256 hash.
                  </div>
                </div>

                {passwordError && (
                  <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--text-primary)]">
                    {passwordError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder={currentAccount?.isDemo ? 'Default: larga2026' : 'Enter current password'}
                      className="larga-input w-full px-3 py-2.5 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      New Password (6+ chars)
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="larga-input w-full px-3 py-2.5 rounded-xl"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
                >
                  Update Password
                </button>
              </form>

              {/* Danger Zone: Delete Account */}
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Delete Account</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Permanently remove this account, its trips, tickets, and local SHA-256 chain.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccountOpen(true)}
                  className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account
                </button>
              </div>
            </div>
          )}

          {activeSection === 'general' && (
            <div className="divide-y divide-[var(--border-hairline)]">
              {/* Compact Appearance Row */}
              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Appearance</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Switch between Light paper and Dark ink mode.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = settings.theme === 'dark' ? 'light' : 'dark';
                    setTheme(next);
                    pushToast({
                      title: `Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode`,
                      variant: 'info',
                    });
                  }}
                  className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-2 cursor-pointer shrink-0"
                >
                  {settings.theme === 'dark' ? (
                    <>
                      <Moon className="w-3.5 h-3.5" /> Dark
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5" /> Light
                    </>
                  )}
                </button>
              </div>

              {/* Opening Intro Animation Toggle */}
              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Skip Opening Animation
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Jump straight into Larga on page reload without playing the 10-second intro.
                  </div>
                </div>
                <ToggleSwitch
                  checked={Boolean(settings.skipOpeningIntro)}
                  onChange={(v) => {
                    updateSettings({ skipOpeningIntro: v });
                    try {
                      localStorage.setItem('larga_skip_intro_pref', v ? '1' : '0');
                    } catch {
                      // ignore storage error
                    }
                    pushToast({
                      title: v ? 'Opening intro skipped on startup' : 'Opening intro enabled on startup',
                      variant: 'info',
                    });
                  }}
                />
              </div>

              {/* Currency, Language & Monthly Budget */}
              <div className="p-6 space-y-4">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Currency, Language &amp; Monthly Budget
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Default is Philippine Peso (₱) with instant conversion across all pages.
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Currency
                    </label>
                    <LargaSelect
                      value={settings.currency}
                      onChange={(v) => updateSettings({ currency: v as CurrencyCode })}
                      options={[
                        { value: 'PHP', label: 'PHP (₱)', sublabel: 'Philippine Peso' },
                        { value: 'USD', label: 'USD ($)', sublabel: 'US Dollar' },
                        { value: 'EUR', label: 'EUR (€)', sublabel: 'Euro' },
                        { value: 'JPY', label: 'JPY (¥)', sublabel: 'Japanese Yen' },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Language
                    </label>
                    <LargaSelect
                      value={settings.language}
                      onChange={(v) => {
                        const lang = v as LanguageCode;
                        updateSettings({ language: lang });
                        const label = lang === 'fil' ? 'Filipino' : lang === 'ceb' ? 'Cebuano' : 'English';
                        pushToast({
                          title: `Language switched to ${label}`,
                          variant: 'info',
                        });
                      }}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'fil', label: 'Filipino' },
                        { value: 'ceb', label: 'Cebuano' },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                      Monthly Budget (₱)
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={settings.monthlyBudgetPhp}
                      onChange={(e) =>
                        updateSettings({
                          monthlyBudgetPhp: Math.max(500, Number(e.target.value) || 500),
                        })
                      }
                      className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold text-xs"
                    />
                  </div>
                </div>

                {/* Statutory 20% Discount Eligibility (#19) */}
                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      Student / Senior / PWD 20% Discount Profile
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Enables 20% statutory fare benchmarks &amp; discount reminders when logging rides.
                    </div>
                  </div>
                  <div className="w-full sm:w-52">
                    <LargaSelect
                      value={settings.discountTier || 'none'}
                      onChange={(v) =>
                        updateSettings({
                          discountTier: v as 'none' | 'student' | 'senior' | 'pwd',
                        })
                      }
                      options={[
                        { value: 'none', label: 'Regular Commuter' },
                        { value: 'student', label: 'Student (20% Off)' },
                        { value: 'senior', label: 'Senior Citizen (20% Off)' },
                        { value: 'pwd', label: 'PWD (20% Off)' },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'privacy' && (
            <div className="p-6 space-y-5">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Privacy &amp; Friend Visibility
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Friends only see what you explicitly allow. Private location history is never shared automatically.
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  {
                    title: 'Optional Location Tracking (Off by Default)',
                    desc: 'Used only when you tap GPS Check-In. Live location is never shared with friends.',
                    checked: settings.locationTracking,
                    onChange: (v: boolean) => updateSettings({ locationTracking: v }),
                  },
                  {
                    title: 'Delay Sharing Until Trips Are Done',
                    desc: 'Ongoing or planned rides stay private until marked Completed.',
                    checked: settings.privacy.delaySharingUntilCompleted !== false,
                    onChange: (v: boolean) =>
                      updateSettings({
                        privacy: { ...settings.privacy, delaySharingUntilCompleted: v },
                      }),
                  },
                  {
                    title: 'City-Level Rounding on Shared Views',
                    desc: 'Rounds map coordinates to city level (~11 km) on shared friend maps & public passports.',
                    checked: settings.privacy.cityLevelRounding !== false,
                    onChange: (v: boolean) =>
                      updateSettings({
                        privacy: { ...settings.privacy, cityLevelRounding: v },
                      }),
                  },
                  {
                    title: 'Share Confirmed Places with Friends',
                    desc: 'Allow accepted friends to compare visited cities (never live GPS).',
                    checked: settings.privacy.shareMapWithFriends,
                    onChange: (v: boolean) =>
                      updateSettings({
                        privacy: { ...settings.privacy, shareMapWithFriends: v },
                      }),
                  },
                  {
                    title: 'Share Travel Statistics',
                    desc: 'Show your total distance and trips on friend comparisons & leaderboards.',
                    checked: settings.privacy.shareStatsWithFriends,
                    onChange: (v: boolean) =>
                      updateSettings({
                        privacy: { ...settings.privacy, shareStatsWithFriends: v },
                      }),
                  },
                  {
                    title: 'Public Travel Passport Link',
                    desc: 'Allow anyone with your passport link to view your verified cities & badges.',
                    checked: settings.privacy.publicPassport,
                    onChange: (v: boolean) =>
                      updateSettings({
                        privacy: { ...settings.privacy, publicPassport: v },
                      }),
                  },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="larga-elevated rounded-2xl p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{row.title}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {row.desc}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={row.checked}
                      onChange={row.onChange}
                      label={row.title}
                    />
                  </div>
                ))}
              </div>

              {/* Hidden Privacy Zones (Home / School / Work) */}
              <div className="larga-elevated rounded-2xl p-4 space-y-3 text-xs">
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    Hidden Privacy Zones (Home &amp; School)
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Places or keywords listed here are automatically hidden from shared maps, feeds, and public passports.
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {(settings.privacy.hiddenZones || ['Home', 'School']).map((zone) => (
                    <span
                      key={zone}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[11px] font-bold"
                    >
                      {zone}
                      <button
                        type="button"
                        onClick={() => {
                          const next = (settings.privacy.hiddenZones || ['Home', 'School']).filter(
                            (z) => z !== zone
                          );
                          updateSettings({ privacy: { ...settings.privacy, hiddenZones: next } });
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label={`Remove ${zone}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newHiddenZone}
                    onChange={(e) => setNewHiddenZone(e.target.value)}
                    placeholder="Add zone (e.g. Home, Campus, Matina...)"
                    className="larga-input flex-1 px-3 py-2 rounded-xl text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newHiddenZone.trim();
                      if (!trimmed) return;
                      const current = settings.privacy.hiddenZones || ['Home', 'School'];
                      if (!current.some((z) => z.toLowerCase() === trimmed.toLowerCase())) {
                        updateSettings({
                          privacy: { ...settings.privacy, hiddenZones: [...current, trimmed] },
                        });
                      }
                      setNewHiddenZone('');
                    }}
                    className="larga-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Hide Zone
                  </button>
                </div>
              </div>

              {/* Hashes-Only On-Chain Guarantee + Delete All Data */}
              <div className="larga-elevated rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    Hashes-Only Blockchain Policy &amp; Data Erasure
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Personal data never goes on-chain (only cryptographic 32-byte hashes). You can wipe all saved trips &amp; stamps anytime.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmWipeAllOpen(true)}
                  className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold shrink-0 cursor-pointer"
                >
                  Delete All Travel Data
                </button>
              </div>
            </div>
          )}

          {activeSection === 'notifications' && (
            <div className="p-6 space-y-5">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">Notifications</div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Choose which alerts appear while using Larga.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  {
                    key: 'ticketReminders' as const,
                    label: 'Ticket Reminders',
                    desc: 'Alerts before upcoming departures',
                  },
                  {
                    key: 'achievementUnlocks' as const,
                    label: 'Badge Unlocks',
                    desc: 'When a new milestone is stamped',
                  },
                  {
                    key: 'friendActivity' as const,
                    label: 'Friend Activity',
                    desc: 'Shared trips and friend requests',
                  },
                  {
                    key: 'budgetAlerts' as const,
                    label: 'Budget Alerts',
                    desc: 'When nearing monthly fare limit',
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="larga-elevated rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{item.label}</div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.notifications[item.key]}
                      onChange={(v) =>
                        updateSettings({
                          notifications: { ...settings.notifications, [item.key]: v },
                        })
                      }
                      label={item.label}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'pass' && (
            <div className="p-6 space-y-5">
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  My Travel Pass ID &amp; Storage
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Your tamper-proof digital stamp identity for tickets and badges.
                </div>
              </div>

              <div className="larga-elevated rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {profile.walletConnected ? 'Travel Pass Active' : 'Travel Pass Paused'}
                  </span>
                  <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                    {profile.passportId}
                  </span>
                </div>
                <div className="font-mono-code text-[11px] text-[var(--text-secondary)] break-all">
                  {profile.walletAddress}
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmPassToggleOpen(true)}
                  className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
                >
                  {profile.walletConnected ? 'Pause Travel Pass' : 'Enable Travel Pass'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Data
                </button>
              </div>

              {/* Full JSON Backup & Restore Portability */}
              <div className="pt-5 border-t border-[var(--border-hairline)] space-y-3">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Full Backup &amp; Data Portability (.json)
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Download or restore your complete Larga account — trips, tickets, pinned places,
                    settings, and your entire SHA-256 Travel Chain.
                  </div>
                </div>

                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handlePickBackupFile(file);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={gtfsInputRef}
                  type="file"
                  accept=".txt,.csv,.json,text/csv,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const text = await file.text();
                    const imported = parseOpenTransitRoutes(text, file.name);
                    if (imported.length === 0) {
                      pushToast({
                        title: 'No valid transit routes found',
                        description: 'Upload a GTFS routes.txt CSV or open transit JSON feed.',
                        variant: 'warning',
                      });
                    } else {
                      importOpenTransitRoutes(imported);
                    }
                  }}
                />
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => gtfsInputRef.current?.click()}
                    className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import Open Transit Data (GTFS / Sakay.ph)
                  </button>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Full Backup (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import Backup (.json)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmPassToggleOpen}
        onClose={() => setConfirmPassToggleOpen(false)}
        onConfirm={toggleWalletConnection}
        actionType="archive"
        badge={profile.walletConnected ? 'PAUSE TRAVEL PASS' : 'ACTIVATE TRAVEL PASS'}
        title={profile.walletConnected ? 'Pause your Travel Pass?' : 'Enable your Travel Pass?'}
        description={
          profile.walletConnected
            ? 'Pausing suspends active pass stamping until you turn it back on. Your existing Tamper-Proof Travel Chain stays safely stored.'
            : 'Enabling reactivates your Travel Pass ID for stamping tickets, visits, and badges.'
        }
        confirmLabel={profile.walletConnected ? 'Yes, Pause Pass' : 'Yes, Enable Pass'}
        details={[
          { label: 'Passport ID', value: profile.passportId },
          { label: 'Network', value: profile.walletNetwork },
        ]}
      />

      <ConfirmDialog
        open={Boolean(pendingBackupImport)}
        onClose={() => setPendingBackupImport(null)}
        onConfirm={() => {
          if (!pendingBackupImport) return;
          const res = importAccountBackup(pendingBackupImport.raw);
          if (!res.ok) {
            pushToast({
              title: 'Backup restore failed',
              description: res.error,
              variant: 'warning',
            });
          }
          setPendingBackupImport(null);
        }}
        actionType="edit"
        badge="RESTORE BACKUP"
        title="Restore Larga Backup?"
        description="Importing this JSON backup will replace your current account's trips, tickets, pinned places, and SHA-256 Travel Chain with the backup contents."
        confirmLabel="Yes, Restore Backup"
        details={
          pendingBackupImport
            ? [
                { label: 'File', value: pendingBackupImport.fileName },
                { label: 'Trips & Tickets', value: `${pendingBackupImport.tripsCount} trips · ${pendingBackupImport.ticketsCount} tickets` },
                { label: 'SHA-256 Chain', value: `${pendingBackupImport.blocksCount} blocks` },
              ]
            : undefined
        }
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetDemoData}
        actionType="delete"
        badge="RESET ALL DATA"
        title="Reset Demo Data?"
        description="This will restore all sample trips, tickets, friends, pinned places, and SHA-256 ledger blocks back to their original defaults."
        confirmLabel="Yes, Reset All"
      />

      <ConfirmDialog
        open={confirmWipeAllOpen}
        onClose={() => setConfirmWipeAllOpen(false)}
        onConfirm={() => wipeAllTravelData()}
        actionType="delete"
        title="Delete All Travel Data?"
        description="This permanently erases all logged trips, tickets, visited stamps, planned trips, and local chain blocks from this account while keeping your login active."
        confirmLabel="Yes, Delete All Data"
      />

      <ConfirmDialog
        open={confirmSignOutOpen}
        onClose={() => setConfirmSignOutOpen(false)}
        onConfirm={() => startSignOutTransition()}
        actionType="archive"
        badge="SIGN OUT"
        title="Sign out of Larga?"
        description="You will be taken to the login screen. Your trips, tickets, and SHA-256 Travel Chain stay safely saved on this device."
        confirmLabel="Yes, Sign Out"
        details={[
          { label: 'Account', value: profile.name },
          { label: 'Email', value: currentAccount?.email || profile.username },
        ]}
      />

      {/* Branded Profile Photo Preview & Confirmation Card */}
      <Modal
        open={Boolean(pendingAvatarPreview)}
        onClose={() => setPendingAvatarPreview(null)}
        title={profile.avatarUrl ? 'Change Profile Photo?' : 'Set Profile Photo?'}
        subtitle="Preview how your new photo will look on your Digital Travel Passport and sidebar."
        maxWidthClass="max-w-sm"
      >
        {pendingAvatarPreview && (
          <div className="space-y-5 text-xs">
            <div className="flex items-center justify-center gap-4 py-2">
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-16 h-16 rounded-2xl bg-[var(--bg-elevated)] border-2 border-[var(--border-hairline)] flex items-center justify-center font-sketch text-xl font-bold overflow-hidden opacity-70">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="Current" className="w-full h-full object-cover" />
                  ) : (
                    profile.avatarInitials
                  )}
                </div>
                <span className="text-[10px] font-mono-code text-[var(--text-muted)]">Current</span>
              </div>
              <span className="font-mono-code text-sm font-bold text-[var(--text-muted)]">→</span>
              <div className="flex flex-col items-center gap-1.5">
                <div className="w-20 h-20 rounded-2xl bg-[var(--pill-active-bg)] border-2 border-[var(--border-strong)] shadow-[3px_4px_0px_var(--border-hairline)] overflow-hidden">
                  <img
                    src={pendingAvatarPreview}
                    alt="New preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[10px] font-mono-code font-bold text-[var(--text-primary)]">
                  New Photo
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setPendingAvatarPreview(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateProfile({ avatarUrl: pendingAvatarPreview });
                  setPendingAvatarPreview(null);
                }}
                className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
              >
                Yes, Save Photo
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Branded Remove Profile Photo Confirmation Card */}
      <ConfirmDialog
        open={confirmRemoveAvatarOpen}
        onClose={() => setConfirmRemoveAvatarOpen(false)}
        onConfirm={() => updateProfile({ avatarUrl: undefined })}
        actionType="delete"
        badge="REMOVE PHOTO"
        title="Remove profile photo?"
        description="Your Travel Passport and sidebar will switch back to your monochrome initials badge."
        confirmLabel="Yes, Remove Photo"
      />

      <ConfirmDialog
        open={Boolean(pendingSwitchAcct)}
        onClose={() => setPendingSwitchAcct(null)}
        onConfirm={() => {
          if (!pendingSwitchAcct) return;
          startSwitchAccountTransition(pendingSwitchAcct);
        }}
        actionType="transaction"
        badge="SWITCH PASSPORT"
        title={`Switch to ${pendingSwitchAcct?.name || 'account'}?`}
        description="Your current trips and SHA-256 chain stay safely saved. Switching loads this traveler's isolated Travel Passport."
        confirmLabel="Yes, Switch Passport"
        details={
          pendingSwitchAcct
            ? [
                { label: 'Traveler', value: pendingSwitchAcct.name },
                { label: 'Handle', value: pendingSwitchAcct.username },
                { label: 'Email', value: pendingSwitchAcct.email },
              ]
            : undefined
        }
      />

      <ConfirmDialog
        open={confirmSaveBioOpen}
        onClose={() => setConfirmSaveBioOpen(false)}
        onConfirm={() => updateProfile({ bio: bioDraft.trim() })}
        actionType="edit"
        badge="UPDATE BIO"
        title="Save traveler bio?"
        description="Update the biography displayed on your Travel Passport."
        confirmLabel="Yes, Save Bio"
      />

      <ConfirmDialog
        open={confirmChangePasswordOpen}
        onClose={() => setConfirmChangePasswordOpen(false)}
        onConfirm={() => void executeChangePassword()}
        actionType="edit"
        badge="SECURITY · PASSWORD"
        title="Update your password?"
        description="Confirm updating your account password with a new SHA-256 salted hash."
        confirmLabel="Yes, Update Password"
        details={[{ label: 'Account', value: currentAccount?.email || profile.username }]}
      />

      <ConfirmDialog
        open={confirmDeleteAccountOpen}
        onClose={() => setConfirmDeleteAccountOpen(false)}
        onConfirm={deleteCurrentAccount}
        actionType="delete"
        badge="DELETE ACCOUNT"
        title="Permanently delete account?"
        description="This will permanently delete this account and erase its trips, tickets, pinned places, and SHA-256 chain from this device."
        confirmLabel="Yes, Delete Account"
        details={[
          { label: 'Account', value: profile.name },
          { label: 'Email', value: currentAccount?.email || profile.username },
        ]}
      />
    </div>
  );
};
