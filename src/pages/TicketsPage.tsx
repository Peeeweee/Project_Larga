import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Ticket as TicketIcon,
  CheckCircle2,
  RotateCcw,
  Clock,
  Search,
  Sparkles,
  ExternalLink,
  ScanLine,
  ArrowRight,
  Plus,
  Send,
  Archive,
  CalendarPlus,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { AvailableRoute, Ticket, TicketStatus, TransportMode } from '../types/larga';
import {
  ConfirmDialog,
  EmptyState,
  LargaSelect,
  Modal,
  ModeIcon,
  PillToggle,
  ToggleSwitch,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  addDaysIso,
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';
import {
  buildTicketQrPayload,
  verifySimulatedTicketProof,
} from '../utils/blockchain';
import {
  getLargaRegistryAddress,
  stampTicketOnPolygon,
  verifyTicketOnPolygon,
} from '../utils/polygonClient';
import type { Address } from 'viem';

const CITY_CODES: Record<string, string> = {
  'davao-city': 'DVO',
  'tagum-city': 'TGM',
  'panabo-city': 'PNB',
  'mati-city': 'MTI',
  gensan: 'GES',
  'cdo-city': 'CDO',
  'cebu-city': 'CEB',
  manila: 'MNL',
  'quezon-city': 'QZC',
  'iloilo-city': 'ILO',
  'samal-island': 'SML',
  siargao: 'IAO',
  'bohol-tagbilaran': 'TAG',
  'baguio-city': 'BAG',
  singapore: 'SIN',
  tokyo: 'TYO',
  bangkok: 'BKK',
};

function shortCode(id: string, name: string): string {
  return (
    CITY_CODES[id] ||
    name
      .replace(/City|Island Garden of /gi, '')
      .trim()
      .slice(0, 3)
      .toUpperCase()
  );
}

const STATUS_BADGE: Record<TicketStatus, string> = {
  confirmed: 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]',
  pending: 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]',
  used: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  cancelled: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)] line-through',
  refunded: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]',
  expired: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]',
};

