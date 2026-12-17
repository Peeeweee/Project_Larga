import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { verifyLedgerIntegrity } from '../utils/blockchain';
import { verifyTicketOnPolygon } from '../utils/polygonClient';
import {
  sanitizeDestinationsForSharing,
  sanitizeJourneysForSharing,
} from '../utils/privacy';
import { ACHIEVEMENT_DEFS } from '../data/seedData';
import { formatDistance, formatShortDate } from '../utils/format';

/**
 * Standalone Public Receipt / Proof Verifier Page (?verify=<code-or-hash>) (#10)
 */
export const PublicVerifyPage: React.FC<{ initialQuery: string; onExit: () => void }> = ({
  initialQuery,
  onExit,
}) => {
  const { state } = useLarga();
  const [query, setQuery] = useState(initialQuery);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    headline: string;
    detail: string;
  } | null>(null);

  const runVerify = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setChecking(true);
    try {
      // 1. Check live on Polygon Amoy if LargaRegistry is configured
      const onChain = await verifyTicketOnPolygon(q).catch(() => null);
      if (onChain?.exists) {
        setResult({
          valid: true,
          headline: `Verified On-Chain on Polygon Amoy`,
          detail: `Ticket hash matched LargaRegistry.sol · Owner ${onChain.owner} · State #${onChain.state}.`,
        });
        return;
      }

      // 2. Check pasted JSON proof bundle
      if (q.startsWith('{')) {
        try {
          const parsed = JSON.parse(q) as { blocks?: typeof state.ledgerBlocks };
          if (Array.isArray(parsed.blocks)) {
            const report = await verifyLedgerIntegrity(parsed.blocks);
            setResult({
              valid: report.valid,
              headline: report.valid
                ? `Valid Exported Travel Chain (${report.verifiedBlocks} blocks)`
                : `Tampering Detected at Block #${report.brokenAtIndex}`,
              detail: report.message || 'All SHA-256 block hashes and previousHash links match.',
            });
            return;
          }
        } catch {
          // continue
        }
      }

      // 3. Check local ticket codes & SHA-256 ledger blocks
      const matchedTicket = state.tickets.find(
        (t) =>
          t.ticketCode.toLowerCase() === q.toLowerCase() ||
          t.blockchain.txHash.toLowerCase() === q.toLowerCase()
      );
      if (matchedTicket) {
        setResult({
          valid: true,
          headline: `Verified Larga Ticket ${matchedTicket.ticketCode}`,
          detail: `${matchedTicket.originName} → ${matchedTicket.destinationName} · ${matchedTicket.operator} · Status: ${matchedTicket.status.toUpperCase()} · Stamp ${matchedTicket.blockchain.txHash.slice(0, 18)}...`,
        });
        return;
      }

      const matchedBlock = (state.ledgerBlocks || []).find(
        (b) =>
          b.blockHash.toLowerCase().startsWith(q.toLowerCase()) ||
          b.payload.toLowerCase().includes(q.toLowerCase())
      );
      if (matchedBlock) {
        setResult({
          valid: true,
          headline: `Verified SHA-256 Chain Block #${matchedBlock.index}`,
          detail: `${matchedBlock.eventType} · ${matchedBlock.summary} · Hash ${matchedBlock.blockHash.slice(0, 22)}...`,
        });
        return;
      }

      setResult({
        valid: false,
        headline: 'No Matching Proof Found',
        detail:
          'We could not match this code on the local Travel Chain or Polygon Amoy. Paste the full exported larga-chain-proof.json to audit an external traveler’s chain.',
      });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (initialQuery.trim()) {
      void runVerify(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4 py-10">
      <div className="max-w-xl mx-auto space-y-6">
        <button
          type="button"
          onClick={onExit}
          className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Larga
        </button>

        <div className="larga-surface rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <div className="text-[11px] font-mono-code uppercase tracking-widest text-[var(--text-muted)]">
              Public Proof Verifier
            </div>
            <h1 className="font-sketch text-4xl font-bold mt-1">
              <span className="ink-highlight">Verify Larga Receipt</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Check any Larga ticket code, SHA-256 block hash, Polygon stamp, or exported JSON chain proof.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runVerify(query);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ticket code (LRG-2026-...), 0x hash, or JSON..."
              className="larga-input flex-1 px-3.5 py-2.5 rounded-xl font-mono-code text-xs"
            />
            <button
              type="submit"
              disabled={checking}
              className="larga-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              {checking ? 'Checking...' : 'Verify'}
            </button>
          </form>

          {result && (
            <div
              className={`rounded-2xl p-4 border-[1.5px] text-xs space-y-1.5 ${
                result.valid
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)]'
              }`}
            >
              <div className="font-bold text-sm flex items-center gap-2">
                {result.valid ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                {result.headline}
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">{result.detail}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Standalone Privacy-Safe Public Travel Passport Page (?passport=<handle>) (#9)
 */
export const PublicPassportPage: React.FC<{ handleParam: string; onExit: () => void }> = ({
  handleParam,
  onExit,
}) => {
  const { state, metrics } = useLarga();
  const isPublic = state.settings.privacy.publicPassport;
  const safeDests = sanitizeDestinationsForSharing(
    state.destinations.filter((d) => d.visited),
    state.settings.privacy
  );
  const safeJourneys = sanitizeJourneysForSharing(state.journeys, state.settings.privacy);
  const unlockedBadges = ACHIEVEMENT_DEFS.filter((def) => Boolean(state.unlockedAchievementDates[def.id]));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={onExit}
          className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Open Larga App
        </button>

        {!isPublic ? (
          <div className="larga-surface rounded-3xl p-8 text-center space-y-3">
            <Lock className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
            <h1 className="font-sketch text-3xl font-bold">This Travel Passport is Private</h1>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              @{handleParam.replace(/^@/, '')} has disabled public passport sharing in Settings → Privacy.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-3xl p-6 sm:p-7 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-[10px] font-mono-code uppercase tracking-widest opacity-70">
                    Public Verified Travel Passport · {state.profile.passportId}
                  </div>
                  <h1 className="font-sketch text-4xl font-bold mt-1">{state.profile.name}</h1>
                  <div className="text-xs font-mono-code opacity-80">
                    {state.profile.username} · {state.profile.homeCity} · Lvl {metrics.explorerLevel}{' '}
                    {metrics.explorerTitle}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-mono-code font-bold border border-current/30 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {(state.ledgerBlocks || []).length} SHA-256 Blocks
                </span>
              </div>
              <div className="text-[11px] opacity-75">
                Privacy protections active: city-level rounding, hidden home/school zones, and completed trips only.
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="larga-surface rounded-3xl p-5 space-y-3">
                <h2 className="font-sketch text-2xl font-bold inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Verified Cities ({safeDests.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {safeDests.map((d) => (
                    <span
                      key={d.id}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                    >
                      {d.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="larga-surface rounded-3xl p-5 space-y-3">
                <h2 className="font-sketch text-2xl font-bold inline-flex items-center gap-2">
                  <Award className="w-4 h-4" /> Soulbound Badges ({unlockedBadges.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {unlockedBadges.map((b) => (
                    <span
                      key={b.id}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]"
                    >
                      {b.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="larga-surface rounded-3xl p-5 space-y-3">
              <h2 className="font-sketch text-2xl font-bold">
                Recent Completed Rides ({safeJourneys.length})
              </h2>
              <div className="divide-y divide-[var(--border-hairline)] text-xs">
                {safeJourneys.slice(0, 6).map((j) => (
                  <div key={j.id} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {j.originName} → {j.destinationName}
                    </span>
                    <span className="font-mono-code text-[var(--text-secondary)]">
                      {formatDistance(j.distanceKm)} · {formatShortDate(j.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
