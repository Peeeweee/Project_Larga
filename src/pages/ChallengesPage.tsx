import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Trophy,
  Award,
  CheckCircle2,
  Lock,
  Flame,
  ShieldCheck,
  ExternalLink,
  Grid3X3,
  Users,
  Route,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import type { AchievementDef, SimulatedBlockchainProof } from '../types/larga';
import { getTranslations } from '../i18n/translations';
import { Modal, PillToggle } from '../components/ui/Primitives';
import { formatDistance, formatShortDate, todayIso } from '../utils/format';
import {
  mintSimulatedTicketProof,
  verifySimulatedTicketProof,
} from '../utils/blockchain';
import { mintBadgeOnPolygon, requestSponsoredGaslessMint } from '../utils/polygonClient';
import { PARTNER_EVENT_BADGES } from '../data/partnerEvents';
import { ByaheBingoCard } from '../components/bingo/ByaheBingoCard';
import {
  Campfire as JigCampfire,
  Calendar as JigCalendar,
  Trophy as JigTrophy,
  Star as JigStar,
} from 'jiggicons-react';
import {
  computeCommuterStreaks,
  computeRouteRegulars,
  evaluateBarkadaRace,
  evaluateByaheBingo,
  STARTER_CHALLENGE_TEMPLATES,
} from '../utils/engagement';
import type { Address } from 'viem';

interface EnrichedBadge extends AchievementDef {
  current: number;
  unlocked: boolean;
  pct: number;
  unlockedDate?: string;
  proof: SimulatedBlockchainProof | null;
}

