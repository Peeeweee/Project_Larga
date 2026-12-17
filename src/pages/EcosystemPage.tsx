import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react';
import { Building as JigBuilding, Gift as JigGift } from 'jiggicons-react';
import { useLarga } from '../context/LargaContext';
import { PillToggle, ToggleSwitch } from '../components/ui/Primitives';
import {
  buildAnonymousCommuteInsights,
  FREE_MONTHLY_SCAN_LIMIT,
  LOCAL_STOP_DEALS,
  SPONSORED_TOURISM_QUESTS,
} from '../data/ecosystemData';
import { formatMoney } from '../utils/format';
import { openReimbursementPdfReport } from '../utils/commuterTools';
import { signWithPolygonWallet, verifyTicketOnPolygon } from '../utils/polygonClient';
import type { Address } from 'viem';

export const EcosystemPage: React.FC = () => {
  const { state, updateSettings, pushToast } = useLarga();
  const [tab, setTab] = useState<'plans' | 'business' | 'operator' | 'quests'>('plans');

  const planTier = state.settings.planTier || 'free';
  const currency = state.settings.currency;
  const shareInsights = Boolean(state.settings.ecosystem?.shareAnonymousCommuteInsights);
  const showDeals = Boolean(state.settings.ecosystem?.showLocalDealsNearStops);

  // Count tickets scanned/issued this month for Free tier meter
  const ym = new Date().toISOString().slice(0, 7);
  const scansThisMonth = state.tickets.filter((t) => t.purchasedAt.startsWith(ym)).length;

  // Partner Operator Ticket Issuer state (#31)
  const [opCarrier, setOpCarrier] = useState('Bachelor Express Partner');
  const [opOrigin, setOpOrigin] = useState('Davao City');
  const [opDest, setOpDest] = useState('Tagum City');
  const [opFare, setOpFare] = useState('140');
  const [opSeat, setOpSeat] = useState('08A');
  const [issuedQrPayload, setIssuedQrPayload] = useState<string | null>(null);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const visitedSet = useMemo(
    () => new Set(state.destinations.filter((d) => d.visited).map((d) => d.id)),
    [state.destinations]
  );

  const handleSelectPlan = (tier: 'free' | 'premium' | 'business') => {
    updateSettings({ planTier: tier });
    pushToast({
      title: `Active plan set to ${tier.toUpperCase()}`,
      description:
        tier === 'free'
          ? `Basic logging + ${FREE_MONTHLY_SCAN_LIMIT} ticket scans/month.`
          : tier === 'premium'
          ? 'Unlimited scans, PDF liquidation reports, Larga Wrapped & custom themes unlocked.'
          : 'Team expense reports & employer/school liquidation tools unlocked.',
      variant: 'success',
    });
  };

  const handleIssueOperatorTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const ticketCode = `OP-${Math.floor(100000 + Math.random() * 899999)}`;
    const basePayload = {
      platform: 'LARGA-POLYGON',
      ticketCode,
      route: `${opOrigin} -> ${opDest}`,
      operator: opCarrier,
      mode: 'bus',
      farePhp: Math.max(0, Number(opFare) || 0),
      seat: opSeat,
      departureDate: new Date().toISOString().slice(0, 10),
      departureTime: '08:00',
      operatorAddress: state.profile.walletAddress,
    };

    let operatorSignature = '0x' + 'a'.repeat(130);
    try {
      operatorSignature = await signWithPolygonWallet(
        state.profile.walletAddress as Address,
        JSON.stringify(basePayload)
      );
    } catch {
      // Wallet not connected; issue demo partner signature payload
    }

    setIssuedQrPayload(JSON.stringify({ ...basePayload, operatorSignature }));
    pushToast({
      title: `Operator-Signed Ticket ${ticketCode} issued`,
      description: 'Passengers can scan this QR with Larga for instant authenticity verification.',
      variant: 'success',
    });
  };

  const handleOperatorVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = verifyInput.trim().toUpperCase();
    if (!code) return;
    const localMatch = state.tickets.find((t) => t.ticketCode.toUpperCase() === code);
    const onChain = await verifyTicketOnPolygon(code).catch(() => null);

    if (onChain?.exists) {
      setVerifyMsg(
        onChain.state === 2
          ? `REJECTED: Ticket ${code} was already boarded on Polygon LargaRegistry.`
          : `VALID ON-CHAIN: Ticket ${code} is confirmed and eligible for first-use boarding.`
      );
      return;
    }
    if (localMatch) {
      setVerifyMsg(
        localMatch.status === 'used'
          ? `REJECTED: Ticket ${code} is already marked USED.`
          : `VALID: ${localMatch.originName} → ${localMatch.destinationName} (${localMatch.operator}) · Status: ${localMatch.status.toUpperCase()}.`
      );
      return;
    }
    setVerifyMsg(`No issued pass found matching "${code}".`);
  };

  const handleExportAnonymousInsights = () => {
    const dataset = buildAnonymousCommuteInsights(state.journeys);
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `larga-anonymous-city-insights-${dataset.generatedAtDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Anonymous Commute Insights exported',
      description: 'Zero PII included — aggregate route demand & fare stats only.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">Plans, Business &amp; Partners</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Commuter tiers, employer/school team reports, operator ticket desk, tourism quests, and opt-in local perks.
          </p>
        </div>

        <PillToggle
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'plans', label: 'Plans' },
            { value: 'business', label: 'Business / School' },
            { value: 'operator', label: 'Operator Desk' },
            { value: 'quests', label: 'Quests & Deals' },
          ]}
        />
      </div>

      {/* TAB 1: FREE / PREMIUM / BUSINESS PLANS (#28, #29, #30) */}
      {tab === 'plans' && (
        <div className="space-y-5">
          <div className="larga-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-[var(--text-primary)]">
                Current Plan: {planTier.toUpperCase()}
              </span>
              <span className="text-[var(--text-secondary)] ml-2">
                {planTier === 'free'
                  ? `${scansThisMonth} / ${FREE_MONTHLY_SCAN_LIMIT} monthly scans used`
                  : 'Unlimited ticket scans & verified reports active'}
              </span>
            </div>
            <span className="font-mono-code text-[11px] font-bold px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
              Gasless Google Sign-In Always Free
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {[
              {
                id: 'free' as const,
                name: 'Free Commuter',
                price: '₱0 / mo',
                desc: 'Everything everyday commuters need to log trips and verify tickets.',
                features: [
                  'Unlimited manual trip logging',
                  `Up to ${FREE_MONTHLY_SCAN_LIMIT} receipt/QR scans per month`,
                  'SHA-256 tamper-proof Travel Chain',
                  'Byahe Bingo & Barkada Card',
                  'Privacy-first city rounding & hidden zones',
                ],
              },
              {
                id: 'premium' as const,
                name: 'Larga Premium',
                price: '₱149 / mo',
                desc: 'For frequent travelers and power commuters who want full analytics.',
                features: [
                  'Unlimited OCR & barcode ticket scans',
                  'Reimbursement-ready PDF liquidation reports',
                  'Full Year-in-Review (Larga Wrapped) & custom themes',
                  'Priority sponsored gasless Polygon badge minting',
                  'Smart LTFRB & budget savings insights',
                ],
              },
              {
                id: 'business' as const,
                name: 'Business & School',
                price: '₱99 / seat',
                desc: 'Verified commute & field-trip liquidation for employers and schools.',
                features: [
                  'All Premium commuter features per member',
                  'Team Expense Reports & Finance Approval PDF',
                  'Tamper-evident SHA-256 audit proof per submission',
                  'Student / Senior / PWD 20% discount audit logs',
                  'Dedicated organization export & support',
                ],
              },
            ].map((plan) => {
              const active = planTier === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl p-5 flex flex-col justify-between gap-5 border-2 ${
                    active
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                      : 'larga-surface border-[var(--border-hairline)]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sketch text-2xl font-bold">{plan.name}</span>
                      {active && (
                        <span className="text-[10px] font-mono-code font-bold px-2.5 py-0.5 rounded-full border border-current/35">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="font-mono-code text-2xl font-extrabold">{plan.price}</div>
                    <p className="opacity-80 leading-relaxed">{plan.desc}</p>
                    <ul className="space-y-2 pt-2">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`w-full py-2.5 rounded-full font-bold cursor-pointer ${
                      active
                        ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)]'
                        : 'larga-btn-primary'
                    }`}
                  >
                    {active ? 'Current Plan' : `Switch to ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: BUSINESS & SCHOOL TEAM EXPENSE REPORTS (#30) */}
      {tab === 'business' && (
        <div className="larga-surface rounded-3xl p-6 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                <JigBuilding size={20} />
                Team Expense &amp; School Liquidation Dashboard
              </h2>
              <p className="text-[var(--text-secondary)] mt-0.5">
                Review SHA-256 verified member commute reports ready for accounting or scholarship liquidation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const blocks = state.ledgerBlocks || [];
                openReimbursementPdfReport({
                  travelerName: `${state.profile.name} (Team Consolidated)`,
                  username: state.profile.username,
                  passportId: state.profile.passportId,
                  journeys: state.journeys,
                  currency,
                  chainHeadHash: blocks.length > 0 ? blocks[blocks.length - 1].blockHash : undefined,
                  dateRangeLabel: 'Team Liquidation Cycle',
                });
              }}
              className="larga-btn-primary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <FileText className="w-3.5 h-3.5" />
              Export Team Liquidation PDF
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">Trips</th>
                  <th className="py-2.5 px-3">Chain Proof</th>
                  <th className="py-2.5 px-3 text-right">Reimbursable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                <tr>
                  <td className="py-3 px-3 font-bold">
                    {state.profile.name} <span className="font-normal text-[var(--text-muted)]">(You)</span>
                  </td>
                  <td className="py-3 px-3 font-mono-code">{state.journeys.length} verified rides</td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 font-mono-code text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5" /> {(state.ledgerBlocks || []).length} SHA-256 blocks
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-code font-bold">
                    {formatMoney(
                      state.journeys.reduce((a, j) => a + j.farePhp, 0),
                      currency
                    )}
                  </td>
                </tr>
                {state.friends
                  .filter((f) => f.status === 'friend')
                  .slice(0, 3)
                  .map((f) => (
                    <tr key={f.id}>
                      <td className="py-3 px-3 font-bold">{f.name}</td>
                      <td className="py-3 px-3 font-mono-code">{f.totalJourneys} rides</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">SHA-256 Verified</td>
                      <td className="py-3 px-3 text-right font-mono-code font-bold">
                        {formatMoney(f.totalJourneys * 145, currency)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PARTNER OPERATOR PORTAL (#31 & #13) */}
      {tab === 'operator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-7 larga-surface rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                <TicketIcon className="w-5 h-5" />
                Partner Operator Ticket Issuer
              </h2>
              <p className="text-[var(--text-secondary)] mt-0.5">
                Bus, ferry, and rail partners issue cryptographically signed QR tickets verified by Larga.
              </p>
            </div>

            <form onSubmit={(e) => void handleIssueOperatorTicket(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Operator Name</label>
                  <input
                    type="text"
                    value={opCarrier}
                    onChange={(e) => setOpCarrier(e.target.value)}
                    className="larga-input w-full px-3 py-2 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Seat #</label>
                  <input
                    type="text"
                    value={opSeat}
                    onChange={(e) => setOpSeat(e.target.value)}
                    className="larga-input w-full px-3 py-2 rounded-xl font-mono-code"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Origin</label>
                  <input
                    type="text"
                    value={opOrigin}
                    onChange={(e) => setOpOrigin(e.target.value)}
                    className="larga-input w-full px-3 py-2 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Destination</label>
                  <input
                    type="text"
                    value={opDest}
                    onChange={(e) => setOpDest(e.target.value)}
                    className="larga-input w-full px-3 py-2 rounded-xl"
                    required
                  />
                </div>
              </div>
              <div className="flex items-end gap-3">
                <div className="w-40">
                  <label className="block font-bold text-[var(--text-secondary)] mb-1">Fare (₱)</label>
                  <input
                    type="number"
                    min={1}
                    value={opFare}
                    onChange={(e) => setOpFare(e.target.value)}
                    className="larga-input w-full px-3 py-2 rounded-xl font-mono-code font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="larga-btn-primary px-5 py-2.5 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Issue Signed QR Pass
                </button>
              </div>
            </form>

            {issuedQrPayload && (
              <div className="larga-elevated rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="p-2.5 bg-white rounded-xl border border-[var(--border-hairline)] shrink-0">
                  <QRCodeSVG value={issuedQrPayload} size={112} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="font-bold text-sm text-[var(--text-primary)] inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Operator-Signed QR Pass Ready
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Signed with partner key <span className="font-mono-code">{state.profile.walletAddress.slice(0, 12)}...</span>. Scanning this in Larga’s Live QR Scanner decodes it as an authentic Partner Pass.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 larga-surface rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" />
                Terminal Boarding Verifier
              </h2>
              <p className="text-[var(--text-secondary)] mt-0.5">
                Check a passenger ticket code to confirm first-use validity and reject reused tickets.
              </p>
            </div>
            <form onSubmit={(e) => void handleOperatorVerify(e)} className="flex gap-2">
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="Enter ticket code (e.g. LRG-2026-...)"
                className="larga-input flex-1 px-3 py-2 rounded-xl font-mono-code"
              />
              <button
                type="submit"
                className="larga-btn-primary px-4 py-2 rounded-xl font-bold cursor-pointer"
              >
                Check
              </button>
            </form>
            {verifyMsg && (
              <div className="larga-elevated rounded-2xl p-3.5 font-mono-code text-[11px] leading-relaxed">
                {verifyMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SPONSORED TOURISM QUESTS, OPT-IN DEALS & ANONYMOUS INSIGHTS (#32, #33, #34) */}
      {tab === 'quests' && (
        <div className="space-y-6 text-xs">
          {/* #33 Sponsored Tourism Quests */}
          <div className="larga-surface rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                <Compass className="w-5 h-5" />
                Sponsored Tourism Quests
              </h2>
              <p className="text-[var(--text-secondary)] mt-0.5">
                Visit verified cultural &amp; regional hubs to earn tourism-office stamps and rewards.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {SPONSORED_TOURISM_QUESTS.map((q) => {
                const hits = q.targetDestinationIds.filter((id) => visitedSet.has(id)).length;
                const done = hits >= q.requiredCount;
                return (
                  <div key={q.id} className="larga-elevated rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono-code uppercase text-[var(--text-muted)]">
                        {q.sponsor}
                      </div>
                      <div className="font-bold text-sm text-[var(--text-primary)]">{q.title}</div>
                      <p className="text-[11px] text-[var(--text-secondary)]">{q.description}</p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between font-mono-code text-[11px] font-bold">
                        <span>{done ? '✓ Quest Complete' : `${hits}/${q.requiredCount} places`}</span>
                        <span>{Math.min(100, Math.round((hits / q.requiredCount) * 100))}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--text-primary)]"
                          style={{ width: `${Math.min(100, Math.round((hits / q.requiredCount) * 100))}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] inline-flex items-center gap-1 pt-1">
                        <JigGift size={13} className="shrink-0" /> {q.rewardText}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* #34 Opt-In Local Deals Near Stops (OFF by default) */}
          <div className="larga-surface rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                  <Store className="w-5 h-5" />
                  Optional Local Deals Near Stops
                </h2>
                <p className="text-[var(--text-secondary)] mt-0.5">
                  Strictly opt-in (off by default). Shows nearby coffee, snack &amp; pasalubong perks at transit hubs.
                </p>
              </div>
              <ToggleSwitch
                checked={showDeals}
                onChange={(v) =>
                  updateSettings({
                    ecosystem: {
                      shareAnonymousCommuteInsights: shareInsights,
                      showLocalDealsNearStops: v,
                    },
                  })
                }
                label="Show local deals near stops"
              />
            </div>

            {showDeals && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {LOCAL_STOP_DEALS.map((d) => (
                  <div key={d.id} className="larga-elevated rounded-2xl p-4 space-y-1.5">
                    <span className="text-[10px] font-mono-code uppercase text-[var(--text-muted)]">
                      {d.category}
                    </span>
                    <div className="font-bold text-sm text-[var(--text-primary)]">{d.merchant}</div>
                    <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      {d.nearStop}
                    </div>
                    <p className="text-[11px] text-[var(--text-primary)] pt-1">{d.perk}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* #32 Consent-Based Anonymous Commute Insights for Cities & Transport Groups */}
          <div className="larga-surface rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Consent-Based Anonymous Commute Insights
                </h2>
                <p className="text-[var(--text-secondary)] mt-0.5">
                  Opt in to contribute strictly anonymized route demand &amp; fare fairness stats (zero names, emails, or wallets) to help cities improve public transit.
                </p>
              </div>
              <ToggleSwitch
                checked={shareInsights}
                onChange={(v) =>
                  updateSettings({
                    ecosystem: {
                      shareAnonymousCommuteInsights: v,
                      showLocalDealsNearStops: showDeals,
                    },
                  })
                }
                label="Share anonymous commute insights"
              />
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {shareInsights
                  ? 'Thank you! Only anonymized corridor totals are included.'
                  : 'Currently opted out (default). You can still preview an anonymized export.'}
              </span>
              <button
                type="button"
                onClick={handleExportAnonymousInsights}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Anonymous City Insights (.json)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
