import React from 'react';
import {
  MapPin,
  Route,
  Wallet,
  Navigation,
  ArrowUpRight,
  Plus,
  Ticket as TicketIcon,
  Compass,
  BarChart3,
  ShieldCheck,
  Bookmark,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import { ModeBadge, SectionHeader, StatCard } from '../components/ui/Primitives';
import {
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';

export const DashboardPage: React.FC = () => {
  const {
    state,
    metrics,
    setActivePage,
    focusDestinationOnMap,
    toggleWishlist,
  } = useLarga();

  const currency = state.settings.currency;
  const recentJourneys = [...state.journeys]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const recentlyVisited = state.destinations
    .filter((d) => d.visited)
    .sort((a, b) => (b.visitedConfirmedAt || '').localeCompare(a.visitedConfirmedAt || ''))
    .slice(0, 5);

  const upcomingTickets = state.tickets.filter(
    (t) => t.status === 'confirmed' || t.status === 'pending'
  );

  const recommendations = state.destinations
    .filter((d) => !d.visited)
    .sort((a, b) => {
      const aScore = (a.wishlist ? 20 : 0) + (a.friendRecommendedBy?.length ? 15 : 0) + a.accessibilityScore;
      const bScore = (b.wishlist ? 20 : 0) + (b.friendRecommendedBy?.length ? 15 : 0) + b.accessibilityScore;
      return bScore - aScore;
    })
    .slice(0, 3);

  const budgetPct = Math.min(
    100,
    Math.round((metrics.thisMonthExpensesPhp / Math.max(1, state.settings.monthlyBudgetPhp)) * 100)
  );

  const islandGroups: ('Mindanao' | 'Visayas' | 'Luzon' | 'International')[] = [
    'Mindanao',
    'Visayas',
    'Luzon',
    'International',
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={`Welcome back, ${state.profile.name.split(' ')[0]}`}
        subtitle="Your unified overview of journeys, geographical exploration, digital tickets, and transit spending."
        action={
          <>
            <button
              type="button"
              onClick={() => setActivePage('scan')}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <TicketIcon className="w-3.5 h-3.5" />
              Scan Official Ticket
            </button>
            <button
              type="button"
              onClick={() => setActivePage('journeys')}
              className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Trip Manually
            </button>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Explore Map
            </button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
        <StatCard
          label="Destinations Visited"
          value={`${metrics.totalDestinationsVisited} / ${metrics.totalDestinationsCount}`}
          sublabel={`${metrics.explorationPercent}% explored · ${metrics.countriesVisitedCount} countries`}
          icon={<MapPin className="w-4 h-4" />}
          onClick={() => setActivePage('explore')}
        />
        <StatCard
          label="Journeys Recorded"
          value={metrics.totalJourneys.toString()}
          sublabel={`Avg ${formatDistance(metrics.averageDistanceKm)} per trip`}
          icon={<Route className="w-4 h-4" />}
          onClick={() => setActivePage('journeys')}
        />
        <StatCard
          label="Total Transit Spend"
          value={formatMoney(metrics.totalExpensesPhp, currency)}
          sublabel={`This month: ${formatMoney(metrics.thisMonthExpensesPhp, currency)} (${budgetPct}% budget)`}
          icon={<Wallet className="w-4 h-4" />}
          onClick={() => setActivePage('analytics')}
        />
        <StatCard
          label="Distance Traveled"
          value={formatDistance(metrics.totalDistanceKm)}
          sublabel={`${metrics.regionsVisitedCount} regions · ${metrics.islandsVisitedCount} PH island groups`}
          icon={<Navigation className="w-4 h-4" />}
          onClick={() => setActivePage('analytics')}
        />
        <StatCard
          label="Top Transit Mode"
          value={TRANSPORT_MODE_META[metrics.mostUsedMode].label}
          sublabel={`${metrics.modesUsedCount} modes experienced`}
          icon={<BarChart3 className="w-4 h-4" />}
          onClick={() => setActivePage('analytics')}
        />
      </div>

      {/* Exploration Progress + Upcoming Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="larga-surface rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Geographical Exploration Progress
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Only explicitly confirmed visits count toward your exploration record.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('explore')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              Open Map <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {islandGroups.map((group) => {
              const all = state.destinations.filter((d) => d.islandGroup === group);
              const visited = all.filter((d) => d.visited);
              const pct = all.length ? Math.round((visited.length / all.length) * 100) : 0;
              return (
                <div key={group} className="larga-elevated rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{group}</span>
                    <span className="font-mono-code text-[var(--text-secondary)]">
                      {visited.length}/{all.length} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recently Visited Strip */}
          <div className="mt-5 pt-4 border-t border-[var(--border-hairline)]">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
              Recently Confirmed Destinations
            </div>
            <div className="flex flex-wrap gap-2">
              {recentlyVisited.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => focusDestinationOnMap(dest.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="font-medium text-[var(--text-primary)]">{dest.name}</span>
                  <span className="text-[var(--text-muted)]">
                    · {formatShortDate(dest.visitedConfirmedAt || '')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming Trips & Active Tickets */}
        <div className="larga-surface rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Upcoming &amp; Active Tickets
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('tickets')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              Wallet <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 flex-1">
            {upcomingTickets.length === 0 ? (
              <div className="text-xs text-[var(--text-secondary)] py-6 text-center">
                No active tickets. Book a route in the Ticket Wallet.
              </div>
            ) : (
              upcomingTickets.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActivePage('tickets')}
                  className="w-full text-left larga-elevated rounded-lg p-3 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {t.originName} → {t.destinationName}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        t.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {t.operator} · {formatShortDate(t.departureDate)} at {t.departureTime}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-500 font-mono-code">
                      <ShieldCheck className="w-3 h-3" />
                      {t.ticketCode}
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {formatMoney(t.totalFarePhp, currency)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Journeys + Personalized Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Transportation Transactions / Journeys */}
        <div className="larga-surface rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Recent Journeys &amp; Transactions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Automatically synced with your Analytics and Explore Map.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('journeys')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] mt-2">
            {recentJourneys.map((j) => (
              <div
                key={j.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {j.originName} → {j.destinationName}
                    </span>
                    <ModeBadge mode={j.mode} />
                    {j.linkedTicketId && (
                      <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                        Ticket Linked
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {j.operator} · {formatShortDate(j.date)} · {formatDistance(j.distanceKm)}
                  </div>
                </div>
                <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)] shrink-0">
                  {formatMoney(j.farePhp, currency)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Personalized Recommendations */}
        <div className="larga-surface rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Recommended Next Stops
            </h2>
            <button
              type="button"
              onClick={() => setActivePage('discovery')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              Discover <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {recommendations.map((dest) => (
              <div
                key={dest.id}
                className="larga-elevated rounded-lg p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {dest.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {dest.province}, {dest.country}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(dest.id)}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      dest.wishlist
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
                        : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    title={dest.wishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                  {dest.description}
                </p>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="font-mono-code text-[var(--text-primary)]">
                    Est. {formatMoney(dest.estimatedBudgetPhp, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => focusDestinationOnMap(dest.id)}
                    className="text-xs font-medium underline underline-offset-2 text-[var(--text-primary)] cursor-pointer"
                  >
                    Inspect on map
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
