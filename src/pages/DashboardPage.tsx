import React, { useMemo, useState } from 'react';
import {
  ScanLine,
  ArrowRight,
  Bookmark,
  ShieldCheck,
  MapPin,
  Compass,
  Plus,
  Sparkles,
  Ticket as TicketIcon,
  Award,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ModeIcon } from '../components/ui/Primitives';
import {
  formatDistance,
  formatMoney,
  formatShortDate,
  todayIso,
  TRANSPORT_MODE_META,
} from '../utils/format';
import {
  computeCommuterStreaks,
  computeRouteRegulars,
  evaluateByaheBingo,
} from '../utils/engagement';
import {
  Campfire as JigCampfire,
  Calendar as JigCalendar,
  Trophy as JigTrophy,
} from 'jiggicons-react';

/** Compact circular SVG progress ring for Archipelago Passport Stamps */
const StampRing: React.FC<{ pct: number; label: string; countText: string }> = ({
  pct,
  label,
  countText,
}) => {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="larga-elevated rounded-2xl p-3 flex items-center gap-3">
      <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="4"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute font-mono-code text-[11px] font-bold text-[var(--text-primary)]">
          {pct}%
        </span>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-bold text-[var(--text-primary)] truncate">{label}</div>
        <div className="text-[11px] font-mono-code text-[var(--text-muted)] mt-0.5">
          {countText}
        </div>
      </div>
    </div>
  );
};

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

