import React, { useState } from 'react';
import {
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Lock,
  Bell,
  Wallet,
  Sun,
  Moon,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { CurrencyCode, LanguageCode } from '../types/larga';
import {
  ConfirmDialog,
  LargaSelect,
  ToggleSwitch,
} from '../components/ui/Primitives';

type SettingsSection = 'general' | 'privacy' | 'notifications' | 'pass';

const SECTIONS: { id: SettingsSection; label: string; desc: string; icon: React.ReactNode }[] = [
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
    setTheme,
    updateSettings,
    toggleWalletConnection,
    resetDemoData,
    pushToast,
  } = useLarga();

  const { settings, profile } = state;
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmPassToggleOpen, setConfirmPassToggleOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div>
        <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
          <span className="ink-highlight">Settings</span>
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Personalize your theme, currency, privacy, notifications, and Travel Pass ID.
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

        {/* Right Active Settings Card (8 cols) */}
        <div className="lg:col-span-8 larga-surface rounded-3xl overflow-hidden">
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
                      onChange={(v) => updateSettings({ language: v as LanguageCode })}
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
                    title: 'Optional Location Tracking',
                    desc: 'Suggest visit confirmations when arriving at a new city.',
                    checked: settings.locationTracking,
                    onChange: (v: boolean) => updateSettings({ locationTracking: v }),
                  },
                  {
                    title: 'Share Exploration Map with Friends',
                    desc: 'Allow accepted friends to compare confirmed places with you.',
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
                    desc: 'Allow anyone with your passport link to view your stamped badges.',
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
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetDemoData}
        actionType="delete"
        badge="RESET ALL DATA"
        title="Reset Demo Data?"
        description="This will restore all sample trips, tickets, friends, pinned places, and SHA-256 ledger blocks back to their original defaults."
        confirmLabel="Yes, Reset All"
      />
    </div>
  );
};
