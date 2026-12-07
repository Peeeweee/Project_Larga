import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Edit3,
  Share2,
  Wallet,
  Award,
  MapPin,
  Settings,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import { TravelMap } from '../components/map/TravelMap';
import { Modal, SectionHeader } from '../components/ui/Primitives';
import { formatDistance, formatShortDate, TRANSPORT_MODE_META } from '../utils/format';

export const ProfilePage: React.FC = () => {
  const {
    state,
    metrics,
    updateProfile,
    toggleWalletConnection,
    setActivePage,
    pushToast,
  } = useLarga();

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(state.profile.name);
  const [username, setUsername] = useState(state.profile.username);
  const [homeCity, setHomeCity] = useState(state.profile.homeCity);
  const [bio, setBio] = useState(state.profile.bio);

  const unlockedAchievements = ACHIEVEMENT_DEFS.filter(
    (def) => metrics.metricValue(def.metric) >= def.target
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const initials = name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    updateProfile({
      name: name.trim(),
      username: username.trim(),
      homeCity: homeCity.trim(),
      bio: bio.trim(),
      avatarInitials: initials || state.profile.avatarInitials,
    });
    setEditOpen(false);
  };

  const handleSharePassport = async () => {
    const summary = `Larga Travel Passport · ${state.profile.name} (${state.profile.passportId})\nVisited: ${metrics.totalDestinationsVisited}/${metrics.totalDestinationsCount} destinations (${metrics.explorationPercent}%)\nJourneys: ${metrics.totalJourneys} · Distance: ${formatDistance(metrics.totalDistanceKm)}\nLevel ${metrics.explorerLevel} ${metrics.explorerTitle}`;
    try {
      await navigator.clipboard.writeText(summary);
      pushToast({
        title: 'Travel Passport copied to clipboard',
        description: 'Ready to share with friends.',
        variant: 'success',
      });
    } catch {
      pushToast({
        title: 'Shareable Passport Generated',
        description: summary,
        variant: 'info',
      });
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Profile &amp; Travel Passport"
        subtitle="Your personal Larga traveler identity, exploration milestones, and simulated blockchain wallet."
        action={
          <>
            <button
              type="button"
              onClick={handleSharePassport}
              className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Passport
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Profile
            </button>
          </>
        }
      />

      {/* Profile Identity + Digital Passport Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="larga-surface rounded-xl p-5 lg:col-span-2 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] flex items-center justify-center text-xl font-bold shrink-0">
              {state.profile.avatarInitials}
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                  {state.profile.name}
                </h2>
                <span className="font-mono-code text-xs text-[var(--text-muted)]">
                  {state.profile.username}
                </span>
              </div>
              <div className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {state.profile.homeCity} · Member since {formatShortDate(state.profile.memberSince)}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1">
                {state.profile.bio}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-hairline)] text-xs">
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Explored</div>
              <div className="text-base font-semibold font-mono-code mt-0.5">
                {metrics.totalDestinationsVisited} places
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Journeys</div>
              <div className="text-base font-semibold font-mono-code mt-0.5">
                {metrics.totalJourneys}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Distance</div>
              <div className="text-base font-semibold font-mono-code mt-0.5">
                {formatDistance(metrics.totalDistanceKm)}
              </div>
            </div>
            <div className="larga-elevated rounded-lg p-3">
              <div className="text-[var(--text-muted)]">Top Mode</div>
              <div className="text-base font-semibold mt-0.5">
                {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
              </div>
            </div>
          </div>
        </div>

        {/* Shareable Digital Passport Card */}
        <div className="larga-surface rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div>
              <div className="text-[10px] font-mono-code uppercase tracking-widest text-[var(--text-muted)]">
                Larga Travel Passport
              </div>
              <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)] mt-0.5">
                {state.profile.passportId}
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-medium">
              Lvl {metrics.explorerLevel}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-xl bg-white border border-[var(--border-hairline)] shrink-0">
              <QRCodeSVG
                value={`larga://passport/${state.profile.passportId}?u=${state.profile.username}`}
                size={84}
              />
            </div>
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-[var(--text-primary)]">
                {metrics.explorerTitle}
              </div>
              <div className="text-[var(--text-secondary)]">
                {metrics.countriesVisitedCount} Countries · {metrics.regionsVisitedCount} Regions
              </div>
              <div className="text-[var(--text-secondary)]">
                {unlockedAchievements.length} Unlocked Badges
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Visibility: {state.settings.privacy.publicPassport ? 'Public' : 'Private'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="larga-btn-secondary w-full py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            Manage Passport Privacy
          </button>
        </div>
      </div>

      {/* Personal Travel Map + Simulated Blockchain Wallet */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="larga-surface rounded-xl p-5 lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Personal Travel Footprint Map
          </h2>
          <TravelMap
            destinations={state.destinations}
            journeys={state.journeys}
            theme={state.settings.theme}
            zoomPreset="national"
            showRoutes
            heightClass="h-[320px]"
          />
        </div>

        <div className="space-y-4">
          {/* Simulated Travel Pass ID Card */}
          <div className="larga-surface rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
                <Wallet className="w-4 h-4" />
                My Travel Pass ID
              </h2>
              <span
                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                  state.profile.walletConnected
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {state.profile.walletConnected ? 'Active' : 'Paused'}
              </span>
            </div>

            <div className="larga-elevated rounded-lg p-3 space-y-1.5 font-mono-code text-[11px]">
              <div className="text-[var(--text-muted)]">Personal Pass Key (Blockchain-Ready)</div>
              <div className="break-all text-[var(--text-primary)]">
                {state.profile.walletAddress}
              </div>
              <div className="pt-1 flex items-center justify-between text-[var(--text-secondary)]">
                <span>Verification Mode</span>
                <span>Tamper-Proof Prototype</span>
              </div>
              <div className="flex items-center justify-between text-[var(--text-secondary)]">
                <span>Stamped Tickets</span>
                <span>{metrics.verifiedTicketsCount}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleWalletConnection}
              className="larga-btn-secondary w-full py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {state.profile.walletConnected ? 'Pause Travel Pass' : 'Enable Travel Pass'}
            </button>
          </div>

          {/* Unlocked Achievements Summary */}
          <div className="larga-surface rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Award className="w-4 h-4" />
              Earned Achievements ({unlockedAchievements.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {unlockedAchievements.map((ach) => (
                <span
                  key={ach.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                >
                  <span className="font-mono-code text-[10px] text-emerald-500">
                    {ach.badgeCode}
                  </span>
                  <span>{ach.title}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Traveler Profile"
        subtitle="Update your display name, home city, and passport biography."
      >
        <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="larga-input w-full px-3 py-2 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="larga-input w-full px-3 py-2 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">Home City</label>
              <input
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                className="larga-input w-full px-3 py-2 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Biography</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="larga-input w-full px-3 py-2 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