export const DashboardPage: React.FC = () => {
  const {
    state,
    metrics,
    setActivePage,
    focusDestinationOnMap,
    toggleWishlist,
    openLogTripModal,
    addJourney,
    pushToast,
  } = useLarga();

  const currency = state.settings.currency;

  const recentJourneys = [...state.journeys]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const recentlyVisited = state.destinations
    .filter((d) => d.visited)
    .sort((a, b) => (b.visitedConfirmedAt || '').localeCompare(a.visitedConfirmedAt || ''))
    .slice(0, 6);

  const upcomingTickets = useMemo(() => {
    return state.tickets
      .filter((t) => t.status === 'confirmed' || t.status === 'pending')
      .sort((a, b) =>
        `${a.departureDate} ${a.departureTime}`.localeCompare(
          `${b.departureDate} ${b.departureTime}`
        )
      );
  }, [state.tickets]);

  const [passIndex, setPassIndex] = useState(0);
  const streaks = useMemo(() => computeCommuterStreaks(state), [state]);
  const byaheBingo = useMemo(() => evaluateByaheBingo(state), [state]);

  // 1-Tap "Usual Commute" preset derived from most frequent route
  const usualCommute = useMemo(() => {
    if (state.journeys.length === 0) return null;
    const regulars = computeRouteRegulars(state.journeys);
    const top = regulars[0];
    if (!top) return null;
    const sample = state.journeys.find(
      (j) => `${j.originId}->${j.destinationId}` === top.routeKey
    );
    if (!sample) return null;
    return { sample, regular: top };
  }, [state.journeys]);

  const handleQuickLogUsualCommute = (reverse = false) => {
    if (!usualCommute) return;
    const { sample } = usualCommute;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const hasDiscount = (state.settings.discountTier || 'none') !== 'none';
    const farePhp = hasDiscount ? Math.round(sample.farePhp * 0.8) : sample.farePhp;
    const discountSavedPhp = hasDiscount ? Math.max(0, sample.farePhp - farePhp) : undefined;

    const origId = reverse ? sample.destinationId : sample.originId;
    const origName = reverse ? sample.destinationName : sample.originName;
    const destId = reverse ? sample.originId : sample.destinationId;
    const destName = reverse ? sample.originName : sample.destinationName;

    addJourney({
      originId: origId,
      originName: origName,
      destinationId: destId,
      destinationName: destName,
      mode: sample.mode,
      operator: sample.operator,
      farePhp,
      distanceKm: sample.distanceKm,
      date: todayIso(),
      time: hhmm,
      status: 'completed',
      expenseSource: 'manual',
      notes: reverse ? '1-tap return commute logged from Home.' : '1-tap usual commute logged from Home.',
      discountApplied: hasDiscount,
      discountSavedPhp,
      visitConfirmed: true,
    });
    pushToast({
      title: `Logged ${origName} → ${destName}`,
      description: `${formatMoney(farePhp, currency)}${hasDiscount ? ' (20% discount applied)' : ''} · Streaks & Byahe Bingo updated.`,
      variant: 'success',
    });
  };
  const safePassIndex =
    upcomingTickets.length > 0 ? Math.min(passIndex, upcomingTickets.length - 1) : 0;
  const nextTicket = upcomingTickets[safePassIndex] || state.tickets[0] || null;
  const isShowingUpcoming = upcomingTickets.length > 0;

  const getCountdownLabel = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${dateStr}T00:00:00`);
    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (Number.isNaN(diffDays)) return '';
    if (diffDays < 0) return 'Past trip';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };

  const spotlightDest =
    state.destinations
      .filter((d) => !d.visited)
      .sort((a, b) => {
        const aScore =
          (a.wishlist ? 25 : 0) +
          (a.friendRecommendedBy?.length ? 15 : 0) +
          a.accessibilityScore;
        const bScore =
          (b.wishlist ? 25 : 0) +
          (b.friendRecommendedBy?.length ? 15 : 0) +
          b.accessibilityScore;
        return bScore - aScore;
      })[0] || null;

  const budgetPct = Math.min(
    100,
    Math.round(
      (metrics.thisMonthExpensesPhp / Math.max(1, state.settings.monthlyBudgetPhp)) * 100
    )
  );

  const islandGroups: ('Mindanao' | 'Visayas' | 'Luzon' | 'International')[] = [
    'Mindanao',
    'Visayas',
    'Luzon',
    'International',
  ];

  const shortCode = (id: string, name: string) =>
    CITY_CODES[id] ||
    name
      .replace(/City|Island Garden of /gi, '')
      .trim()
      .slice(0, 3)
      .toUpperCase();

  return (
    <div className="space-y-6">
      {/* 1. Editorial Greeting + Primary Action Dock */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
            Travel Passport · {state.profile.passportId}
          </div>
          <h1 className="font-sketch text-4xl sm:text-[42px] font-bold tracking-tight text-[var(--text-primary)] leading-tight mt-0.5">
            <span className="ink-highlight">
              Where to next, {state.profile.name.split(' ')[0]}?
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActivePage('scan')}
            className="larga-btn-primary px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            Scan Official Ticket
          </button>
          <button
            type="button"
            onClick={openLogTripModal}
            className="larga-btn-secondary px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Trip
          </button>
          <button
            type="button"
            onClick={() => setActivePage('tickets')}
            className="larga-btn-secondary px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <TicketIcon className="w-3.5 h-3.5" />
            My Tickets
          </button>
        </div>
      </div>

      {/* 2. Unified "Explorer Pulse" Strip */}
      {state.journeys.length === 0 && (
        <div className="larga-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-code font-bold uppercase tracking-widest text-[var(--text-muted)]">
                First 60 Seconds on Larga
              </div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                Start your verified Travel Passport
              </h2>
            </div>
            <span className="text-[11px] font-mono-code font-bold px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] self-start sm:self-auto">
              0 / 3 quick steps
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setActivePage('scan')}
              className="larga-elevated rounded-2xl p-4 text-left space-y-1 cursor-pointer"
            >
              <div className="font-mono-code text-[10px] text-[var(--text-muted)]">STEP 01</div>
              <div className="font-bold text-[var(--text-primary)]">Scan or log your first ride</div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Upload a ticket photo, scan a QR/PDF417 pass, or log a quick jeepney/bus ride.
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="larga-elevated rounded-2xl p-4 text-left space-y-1 cursor-pointer"
            >
              <div className="font-mono-code text-[10px] text-[var(--text-muted)]">STEP 02</div>
              <div className="font-bold text-[var(--text-primary)]">Set budget &amp; 20% discount</div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Configure your monthly commute budget, language, and Student/Senior/PWD discount.
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className="larga-elevated rounded-2xl p-4 text-left space-y-1 cursor-pointer"
            >
              <div className="font-mono-code text-[10px] text-[var(--text-muted)]">STEP 03</div>
              <div className="font-bold text-[var(--text-primary)]">Stamp your first city</div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Pin a visited destination or tap GPS Check-In to seal your first map stamp.
              </div>
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap text-xs">
        <button
          type="button"
          onClick={() => setActivePage('challenges')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <JigCampfire size={15} className="shrink-0" />
          <span>{streaks.daysUnderBudgetStreak}d under-budget streak</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('challenges')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-[1.5px] border-[var(--border-hairline)] bg-[var(--bg-surface)] font-bold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <JigCalendar size={15} className="shrink-0" />
          <span>{streaks.weeksLoggingStreak}w logging streak</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePage('challenges')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-[1.5px] border-[var(--border-hairline)] bg-[var(--bg-surface)] font-bold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <JigTrophy size={15} className="shrink-0" />
          <span>Byahe Bingo: {byaheBingo.completedCount}/9 ({byaheBingo.completedLines.length} lines)</span>
        </button>
      </div>

      {/* 1-Tap "Log My Usual Commute" Bar */}
      {usualCommute && (
        <div className="larga-surface rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
              <ModeIcon mode={usualCommute.sample.mode} className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-mono-code font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Usual Commute · {usualCommute.regular.ridesCount}/20 Regular
              </div>
              <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                {usualCommute.sample.originName} → {usualCommute.sample.destinationName}{' '}
                <span className="font-mono-code text-xs font-normal text-[var(--text-secondary)]">
                  · {formatMoney(usualCommute.sample.farePhp, currency)} · {usualCommute.sample.operator}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleQuickLogUsualCommute(false)}
              className="larga-btn-primary px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              +1 Tap Log Ride
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogUsualCommute(true)}
              className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Going Home ⇄
            </button>
          </div>
        </div>
      )}

      <div className="larga-surface rounded-3xl p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => setActivePage('analytics')}
          className="text-left pt-1 lg:pt-0 lg:pr-4 cursor-pointer group"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Distance Logged
          </div>
          <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-1 group-hover:underline">
            {formatDistance(metrics.totalDistanceKm)}
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            {metrics.totalJourneys} trips · avg {formatDistance(metrics.averageDistanceKm)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('analytics')}
          className="text-left pt-3 lg:pt-0 lg:px-4 cursor-pointer group"
        >
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>This Month</span>
            <span className="font-mono-code">{budgetPct}%</span>
          </div>
          <div className="font-mono-code text-2xl font-bold text-[var(--text-primary)] mt-1 group-hover:underline">
            {formatMoney(metrics.thisMonthExpensesPhp, currency)}
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--text-primary)]"
              style={{ width: `${budgetPct}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('journeys')}
          className="text-left pt-3 lg:pt-0 lg:px-4 cursor-pointer group"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Favorite Ride
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1 inline-flex items-center gap-2 group-hover:underline">
            <ModeIcon mode={metrics.mostUsedMode} className="w-5 h-5" />
            {TRANSPORT_MODE_META[metrics.mostUsedMode].label}
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            {metrics.modesUsedCount} transport modes tried
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('challenges')}
          className="text-left pt-3 lg:pt-0 lg:pl-4 cursor-pointer group"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Explorer Rank
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1 inline-flex items-center gap-1.5 group-hover:underline">
            <Award className="w-5 h-5" />
            Level {metrics.explorerLevel}
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
            {metrics.explorerTitle} · {metrics.totalXp} XP
          </div>
        </button>
      </div>

      {/* 3. High-Contrast Hero Pair (No Map): Boarding Pass (7 cols) + Inverted Spotlight (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Tactile Boarding Pass Card (supports multiple lined-up trips) */}
        <div className="lg:col-span-7 larga-surface rounded-3xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  {isShowingUpcoming ? 'Next Up · Boarding Pass' : 'Latest Ticket'}
                </span>
                {nextTicket && isShowingUpcoming && (
                  <span className="font-mono-code text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]">
                    {getCountdownLabel(nextTicket.departureDate)}
                  </span>
                )}
              </div>
              {nextTicket && (
                <div className="text-xs font-semibold text-[var(--text-secondary)] mt-0.5">
                  {nextTicket.operator}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {upcomingTickets.length > 1 && (
                <div className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-canvas)] px-1 py-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPassIndex(
                        (safePassIndex - 1 + upcomingTickets.length) % upcomingTickets.length
                      )
                    }
                    className="p-1 rounded-full hover:bg-[var(--bg-hover)] cursor-pointer"
                    aria-label="Previous upcoming trip"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-code text-[11px] font-bold px-1.5">
                    {safePassIndex + 1}/{upcomingTickets.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPassIndex((safePassIndex + 1) % upcomingTickets.length)
                    }
                    className="p-1 rounded-full hover:bg-[var(--bg-hover)] cursor-pointer"
                    aria-label="Next upcoming trip"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {nextTicket && (
                <span className="text-[11px] font-bold uppercase px-3 py-1 rounded-full border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)]">
                  {nextTicket.status}
                </span>
              )}
            </div>
          </div>

          {nextTicket ? (
            <>
              {/* Route Airport/City Code Display */}
              <div className="py-2 flex items-center justify-between gap-4">
                <div>
                  <div className="font-mono-code text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                    {shortCode(nextTicket.originId, nextTicket.originName)}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-secondary)] mt-1">
                    {nextTicket.originName}
                  </div>
                </div>

                <div className="flex-1 flex flex-col items-center gap-1.5 px-3">
                  <span className="w-10 h-10 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center">
                    <ModeIcon mode={nextTicket.mode} className="w-4 h-4" />
                  </span>
                  <div className="w-full border-t-2 border-dashed border-[var(--border-hairline)]" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {TRANSPORT_MODE_META[nextTicket.mode].label}
                  </span>
                </div>

                <div className="text-right">
                  <div className="font-mono-code text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                    {shortCode(nextTicket.destinationId, nextTicket.destinationName)}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-secondary)] mt-1">
                    {nextTicket.destinationName}
                  </div>
                </div>
              </div>

              {/* Perforated Tear Line */}
              <div className="border-t-2 border-dashed border-[var(--border-strong)]" />

              {/* Pass Details */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Departure
                  </div>
                  <div className="font-bold text-sm text-[var(--text-primary)] mt-0.5">
                    {formatShortDate(nextTicket.departureDate)}
                  </div>
                  <div className="font-mono-code text-xs text-[var(--text-secondary)]">
                    {nextTicket.departureTime}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Seat / Ticket #
                  </div>
                  <div className="font-mono-code font-bold text-sm text-[var(--text-primary)] mt-0.5">
                    Seat {nextTicket.seatNumbers.join(', ')}
                  </div>
                  <div className="font-mono-code text-xs text-[var(--text-secondary)] truncate">
                    {nextTicket.ticketCode}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Total Fare
                  </div>
                  <div className="font-mono-code text-xl font-bold text-[var(--text-primary)] mt-0.5">
                    {formatMoney(nextTicket.totalFarePhp, currency)}
                  </div>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <ShieldCheck className="w-4 h-4 text-[var(--text-primary)]" />
                  Verified Digital Stamp
                </span>
                <button
                  type="button"
                  onClick={() => setActivePage('tickets')}
                  className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Open QR Pass <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scrollable Queue Strip when multiple trips are lined up */}
              {upcomingTickets.length > 1 && (
                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center gap-2 overflow-x-auto pb-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                    Lined up ({upcomingTickets.length}):
                  </span>
                  {upcomingTickets.map((t, idx) => {
                    const active = idx === safePassIndex;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPassIndex(idx)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <ModeIcon mode={t.mode} className="w-3 h-3" />
                        <span className="font-mono-code">
                          {shortCode(t.originId, t.originName)}→
                          {shortCode(t.destinationId, t.destinationName)}
                        </span>
                        <span className="opacity-75">{t.departureDate.slice(5)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center space-y-3">
              <div className="text-sm font-bold">No active boarding pass</div>
              <button
                type="button"
                onClick={() => setActivePage('tickets')}
                className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Browse routes
              </button>
            </div>
          )}
        </div>

        {/* High-Contrast Inverted "Next Stop Spotlight" Card */}
        {spotlightDest && (
          <div className="lg:col-span-5 rounded-3xl p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest opacity-80">
                  <Sparkles className="w-3.5 h-3.5" />
                  Next Stop Spotlight
                </span>
                <button
                  type="button"
                  onClick={() => toggleWishlist(spotlightDest.id)}
                  className="p-2 rounded-full border border-current/25 hover:bg-current/10 transition-colors cursor-pointer"
                  title={spotlightDest.wishlist ? 'Saved to wishlist' : 'Save to wishlist'}
                >
                  <Bookmark
                    className="w-4 h-4"
                    fill={spotlightDest.wishlist ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              <div>
                <h2 className="font-sketch text-4xl font-bold leading-tight">
                  {spotlightDest.name}
                </h2>
                <div className="text-xs opacity-75 mt-1">
                  {spotlightDest.province}, {spotlightDest.region} · {spotlightDest.country}
                </div>
              </div>

              <p className="text-xs leading-relaxed opacity-85">
                {spotlightDest.description}
              </p>

              {spotlightDest.friendRecommendedBy && spotlightDest.friendRecommendedBy.length > 0 && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full border border-current/25">
                  Recommended by {spotlightDest.friendRecommendedBy.join(' & ')}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-current/20 space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider opacity-70">
                    Est. Transit Budget
                  </div>
                  <div className="font-mono-code text-2xl font-bold">
                    {formatMoney(spotlightDest.estimatedBudgetPhp, currency)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider opacity-70">
                    Accessibility
                  </div>
                  <div className="font-mono-code text-sm font-bold">
                    {spotlightDest.accessibilityScore}/100
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => focusDestinationOnMap(spotlightDest.id)}
                  className="px-3.5 py-2.5 rounded-full text-xs font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  View on Map
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('discovery')}
                  className="px-3.5 py-2.5 rounded-full text-xs font-bold border border-current/35 hover:bg-current/10 transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  More Stops →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Bottom Story Row: Passport Stamps (5 cols) + Recent Rides Timeline (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Archipelago Passport Stamps */}
        <div className="lg:col-span-5 larga-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                <span className="ink-highlight">Passport Stamps</span>
              </h2>
              <span className="font-mono-code text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                {metrics.explorationPercent}%
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Open Map →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {islandGroups.map((group) => {
              const all = state.destinations.filter((d) => d.islandGroup === group);
              const visited = all.filter((d) => d.visited);
              const pct = all.length ? Math.round((visited.length / all.length) * 100) : 0;
              return (
                <StampRing
                  key={group}
                  label={group}
                  pct={pct}
                  countText={`${visited.length} of ${all.length} confirmed`}
                />
              );
            })}
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap gap-1.5">
            {recentlyVisited.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => focusDestinationOnMap(dest.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <MapPin className="w-3 h-3" />
                {dest.name}
              </button>
            ))}
          </div>
        </div>

        {/* Connected-Dot Ride Timeline */}
        <div className="lg:col-span-7 larga-surface rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
              <span className="ink-highlight">Recent Rides</span>
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('journeys')}
              className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              View All Trips →
            </button>
          </div>

          <div className="relative pl-5 space-y-4 flex-1 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border-hairline)]">
            {recentJourneys.map((j) => (
              <div
                key={j.id}
                className="relative flex items-center justify-between gap-3 py-0.5"
              >
                <span className="absolute -left-5 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {j.originName} → {j.destinationName}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] font-medium">
                      <ModeIcon mode={j.mode} className="w-3 h-3 shrink-0" />
                      {j.operator}
                    </span>
                    <span>·</span>
                    <span>{formatShortDate(j.date)}</span>
                    <span>·</span>
                    <span className="font-mono-code">{formatDistance(j.distanceKm)}</span>
                  </div>
                </div>
                <span className="font-mono-code text-sm font-bold text-[var(--text-primary)] shrink-0">
                  {formatMoney(j.farePhp, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
