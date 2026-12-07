import React, { useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  MapPin,
  CalendarPlus,
  Trash2,
  Users,
  Sparkles,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { Destination, DestinationCategory, TransportMode } from '../types/larga';
import {
  EmptyState,
  Modal,
  ModeBadge,
  PillToggle,
  SectionHeader,
} from '../components/ui/Primitives';
import { formatMoney, formatShortDate, TRANSPORT_MODE_META } from '../utils/format';

export const DiscoveryPage: React.FC = () => {
  const {
    state,
    toggleWishlist,
    focusDestinationOnMap,
    addPlannedTrip,
    removePlannedTrip,
  } = useLarga();

  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<'unexplored' | 'budget' | 'friends' | 'wishlist' | 'all'>(
    'unexplored'
  );
  const [category, setCategory] = useState<'all' | DestinationCategory>('all');
  const [maxBudget, setMaxBudget] = useState<'all' | '1500' | '3500' | '10000'>('all');

  const [planDest, setPlanDest] = useState<Destination | null>(null);
  const [planDate, setPlanDate] = useState('2027-01-20');
  const [planMode, setPlanMode] = useState<TransportMode>('bus');
  const [planNotes, setPlanNotes] = useState('');

  const currency = state.settings.currency;

  const filtered = useMemo(() => {
    return state.destinations.filter((d) => {
      if (preset === 'unexplored' && d.visited) return false;
      if (preset === 'budget' && d.estimatedBudgetPhp > 2000) return false;
      if (preset === 'friends' && (!d.friendRecommendedBy || d.friendRecommendedBy.length === 0))
        return false;
      if (preset === 'wishlist' && !d.wishlist) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (maxBudget !== 'all' && d.estimatedBudgetPhp > Number(maxBudget)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${d.name} ${d.province} ${d.region} ${d.country} ${d.description} ${d.nearbyAttractions.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.destinations, preset, category, maxBudget, search]);

  const openPlanModal = (dest: Destination) => {
    setPlanDest(dest);
    setPlanMode(dest.transportModes[0] || 'bus');
    setPlanNotes('');
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planDest) return;
    addPlannedTrip({
      destinationId: planDest.id,
      destinationName: planDest.name,
      targetDate: planDate,
      preferredMode: planMode,
      estimatedCostPhp: planDest.estimatedBudgetPhp,
      notes: planNotes.trim() || `Planned visit to ${planDest.name}`,
    });
    setPlanDest(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Destination Discovery &amp; Recommendations"
        subtitle="Discover unexplored cities, budget-friendly escapes, friend recommendations, and plan upcoming trips."
        action={
          <PillToggle
            size="sm"
            value={preset}
            onChange={setPreset}
            options={[
              { value: 'unexplored', label: 'Unexplored' },
              { value: 'budget', label: 'Budget' },
              { value: 'friends', label: 'By Friends' },
              { value: 'wishlist', label: 'Wishlist' },
              { value: 'all', label: 'All' },
            ]}
          />
        }
      />

      {/* Search & Filters */}
      <div className="larga-surface rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cities, provinces, attractions, or countries..."
            className="larga-input w-full pl-9 pr-3 py-2 rounded-lg text-xs"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | DestinationCategory)}
          className="larga-input px-3 py-2 rounded-lg text-xs"
        >
          <option value="all">All Categories</option>
          <option value="urban">Urban</option>
          <option value="coastal">Coastal</option>
          <option value="island">Island</option>
          <option value="mountain">Mountain</option>
          <option value="heritage">Heritage</option>
          <option value="international">International</option>
        </select>
        <select
          value={maxBudget}
          onChange={(e) => setMaxBudget(e.target.value as 'all' | '1500' | '3500' | '10000')}
          className="larga-input px-3 py-2 rounded-lg text-xs"
        >
          <option value="all">Any Transit Budget</option>
          <option value="1500">Under ₱1,500</option>
          <option value="3500">Under ₱3,500</option>
          <option value="10000">Under ₱10,000</option>
        </select>
      </div>

      {/* Main Content + Planned Trips Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-5 h-5" />}
              title="No destinations match these filters"
              description="Try widening your budget or switching to All destinations."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((dest) => (
                <div
                  key={dest.id}
                  className="larga-surface rounded-xl p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                            {dest.category}
                          </span>
                          {dest.visited && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                              Visited
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)] mt-1.5">
                          {dest.name}
                        </h3>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {dest.province}, {dest.region} · {dest.country}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(dest.id)}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          dest.wishlist
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
                            : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Toggle wishlist"
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {dest.description}
                    </p>

                    {dest.friendRecommendedBy && dest.friendRecommendedBy.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                        <Users className="w-3 h-3 text-emerald-500" />
                        Recommended by {dest.friendRecommendedBy.join(', ')}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {dest.transportModes.slice(0, 4).map((m) => (
                        <ModeBadge key={m} mode={m} />
                      ))}
                    </div>

                    <div className="text-[11px] text-[var(--text-muted)]">
                      Attractions: {dest.nearbyAttractions.join(' · ')}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase text-[var(--text-muted)]">
                        Est. Transit Cost
                      </div>
                      <div className="text-sm font-semibold font-mono-code text-[var(--text-primary)]">
                        {formatMoney(dest.estimatedBudgetPhp, currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => focusDestinationOnMap(dest.id)}
                        className="larga-btn-secondary px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Map
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlanModal(dest)}
                        className="larga-btn-primary px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" /> Plan
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Planned Trips Sidebar */}
        <div className="larga-surface rounded-xl p-5 h-fit space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Planned Trips ({state.plannedTrips.length})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Compare estimated transit costs for upcoming destinations.
            </p>
          </div>

          {state.plannedTrips.length === 0 ? (
            <div className="larga-elevated rounded-lg p-6 text-center text-xs text-[var(--text-secondary)]">
              Click <strong>Plan</strong> on any destination to build your itinerary.
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.plannedTrips.map((pt) => (
                <div key={pt.id} className="larga-elevated rounded-lg p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {pt.destinationName}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePlannedTrip(pt.id)}
                      className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                      title="Remove planned trip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>
                      {formatShortDate(pt.targetDate)} · {TRANSPORT_MODE_META[pt.preferredMode].label}
                    </span>
                    <span className="font-mono-code font-semibold text-[var(--text-primary)]">
                      {formatMoney(pt.estimatedCostPhp, currency)}
                    </span>
                  </div>
                  {pt.notes && <p className="text-[11px] text-[var(--text-muted)]">{pt.notes}</p>}
                </div>
              ))}
              <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between text-xs font-semibold">
                <span>Total Planned Est.</span>
                <span className="font-mono-code">
                  {formatMoney(
                    state.plannedTrips.reduce((acc, p) => acc + p.estimatedCostPhp, 0),
                    currency
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Plan Trip Modal */}
      <Modal
        open={Boolean(planDest)}
        onClose={() => setPlanDest(null)}
        title={planDest ? `Plan Trip to ${planDest.name}` : ''}
        subtitle="Add this destination to your personal upcoming travel plan."
      >
        {planDest && (
          <form onSubmit={handleSavePlan} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Target Date
                </label>
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  className="larga-input w-full px-3 py-2 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-[var(--text-secondary)] mb-1">
                  Preferred Mode
                </label>
                <select
                  value={planMode}
                  onChange={(e) => setPlanMode(e.target.value as TransportMode)}
                  className="larga-input w-full px-3 py-2 rounded-lg"
                >
                  {planDest.transportModes.map((m) => (
                    <option key={m} value={m}>
                      {TRANSPORT_MODE_META[m].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">Notes</label>
              <textarea
                rows={2}
                value={planNotes}
                onChange={(e) => setPlanNotes(e.target.value)}
                placeholder="Stops, budget reminders, companions..."
                className="larga-input w-full px-3 py-2 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanDest(null)}
                className="larga-btn-secondary px-4 py-2 rounded-lg font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-4 py-2 rounded-lg font-medium cursor-pointer"
              >
                Save Planned Trip
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
