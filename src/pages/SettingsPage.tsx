import React, { useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { CurrencyCode, LanguageCode } from '../types/larga';
import { ConfirmDialog, PillToggle, ToggleSwitch } from '../components/ui/Primitives';

/**
 * Settings Page directly inspired by the attached minimalist reference:
 * bold "Settings" heading, crisp 1px horizontal divider rows, and the
 * prominent high-contrast [ Light | Dark ] pill switcher for Appearance.
 */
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
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="larga-surface rounded-2xl overflow-hidden">
        {/* Header section echoing the attached reference */}
        <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-[var(--border-hairline)]">
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            <span className="ink-highlight">Settings</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Personalize your theme, AI ticket scanner, privacy, currency, and Travel Pass ID.
          </p>
        </div>

        {/* Divided Settings Rows */}
        <div className="divide-y divide-[var(--border-hairline)]">
          {/* Row 1: Appearance (matching attached reference) */}
          <div className="px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Appearance
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Switch Larga between crisp Light and charcoal Dark interface themes.
              </div>
            </div>
            <PillToggle
              size="md"
              value={settings.theme}
              onChange={(val) => {
                setTheme(val);
                pushToast({
                  title: `Switched to ${val === 'dark' ? 'Dark' : 'Light'} mode`,
                  variant: 'info',
                });
              }}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>

          {/* Row 2: Regional & Budget Preferences */}
          <div className="px-6 sm:px-8 py-6 space-y-4">
            <div>
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Currency, Language &amp; Budget
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Default currency is Philippine Peso (PHP / ₱) with live conversion preview.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Display Currency
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) =>
                    updateSettings({ currency: e.target.value as CurrencyCode })
                  }
                  className="larga-input w-full px-3 py-2 rounded-lg"
                >
                  <option value="PHP">PHP (₱) — Philippine Peso</option>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="JPY">JPY (¥) — Japanese Yen</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Language
                </label>
                <select
                  value={settings.language}
                  onChange={(e) =>
                    updateSettings({ language: e.target.value as LanguageCode })
                  }
                  className="larga-input w-full px-3 py-2 rounded-lg"
                >
                  <option value="en">English</option>
                  <option value="fil">Filipino (Tagalog)</option>
                  <option value="ceb">Cebuano (Bisaya)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Monthly Budget (PHP ₱)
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
                  className="larga-input w-full px-3 py-2 rounded-lg font-mono-code"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Privacy & Friend Visibility */}
          <div className="px-6 sm:px-8 py-6 space-y-4">
            <div>
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Privacy &amp; Location Controls
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Friends only see what you explicitly enable. Private location history is never shared automatically.
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    Optional Location Tracking
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Suggest visit confirmations when you arrive at a new city.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.locationTracking}
                  onChange={(v) => updateSettings({ locationTracking: v })}
                  label="Optional Location Tracking"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    Share Exploration Map with Friends
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Allow accepted friends to compare confirmed destinations with you.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.privacy.shareMapWithFriends}
                  onChange={(v) =>
                    updateSettings({
                      privacy: { ...settings.privacy, shareMapWithFriends: v },
                    })
                  }
                  label="Share Exploration Map with Friends"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    Share Travel Statistics
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Display your total distance and journey counts on friend leaderboards.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.privacy.shareStatsWithFriends}
                  onChange={(v) =>
                    updateSettings({
                      privacy: { ...settings.privacy, shareStatsWithFriends: v },
                    })
                  }
                  label="Share Travel Statistics"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    Public Travel Passport Link
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Allow anyone with your passport link to view your badges.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.privacy.publicPassport}
                  onChange={(v) =>
                    updateSettings({
                      privacy: { ...settings.privacy, publicPassport: v },
                    })
                  }
                  label="Public Travel Passport Link"
                />
              </div>
            </div>
          </div>

          {/* Row 4: Notifications */}
          <div className="px-6 sm:px-8 py-6 space-y-4">
            <div>
              <div className="text-base font-semibold text-[var(--text-primary)]">
                Notifications
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                Choose which alerts appear while using Larga.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="flex items-center justify-between gap-3 larga-elevated rounded-lg p-3">
                <span className="font-medium">Ticket Reminders</span>
                <ToggleSwitch
                  checked={settings.notifications.ticketReminders}
                  onChange={(v) =>
                    updateSettings({
                      notifications: { ...settings.notifications, ticketReminders: v },
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3 larga-elevated rounded-lg p-3">
                <span className="font-medium">Achievement Unlocks</span>
                <ToggleSwitch
                  checked={settings.notifications.achievementUnlocks}
                  onChange={(v) =>
                    updateSettings({
                      notifications: { ...settings.notifications, achievementUnlocks: v },
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3 larga-elevated rounded-lg p-3">
                <span className="font-medium">Friend Activity</span>
                <ToggleSwitch
                  checked={settings.notifications.friendActivity}
                  onChange={(v) =>
                    updateSettings({
                      notifications: { ...settings.notifications, friendActivity: v },
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3 larga-elevated rounded-lg p-3">
                <span className="font-medium">Budget Alerts</span>
                <ToggleSwitch
                  checked={settings.notifications.budgetAlerts}
                  onChange={(v) =>
                    updateSettings({
                      notifications: { ...settings.notifications, budgetAlerts: v },
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Row 5: Connected Travel Pass & Prototype Data */}
          <div className="px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-base font-semibold text-[var(--text-primary)]">
                My Travel Pass ID &amp; Demo Data
              </div>
              <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {profile.walletConnected ? 'Travel Pass Ready (Tamper-Proof Stamps On)' : 'Travel Pass Paused'} ·{' '}
                <span className="font-mono-code">
                  {profile.walletAddress.slice(0, 10)}...{profile.walletAddress.slice(-6)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={toggleWalletConnection}
                className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
              >
                {profile.walletConnected ? 'Pause Travel Pass' : 'Enable Travel Pass'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Data?"
        description="This will restore all sample trips, tickets, friends, and pinned places back to their original defaults."
        confirmLabel="Yes, Reset All"
      />
    </div>
  );
};
