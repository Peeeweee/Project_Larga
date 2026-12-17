import React, { useRef, useState } from 'react';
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
  Download,
  Search,
  FlaskConical,
  Upload,
  Camera,
  X,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import { ConfirmDialog, Modal } from '../components/ui/Primitives';
import { formatDistance, formatShortDate, TRANSPORT_MODE_META } from '../utils/format';
import { verifyLedgerIntegrity, type ChainAuditReport } from '../utils/blockchain';
import {
  anchorChainHeadOnPolygon,
  isWeb3WalletAvailable,
  signWithPolygonWallet,
} from '../utils/polygonClient';
import type { Address } from 'viem';
import { compressAvatarFile } from '../utils/accounts';
import { downloadPassportCardPng } from '../utils/passportCardExport';
import { downloadWeeklyReceiptPng } from '../utils/weeklyReceiptCard';
import { computeCommuterStreaks, evaluateByaheBingo } from '../utils/engagement';
import { LargaWrappedModal } from '../components/wrapped/LargaWrappedModal';
import { getTranslations } from '../i18n/translations';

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
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const t = getTranslations(state.settings.language);

  const handleDownloadWeeklyReceipt = () => {
    const bingo = evaluateByaheBingo(state);
    const streaks = computeCommuterStreaks(state);
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    const fourteenDaysAgo = new Date(now);
    fourteenDaysAgo.setDate(now.getDate() - 14);
    const d7 = sevenDaysAgo.toISOString().slice(0, 10);
    const d14 = fourteenDaysAgo.toISOString().slice(0, 10);

    const thisWeekTrips = state.journeys.filter((j) => j.date >= d7);
    const lastWeekTrips = state.journeys.filter((j) => j.date >= d14 && j.date < d7);
    const blocks = state.ledgerBlocks || [];
    const verifyCode =
      state.tickets[0]?.ticketCode ||
      (blocks.length > 0 ? blocks[blocks.length - 1].blockHash.slice(0, 20) : state.profile.passportId);
    const verifyUrl = `${window.location.origin}${window.location.pathname}?verify=${encodeURIComponent(verifyCode)}`;

    downloadWeeklyReceiptPng({
      weekKey: bingo.weekKey,
      travelerName: state.profile.name,
      username: state.profile.username,
      passportId: state.profile.passportId,
      ridesThisWeek: thisWeekTrips.length || state.journeys.slice(0, 5).length,
      distanceKmThisWeek: thisWeekTrips.reduce((a, j) => a + j.distanceKm, 0),
      spentThisWeekPhp: thisWeekTrips.reduce((a, j) => a + j.farePhp, 0),
      spentLastWeekPhp: lastWeekTrips.reduce((a, j) => a + j.farePhp, 0),
      bingoSquares: bingo.completedCount,
      bingoLines: bingo.completedLines.length,
      underBudgetDays: streaks.daysUnderBudgetStreak,
      currency: state.settings.currency,
      verifyCode,
      verifyUrl,
    });
    pushToast({
      title: 'Weekly Commute Receipt PNG downloaded',
      description: 'Thermal-style share card with verification QR reference saved.',
      variant: 'success',
    });
  };

  const handleDownloadPassportPng = () => {
    const blocks = state.ledgerBlocks || [];
    const headHash = blocks.length > 0 ? blocks[blocks.length - 1].blockHash : undefined;
    downloadPassportCardPng({
      name: state.profile.name,
      username: state.profile.username,
      homeCity: state.profile.homeCity,
      passportId: state.profile.passportId,
      memberSince: state.profile.memberSince,
      explorerRank: `Lvl ${metrics.explorerLevel} · ${metrics.explorerTitle}`,
      totalTrips: metrics.totalJourneys,
      totalDistanceKm: metrics.totalDistanceKm,
      destinationsVisited: metrics.totalDestinationsVisited,
      destinationsTotal: metrics.totalDestinationsCount,
      explorationPercent: metrics.explorationPercent,
      mostUsedMode: metrics.mostUsedMode,
      badgesUnlocked: Object.keys(state.unlockedAchievementDates).length,
      chainBlocksCount: blocks.length,
      chainHeadHash: headHash,
      darkTheme: state.settings.theme === 'dark',
    });
    pushToast({
      title: 'Travel Passport PNG downloaded',
      description: 'Ready to share on social media or save to your photos.',
      variant: 'success',
    });
  };
  const [name, setName] = useState(state.profile.name);
  const [username, setUsername] = useState(state.profile.username);
  const [homeCity, setHomeCity] = useState(state.profile.homeCity);
  const [bio, setBio] = useState(state.profile.bio);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(state.profile.avatarUrl);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = async (file: File) => {
    try {
      const dataUrl = await compressAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch {
      pushToast({
        title: 'Could not load photo',
        description: 'Please choose a valid JPG, PNG, or WebP image.',
        variant: 'warning',
      });
    }
  };

  const [auditReport, setAuditReport] = useState<ChainAuditReport | null>(null);
  const [isTamperDemo, setIsTamperDemo] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [signedProof, setSignedProof] = useState<string | null>(null);
  const [anchoringChain, setAnchoringChain] = useState(false);
  const [anchorTx, setAnchorTx] = useState<{ txHash: string; explorerUrl: string } | null>(null);
  const [confirmProfileAction, setConfirmProfileAction] = useState<
    'save-profile' | 'toggle-pass' | 'sign-proof' | null
  >(null);

  // Public Proof Verifier Modal state
  const [verifierOpen, setVerifierOpen] = useState(false);
  const [proofInput, setProofInput] = useState('');
  const [verifierResult, setVerifierResult] = useState<{
    valid: boolean;
    title: string;
    detail: string;
  } | null>(null);
  const proofFileRef = useRef<HTMLInputElement | null>(null);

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
      avatarUrl: avatarUrl || undefined,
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
    setIsTamperDemo(false);
    const report = await verifyLedgerIntegrity(ledgerBlocks);
    setAuditReport(report);
    setAuditing(false);
    pushToast({
      title: report.valid ? 'Travel Chain Verified' : 'Chain Integrity Alert',
      description: report.message,
      variant: report.valid ? 'success' : 'warning',
    });
  };

  const handleSimulateTamperTest = async () => {
    if (ledgerBlocks.length === 0) return;
    setAuditing(true);
    // Safe in-memory clone — never touches persisted state!
    const targetIdx = ledgerBlocks.length > 1 ? 1 : 0;
    const tamperedClone = ledgerBlocks.map((b, i) =>
      i === targetIdx
        ? { ...b, payload: `${b.payload}|TAMPERED_FARE_99999` }
        : b
    );
    const report = await verifyLedgerIntegrity(tamperedClone);
    setIsTamperDemo(true);
    setAuditReport(report);
    setAuditing(false);
    pushToast({
      title: 'Tamper Simulation Caught!',
      description: `SHA-256 auditor detected forged data at Block #${targetIdx}. Your real chain is untouched.`,
      variant: 'warning',
    });
  };

  const handleExportChainProof = () => {
    const proof = {
      largaChainProofVersion: 1,
      passportId: state.profile.passportId,
      traveler: state.profile.name,
      walletAddress: state.profile.walletAddress,
      network: state.profile.walletNetwork,
      contract: 'LargaRegistry.sol',
      exportedAt: new Date().toISOString(),
      blocks: ledgerBlocks,
    };
    const blob = new Blob([JSON.stringify(proof, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larga-chain-proof-${state.profile.passportId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'SHA-256 Chain Proof exported (.json)',
      description: 'Anyone can verify this file using the Public Proof Verifier.',
      variant: 'success',
    });
  };

  const handleRunPublicVerification = async (rawText?: string) => {
    const input = (rawText ?? proofInput).trim();
    if (!input) {
      setVerifierResult({
        valid: false,
        title: 'Enter a proof to verify',
        detail: 'Paste a ticket code, 0x block hash, or Larga chain proof JSON.',
      });
      return;
    }

    // 1. Check if it's a JSON chain proof bundle
    if (input.startsWith('{') || input.startsWith('[')) {
      try {
        const parsed = JSON.parse(input);
        const blocks = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.blocks)
            ? parsed.blocks
            : Array.isArray(parsed?.state?.ledgerBlocks)
              ? parsed.state.ledgerBlocks
              : null;
        if (blocks && blocks.length > 0) {
          const report = await verifyLedgerIntegrity(blocks);
          setVerifierResult({
            valid: report.valid,
            title: report.valid
              ? `Verified ${blocks.length} SHA-256 Blocks Intact`
              : 'Tampered Chain Proof Detected',
            detail: report.message,
          });
          return;
        }
        if (parsed?.ticketCode && parsed?.txHash) {
          const matchTicket = state.tickets.find(
            (t) =>
              t.ticketCode.toLowerCase() === String(parsed.ticketCode).toLowerCase() &&
              t.blockchain.txHash.toLowerCase() === String(parsed.txHash).toLowerCase()
          );
          setVerifierResult({
            valid: Boolean(matchTicket),
            title: matchTicket
              ? `Authentic Ticket QR: ${matchTicket.ticketCode}`
              : 'QR Proof Not Found in Local Ledger',
            detail: matchTicket
              ? `${matchTicket.originName} → ${matchTicket.destinationName} · Owner: ${matchTicket.ownerName} · Status: ${matchTicket.status.toUpperCase()}`
              : 'The ticket code or transaction hash did not match any active record.',
          });
          return;
        }
      } catch {
        // Fall through to string lookup
      }
    }

    // 2. Match against block hash, ticket code, or txHash
    const q = input.toLowerCase();
    const matchedBlock = ledgerBlocks.find(
      (b) => b.blockHash.toLowerCase().includes(q) || b.payload.toLowerCase().includes(q)
    );
    if (matchedBlock) {
      const report = await verifyLedgerIntegrity(ledgerBlocks);
      setVerifierResult({
        valid: report.valid,
        title: `Verified Block #${matchedBlock.index} (${matchedBlock.eventType})`,
        detail: `${matchedBlock.summary} · Hash: ${matchedBlock.blockHash.slice(0, 22)}... · Chain Status: ${report.valid ? 'Intact' : 'Broken'}`,
      });
      return;
    }

    const matchedTicket = state.tickets.find(
      (t) =>
        t.ticketCode.toLowerCase() === q || t.blockchain.txHash.toLowerCase().includes(q)
    );
    if (matchedTicket) {
      setVerifierResult({
        valid: true,
        title: `Verified Digital Pass: ${matchedTicket.ticketCode}`,
        detail: `${matchedTicket.originName} → ${matchedTicket.destinationName} · Operator: ${matchedTicket.operator} · Status: ${matchedTicket.status.toUpperCase()}`,
      });
      return;
    }

    setVerifierResult({
      valid: false,
      title: 'No Matching Proof Found',
      detail: 'Could not match that hash, ticket code, or JSON payload to a verified stamp.',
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

  const handleAnchorChainHead = async () => {
    if (anchoringChain || ledgerBlocks.length === 0) return;
    setAnchoringChain(true);
    try {
      const latest = ledgerBlocks[ledgerBlocks.length - 1];
      const res = await anchorChainHeadOnPolygon(
        state.profile.walletAddress as Address,
        latest.blockHash,
        ledgerBlocks.length
      );
      setAnchorTx(res);
      pushToast({
        title: 'Travel Chain anchored on Polygon Amoy!',
        description: `${ledgerBlocks.length} blocks locked via tx ${res.txHash.slice(0, 16)}...`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Polygon batch anchor unavailable',
        description:
          err instanceof Error
            ? err.message
            : 'Connect a Web3 wallet and set VITE_LARGA_REGISTRY_ADDRESS in .env.local.',
        variant: 'warning',
      });
    } finally {
      setAnchoringChain(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">{t.pages.profileTitle}</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.pages.profileSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap xl:flex-nowrap shrink-0">
          <button
            type="button"
            onClick={() => setWrappedOpen(true)}
            className="larga-btn-primary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            Wrapped
          </button>
          <button
            type="button"
            onClick={handleDownloadWeeklyReceipt}
            className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Receipt
          </button>
          <button
            type="button"
            onClick={handleDownloadPassportPng}
            className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            PNG
          </button>
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSharePassport}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              {t.common.sharePassport}
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="larga-btn-primary px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              {t.common.editProfile}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Inverted Black Digital Travel Passport Hero */}
      <div className="rounded-3xl p-6 sm:p-7 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] flex items-center justify-center text-xl font-extrabold shrink-0 overflow-hidden border-2 border-current/25">
              {state.profile.avatarUrl ? (
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                state.profile.avatarInitials
              )}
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

          {/* Audit Utility Bar: Polygon Batch Anchor, Tamper Test, Export Proof, Public Verifier */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleAnchorChainHead()}
              disabled={anchoringChain || ledgerBlocks.length === 0}
              className="larga-btn-primary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Link2 className="w-3.5 h-3.5" />
              {anchoringChain ? 'Anchoring...' : 'Anchor Chain on Polygon'}
            </button>
            <button
              type="button"
              onClick={() => void handleSimulateTamperTest()}
              disabled={auditing || ledgerBlocks.length === 0}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Test Tamper Detection
            </button>
            {anchorTx && (
              <a
                href={anchorTx.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-full text-[11px] font-mono-code font-bold border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] underline"
              >
                Anchored Tx: {anchorTx.txHash.slice(0, 12)}...
              </a>
            )}
            <button
              type="button"
              onClick={handleExportChainProof}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Chain Proof (.json)
            </button>
            <button
              type="button"
              onClick={() => {
                setVerifierResult(null);
                setVerifierOpen(true);
              }}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Verify External Proof
            </button>
          </div>

          {/* #11 Auto-Anchoring Policy Status Bar */}
          <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-4 py-2.5 flex items-center justify-between gap-3 text-[11px]">
            <span className="text-[var(--text-secondary)]">
              <strong>Auto-Anchor Policy:</strong> Batches seal every 5 new blocks (
              {ledgerBlocks.length % 5}/5 queued) via Polygon Amoy / Gasless Relayer.
            </span>
            <span className="font-mono-code font-bold text-[var(--text-primary)] shrink-0">
              {ledgerBlocks.length} total blocks
            </span>
          </div>

          {auditReport && (
            <div className="larga-elevated rounded-2xl p-3.5 text-xs flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {auditReport.valid ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
                )}
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {auditReport.valid
                      ? 'Chain Integrity Confirmed'
                      : isTamperDemo
                        ? 'Tamper Test Succeeded — Forged Block Caught!'
                        : 'Tampering Detected'}
                  </div>
                  <div className="text-[var(--text-secondary)] mt-0.5">
                    {auditReport.message}
                    {isTamperDemo && ' (Safe simulation only — your real Travel Chain is untouched.)'}
                  </div>
                </div>
              </div>
              {isTamperDemo && (
                <button
                  type="button"
                  onClick={() => void handleVerifyEntireChain()}
                  className="larga-btn-primary px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  Verify Real Chain
                </button>
              )}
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
        subtitle="Update your profile photo, display name, home city, and passport biography."
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleAvatarUpload(file);
              e.target.value = '';
            }}
          />
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <div className="w-14 h-14 rounded-2xl bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex items-center justify-center font-sketch text-xl font-bold overflow-hidden shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile preview" className="w-full h-full object-cover" />
              ) : (
                state.profile.avatarInitials
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="font-bold text-[var(--text-primary)]">Profile Photo</div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="larga-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(undefined)}
                    className="larga-btn-secondary px-2.5 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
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

      {/* Public Stamp & Chain Proof Verifier Modal */}
      <Modal
        open={verifierOpen}
        onClose={() => setVerifierOpen(false)}
        title="Public Proof Verifier"
        subtitle="Verify any Larga ticket code, SHA-256 block hash, QR payload, or exported chain proof JSON."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <input
            ref={proofFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void file.text().then((txt) => {
                  setProofInput(txt);
                  void handleRunPublicVerification(txt);
                });
              }
              e.target.value = '';
            }}
          />

          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
              Paste Ticket Code, 0x Hash, or Chain Proof JSON
            </label>
            <textarea
              rows={4}
              value={proofInput}
              onChange={(e) => setProofInput(e.target.value)}
              placeholder="e.g. LRG-2026-8841, 0x32fa062d..., or paste larga-chain-proof.json contents"
              className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-[11px]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleRunPublicVerification()}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Verify Proof
            </button>
            <button
              type="button"
              onClick={() => proofFileRef.current?.click()}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Proof (.json)
            </button>
          </div>

          {verifierResult && (
            <div className="larga-elevated rounded-2xl p-4 border-[1.5px] border-[var(--border-strong)] flex items-start gap-2.5">
              {verifierResult.valid ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-primary)]" />
              )}
              <div>
                <div className="font-bold text-[var(--text-primary)]">{verifierResult.title}</div>
                <div className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {verifierResult.detail}
                </div>
              </div>
            </div>
          )}
        </div>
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
      <LargaWrappedModal open={wrappedOpen} onClose={() => setWrappedOpen(false)} />
    </div>
  );
};
