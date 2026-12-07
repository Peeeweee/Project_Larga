import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  CheckCircle2,
  Circle,
  Route,
  Ticket as TicketIcon,
  Layers,
  MapPin,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { GeoLevel } from '../types/larga';
import { TravelMap, type MapZoomPreset } from '../components/map/TravelMap';
import { ModeBadge, PillToggle, SectionHeader } from '../components/ui/Primitives';
import { formatMoney, formatShortDate } from '../utils/format';

export const ExplorePage: React.FC = () => {
  const {
    state,
    metrics,
    focusedDestinationId,
    clearFocusedDestination,
    confirmVisit,
    toggleWishlist,
    setActivePage,
    openLogTripModal,
  } = useLarga();

  const [selectedId, setSelectedId] = useState<string>(
    focusedDestinationId || state.destinations[0]?.id || 'davao-city'
  );
  const [zoomPreset, setZoomPreset] = useState<MapZoomPreset>('national');
  const [geoLevel, setGeoLevel] = useState<'all' | GeoLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'visited' | 'unexplored' | 'wishlist'>('all');
  const [search, setSearch] = useState('');
  const [showRoutes, setShowRoutes] = useState(true);

  useEffect(() => {
    if (focusedDestinationId) {
      setSelectedId(focusedDestinationId);
      clearFocusedDestination();
    }
  }, [focusedDestinationId, clearFocusedDestination]);

  const filteredDestinations = useMemo(() => {
    return state.destinations.filter((d) => {
      if (geoLevel !== 'all' && d.level !== geoLevel) return false;
      if (statusFilter === 'visited' && !d.visited) return false;
      if (statusFilter === 'unexplored' && d.visited) return false;
      if (statusFilter === 'wishlist' && !d.wishlist) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${d.name} ${d.province} ${d.region} ${d.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.destinations, geoLevel, statusFilter, search]);

  const selectedDestination =
    state.destinations.find((d) => d.id === selectedId) || filteredDestinations[0] || null;

  const destinationJourneys = useMemo(() => {
    if (!selectedDestination) return [];
    return state.journeys.filter(
      (j) => j.destinationId === selectedDestination.id || j.originId === selectedDestination.id
    );
  }, [state.journeys, selectedDestination]);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Explore — Interactive Travel Map"
        subtitle="Visualize confirmed destinations, unexplored places, journey footprints, and your travel wishlist."
        action={
          <PillToggle
            size="sm"
            value={zoomPreset}
            onChange={setZoomPreset}
            options={[
              { value: 'local', label: 'Local' },
              { value: 'regional', label: 'Mindanao' },
              { value: 'national', label: 'Philippines' },
              { value: 'global', label: 'Global' },
            ]}
          />
        }
      />

      {/* Filter Toolbar */}
      <div className="larga-surface rounded-xl p-3.5 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city, municipality, province, region, or country..."
            className="larga-input w-full pl-9 pr-3 py-2 rounded-lg text-xs"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={geoLevel}
            onChange={(e) => setGeoLevel(e.target.value as 'all' | GeoLevel)}
            className="larga-input px-3 py-2 rounded-lg text-xs"
            aria-label="Filter by geographical level"
          >
            <option value="all">All Geo Levels</option>
            <option value="city">Cities</option>
            <option value="municipality">Municipalities</option>
            <option value="province">Provinces</option>
            <option value="region">Regions</option>
            <option value="country">Countries</option>
          </select>

          <PillToggle
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'visited', label: 'Visited' },
              { value: 'unexplored', label: 'Unexplored' },
              { value: 'wishlist', label: 'Wishlist' },
            ]}
          />

          <button
            type="button"
            onClick={() => setShowRoutes((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
              showRoutes
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--pill-active-bg)]'
                : 'border-[var(--border-strong)] text-[var(--text-secondary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Routes
          </button>
        </div>
      </div>

      {/* Main Map + Inspector Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-3">
          <TravelMap
            destinations={filteredDestinations}
            journeys={state.journeys}
            theme={state.settings.theme}
            selectedDestinationId={selectedDestination?.id ?? null}
            onSelectDestination={(d) => setSelectedId(d.id)}
            zoomPreset={zoomPreset}
            showRoutes={showRoutes}
            heightClass="h-[500px]"
          />

          {/* Map Legend + Progress Bar */}
          <div className="larga-surface rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4 flex-wrap text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Visited ({metrics.totalDestinationsVisited})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Wishlist (
                {state.destinations.filter((d) => d.wishlist).length})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--text-muted)]" /> Unexplored (
                {metrics.totalDestinationsCount - metrics.totalDestinationsVisited})
              </span>
            </div>
            <div className="font-mono-code text-[var(--text-primary)]">
              Overall Progress: {metrics.explorationPercent}%
            </div>
          </div>
        </div>

        {/* Destination Inspector */}
        <div className="larga-surface rounded-xl p-5 flex flex-col justify-between">
          {selectedDestination ? (
            <div className="space-y-4">
              <div className="pb-3 border-b border-[var(--border-hairline)]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono-code uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                      {selectedDestination.level} · {selectedDestination.islandGroup}
                    </span>
                    <h2 className="text-lg font-semibold text-[var(--text-primary)] mt-1.5">
                      {selectedDestination.name}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {selectedDestination.province}, {selectedDestination.region}, {selectedDestination.country}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                      selectedDestination.visited
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {selectedDestination.visited ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Visited
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5" /> Unexplored
                      </>
                    )}
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {selectedDestination.description}
              </p>

              {/* Accessibility & Est Budget */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="larga-elevated rounded-lg p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Est. Transit Budget</div>
                  <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)] mt-0.5">
                    {formatMoney(selectedDestination.estimatedBudgetPhp, state.settings.currency)}
                  </div>
                </div>
                <div className="larga-elevated rounded-lg p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Accessibility Score</div>
                  <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)] mt-0.5">
                    {selectedDestination.accessibilityScore}/100
                  </div>
                </div>
              </div>

              {/* Transport Modes */}
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                  Available Transportation
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDestination.transportModes.map((m) => (
                    <ModeBadge key={m} mode={m} />
                  ))}
                </div>
              </div>

              {/* Nearby Attractions */}
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  Highlights &amp; Landmarks
                </div>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {selectedDestination.nearbyAttractions.map((spot) => (
                    <li key={spot} className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[var(--text-muted)]" />
                      {spot}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Linked Journeys Count */}
              <div className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
                {selectedDestination.visited && selectedDestination.visitedConfirmedAt && (
                  <div className="mb-1">
                    Confirmed visited on{' '}
                    <span className="font-medium text-[var(--text-primary)]">
                      {formatShortDate(selectedDestination.visitedConfirmedAt)}
                    </span>
                  </div>
                )}
                <div>
                  Recorded journeys touching this location:{' '}
                  <span className="font-mono-code font-semibold text-[var(--text-primary)]">
                    {destinationJourneys.length}
                  </span>
                </div>
              </div>

              {/* Action Controls */}
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      confirmVisit(selectedDestination.id, !selectedDestination.visited)
                    }
                    className="larga-btn-primary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {selectedDestination.visited ? 'Unmark Visit' : 'Confirm Visit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(selectedDestination.id)}
                    className="larga-btn-secondary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {selectedDestination.wishlist ? 'Saved' : 'Wishlist'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={openLogTripModal}
                    className="larga-btn-secondary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Route className="w-3.5 h-3.5" />
                    Log Journey
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePage('tickets')}
                    className="larga-btn-secondary px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <TicketIcon className="w-3.5 h-3.5" />
                    Find Tickets
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-[var(--text-secondary)] py-12 text-center">
              Select a marker on the map to inspect destination details.
            </div>
          )}
        </div>
      </div>

      {/* Destination Directory Strip */}
      <div className="larga-surface rounded-xl p-4">
        <div className="text-xs font-semibold text-[var(--text-primary)] mb-3">
          Matching Destinations ({filteredDestinations.length})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto pr-1">
          {filteredDestinations.map((d) => {
            const active = d.id === selectedDestination?.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--text-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {d.name}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      d.visited
                        ? 'bg-emerald-500'
                        : d.wishlist
                        ? 'bg-amber-500'
                        : 'bg-[var(--text-muted)]'
                    }`}
                  />
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                  {d.province} · {d.country}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