export const ChallengesPage: React.FC = () => {
  const { state, metrics, toggleJoinChallenge, pushToast, setActivePage } = useLarga();
  const [mainTab, setMainTab] = useState<'bingo' | 'badges' | 'challenges' | 'leaderboard'>('bingo');
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | 'pending'>('all');
  const [selectedBadge, setSelectedBadge] = useState<EnrichedBadge | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [mintingBadge, setMintingBadge] = useState(false);
  const [badgeExplorerUrl, setBadgeExplorerUrl] = useState<string | null>(null);
  const [stampingBingoCode, setStampingBingoCode] = useState<string | null>(null);

  const byaheBingo = useMemo(() => evaluateByaheBingo(state), [state]);
  const barkadaRace = useMemo(
    () => evaluateBarkadaRace(state, byaheBingo),
    [state, byaheBingo]
  );
  const streaks = useMemo(() => computeCommuterStreaks(state), [state]);
  const routeRegulars = useMemo(() => computeRouteRegulars(state.journeys), [state.journeys]);

  const handleStampBingoSoulbound = async (stampCode: string, label: string) => {
    setStampingBingoCode(stampCode);
    try {
      const res = await mintBadgeOnPolygon(state.profile.walletAddress as Address, stampCode);
      pushToast({
        title: `${label} stamped on Polygon!`,
        description: `Soulbound tx: ${res.txHash.slice(0, 16)}...`,
        variant: 'success',
      });
    } catch {
      const localProof = mintSimulatedTicketProof(
        stampCode,
        state.profile.walletAddress,
        new Date().toISOString()
      );
      pushToast({
        title: `${label} sealed locally (SHA-256)`,
        description: `Stamp ${localProof.tokenId} · Deploy LargaRegistry for on-chain Polygon mint.`,
        variant: 'info',
      });
    } finally {
      setStampingBingoCode(null);
    }
  };

  const achievements: EnrichedBadge[] = ACHIEVEMENT_DEFS.map((def) => {
    const current = metrics.metricValue(def.metric);
    const unlocked = current >= def.target;
    const pct = Math.min(100, Math.round((current / def.target) * 100));
    const unlockedDate = state.unlockedAchievementDates[def.id] || (unlocked ? todayIso() : undefined);
    const proof = unlocked
      ? mintSimulatedTicketProof(
          `BADGE-${def.badgeCode}`,
          state.profile.walletAddress,
          `${unlockedDate || todayIso()}T00:00:00Z`
        )
      : null;
    return { ...def, current, unlocked, pct, unlockedDate, proof };
  });

  const filteredAchievements = achievements.filter((a) => {
    if (badgeFilter === 'unlocked') return a.unlocked;
    if (badgeFilter === 'pending') return !a.unlocked;
    return true;
  });

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const nextLevelXp = metrics.explorerLevel * 400;
  const levelProgressPct = Math.min(100, Math.round(((metrics.totalXp % 400) / 400) * 100));

  const leaderboard = [
    {
      id: 'me',
      name: `${state.profile.name} (You)`,
      initials: state.profile.avatarInitials,
      visited: metrics.totalDestinationsVisited,
      achievements: unlockedCount,
      distanceKm: metrics.totalDistanceKm,
      isMe: true,
    },
    ...state.friends
      .filter((f) => f.status === 'friend')
      .map((f) => ({
        id: f.id,
        name: f.name,
        initials: f.avatarInitials,
        visited: f.visitedDestinationIds.length,
        achievements: f.unlockedAchievementIds.length,
        distanceKm: f.shareSettings.showStats ? f.totalDistanceKm : null,
        isMe: false,
      })),
  ].sort((a, b) => b.visited - a.visited || b.achievements - a.achievements);

  const handleOpenBadge = (badge: EnrichedBadge) => {
    if (!badge.unlocked) return;
    setSelectedBadge(badge);
    setVerifyMsg(null);
  };

  return (
    <div className="space-y-6">
      {/* 1. Clean Single-Row Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">{getTranslations(state.settings.language).pages.challengesTitle}</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {getTranslations(state.settings.language).pages.challengesSubtitle}
          </p>
        </div>

        <PillToggle
          size="sm"
          value={mainTab}
          onChange={setMainTab}
          options={[
            { value: 'bingo', label: `Byahe Bingo (${byaheBingo.completedCount}/9)` },
            { value: 'badges', label: `Badges (${unlockedCount}/${achievements.length})` },
            { value: 'challenges', label: `Challenges (${state.challenges.length})` },
            { value: 'leaderboard', label: 'Leaderboard' },
          ]}
        />
      </div>

      {/* 2. Compact Inverted Black Explorer Rank Banner */}
      <div className="rounded-3xl p-5 sm:p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] flex items-center justify-center font-mono-code font-bold text-xl shrink-0">
            L{metrics.explorerLevel}
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">
              Explorer Rank · {state.profile.passportId}
            </div>
            <div className="font-sketch text-3xl font-bold leading-tight">
              {metrics.explorerTitle}
            </div>
            <div className="text-xs opacity-80 flex items-center gap-2 flex-wrap mt-0.5">
              <span>{metrics.totalXp.toLocaleString()} XP earned</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {unlockedCount} verified digital stamps
              </span>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-72 space-y-1.5">
          <div className="flex justify-between text-xs font-mono-code">
            <span className="opacity-75">Next Level</span>
            <span className="font-bold">
              {metrics.totalXp} / {nextLevelXp} XP
            </span>
          </div>
          <div className="h-2 rounded-full bg-current/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-current transition-all duration-500"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* TAB 0: BYAHE BINGO, BARKADA CARD, STREAKS & ROUTE REGULARS */}
      {mainTab === 'bingo' && (
        <div className="space-y-6">
          {/* Streaks & Route Regular Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="larga-surface rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Under-Budget Streak
                </div>
                <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                  {streaks.daysUnderBudgetStreak} days
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  ≤ ₱{streaks.dailyBudgetPhp}/day target
                </div>
              </div>
              <JigCampfire size={24} className="text-[var(--text-primary)] shrink-0" />
            </div>

            <div className="larga-surface rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Logging Streak
                </div>
                <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                  {streaks.weeksLoggingStreak} {streaks.weeksLoggingStreak === 1 ? 'week' : 'weeks'}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Active weeks with logged trips
                </div>
              </div>
              <JigCalendar size={24} className="text-[var(--text-primary)] shrink-0" />
            </div>

            <div className="larga-surface rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Weekly Bingo Lines
                </div>
                <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                  {byaheBingo.completedLines.length} / 8
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {byaheBingo.isFullCard ? 'Full Card Unlocked!' : `${byaheBingo.completedCount}/9 squares filled`}
                </div>
              </div>
              <JigTrophy size={24} className="text-[var(--text-primary)] shrink-0" />
            </div>
          </div>

          {/* Main 12-col Split: Custom Vintage Transit Byahe Bingo Card (7 cols) + Barkada Card Race (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <ByaheBingoCard
                bingo={byaheBingo}
                passportId={state.profile.passportId}
                appTheme={state.settings.theme}
                stampingCode={stampingBingoCode}
                onClaimSoulbound={(code, label) => void handleStampBingoSoulbound(code, label)}
                onNavigate={(page) => setActivePage(page)}
              />
            </div>

            {/* Barkada Shared Bingo Race + Route Regular Titles */}
            <div className="lg:col-span-5 space-y-5">
              <div className="larga-surface rounded-3xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Barkada Card Race
                  </h3>
                  <span className="text-[10px] font-mono-code font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                    {byaheBingo.weekKey}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {barkadaRace.map((racer, idx) => (
                    <div
                      key={racer.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl text-xs ${
                        racer.isMe
                          ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border border-[var(--border-strong)]'
                          : 'larga-elevated'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-code font-bold text-xs w-5">#{idx + 1}</span>
                        <span className="w-7 h-7 rounded-full border border-current/25 flex items-center justify-center text-[10px] font-extrabold shrink-0">
                          {racer.initials}
                        </span>
                        <span className="font-bold truncate">{racer.name}</span>
                      </div>
                      <div className="text-right font-mono-code shrink-0">
                        <div className="font-bold">{racer.completedSquares}/9</div>
                        <div className="text-[10px] opacity-75">
                          {racer.bingoLines} {racer.bingoLines === 1 ? 'line' : 'lines'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Route Regular Titles (20+ rides on one route) */}
              <div className="larga-surface rounded-3xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                    <Route className="w-4 h-4" />
                    Route Regular Titles
                  </h3>
                  <span className="text-[10px] font-mono-code text-[var(--text-muted)]">
                    20 rides = Title
                  </span>
                </div>
                {routeRegulars.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Log rides on your daily commute route to earn your Route Regular title.
                  </p>
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {routeRegulars.slice(0, 4).map((r) => {
                      const nftCode = `ROUTE-REGULAR-${r.routeKey.toUpperCase()}`;
                      return (
                        <div key={r.routeKey} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--text-primary)] truncate inline-flex items-center gap-1">
                              {r.unlocked && <JigStar size={13} className="shrink-0" />}
                              {r.unlocked ? r.title : `${r.originName} → ${r.destinationName}`}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              {r.unlocked && (
                                <button
                                  type="button"
                                  disabled={Boolean(stampingBingoCode)}
                                  onClick={async () => {
                                    setStampingBingoCode(nftCode);
                                    try {
                                      const res = await requestSponsoredGaslessMint(
                                        state.profile.walletAddress,
                                        nftCode
                                      );
                                      pushToast({
                                        title: `${r.title} Soulbound NFT minted gasless!`,
                                        description: `Tx: ${res.txHash.slice(0, 16)}...`,
                                        variant: 'success',
                                      });
                                    } catch {
                                      await handleStampBingoSoulbound(nftCode, `${r.title} Soulbound NFT`);
                                    } finally {
                                      setStampingBingoCode(null);
                                    }
                                  }}
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] cursor-pointer disabled:opacity-50"
                                >
                                  {stampingBingoCode === nftCode ? 'Minting...' : 'Mint Soulbound NFT'}
                                </button>
                              )}
                              <span className="font-mono-code font-bold text-[var(--text-secondary)]">
                                {r.ridesCount}/20
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--text-primary)]"
                              style={{ width: `${Math.max(5, r.progressPct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* #15 Partner Event Collectible Badges (Earned Only, Never Sold) + #14 Gasless Mint */}
          <div className="larga-surface rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  <span className="ink-highlight">Partner Festival &amp; Tourism Collectibles</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Earned strictly by visiting the host city · Non-transferable Soulbound stamps · Never sold.
                </p>
              </div>
              <span className="text-[10px] font-mono-code font-bold px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] self-start sm:self-auto">
                Gasless Mint Supported
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {PARTNER_EVENT_BADGES.map((evt) => {
                const visitedHost = state.destinations.some(
                  (d) => d.id === evt.hostDestinationId && d.visited
                );
                return (
                  <div
                    key={evt.id}
                    className="larga-elevated rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono-code uppercase text-[var(--text-muted)]">
                          {evt.seasonLabel}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            visitedHost
                              ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)]'
                          }`}
                        >
                          {visitedHost ? 'Eligible' : `Visit ${evt.hostCityName}`}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-[var(--text-primary)]">{evt.title}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{evt.description}</div>
                      <div className="text-[10px] font-mono-code text-[var(--text-muted)]">
                        {evt.partnerName} · {evt.soulboundNote}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!visitedHost || Boolean(stampingBingoCode)}
                        onClick={async () => {
                          setStampingBingoCode(evt.badgeCode);
                          try {
                            const res = await requestSponsoredGaslessMint(
                              state.profile.walletAddress,
                              evt.badgeCode
                            );
                            pushToast({
                              title: `${evt.title} minted gasless!`,
                              description: `Sponsored Polygon tx: ${res.txHash.slice(0, 16)}...`,
                              variant: 'success',
                            });
                          } catch {
                            await handleStampBingoSoulbound(evt.badgeCode, evt.title);
                          } finally {
                            setStampingBingoCode(null);
                          }
                        }}
                        className="larga-btn-primary px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {stampingBingoCode === evt.badgeCode
                          ? 'Claiming...'
                          : visitedHost
                          ? 'Claim Gasless Stamp'
                          : 'Locked (Visit City First)'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All 12 Safe Starter Challenge Templates */}
          <details className="larga-surface rounded-3xl p-5 text-xs">
            <summary className="cursor-pointer font-bold text-[var(--text-primary)] flex items-center justify-between">
              <span>Browse all {STARTER_CHALLENGE_TEMPLATES.length} Safe Starter Challenge Templates</span>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                Saving · Eco · Daytime · Social
              </span>
            </summary>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
              {STARTER_CHALLENGE_TEMPLATES.map((tpl) => {
                const res = tpl.evaluate(state);
                return (
                  <div
                    key={tpl.id}
                    className="larga-elevated rounded-2xl p-3 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{tpl.title}</span>
                      <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                        {tpl.safetyTag.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{tpl.description}</p>
                    <div className="text-[10px] font-mono-code font-bold text-[var(--text-primary)]">
                      {res.completed ? '✓ Completed' : res.progressText}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        </div>
      )}

      {/* TAB 1: COLLECTIBLE VERIFIED BADGES */}
      {mainTab === 'badges' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <PillToggle
              size="sm"
              value={badgeFilter}
              onChange={setBadgeFilter}
              options={[
                { value: 'all', label: `All (${achievements.length})` },
                { value: 'unlocked', label: `Unlocked (${unlockedCount})` },
                { value: 'pending', label: `In Progress (${achievements.length - unlockedCount})` },
              ]}
            />
            <span className="text-xs text-[var(--text-muted)]">
              Click any unlocked badge to view &amp; verify its digital stamp
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {filteredAchievements.map((ach) => (
              <button
                key={ach.id}
                type="button"
                onClick={() => handleOpenBadge(ach)}
                className={`text-left rounded-3xl p-5 flex flex-col justify-between gap-4 transition-all ${
                  ach.unlocked
                    ? 'larga-surface hover:-translate-y-0.5 cursor-pointer'
                    : 'bg-[var(--bg-surface)] border-[1.5px] border-dashed border-[var(--border-hairline)] opacity-75 cursor-default'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-11 h-11 rounded-2xl border-[1.5px] flex items-center justify-center font-mono-code text-xs font-bold ${
                        ach.unlocked
                          ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {ach.badgeCode}
                    </span>
                    {ach.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)]">
                        <ShieldCheck className="w-3 h-3" /> Stamped
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)] leading-tight">
                      {ach.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <div className="flex justify-between text-[11px] font-mono-code">
                    <span className="text-[var(--text-secondary)]">
                      {Math.min(ach.current, ach.target)} / {ach.target}
                    </span>
                    <span className="font-bold text-[var(--text-primary)]">+{ach.xp} XP</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--text-primary)]"
                      style={{ width: `${ach.pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span>
                      {ach.unlocked && ach.unlockedDate
                        ? `Earned ${formatShortDate(ach.unlockedDate)}`
                        : `${ach.pct}% complete`}
                    </span>
                    {ach.unlocked && (
                      <span className="font-bold text-[var(--text-primary)]">View Stamp →</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TRAVEL CHALLENGES */}
      {mainTab === 'challenges' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.challenges.map((chl) => {
            const current = metrics.metricValue(chl.metric);
            const pct = Math.min(100, Math.round((current / chl.target) * 100));
            const done = current >= chl.target;
            return (
              <div
                key={chl.id}
                className="larga-surface rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                        <Flame className="w-3 h-3" /> {chl.category}
                      </span>
                      <span className="text-[11px] font-mono-code text-[var(--text-muted)]">
                        +{chl.rewardXp} XP
                      </span>
                    </div>
                    <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                      {chl.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">{chl.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleJoinChallenge(chl.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                      done || chl.joined ? 'larga-btn-secondary' : 'larga-btn-primary'
                    }`}
                  >
                    {done ? 'Completed ✓' : chl.joined ? 'Joined ✓' : 'Join'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-mono-code text-[var(--text-secondary)]">
                    <span>
                      {Math.min(current, chl.target)} / {chl.target} ({pct}%)
                    </span>
                    <span>Ends {formatShortDate(chl.deadline)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--text-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: FRIEND LEADERBOARD */}
      {mainTab === 'leaderboard' && (
        <div className="larga-surface rounded-3xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <span className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Friend Leaderboard
            </span>
            <span className="text-xs text-[var(--text-muted)]">Ranked by confirmed places</span>
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className={`rounded-2xl p-4 flex items-center justify-between gap-4 border-[1.5px] ${
                  row.isMe
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-code text-sm font-bold w-7 text-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      row.isMe
                        ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] border-transparent'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                    }`}
                  >
                    {row.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{row.name}</div>
                    <div className={`text-xs ${row.isMe ? 'opacity-80' : 'text-[var(--text-secondary)]'}`}>
                      {row.achievements} stamped badges ·{' '}
                      {row.distanceKm !== null ? formatDistance(row.distanceKm) : 'Stats private'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-code text-xl font-bold">{row.visited}</div>
                  <div className={`text-[10px] uppercase ${row.isMe ? 'opacity-75' : 'text-[var(--text-muted)]'}`}>
                    places
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collectible Badge Blockchain Certificate Modal */}
      <Modal
        open={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        title={selectedBadge ? selectedBadge.title : ''}
        subtitle={
          selectedBadge
            ? `Badge ${selectedBadge.badgeCode} · Earned ${formatShortDate(
                selectedBadge.unlockedDate || ''
              )}`
            : ''
        }
      >
        {selectedBadge && selectedBadge.proof && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl larga-elevated">
              <div className="p-3 rounded-2xl bg-white border-2 border-[var(--border-strong)] shrink-0">
                <QRCodeSVG
                  value={JSON.stringify({
                    platform: 'LARGA-BADGE',
                    badge: selectedBadge.badgeCode,
                    owner: state.profile.passportId,
                    tx: selectedBadge.proof.txHash.slice(0, 18),
                  })}
                  size={112}
                  level="M"
                />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]">
                  <Award className="w-3.5 h-3.5" /> Tamper-Proof Collectible Stamp
                </span>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {selectedBadge.description}
                </p>
                <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                  Awarded to {state.profile.name} · +{selectedBadge.xp} XP
                </div>
              </div>
            </div>

            {verifyMsg && (
              <div className="p-3 rounded-xl larga-elevated flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{verifyMsg}</span>
              </div>
            )}

            <details className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <summary className="cursor-pointer font-bold text-[var(--text-secondary)]">
                View technical blockchain proof
              </summary>
              <div className="mt-2.5 pt-2 border-t border-[var(--border-hairline)] space-y-1 font-mono-code text-[11px] text-[var(--text-secondary)]">
                <div className="flex justify-between gap-2">
                  <span>Network</span>
                  <span>{selectedBadge.proof.network}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Badge Token ID</span>
                  <span>{selectedBadge.proof.tokenId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Receipt Hash</span>
                  <span className="truncate">{selectedBadge.proof.txHash}</span>
                </div>
                <div className="flex justify-between">
                  <span>Block #</span>
                  <span>#{selectedBadge.proof.blockNumber.toLocaleString()}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Owner Pass ID</span>
                  <span className="truncate">{state.profile.walletAddress}</span>
                </div>
              </div>
            </details>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              {badgeExplorerUrl ? (
                <a
                  href={badgeExplorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono-code font-bold text-[var(--text-primary)] underline inline-flex items-center gap-1"
                >
                  View Soulbound Tx on Polygonscan <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={mintingBadge}
                  onClick={async () => {
                    if (!selectedBadge || mintingBadge) return;
                    setMintingBadge(true);
                    setBadgeExplorerUrl(null);
                    try {
                      const res = await mintBadgeOnPolygon(
                        state.profile.walletAddress as Address,
                        selectedBadge.badgeCode
                      );
                      setBadgeExplorerUrl(res.explorerUrl);
                      setVerifyMsg(`Soulbound Badge minted on Polygon Amoy! Tx: ${res.txHash.slice(0, 18)}...`);
                    } catch (err) {
                      setVerifyMsg(
                        err instanceof Error
                          ? err.message
                          : 'Polygon minting was cancelled or requires VITE_LARGA_REGISTRY_ADDRESS.'
                      );
                    } finally {
                      setMintingBadge(false);
                    }
                  }}
                  className="larga-btn-secondary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {mintingBadge ? 'Minting...' : 'Mint on Polygon'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = verifySimulatedTicketProof(selectedBadge.proof!);
                    setVerifyMsg(res.message);
                  }}
                  className="larga-btn-primary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Verify Blockchain Stamp
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