export const TicketsPage: React.FC = () => {
  const {
    state,
    purchaseTicket,
    validateAndBoardTicket,
    requestRefundTicket,
    confirmPendingTicket,
    archiveTicket,
    transferTicketToFriend,
    setActivePage,
  } = useLarga();

  const [activeTab, setActiveTab] = useState<'wallet' | 'book' | 'ledger'>('wallet');
  const [walletFilter, setWalletFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string>(state.tickets[0]?.id || '');
  const [verificationResult, setVerificationResult] = useState<string | null>(null);
  const [stampingPolygon, setStampingPolygon] = useState(false);
  const [polygonTxByTicket, setPolygonTxByTicket] = useState<
    Record<string, { txHash: string; explorerUrl: string }>
  >({});
  const [alsoLogJourney, setAlsoLogJourney] = useState(true);

  const [routeSearch, setRouteSearch] = useState('');
  const [routeMode, setRouteMode] = useState<'all' | TransportMode>('all');

  const [bookingRoute, setBookingRoute] = useState<AvailableRoute | null>(null);
  const [bookDate, setBookDate] = useState(() => addDaysIso(3));
  const [bookTime, setBookTime] = useState('');
  const [bookPassengers, setBookPassengers] = useState(1);
  const [bookRoundTrip, setBookRoundTrip] = useState(false);
  const [returnDate, setReturnDate] = useState(() => addDaysIso(6));
  const [returnTime, setReturnTime] = useState('');

  const [pendingTicketAction, setPendingTicketAction] = useState<
    | { type: 'refund'; ticket: Ticket }
    | { type: 'board'; ticket: Ticket }
    | { type: 'confirm'; ticket: Ticket }
    | { type: 'archive'; ticket: Ticket }
    | { type: 'transfer'; ticket: Ticket; friendId: string; friendName: string }
    | { type: 'book'; route: AvailableRoute }
    | null
  >(null);

  const [transferModalTicket, setTransferModalTicket] = useState<Ticket | null>(null);
  const activeFriends = state.friends.filter((f) => f.status === 'friend');
  const [transferFriendId, setTransferFriendId] = useState<string>(activeFriends[0]?.id || '');

  const handleDownloadIcs = (ticket: Ticket) => {
    const dt = ticket.departureDate.replace(/-/g, '');
    const tm = (ticket.departureTime || '08:00').replace(/:/g, '').padEnd(6, '0').slice(0, 6);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Larga//Digital Boarding Pass//EN',
      'BEGIN:VEVENT',
      `UID:${ticket.ticketCode}@larga.ph`,
      `DTSTART:${dt}T${tm}`,
      `SUMMARY:Larga Trip: ${ticket.originName} to ${ticket.destinationName} (${ticket.operator})`,
      `DESCRIPTION:Ticket #${ticket.ticketCode} | Seat: ${ticket.seatNumbers.join(', ')} | Verified on Larga SHA-256 Chain`,
      `LOCATION:${ticket.originName}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ticket.ticketCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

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

  const activeTicket: Ticket | null =
    filteredTickets.find((t) => t.id === selectedTicketId) ||
    filteredTickets[0] ||
    null;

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

  const openBookModal = (route: AvailableRoute, presetTime?: string) => {
    setBookingRoute(route);
    setBookTime(presetTime || route.scheduleTimes[0] || '08:00');
    setReturnTime(route.scheduleTimes[route.scheduleTimes.length - 1] || route.scheduleTimes[0] || '16:00');
    setBookRoundTrip(false);
    setBookPassengers(1);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRoute) return;
    setPendingTicketAction({ type: 'book', route: bookingRoute });
  };

  const executeConfirmedBooking = (route: AvailableRoute) => {
    const issued = purchaseTicket({
      routeId: route.id,
      departureDate: bookDate,
      departureTime: bookTime,
      passengers: bookPassengers,
    });
    if (bookRoundTrip) {
      purchaseTicket({
        routeId: route.id,
        departureDate: returnDate || bookDate,
        departureTime: returnTime || bookTime,
        passengers: bookPassengers,
        reverse: true,
      });
    }
    setBookingRoute(null);
    if (issued) {
      setActiveTab('wallet');
      setWalletFilter('all');
      setSelectedTicketId(issued.id);
      setVerificationResult(null);
    }
  };

  const handleVerifyProof = async (ticket: Ticket) => {
    const res = verifySimulatedTicketProof(ticket.blockchain);
    const onChain = await verifyTicketOnPolygon(ticket.ticketCode).catch(() => null);
    if (onChain?.exists) {
      setVerificationResult(
        `${res.message} · Also verified live on Polygon Amoy (Owner ${onChain.owner.slice(0, 8)}...).`
      );
      return;
    }
    setVerificationResult(res.message);
  };

  const handleStampOnPolygon = async (ticket: Ticket) => {
    if (stampingPolygon) return;
    setStampingPolygon(true);
    try {
      const account = state.profile.walletAddress as Address;
      const res = await stampTicketOnPolygon(account, ticket.ticketCode, ticket.totalFarePhp);
      setPolygonTxByTicket((prev) => ({ ...prev, [ticket.id]: res }));
      setVerificationResult(`Stamped on Polygon Amoy! Tx: ${res.txHash.slice(0, 18)}...`);
    } catch (err) {
      setVerificationResult(
        err instanceof Error ? err.message : 'Polygon Amoy stamping was cancelled or unavailable.'
      );
    } finally {
      setStampingPolygon(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">My Tickets</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Your scannable QR boarding passes, bookable routes, and tamper-proof receipt stamps.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PillToggle
            size="sm"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'wallet', label: `Wallet (${state.tickets.length})` },
              { value: 'book', label: 'Book Route' },
              { value: 'ledger', label: 'Receipts' },
            ]}
          />
          <button
            type="button"
            onClick={() => setActivePage('scan')}
            className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            Scan Ticket
          </button>
        </div>
      </div>

      {/* TAB 1: APPLE-WALLET SPLIT-PANE STUDIO */}
      {activeTab === 'wallet' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <PillToggle
              size="sm"
              value={walletFilter}
              onChange={setWalletFilter}
              options={[
                { value: 'all', label: 'All Passes' },
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'Used & Past' },
              ]}
            />
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Book New Ticket
            </button>
          </div>

          {filteredTickets.length === 0 ? (
            <EmptyState
              icon={<TicketIcon className="w-5 h-5" />}
              title="No tickets in this view"
              description="Scan an official ticket or book a route to issue a verified QR boarding pass."
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
                >
                  Browse Routes
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT (7 cols): Pass Stack */}
              <div className="lg:col-span-7 space-y-2.5">
                {filteredTickets.map((t) => {
                  const isSelected = activeTicket?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTicketId(t.id);
                        setVerificationResult(null);
                      }}
                      className={`w-full text-left rounded-3xl p-4 sm:p-5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[1.5px] ${
                        isSelected
                          ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] shadow-[3px_4px_0px_var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-11 h-11 rounded-2xl border-[1.5px] flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                          }`}
                        >
                          <ModeIcon mode={t.mode} className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                              {shortCode(t.originId, t.originName)}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            <span className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                              {shortCode(t.destinationId, t.destinationName)}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${STATUS_BADGE[t.status]}`}
                            >
                              {t.status}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[var(--text-secondary)] truncate mt-0.5">
                            {t.originName} to {t.destinationName} · {t.operator}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {formatShortDate(t.departureDate)} ·{' '}
                              {t.departureTime}
                            </span>
                            <span>·</span>
                            <span className="font-mono-code">{t.ticketCode}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-hairline)]">
                        <div className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                          {formatMoney(t.totalFarePhp, currency)}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          Seat {t.seatNumbers.join(', ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* RIGHT (5 cols): Live Sticky Physical QR Boarding Pass */}
              {activeTicket && (
                <div className="lg:col-span-5 lg:sticky lg:top-20 larga-surface rounded-3xl overflow-hidden">
                  {/* Inverted Header Strip */}
                  <div className="bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] px-5 py-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono-code uppercase tracking-widest opacity-75">
                        Digital Boarding Pass
                      </div>
                      <div className="text-sm font-bold truncate mt-0.5">
                        {activeTicket.operator}
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-bold px-2.5 py-1 rounded-full border border-current/30 shrink-0">
                      {activeTicket.ticketCode}
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    {/* Big Route Codes */}
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-mono-code text-3xl font-bold text-[var(--text-primary)]">
                          {shortCode(activeTicket.originId, activeTicket.originName)}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {activeTicket.originName}
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                        <ModeIcon mode={activeTicket.mode} className="w-4 h-4" />
                      </span>
                      <div className="text-right">
                        <div className="font-mono-code text-3xl font-bold text-[var(--text-primary)]">
                          {shortCode(activeTicket.destinationId, activeTicket.destinationName)}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {activeTicket.destinationName}
                        </div>
                      </div>
                    </div>

                    {/* Perforated Divider */}
                    <div className="border-t-2 border-dashed border-[var(--border-strong)]" />

                    {/* Live Scannable QR Code */}
                    <div className="flex flex-col items-center justify-center py-2">
                      <div className="p-3.5 rounded-2xl bg-white border-2 border-[var(--border-strong)]">
                        <QRCodeSVG
                          value={buildTicketQrPayload({
                            ticketCode: activeTicket.ticketCode,
                            origin: activeTicket.originName,
                            destination: activeTicket.destinationName,
                            date: activeTicket.departureDate,
                            time: activeTicket.departureTime,
                            txHash: activeTicket.blockchain.txHash,
                          })}
                          size={148}
                          level="M"
                        />
                      </div>
                      <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                        {activeTicket.blockchain.status === 'verified'
                          ? 'Verified Digital Stamp'
                          : 'Pending Stamp Confirmation'}
                      </div>
                    </div>

                    {/* Compact Pass Metadata */}
                    <div className="grid grid-cols-3 gap-2 text-xs larga-elevated rounded-2xl p-3">
                      <div>
                        <div className="text-[10px] uppercase text-[var(--text-muted)]">Date</div>
                        <div className="font-bold mt-0.5">
                          {formatShortDate(activeTicket.departureDate)}
                        </div>
                        <div className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                          {activeTicket.departureTime}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-[var(--text-muted)]">Seat</div>
                        <div className="font-mono-code font-bold mt-0.5">
                          {activeTicket.seatNumbers.join(', ')}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {activeTicket.passengers} pax
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase text-[var(--text-muted)]">Fare</div>
                        <div className="font-mono-code text-sm font-bold mt-0.5">
                          {formatMoney(activeTicket.totalFarePhp, currency)}
                        </div>
                        <div className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                          {activeTicket.status}
                        </div>
                      </div>
                    </div>

                    {verificationResult && (
                      <div className="p-3 rounded-xl larga-elevated text-xs space-y-1.5">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{verificationResult}</span>
                        </div>
                        {polygonTxByTicket[activeTicket.id] && (
                          <a
                            href={polygonTxByTicket[activeTicket.id].explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono-code font-bold text-[11px] text-[var(--text-primary)] underline"
                          >
                            View on Amoy Polygonscan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Optional Polygon Amoy On-Chain Stamp Action */}
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--border-hairline)] text-[11px]">
                      <span className="text-[var(--text-secondary)]">
                        {getLargaRegistryAddress()
                          ? 'Polygon Amoy LargaRegistry active'
                          : 'Hybrid SHA-256 mode (deploy LargaRegistry for on-chain)'}
                      </span>
                      <button
                        type="button"
                        disabled={stampingPolygon}
                        onClick={() => void handleStampOnPolygon(activeTicket)}
                        className="font-bold text-[var(--text-primary)] hover:underline shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {stampingPolygon ? 'Stamping...' : 'Stamp on Polygon'}
                      </button>
                    </div>

                    {/* Lifecycle Actions */}
                    <div className="space-y-2.5">
                      {activeTicket.status === 'confirmed' && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs">
                          <span className="font-medium text-[var(--text-secondary)]">
                            Auto-log to My Trips on boarding
                          </span>
                          <ToggleSwitch
                            checked={alsoLogJourney}
                            onChange={setAlsoLogJourney}
                            label="Auto-log to My Trips on boarding"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-2 flex-wrap">
                        {activeTicket.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingTicketAction({ type: 'confirm', ticket: activeTicket })
                            }
                            className="larga-btn-primary flex-1 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                          >
                            Confirm Ticket
                          </button>
                        )}
                        {activeTicket.status === 'confirmed' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingTicketAction({ type: 'board', ticket: activeTicket })
                              }
                              className="larga-btn-primary flex-1 py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Validate &amp; Board
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingTicketAction({ type: 'refund', ticket: activeTicket })
                              }
                              className="larga-btn-secondary px-3.5 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Refund
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleVerifyProof(activeTicket)}
                          className="larga-btn-secondary px-3.5 py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer flex-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Verify Stamp
                        </button>
                      </div>

                      {/* Secondary Utility Row: Transfer / Add to Calendar / Archive Past Ticket */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {activeTicket.status === 'confirmed' && activeFriends.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setTransferFriendId(activeFriends[0]?.id || '');
                              setTransferModalTicket(activeTicket);
                            }}
                            className="larga-btn-secondary flex-1 py-2 px-3 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Transfer Pass
                          </button>
                        )}
                        {(activeTicket.status === 'confirmed' ||
                          activeTicket.status === 'pending') && (
                          <button
                            type="button"
                            onClick={() => handleDownloadIcs(activeTicket)}
                            className="larga-btn-secondary flex-1 py-2 px-3 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            Add to Calendar (.ics)
                          </button>
                        )}
                        {(activeTicket.status === 'used' ||
                          activeTicket.status === 'refunded' ||
                          activeTicket.status === 'expired' ||
                          activeTicket.status === 'cancelled') && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingTicketAction({ type: 'archive', ticket: activeTicket })
                            }
                            className="larga-btn-secondary flex-1 py-2 px-3 rounded-full text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Archive from Wallet
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Collapsible Technical Stamp Details */}
                    <details className="rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
                      <summary className="cursor-pointer font-bold text-[var(--text-secondary)]">
                        View technical blockchain details
                      </summary>
                      <div className="mt-2.5 pt-2 border-t border-[var(--border-hairline)] space-y-1 font-mono-code text-[11px] text-[var(--text-secondary)]">
                        <div className="flex justify-between gap-2">
                          <span>Receipt ID</span>
                          <span className="truncate">{activeTicket.blockchain.txHash}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Stamp #</span>
                          <span>#{activeTicket.blockchain.blockNumber.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Owner</span>
                          <span>{activeTicket.ownerName}</span>
                        </div>
                      </div>
                    </details>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BROWSE & BOOK ROUTES */}
      {activeTab === 'book' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="relative sm:col-span-8">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search origin, destination, carrier, or terminal..."
                className="larga-input w-full pl-10 pr-3 py-2.5 rounded-xl text-xs font-semibold"
              />
            </div>
            <div className="sm:col-span-4">
              <LargaSelect
                value={routeMode}
                onChange={(v) => setRouteMode(v as 'all' | TransportMode)}
                options={[
                  { value: 'all', label: 'All Transport Modes' },
                  ...ALL_TRANSPORT_MODES.map((m) => ({
                    value: m,
                    label: TRANSPORT_MODE_META[m].label,
                    icon: <ModeIcon mode={m} className="w-3.5 h-3.5" />,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="larga-surface rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <span>{route.originName}</span>
                        <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
                        <span>{route.destinationName}</span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {route.operator}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-hairline)] shrink-0">
                      <ModeIcon mode={route.mode} className="w-3 h-3" />
                      {TRANSPORT_MODE_META[route.mode].shortLabel}
                    </span>
                  </div>

                  <div className="text-[11px] text-[var(--text-muted)]">
                    {route.terminalName} · {route.durationText} · {formatDistance(route.distanceKm)}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {route.scheduleTimes.map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => openBookModal(route, time)}
                        className="font-mono-code text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer transition-colors"
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <div>
                    <div className="font-mono-code text-lg font-bold text-[var(--text-primary)]">
                      {formatMoney(route.farePhp, currency)}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {route.seatsAvailable} seats left
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBookModal(route)}
                    className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
                  >
                    Book Pass
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: RECEIPT HISTORY LEDGER */}
      {activeTab === 'ledger' && (
        <div className="larga-surface rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b-[1.5px] border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="py-3.5 px-4">Ticket #</th>
                <th className="py-3.5 px-4">Route</th>
                <th className="py-3.5 px-4">Digital Receipt ID</th>
                <th className="py-3.5 px-4">Stamp #</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {state.tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => {
                    setSelectedTicketId(t.id);
                    setActiveTab('wallet');
                  }}
                  className="hover:bg-[var(--bg-elevated)]/60 cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono-code font-bold">{t.ticketCode}</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[var(--text-primary)]">
                      {t.originName} → {t.destinationName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{t.operator}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-code text-[11px] text-[var(--text-secondary)]">
                    {t.blockchain.txHash.slice(0, 16)}...
                  </td>
                  <td className="py-3 px-4 font-mono-code text-[var(--text-secondary)]">
                    #{t.blockchain.blockNumber.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${STATUS_BADGE[t.status]}`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code font-bold">
                    {formatMoney(t.totalFarePhp, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Branded Booking Modal */}
      <Modal
        open={Boolean(bookingRoute)}
        onClose={() => setBookingRoute(null)}
        title="Book Digital Pass"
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
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Schedule
                </label>
                <LargaSelect
                  value={bookTime}
                  onChange={setBookTime}
                  options={bookingRoute.scheduleTimes.map((tm) => ({
                    value: tm,
                    label: tm,
                  }))}
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Passengers
                </label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={bookPassengers}
                  onChange={(e) => setBookPassengers(Math.max(1, Number(e.target.value) || 1))}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold text-xs"
                />
              </div>
            </div>

            {/* Round-Trip Toggle */}
            <div className="larga-elevated rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[var(--text-primary)]">Book Round-Trip</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Also issue a return pass ({bookingRoute.destinationName} → {bookingRoute.originName})
                  </div>
                </div>
                <ToggleSwitch
                  checked={bookRoundTrip}
                  onChange={setBookRoundTrip}
                  label="Book Round-Trip"
                />
              </div>
              {bookRoundTrip && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)]">
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1">
                      Return Date
                    </label>
                    <input
                      type="date"
                      value={returnDate}
                      min={bookDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="larga-input w-full px-3 py-2 rounded-xl font-mono-code text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-secondary)] mb-1">
                      Return Schedule
                    </label>
                    <LargaSelect
                      value={returnTime}
                      onChange={setReturnTime}
                      options={bookingRoute.scheduleTimes.map((tm) => ({
                        value: tm,
                        label: tm,
                      }))}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="larga-elevated rounded-2xl p-4 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Unit Fare</span>
                <span className="font-mono-code font-bold">
                  {formatMoney(bookingRoute.farePhp, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Passengers</span>
                <span className="font-mono-code font-bold">× {bookPassengers}</span>
              </div>
              {bookRoundTrip && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Trip Type</span>
                  <span className="font-mono-code font-bold">Round-Trip (× 2 legs)</span>
                </div>
              )}
              <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between text-sm font-bold">
                <span>Total Fare</span>
                <span className="font-mono-code">
                  {formatMoney(
                    bookingRoute.farePhp * bookPassengers * (bookRoundTrip ? 2 : 1),
                    currency
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingRoute(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-5 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {bookRoundTrip ? 'Issue 2 Verified Passes' : 'Issue Verified Pass'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Transfer Ticket to Friend Modal */}
      <Modal
        open={Boolean(transferModalTicket)}
        onClose={() => setTransferModalTicket(null)}
        title="Transfer Digital Pass"
        subtitle={
          transferModalTicket
            ? `${transferModalTicket.ticketCode} · ${transferModalTicket.originName} → ${transferModalTicket.destinationName}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {transferModalTicket && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const recipient = activeFriends.find((f) => f.id === transferFriendId);
              if (!recipient) return;
              setPendingTicketAction({
                type: 'transfer',
                ticket: transferModalTicket,
                friendId: recipient.id,
                friendName: recipient.name,
              });
              setTransferModalTicket(null);
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Select Recipient Friend
              </label>
              <LargaSelect
                value={transferFriendId}
                onChange={setTransferFriendId}
                options={activeFriends.map((f) => ({
                  value: f.id,
                  label: f.name,
                  sublabel: f.username,
                }))}
              />
            </div>
            <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3.5 text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Transferring reassigns ownership of this boarding pass to your friend&apos;s Travel
              Pass and records a permanent transfer stamp on your SHA-256 Travel Chain.
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferModalTicket(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-5 py-2 rounded-full font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Continue Transfer
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Branded Confirmation Notifier for Ticket Transactions (Refund, Board, Confirm, Book, Archive, Transfer) */}
      <ConfirmDialog
        open={Boolean(pendingTicketAction)}
        onClose={() => setPendingTicketAction(null)}
        onConfirm={() => {
          if (!pendingTicketAction) return;
          if (pendingTicketAction.type === 'refund') {
            requestRefundTicket(pendingTicketAction.ticket.id);
          } else if (pendingTicketAction.type === 'board') {
            validateAndBoardTicket(pendingTicketAction.ticket.id, alsoLogJourney);
          } else if (pendingTicketAction.type === 'confirm') {
            confirmPendingTicket(pendingTicketAction.ticket.id);
          } else if (pendingTicketAction.type === 'archive') {
            archiveTicket(pendingTicketAction.ticket.id);
          } else if (pendingTicketAction.type === 'transfer') {
            transferTicketToFriend(pendingTicketAction.ticket.id, pendingTicketAction.friendId);
          } else if (pendingTicketAction.type === 'book') {
            executeConfirmedBooking(pendingTicketAction.route);
          }
        }}
        actionType={
          pendingTicketAction?.type === 'refund'
            ? 'refund'
            : pendingTicketAction?.type === 'archive'
              ? 'archive'
              : 'transaction'
        }
        badge={
          pendingTicketAction?.type === 'refund'
            ? 'REFUND · SHA-256 BLOCK'
            : pendingTicketAction?.type === 'board'
              ? 'BOARDING · SHA-256 BLOCK'
              : pendingTicketAction?.type === 'archive'
                ? 'ARCHIVE TICKET'
                : pendingTicketAction?.type === 'transfer'
                  ? 'TRANSFER · SHA-256 BLOCK'
                  : pendingTicketAction?.type === 'book'
                    ? 'ISSUE PASS · SHA-256 BLOCK'
                    : 'CONFIRM TICKET'
        }
        title={
          pendingTicketAction?.type === 'refund'
            ? 'Refund this ticket?'
            : pendingTicketAction?.type === 'board'
              ? 'Validate & board now?'
              : pendingTicketAction?.type === 'archive'
                ? 'Archive this past ticket?'
                : pendingTicketAction?.type === 'transfer'
                  ? `Transfer pass to ${pendingTicketAction.friendName}?`
                  : pendingTicketAction?.type === 'book'
                    ? 'Issue verified digital pass?'
                    : 'Confirm pending ticket?'
        }
        description={
          pendingTicketAction?.type === 'refund'
            ? 'Refunding will permanently void this QR boarding pass and append a tamper-proof TICKET_REFUNDED block to your Travel Chain.'
            : pendingTicketAction?.type === 'board'
              ? `This will mark your pass as boarded, record a TICKET_BOARDED block on your Travel Chain${alsoLogJourney ? ', and log the trip to My Trips' : ''}.`
              : pendingTicketAction?.type === 'archive'
                ? 'This removes the past ticket from your active wallet list. Its cryptographic proof stays preserved in your Tamper-Proof Travel Chain.'
                : pendingTicketAction?.type === 'transfer'
                  ? `This will transfer ticket ownership to ${pendingTicketAction.friendName} and seal a permanent transfer block onto your SHA-256 Travel Chain.`
                  : pendingTicketAction?.type === 'book'
                    ? 'This will issue a scannable digital boarding pass and stamp a verified TICKET_ISSUED block onto your Tamper-Proof Travel Chain.'
                    : 'Confirming activates this digital pass for QR boarding.'
        }
        confirmLabel={
          pendingTicketAction?.type === 'refund'
            ? 'Yes, Refund Ticket'
            : pendingTicketAction?.type === 'board'
              ? 'Yes, Board Now'
              : pendingTicketAction?.type === 'archive'
                ? 'Yes, Archive Ticket'
                : pendingTicketAction?.type === 'transfer'
                  ? 'Yes, Transfer Pass'
                  : pendingTicketAction?.type === 'book'
                    ? 'Issue & Stamp Pass'
                    : 'Confirm Ticket'
        }
        details={
          pendingTicketAction?.type === 'book'
            ? [
                {
                  label: 'Route',
                  value: `${pendingTicketAction.route.originName} → ${pendingTicketAction.route.destinationName}`,
                },
                { label: 'Operator', value: pendingTicketAction.route.operator },
                { label: 'Departure', value: `${formatShortDate(bookDate)} · ${bookTime}` },
                {
                  label: 'Total Fare',
                  value: `${formatMoney(pendingTicketAction.route.farePhp * bookPassengers, currency)} (×${bookPassengers})`,
                },
              ]
            : pendingTicketAction?.type === 'transfer'
              ? [
                  { label: 'Ticket #', value: pendingTicketAction.ticket.ticketCode },
                  { label: 'Recipient', value: pendingTicketAction.friendName },
                  {
                    label: 'Route',
                    value: `${pendingTicketAction.ticket.originName} → ${pendingTicketAction.ticket.destinationName}`,
                  },
                ]
              : pendingTicketAction
                ? [
                    { label: 'Ticket #', value: pendingTicketAction.ticket.ticketCode },
                    {
                      label: 'Route',
                      value: `${pendingTicketAction.ticket.originName} → ${pendingTicketAction.ticket.destinationName}`,
                    },
                    {
                      label: 'Fare',
                      value: formatMoney(pendingTicketAction.ticket.totalFarePhp, currency),
                    },
                  ]
                : undefined
        }
      />
    </div>
  );
};
