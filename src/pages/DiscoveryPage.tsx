import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  MapPin,
  CalendarPlus,
  Trash2,
  Users,
  Sparkles,
  Compass,
  Calendar,
  X,
  CheckCircle2,
  Pencil,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { Destination, DestinationCategory, PlannedTrip, TransportMode } from '../types/larga';
import {
  ConfirmDialog,
  EmptyState,
  LargaSelect,
  Modal,
  ModeIcon,
} from '../components/ui/Primitives';
import { addDaysIso, formatMoney, formatShortDate, TRANSPORT_MODE_META } from '../utils/format';

type CollectionTab = 'unexplored' | 'saved' | 'wishlist' | 'budget' | 'friends' | 'all';

export const DiscoveryPage: React.FC<{
  embedded?: boolean;
  onPinOnMap?: () => void;
  onSelectOnMap?: (destinationId: string) => void;
  /** Incrementing signal from Explore to switch directly to Pinned/All and reset filters */
  focusPinnedSignal?: number;
}> = ({ embedded = false, onPinOnMap, onSelectOnMap, focusPinnedSignal = 0 }) => {
  const {
    state,
    toggleWishlist,
    focusDestinationOnMap,
    updateCustomDestination,
    removeCustomDestination,
    addPlannedTrip,
    updatePlannedTrip,
    removePlannedTrip,
    setActivePage,
  } = useLarga();

  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState<CollectionTab>('all');
  const [category, setCategory] = useState<'all' | DestinationCategory>('all');
  const [maxBudget, setMaxBudget] = useState<'all' | '1500' | '3500' | '10000'>('all');
  const [showPlannedDrawer, setShowPlannedDrawer] = useState(false);

  // When a user saves/pins a new spot from Explore, immediately reset filters and show Pinned from Map
  useEffect(() => {
    if (focusPinnedSignal > 0) {
      setSearch('');
      setCategory('all');
      setMaxBudget('all');
      setCollection('saved');
    }
  }, [focusPinnedSignal]);

  const [planDest, setPlanDest] = useState<Destination | null>(null);
  const [confirmRemovePlan, setConfirmRemovePlan] = useState<{ id: string; name: string } | null>(
    null
  );
  const [editingPlan, setEditingPlan] = useState<PlannedTrip | null>(null);
  const [editPlanDate, setEditPlanDate] = useState('');
  const [editPlanBudget, setEditPlanBudget] = useState('');
  const [editPlanNotes, setEditPlanNotes] = useState('');
  const [confirmEditPlanOpen, setConfirmEditPlanOpen] = useState(false);

  const [editingPinned, setEditingPinned] = useState<Destination | null>(null);
  const [editPinName, setEditPinName] = useState('');
  const [editPinCategory, setEditPinCategory] = useState<DestinationCategory>('urban');
  const [editPinBudget, setEditPinBudget] = useState('');
  const [editPinNotes, setEditPinNotes] = useState('');
  const [confirmEditPinnedOpen, setConfirmEditPinnedOpen] = useState(false);
  const [confirmRemovePinned, setConfirmRemovePinned] = useState<Destination | null>(null);

  const [planDate, setPlanDate] = useState(() => addDaysIso(14));
  const [planMode, setPlanMode] = useState<TransportMode>('bus');
  const [planNotes, setPlanNotes] = useState('');

  const openEditPinned = (dest: Destination) => {
    setEditingPinned(dest);
    setEditPinName(dest.name);
    setEditPinCategory(dest.category);
    setEditPinBudget(String(dest.estimatedBudgetPhp));
    setEditPinNotes(dest.description);
  };

  const openEditPlan = (pt: PlannedTrip) => {
    setEditingPlan(pt);
    setEditPlanDate(pt.targetDate);
    setEditPlanBudget(String(pt.estimatedCostPhp));
    setEditPlanNotes(pt.notes);
  };

  const currency = state.settings.currency;

  const savedFromMapCount = state.destinations.filter((d) => d.savedFromExplore).length;

  const filtered = useMemo(() => {
    return state.destinations.filter((d) => {
      if (collection === 'unexplored' && d.visited) return false;
      if (collection === 'saved' && !d.savedFromExplore) return false;
      if (collection === 'wishlist' && !d.wishlist) return false;
      if (collection === 'budget' && d.estimatedBudgetPhp > 2000) return false;
      if (collection === 'friends' && (!d.friendRecommendedBy || d.friendRecommendedBy.length === 0))
        return false;
      if (category !== 'all' && d.category !== category) return false;
      if (maxBudget !== 'all' && d.estimatedBudgetPhp > Number(maxBudget)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${d.name} ${d.province} ${d.region} ${d.country} ${d.description} ${d.nearbyAttractions.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.destinations, collection, category, maxBudget, search]);

  // Featured hero pick only on All / Unexplored tabs; on Pinned / Wishlist show every saved item directly in the grid
  const featured = useMemo(() => {
    if (collection === 'saved' || collection === 'wishlist') return null;
    return (
      filtered.find((d) => d.savedFromExplore) ||
      filtered.find((d) => !d.visited && d.wishlist) ||
      filtered[0] ||
      null
    );
  }, [filtered, collection]);

  const gridDestinations = useMemo(() => {
    if (!featured) return filtered;
    return filtered.filter((d) => d.id !== featured.id);
  }, [filtered, featured]);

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
    setShowPlannedDrawer(true);
  };

  const handleShowOnMap = (destinationId: string) => {
    if (onSelectOnMap) {
      onSelectOnMap(destinationId);
    } else {
      focusDestinationOnMap(destinationId);
    }
  };

  const totalPlannedPhp = state.plannedTrips.reduce((acc, p) => acc + p.estimatedCostPhp, 0);

  return (
    <div className="space-y-6">
      {/* Editorial Header (compact bar when embedded inside Explore) */}
      {!embedded ? (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              <span className="ink-highlight">Discover Places</span>
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Curated stops, places you pinned from Explore, and upcoming trip plans.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => (onPinOnMap ? onPinOnMap() : setActivePage('explore'))}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Pin Area on Map
            </button>
            <button
              type="button"
              onClick={() => setShowPlannedDrawer((v) => !v)}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              Planned Trips ({state.plannedTrips.length})
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-4 border-t-[1.5px] border-[var(--border-hairline)]">
          <div>
            <h2 className="font-sketch text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              <span className="ink-highlight">Discover Places</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Curated stops, places you pinned from the map above, and your planned trips.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => (onPinOnMap ? onPinOnMap() : setActivePage('explore'))}
              className="larga-btn-secondary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Pin Area on Map
            </button>
            <button
              type="button"
              onClick={() => setShowPlannedDrawer((v) => !v)}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              Planned Trips ({state.plannedTrips.length})
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Planned Trips Strip (Replaces bulky permanent right sidebar) */}
      {showPlannedDrawer && (
        <div className="larga-surface rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                Your Planned Trips
              </h2>
              <div className="text-xs text-[var(--text-secondary)]">
                Estimated total: <span className="font-mono-code font-bold text-[var(--text-primary)]">{formatMoney(totalPlannedPhp, currency)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPlannedDrawer(false)}
              className="p-1.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {state.plannedTrips.length === 0 ? (
            <div className="larga-elevated rounded-2xl p-5 text-center text-xs text-[var(--text-secondary)]">
              No planned trips yet. Click <strong>Plan</strong> on any destination below to add one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.plannedTrips.map((pt) => (
                <div key={pt.id} className="larga-elevated rounded-2xl p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-sm text-[var(--text-primary)]">
                      {pt.destinationName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPlan(pt)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Edit planned trip"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemovePlan({ id: pt.id, name: pt.destinationName })}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>
                      {formatShortDate(pt.targetDate)} · {TRANSPORT_MODE_META[pt.preferredMode].label}
                    </span>
                    <span className="font-mono-code font-bold text-[var(--text-primary)]">
                      {formatMoney(pt.estimatedCostPhp, currency)}
                    </span>
                  </div>
                  {pt.notes && <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">{pt.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clean Collection Tabs + Branded Search/Dropdown Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'all', label: 'All Places' },
              { id: 'unexplored', label: 'Unexplored' },
              { id: 'saved', label: `Pinned from Map${savedFromMapCount > 0 ? ` (${savedFromMapCount})` : ''}` },
              { id: 'wishlist', label: 'Wishlist' },
              { id: 'budget', label: 'Budget-Friendly' },
              { id: 'friends', label: 'Friend Picks' },
            ] as const
          ).map((tab) => {
            const active = collection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollection(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cities, pinned streets, attractions, or countries..."
              className="larga-input w-full pl-10 pr-3 py-2.5 rounded-xl text-xs font-semibold"
            />
          </div>
          <div className="md:col-span-3">
            <LargaSelect
              value={category}
              onChange={(v) => setCategory(v as 'all' | DestinationCategory)}
              options={[
                { value: 'all', label: 'All Categories' },
                { value: 'urban', label: 'Urban / City' },
                { value: 'coastal', label: 'Coastal' },
                { value: 'island', label: 'Island' },
                { value: 'mountain', label: 'Mountain' },
                { value: 'heritage', label: 'Heritage' },
                { value: 'international', label: 'International' },
              ]}
            />
          </div>
          <div className="md:col-span-3">
            <LargaSelect
              value={maxBudget}
              onChange={(v) => setMaxBudget(v as 'all' | '1500' | '3500' | '10000')}
              options={[
                { value: 'all', label: 'Any Transit Budget' },
                { value: '1500', label: 'Under ₱1,500' },
                { value: '3500', label: 'Under ₱3,500' },
                { value: '10000', label: 'Under ₱10,000' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title={
            collection === 'saved'
              ? 'No places pinned from Explore yet'
              : 'No destinations match these filters'
          }
          description={
            collection === 'saved'
              ? 'Open Explore, drop a pin anywhere in the world, and click "Save & Assign to Discover" to collect your favorite spots here.'
              : 'Try widening your budget or switching back to All Places.'
          }
          action={
            collection === 'saved' ? (
              <button
                type="button"
                onClick={() => setActivePage('explore')}
                className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Open Explore Map
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Featured Inverted Editorial Banner */}
          {featured && (
            <div className="rounded-3xl p-6 sm:p-7 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono-code font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border border-current/30">
                    {featured.savedFromExplore ? 'Pinned by You' : 'Featured Pick'}
                  </span>
                  <span className="text-[10px] font-mono-code uppercase opacity-75">
                    {featured.category} · {featured.country}
                  </span>
                </div>

                <div>
                  <h2 className="font-sketch text-4xl sm:text-5xl font-bold leading-tight">
                    {featured.name}
                  </h2>
                  <div className="text-xs opacity-75 mt-1">
                    {featured.province}, {featured.region}
                  </div>
                </div>

                <p className="text-xs sm:text-sm opacity-85 max-w-2xl leading-relaxed">
                  {featured.description}
                </p>

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {featured.transportModes.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-current/25"
                    >
                      <ModeIcon mode={m} className="w-3 h-3" />
                      {TRANSPORT_MODE_META[m].shortLabel}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between gap-4 lg:border-l lg:border-current/20 lg:pl-6">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider opacity-70">
                      Est. Transit Cost
                    </div>
                    <div className="font-mono-code text-3xl font-bold">
                      {formatMoney(featured.estimatedBudgetPhp, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(featured.id)}
                    className="p-2.5 rounded-full border border-current/30 hover:bg-current/10 cursor-pointer"
                    title="Toggle wishlist"
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={featured.wishlist ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleShowOnMap(featured.id)}
                    className="px-4 py-2.5 rounded-full text-xs font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] hover:opacity-90 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" /> View Map
                  </button>
                  <button
                    type="button"
                    onClick={() => openPlanModal(featured)}
                    className="px-4 py-2.5 rounded-full text-xs font-bold border border-current/35 hover:bg-current/10 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> Plan Trip
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Clean 3-Column Editorial Destination Grid */}
          {gridDestinations.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {gridDestinations.map((dest) => (
                <div
                  key={dest.id}
                  className="larga-surface rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Top Meta Bar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono-code font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                          {dest.category}
                        </span>
                        {dest.savedFromExplore && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]">
                            Pinned
                          </span>
                        )}
                        {dest.visited && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-secondary)]">
                            <CheckCircle2 className="w-3 h-3" /> Visited
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {dest.savedFromExplore && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditPinned(dest)}
                              className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                              title="Edit pinned place"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemovePinned(dest)}
                              className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                              title="Remove pinned place"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleWishlist(dest.id)}
                          className={`p-1.5 rounded-full border cursor-pointer transition-colors ${
                            dest.wishlist
                              ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                          }`}
                          title="Toggle wishlist"
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            fill={dest.wishlist ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Title & Subtitle */}
                    <div>
                      <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)] leading-tight">
                        {dest.name}
                      </h3>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {dest.province}, {dest.country}
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {dest.description}
                    </p>

                    {dest.friendRecommendedBy && dest.friendRecommendedBy.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                        <Users className="w-3 h-3 text-[var(--text-primary)]" />
                        Picked by {dest.friendRecommendedBy.join(', ')}
                      </div>
                    )}

                    {/* Monochrome Transport Icon Row */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {dest.transportModes.slice(0, 4).map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]"
                        >
                          <ModeIcon mode={m} className="w-3 h-3 text-[var(--text-primary)]" />
                          {TRANSPORT_MODE_META[m].shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Est. Fare
                      </div>
                      <div className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                        {formatMoney(dest.estimatedBudgetPhp, currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleShowOnMap(dest.id)}
                        className="larga-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MapPin className="w-3 h-3" /> Map
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlanModal(dest)}
                        className="larga-btn-primary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3" /> Plan
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Branded Plan Trip Modal */}
      <Modal
        open={Boolean(planDest)}
        onClose={() => setPlanDest(null)}
        title={planDest ? `Plan Trip · ${planDest.name}` : ''}
        subtitle="Add this stop to your planned itinerary and compare transit budgets."
      >
        {planDest && (
          <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Target Date
                </label>
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Preferred Transport
                </label>
                <LargaSelect
                  value={planMode}
                  onChange={(v) => setPlanMode(v as TransportMode)}
                  options={planDest.transportModes.map((m) => ({
                    value: m,
                    label: TRANSPORT_MODE_META[m].label,
                    icon: <ModeIcon mode={m} className="w-3.5 h-3.5" />,
                  }))}
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Notes
              </label>
              <textarea
                rows={2}
                value={planNotes}
                onChange={(e) => setPlanNotes(e.target.value)}
                placeholder="Stops, budget reminders, companions..."
                className="larga-input w-full px-3 py-2.5 rounded-xl text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanDest(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
              >
                Save Planned Trip
              </button>
            </div>
          </form>
        )}
      </Modal>
      {/* Edit Pinned Place Modal */}
      <Modal
        open={Boolean(editingPinned)}
        onClose={() => setEditingPinned(null)}
        title="Edit Pinned Place"
        subtitle={editingPinned ? `${editingPinned.province}, ${editingPinned.country}` : undefined}
        maxWidthClass="max-w-md"
      >
        {editingPinned && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmEditPinnedOpen(true);
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Place Name</label>
              <input
                type="text"
                required
                value={editPinName}
                onChange={(e) => setEditPinName(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Category</label>
                <LargaSelect
                  value={editPinCategory}
                  onChange={(v) => setEditPinCategory(v as DestinationCategory)}
                  options={[
                    { value: 'urban', label: 'Urban' },
                    { value: 'coastal', label: 'Coastal' },
                    { value: 'mountain', label: 'Mountain' },
                    { value: 'heritage', label: 'Heritage' },
                    { value: 'island', label: 'Island' },
                    { value: 'international', label: 'International' },
                  ]}
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Est. Budget (₱)</label>
                <input
                  type="number"
                  min={0}
                  value={editPinBudget}
                  onChange={(e) => setEditPinBudget(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Notes</label>
              <textarea
                rows={2}
                value={editPinNotes}
                onChange={(e) => setEditPinNotes(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPinned(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Planned Trip Modal */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title="Edit Planned Trip"
        subtitle={editingPlan?.destinationName}
        maxWidthClass="max-w-md"
      >
        {editingPlan && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmEditPlanOpen(true);
            }}
            className="space-y-4 text-xs"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Target Date</label>
                <input
                  type="date"
                  required
                  value={editPlanDate}
                  onChange={(e) => setEditPlanDate(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Est. Budget (₱)</label>
                <input
                  type="number"
                  min={0}
                  value={editPlanBudget}
                  onChange={(e) => setEditPlanBudget(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Notes</label>
              <textarea
                rows={2}
                value={editPlanNotes}
                onChange={(e) => setEditPlanNotes(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Confirm Remove Planned Trip Dialog */}
      <ConfirmDialog
        open={Boolean(confirmRemovePlan)}
        onClose={() => setConfirmRemovePlan(null)}
        onConfirm={() => {
          if (confirmRemovePlan) removePlannedTrip(confirmRemovePlan.id);
        }}
        actionType="delete"
        title="Remove Planned Trip?"
        description={
          confirmRemovePlan
            ? `Remove ${confirmRemovePlan.name} from your planned trips list?`
            : ''
        }
        confirmLabel="Yes, Remove"
      />

      {/* Confirm Edit Pinned Place Dialog */}
      <ConfirmDialog
        open={confirmEditPinnedOpen && Boolean(editingPinned)}
        onClose={() => setConfirmEditPinnedOpen(false)}
        onConfirm={() => {
          if (!editingPinned) return;
          updateCustomDestination(editingPinned.id, {
            name: editPinName.trim() || editingPinned.name,
            category: editPinCategory,
            estimatedBudgetPhp: Math.max(0, Number(editPinBudget) || 0),
            description: editPinNotes.trim(),
          });
          setEditingPinned(null);
        }}
        actionType="edit"
        title="Save Pinned Place Changes?"
        description="Update this pinned destination across Discover and your Explore map."
        confirmLabel="Yes, Save Changes"
        details={
          editingPinned
            ? [
                { label: 'Name', value: editPinName.trim() || editingPinned.name },
                { label: 'Category', value: editPinCategory },
              ]
            : undefined
        }
      />

      {/* Confirm Remove Pinned Place Dialog */}
      <ConfirmDialog
        open={Boolean(confirmRemovePinned)}
        onClose={() => setConfirmRemovePinned(null)}
        onConfirm={() => {
          if (confirmRemovePinned) removeCustomDestination(confirmRemovePinned.id);
        }}
        actionType="delete"
        badge="REMOVE PINNED PLACE"
        title="Delete Pinned Place?"
        description="This will permanently remove this pinned destination from Discover and your Explore map."
        confirmLabel="Yes, Delete Place"
        details={
          confirmRemovePinned
            ? [
                { label: 'Place', value: confirmRemovePinned.name },
                {
                  label: 'Location',
                  value: `${confirmRemovePinned.province}, ${confirmRemovePinned.country}`,
                },
              ]
            : undefined
        }
      />

      {/* Confirm Edit Planned Trip Dialog */}
      <ConfirmDialog
        open={confirmEditPlanOpen && Boolean(editingPlan)}
        onClose={() => setConfirmEditPlanOpen(false)}
        onConfirm={() => {
          if (!editingPlan) return;
          updatePlannedTrip(editingPlan.id, {
            targetDate: editPlanDate,
            estimatedCostPhp: Math.max(0, Number(editPlanBudget) || 0),
            notes: editPlanNotes.trim(),
          });
          setEditingPlan(null);
        }}
        actionType="edit"
        title="Update Planned Trip?"
        description="Save these updated schedule and budget details to your planned trip."
        confirmLabel="Yes, Save Changes"
        details={
          editingPlan
            ? [
                { label: 'Destination', value: editingPlan.destinationName },
                { label: 'Target Date', value: formatShortDate(editPlanDate) },
              ]
            : undefined
        }
      />
    </div>
  );
};
