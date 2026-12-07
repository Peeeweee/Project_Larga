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
  CheckCircle2,
  AlertTriangle,
  Link2,
  KeyRound,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import { ConfirmDialog, Modal } from '../components/ui/Primitives';
import { formatDistance, formatShortDate, TRANSPORT_MODE_META } from '../utils/format';
import { verifyLedgerIntegrity, type ChainAuditReport } from '../utils/blockchain';
import { isWeb3WalletAvailable, signWithPolygonWallet } from '../utils/polygonClient';

export const ProfilePage: React.FC = () => {
  const {
    state,
    metrics,
    updateProfile,
    toggleWalletConnection,
    connectMetaMaskPolygon,
    setActivePage,
    pushToast,
  } = useLarga();

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(state.profile.name);
  const [username, setUsername] = useState(state.profile.username);
  const [homeCity, setHomeCity] = useState(state.profile.homeCity);
  const [bio, setBio] = useState(state.profile.bio);

  const [auditReport, setAuditReport] = useState<ChainAuditReport | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [signedProof, setSignedProof] = useState<string | null>(null);
  const [confirmProfileAction, setConfirmProfileAction] = useState<
    'save-profile' | 'toggle-pass' | 'sign-proof' | null
  >(null);

  const ledgerBlocks = state.ledgerBlocks || [];
  const unlockedAchievements = ACHIEVEMENT_DEFS.filter(
    (def) => metrics.metricValue(def.metric) >= def.target
  );
  const hasMetaMask = isWeb3WalletAvailable();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmProfileAction('save-profile');
  };

  const executeSaveProfile = () => {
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
    const summary = `Larga Travel Passport · ${state.profile.name} (${state.profile.passportId})\nVisited: ${metrics.totalDestinationsVisited}/${metrics.totalDestinationsCount} places (${metrics.explorationPercent}%)\nTrips: ${metrics.totalJourneys} · Distance: ${formatDistance(metrics.totalDistanceKm)}\nLevel ${metrics.explorerLevel} ${metrics.explorerTitle} · ${ledgerBlocks.length} verified SHA-256 blocks`;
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

  const handleVerifyEntireChain = async () => {
    setAuditing(true);
    const report = await verifyLedgerIntegrity(ledgerBlocks);
    setAuditReport(report);
    setAuditing(false);
    pushToast({
      title: report.valid ? 'Travel Chain Verified' : 'Chain Integrity Alert',
      description: report.message,
      variant: report.valid ? 'success' : 'warning',
    });
  };

  const handleSignPassport = async () => {
    try {
      const msg = `Larga Travel Passport Proof\nPassport: ${state.profile.passportId}\nTraveler: ${state.profile.name}\nBlocks: ${ledgerBlocks.length}\nTimestamp: ${new Date().toISOString()}`;
      const sig = await signWithPolygonWallet(
        state.profile.walletAddress as `0x${string}`,
        msg
      );
      setSignedProof(sig);
      pushToast({
        title: 'Passport cryptographically signed',
        description: 'EIP-191 signature generated via Viem on Polygon.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'MetaMask required for wallet signing',
        description:
          err instanceof Error
            ? err.message
            : 'Your built-in SHA-256 Travel Chain is already active with zero setup.',
        variant: 'info',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">Travel Passport</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Your portable travel identity, verified SHA-256 record chain, and Polygon Web3 bridge.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleSharePassport}
            className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share Passport
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Profile
          </button>
        </div>
      </div>

      {/* 2. Inverted Black Digital Travel Passport Hero */}
      <div className="rounded-3xl p-6 sm:p-7 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] flex items-center justify-center text-xl font-extrabold shrink-0">
              {state.profile.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-sketch text-3xl sm:text-4xl font-bold leading-none">
                  {state.profile.name}
                </h2>
                <span className="font-mono-code text-xs opacity-75">{state.profile.username}</span>
                <span className="font-mono-code text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-current/30">
                  Lvl {metrics.explorerLevel} · {metrics.explorerTitle}
                </span>
              </div>
              <div className="text-xs opacity-80 inline-flex items-center gap-1.5 mt-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {state.profile.homeCity} · Member since {formatShortDate(state.profile.memberSince)}
              </div>
              <p className="text-xs opacity-85 leading-relaxed mt-2 max-w-2xl">
                {state.profile.bio}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
            <div className="rounded-2xl border border-current/20 p-3">
              <div className="text-[10px] uppercase opacity-70">Confirmed</div>
              <div className="font-mono-code text-lg font-bold mt-0.5">
                {metrics.totalDestinationsVisited} places
              </div>
            </div>
            <div className="rounded-2xl border border-current/20 p-3">
              <div className="text-[10px] uppercase opacity-70">Trips</div>
              <div className="font-mono-code text-lg font-bold mt-0.5">{metrics.totalJourneys}</div>
            </div>
            <div className="rounded-2xl border border-current/20 p-3">
              <div className="text-[10px] uppercase opacity-70">Distance</div>
              <div className="font-mono-code text-lg font-bold mt-0.5">
                {formatDistance(metrics.totalDistanceKm)}
              </div>
            </div>
            <div className="rounded-2xl border border-current/20 p-3">
              <div className="text-[10px] uppercase opacity-70">Top Mode</div>
              <div className="text-lg font-bold mt-0.5">
                {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Passport QR Stamp */}
        <div className="lg:col-span-4 lg:border-l lg:border-current/20 lg:pl-6 flex flex-col items-center lg:items-start gap-3">
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-2xl bg-white shrink-0">
              <QRCodeSVG
                value={`larga://passport/${state.profile.passportId}?chainBlocks=${ledgerBlocks.length}`}
                size={92}
              />
            </div>
            <div className="space-y-1 text-xs">
              <div className="text-[10px] font-mono-code uppercase tracking-widest opacity-70">
                Passport ID
              </div>
              <div className="font-mono-code font-bold text-sm">{state.profile.passportId}</div>
              <div className="opacity-80">
                {metrics.countriesVisitedCount} Countries · {unlockedAchievements.length} Badges
              </div>
              <div className="opacity-70 text-[11px]">
                Visibility: {state.settings.privacy.publicPassport ? 'Public' : 'Private'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="w-full py-2 rounded-full text-xs font-bold border border-current/35 hover:bg-current/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            Manage Passport Privacy
          </button>
        </div>
      </div>

      {/* 3. Blockchain & Polygon Verification Studio (5 cols Wallet + 7 cols Live SHA-256 Chain Explorer) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Travel Pass ID & Polygon Viem Wallet */}
        <div className="lg:col-span-5 larga-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Wallet className="w-5 h-5" />
              Travel Pass &amp; Polygon
            </h2>
            <span className="text-[10px] font-mono-code font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]">
              {state.profile.walletConnected ? 'Active' : 'Paused'}
            </span>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Your trips, tickets, and badges are secured by a real SHA-256 hash chain automatically.
            Optionally connect MetaMask on <strong>Polygon Amoy</strong> via <strong>Viem</strong>{' '}
            to sign proofs with your own Web3 wallet.
          </p>

          <div className="larga-elevated rounded-2xl p-3.5 space-y-1.5 font-mono-code text-[11px]">
            <div className="text-[var(--text-muted)]">Pass Key / Polygon Address</div>
            <div className="break-all font-bold text-[var(--text-primary)]">
              {state.profile.walletAddress}
            </div>
            <div className="pt-1.5 flex items-center justify-between text-[var(--text-secondary)] border-t border-[var(--border-hairline)]">
              <span>Network</span>
              <span>{state.profile.walletNetwork}</span>
            </div>
            <div className="flex items-center justify-between text-[var(--text-secondary)]">
              <span>Smart Contract</span>
              <span>LargaRegistry.sol</span>
            </div>
          </div>

          {signedProof && (
            <div className="larga-elevated rounded-xl p-3 text-[11px] font-mono-code break-all">
              <div className="font-bold text-[var(--text-primary)] mb-1">
                EIP-191 Wallet Signature
              </div>
              <div className="text-[var(--text-secondary)]">{signedProof.slice(0, 66)}...</div>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void connectMetaMaskPolygon()}
              className="larga-btn-primary w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              {hasMetaMask ? 'Connect MetaMask (Polygon Amoy)' : 'Connect Polygon Wallet (Viem)'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmProfileAction('sign-proof')}
                className="larga-btn-secondary py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Sign Proof
              </button>
              <button
                type="button"
                onClick={() => setConfirmProfileAction('toggle-pass')}
                className="larga-btn-secondary py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                {state.profile.walletConnected ? 'Pause Pass' : 'Enable Pass'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live SHA-256 Hash-Chained Audit Ledger */}
        <div className="lg:col-span-7 larga-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                <span className="ink-highlight">Tamper-Proof Travel Chain</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {ledgerBlocks.length} cryptographically linked SHA-256 blocks recording your tickets, visits, and badges.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleVerifyEntireChain()}
              disabled={auditing}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {auditing ? 'Verifying...' : 'Verify Entire Chain'}
            </button>
          </div>

          {auditReport && (
            <div className="larga-elevated rounded-2xl p-3.5 text-xs flex items-start gap-2.5">
              {auditReport.valid ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
              )}
              <div>
                <div className="font-bold text-[var(--text-primary)]">
                  {auditReport.valid ? 'Chain Integrity Confirmed' : 'Tampering Detected'}
                </div>
                <div className="text-[var(--text-secondary)] mt-0.5">{auditReport.message}</div>
              </div>
            </div>
          )}

          {/* Chained Block Explorer */}
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {[...ledgerBlocks].reverse().map((blk) => (
              <div
                key={blk.index}
                className="larga-elevated rounded-2xl p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]">
                      Block #{blk.index}
                    </span>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      {blk.eventType.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    {formatShortDate(blk.timestamp.slice(0, 10))}
                  </span>
                </div>
                <div className="font-bold text-[var(--text-primary)]">{blk.summary}</div>
                <div className="font-mono-code text-[10px] text-[var(--text-muted)] flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-1 border-t border-[var(--border-hairline)]">
                  <span className="truncate">Hash: {blk.blockHash.slice(0, 26)}...</span>
                  <span className="truncate">Prev: {blk.previousHash.slice(0, 16)}...</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Earned Badges Strip */}
      <div className="larga-surface rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
            <Award className="w-5 h-5" />
            Stamped Achievements ({unlockedAchievements.length})
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('challenges')}
            className="text-xs font-bold underline cursor-pointer"
          >
            View Certificates →
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {unlockedAchievements.map((ach) => (
            <button
              key={ach.id}
              type="button"
              onClick={() => setActivePage('challenges')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--pill-active-bg)] hover:text-[var(--pill-active-fg)] transition-colors cursor-pointer"
            >
              <span className="font-mono-code text-[10px]">{ach.badgeCode}</span>
              <span>{ach.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Traveler Profile"
        subtitle="Update your display name, home city, and passport biography."
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="larga-input w-full px-3 py-2.5 rounded-xl font-semibold"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Home City</label>
              <input
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Biography</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="larga-input w-full px-3 py-2.5 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Branded Confirmation Notifier for Passport Actions (Edit, Pause/Enable Pass, Sign Proof) */}
      <ConfirmDialog
        open={Boolean(confirmProfileAction)}
        onClose={() => setConfirmProfileAction(null)}
        onConfirm={() => {
          if (confirmProfileAction === 'save-profile') {
            executeSaveProfile();
          } else if (confirmProfileAction === 'toggle-pass') {
            toggleWalletConnection();
          } else if (confirmProfileAction === 'sign-proof') {
            void handleSignPassport();
          }
        }}
        actionType={
          confirmProfileAction === 'save-profile'
            ? 'edit'
            : confirmProfileAction === 'toggle-pass'
              ? 'archive'
              : 'transaction'
        }
        badge={
          confirmProfileAction === 'save-profile'
            ? 'EDIT PASSPORT'
            : confirmProfileAction === 'toggle-pass'
              ? state.profile.walletConnected
                ? 'PAUSE TRAVEL PASS'
                : 'ACTIVATE TRAVEL PASS'
              : 'POLYGON · EIP-191 SIGNATURE'
        }
        title={
          confirmProfileAction === 'save-profile'
            ? 'Update Travel Passport?'
            : confirmProfileAction === 'toggle-pass'
              ? state.profile.walletConnected
                ? 'Pause your Travel Pass?'
                : 'Re-enable your Travel Pass?'
              : 'Sign cryptographic proof?'
        }
        description={
          confirmProfileAction === 'save-profile'
            ? 'Save these identity changes to your Digital Travel Passport and social profile.'
            : confirmProfileAction === 'toggle-pass'
              ? state.profile.walletConnected
                ? 'Pausing temporarily suspends active pass signing until you re-enable it. Your existing SHA-256 chain stays intact.'
                : 'Re-enabling activates your Travel Pass for stamping new tickets, visits, and badges.'
              : 'This will request an EIP-191 personal message signature from your Polygon wallet via Viem to prove ownership of your passport.'
        }
        confirmLabel={
          confirmProfileAction === 'save-profile'
            ? 'Yes, Save Profile'
            : confirmProfileAction === 'toggle-pass'
              ? state.profile.walletConnected
                ? 'Yes, Pause Pass'
                : 'Yes, Enable Pass'
              : 'Sign with Wallet'
        }
        details={
          confirmProfileAction === 'save-profile'
            ? [
                { label: 'Full Name', value: name.trim() || state.profile.name },
                { label: 'Username', value: username.trim() || state.profile.username },
                { label: 'Home City', value: homeCity.trim() || state.profile.homeCity },
              ]
            : [
                { label: 'Passport ID', value: state.profile.passportId },
                { label: 'Network', value: state.profile.walletNetwork },
              ]
        }
      />
    </div>
  );
};
