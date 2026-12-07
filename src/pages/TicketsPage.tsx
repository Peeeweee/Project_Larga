import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  QrCode,
  Ticket as TicketIcon,
  CheckCircle2,
  RotateCcw,
  Clock,
  Search,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { AvailableRoute, Ticket, TicketStatus, TransportMode } from '../types/larga';
import {
  EmptyState,
  Modal,
  ModeBadge,
  PillToggle,
  SectionHeader,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';
import {
  buildTicketQrPayload,
  verifySimulatedTicketProof,
} from '../utils/blockchain';

const STATUS_STYLES: Record<TicketStatus, string> = {
  confirmed: 'bg-emerald-500/15 text-emerald-500',
  pending: 'bg-amber-500/15 text-amber-500',
  used: 'bg-sky-500/15 text-sky-500',
  cancelled: 'bg-rose-500/15 text-rose-500',
  refunded: 'bg-violet-500/15 text-violet-400',
  expired: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
};

export const TicketsPage: React.FC = () => {
  const {
    state,
    purchaseTicket,
    validateAndBoardTicket,
    requestRefundTicket,
    confirmPendingTicket,
  } = useLarga();

  const [activeTab, setActiveTab] = useState<'wallet' | 'book' | 'ledger'>('wallet');
  const [walletFilter, setWalletFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [routeSearch, setRouteSearch] = useState('');
  const [routeMode, setRouteMode] = useState<'all' | TransportMode>('all');

  const [bookingRoute, setBookingRoute] = useState<AvailableRoute | null>(null);
  const [bookDate, setBookDate] = useState('2026-12-15');
  const [bookTime, setBookTime] = useState('');
  const [bookPassengers, setBookPassengers] = useState(1);

  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [verificationResult, setVerificationResult] = useState<string | null>(null);
  const [alsoLogJourney, setAlsoLogJourney] = useState(true);

  const currency = state.settings.currency;

  const filteredTickets = useMemo(() => {
    return state.tickets.filter((t) => {
      if (walletFilter === 'upcoming') {
        return t.status === 'confirmed' || t.status === 'pending';
      }
      if (walletFilter === 'past') {
        return (
          t.status === 'used' ||
          t.status === 'expired' ||
          t.status === 'refunded' ||
          t.status === 'cancelled'
        );
      }
      return true;
    });
  }, [state.tickets, walletFilter]);

  const filteredRoutes = useMemo(() => {
    return state.availableRoutes.filter((r) => {
      if (routeMode !== 'all' && r.mode !== routeMode) return false;
      if (routeSearch.trim()) {
        const q = routeSearch.toLowerCase();
        const hay = `${r.originName} ${r.destinationName} ${r.operator} ${r.terminalName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.availableRoutes, routeMode, routeSearch]);

  const openBookModal = (route: AvailableRoute) => {
    setBookingRoute(route);
    setBookTime(route.scheduleTimes[0] || '08:00');
    setBookPassengers(1);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRoute) return;
    const issued = purchaseTicket({
      routeId: bookingRoute.id,
      departureDate: bookDate,
      departureTime: bookTime,
      passengers: bookPassengers,
    });
    setBookingRoute(null);
    if (issued) {
      setActiveTab('wallet');
      setSelectedTicket(issued);
      setVerificationResult(null);
    }
  };

  const liveSelectedTicket = selectedTicket
    ? state.tickets.find((t) => t.id === selectedTicket.id) || null
    : null;

  const handleVerifyProof = (ticket: Ticket) => {
    const res = verifySimulatedTicketProof(ticket.blockchain);
    setVerificationResult(res.message);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="My Tickets"
        subtitle="Keep all your scanned and booked rides in one place with tamper-proof digital stamps and scannable QR codes."
        action={
          <PillToggle
            size="sm"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'wallet', label: `My Tickets (${state.tickets.length})` },
              { value: 'book', label: 'Browse & Book' },
              { value: 'ledger', label: 'Receipt History' },
            ]}
          />
        }
      />

      {/* Plain-English Tamper-Proof Explanation Banner */}
      <div className="larga-elevated rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--text-primary)] shrink-0" />
          <span>
            <strong className="text-[var(--text-primary)]">Tamper-Proof Digital Stamps:</strong>{' '}
            Every ticket gets a permanent digital receipt stamp powered by blockchain technology—no crypto wallet setup or extra fees needed.
          </span>
        </div>
        <span className="font-mono-code text-[11px] text-[var(--text-muted)] shrink-0">
          Pass ID: {state.profile.walletAddress.slice(0, 8)}...{state.profile.walletAddress.slice(-4)}
        </span>
      </div>

      {/* TAB 1: WALLET */}
      {activeTab === 'wallet' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <PillToggle
              size="sm"
              value={walletFilter}
              onChange={setWalletFilter}
              options={[
                { value: 'all', label: 'All Tickets' },
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'Used & Past' },
              ]}
            />
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <TicketIcon className="w-3.5 h-3.5" />
              Purchase New Ticket
            </button>
          </div>

          {filteredTickets.length === 0 ? (
            <EmptyState
              icon={<TicketIcon className="w-5 h-5" />}
              title="No tickets in this view"
              description="Browse available bus, ferry, train, and flight routes to issue a simulated blockchain QR ticket."
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className="larga-btn-primary px-4 py-2 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Browse Routes
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredTickets.map((t) => (
                <div
                  key={t.id}
                  className="larga-surface rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                        {t.ticketCode}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${STATUS_STYLES[t.status]}`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div>
                      <div className="text-base font-semibold text-[var(--text-primary)]">
                        {t.originName} → {t.destinationName}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.operator}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <ModeBadge mode={t.mode} />
                      <span className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatShortDate(t.departureDate)} · {t.departureTime}
                      </span>
                    </div>

                    <div className="larga-elevated rounded-lg p-2.5 flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {t.blockchain.status === 'verified' ? 'Verified Digital Stamp' : 'Waiting for Confirmation'}
                      </span>
                      <span className="font-mono-code text-[var(--text-muted)]">
                        Stamp #{t.blockchain.blockNumber.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {t.passengers} pax · Seats {t.seatNumbers.join(', ')}
                      </div>
                      <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)]">
                        {formatMoney(t.totalFarePhp, currency)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTicket(t);
                        setVerificationResult(null);
                      }}
                      className="larga-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR &amp; Verify
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BROWSE & BOOK */}
      {activeTab === 'book' && (
        <div className="space-y-4">
          <div className="larga-surface rounded-xl p-3.5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search origin, destination, operator, or terminal..."
                className="larga-input w-full pl-9 pr-3 py-2 rounded-lg text-xs"
              />
            </div>
            <select
              value={routeMode}
              onChange={(e) => setRouteMode(e.target.value as 'all' | TransportMode)}
              className="larga-input px-3 py-2 rounded-lg text-xs"
            >
              <option value="all">All Modes</option>
              {ALL_TRANSPORT_MODES.map((m) => (
                <option key={m} value={m}>
                  {TRANSPORT_MODE_META[m].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="larga-surface rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {route.originName} → {route.destinationName}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {route.operator}
                      </div>
                    </div>
                    <ModeBadge mode={route.mode} />
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Terminal: {route.terminalName} · {route.durationText} · {formatDistance(route.distanceKm)}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {route.scheduleTimes.map((time) => (
                      <span
                        key={time}
                        className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                      >
                        {time}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <div>
                    <div className="text-base font-semibold font-mono-code text-[var(--text-primary)]">
                      {formatMoney(route.farePhp, currency)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {route.seatsAvailable} seats available
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBookModal(route)}
                    className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
                  >
                    Select &amp; Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SIMULATED TRANSACTION LEDGER */}
      {activeTab === 'ledger' && (
        <div className="larga-surface rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="py-3 px-4">Ticket Code</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Simulated Tx Hash</th>
                <th className="py-3 px-4">Block</th>
                <th className="py-3 px-4">Status / Refund</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {state.tickets.map((t) => (
                <tr key={t.id} className="hover:bg-[var(--bg-hover)]/40">
                  <td className="py-3 px-4 font-mono-code font-semibold">{t.ticketCode}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[var(--text-primary)]">
                      {t.originName} → {t.destinationName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{t.operator}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-code text-[11px] text-[var(--text-secondary)]">
                    {t.blockchain.txHash.slice(0, 18)}...
                  </td>
                  <td className="py-3 px-4 font-mono-code text-[var(--text-secondary)]">
                    #{t.blockchain.blockNumber.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${STATUS_STYLES[t.status]}`}
                    >
                      {t.status}
                    </span>
                    {t.refundStatus !== 'none' && (
                      <span className="ml-1.5 text-[10px] text-[var(--text-muted)]">
                        (refund {t.refundStatus})
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code font-semibold">
                    {formatMoney(t.totalFarePhp, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Booking Modal */}
      <Modal
        open={Boolean(bookingRoute)}
        onClose={() => setBookingRoute(null)}
        title="Simulate Ticket Purchase"
        subtitle={
          bookingRoute
            ? `${bookingRoute.originName} → ${bookingRoute.destinationName} · ${bookingRoute.operator}`
            : ''
        }
      >
        {bookingRoute && (
          <form onSubmit={handleConfirmBooking} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Departure Date
                </label>
                <input
                  type="date"
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  className="larga-input w-full px-3 py-2 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Schedule
                </label>
                <select
                  value={bookTime}
                  onChange={(e) => setBookTime(e.target.value)}
                  className="larga-input w-full px-3 py-2 rounded-lg"
                >
                  {bookingRoute.scheduleTimes.map((tm) => (
                    <option key={tm} value={tm}>
                      {tm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Passengers
                </label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={bookPassengers}
                  onChange={(e) => setBookPassengers(Math.max(1, Number(e.target.value) || 1))}
                  className="larga-input w-full px-3 py-2 rounded-lg"
                />
              </div>
            </div>

            <div className="larga-elevated rounded-xl p-3.5 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Unit Fare</span>
                <span className="font-mono-code">
                  {formatMoney(bookingRoute.farePhp, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Passengers</span>
                <span className="font-mono-code">× {bookPassengers}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Simulated Chain Mint Fee</span>
                <span className="font-mono-code text-emerald-500">₱0.00 (Prototype)</span>
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between text-sm font-semibold">
                <span>Total Simulated Fare</span>
                <span className="font-mono-code">
                  {formatMoney(bookingRoute.farePhp * bookPassengers, currency)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingRoute(null)}
                className="larga-btn-secondary px-4 py-2 rounded-lg font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-4 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Issue Simulated QR Ticket
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Ticket QR & Simulated Blockchain Verification Modal */}
      <Modal
        open={Boolean(liveSelectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={liveSelectedTicket ? `Digital Ticket · ${liveSelectedTicket.ticketCode}` : ''}
        subtitle={
          liveSelectedTicket
            ? `${liveSelectedTicket.originName} → ${liveSelectedTicket.destinationName}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {liveSelectedTicket && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
              <div className="sm:col-span-2 flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-[var(--border-hairline)]">
                <QRCodeSVG
                  value={buildTicketQrPayload({
                    ticketCode: liveSelectedTicket.ticketCode,
                    origin: liveSelectedTicket.originName,
                    destination: liveSelectedTicket.destinationName,
                    date: liveSelectedTicket.departureDate,
                    time: liveSelectedTicket.departureTime,
                    txHash: liveSelectedTicket.blockchain.txHash,
                  })}
                  size={140}
                  level="M"
                />
                <div className="mt-2 font-mono-code text-[10px] text-neutral-700">
                  {liveSelectedTicket.ticketCode}
                </div>
              </div>

              <div className="sm:col-span-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Status</span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${STATUS_STYLES[liveSelectedTicket.status]}`}
                  >
                    {liveSelectedTicket.status}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Operator</span>
                  <span className="font-medium text-right">{liveSelectedTicket.operator}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Departure</span>
                  <span className="font-mono-code">
                    {formatShortDate(liveSelectedTicket.departureDate)} ·{' '}
                    {liveSelectedTicket.departureTime}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Seats</span>
                  <span className="font-mono-code">
                    {liveSelectedTicket.seatNumbers.join(', ')} ({liveSelectedTicket.passengers} pax)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Total Fare</span>
                  <span className="font-mono-code font-semibold text-sm">
                    {formatMoney(liveSelectedTicket.totalFarePhp, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Beginner-Friendly Tamper-Proof Stamp + Expandable Technical Details */}
            <details className="larga-elevated rounded-xl p-3.5 text-xs">
              <summary className="cursor-pointer font-bold text-[var(--text-primary)] flex items-center justify-between list-none">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Tamper-Proof Digital Stamp (Verified)
                </span>
                <span className="text-[11px] font-normal underline text-[var(--text-secondary)]">
                  View technical blockchain details
                </span>
              </summary>
              <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5 font-mono-code text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Verification Network</span>
                  <span>{liveSelectedTicket.blockchain.network}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">Digital Receipt ID</span>
                  <span className="truncate">{liveSelectedTicket.blockchain.txHash}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Stamp # / Record</span>
                  <span>
                    {liveSelectedTicket.blockchain.tokenId} · #
                    {liveSelectedTicket.blockchain.blockNumber.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">Owner Pass ID</span>
                  <span className="truncate">
                    {liveSelectedTicket.ownerName} ({liveSelectedTicket.ownerAddress.slice(0, 10)}...)
                  </span>
                </div>
              </div>
            </details>

            {verificationResult && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{verificationResult}</span>
              </div>
            )}

            {/* Interactive Lifecycle Actions */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
              {liveSelectedTicket.status === 'confirmed' && (
                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoLogJourney}
                    onChange={(e) => setAlsoLogJourney(e.target.checked)}
                  />
                  Automatically create a linked journey record on boarding (no duplicate fare)
                </label>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleVerifyProof(liveSelectedTicket)}
                  className="larga-btn-secondary px-3 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Verify Simulated Proof
                </button>

                <div className="flex items-center gap-2 flex-wrap">
                  {liveSelectedTicket.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => confirmPendingTicket(liveSelectedTicket.id)}
                      className="larga-btn-primary px-3.5 py-2 rounded-lg font-medium cursor-pointer"
                    >
                      Confirm Ticket
                    </button>
                  )}
                  {liveSelectedTicket.status === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => requestRefundTicket(liveSelectedTicket.id)}
                        className="larga-btn-secondary px-3 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Refund
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          validateAndBoardTicket(liveSelectedTicket.id, alsoLogJourney)
                        }
                        className="larga-btn-primary px-3.5 py-2 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Simulate Validate &amp; Board
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
