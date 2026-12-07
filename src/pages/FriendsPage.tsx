import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Lock,
  Check,
  X,
  Plus,
  Calendar,
  Shield,
  MapPin,
  Trash2,
  ArrowUpRight,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import { TravelMap } from '../components/map/TravelMap';
import {
  EmptyState,
  LargaSelect,
  Modal,
  ModeIcon,
  PillToggle,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';

export const FriendsPage: React.FC = () => {
  const {
    state,
    metrics,
    addFriendByHandle,
    acceptFriendRequest,
    removeFriend,
    createSharedTrip,
    focusDestinationOnMap,
    setActivePage,
  } = useLarga();

  const activeFriends = state.friends.filter((f) => f.status === 'friend');
  const pendingRequests = state.friends.filter((f) => f.status === 'pending_incoming');

  const [mainTab, setMainTab] = useState<'compare' | 'trips' | 'feed'>('compare');
  const [selectedFriendId, setSelectedFriendId] = useState<string>(activeFriends[0]?.id || '');
  const [diffView, setDiffView] = useState<'common' | 'onlyMe' | 'onlyFriend' | 'map'>('common');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendHandle, setNewFriendHandle] = useState('');
  const [newFriendLoc, setNewFriendLoc] = useState('Davao City');

  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [tripTitle, setTripTitle] = useState('');
  const [tripDestId, setTripDestId] = useState('iloilo-city');
  const [tripDate, setTripDate] = useState('2027-01-10');
  const [tripMode, setTripMode] = useState<TransportMode>('ferry');
  const [tripCost, setTripCost] = useState('2500');
  const [tripNotes, setTripNotes] = useState('');

  const selectedFriend =
    activeFriends.find((f) => f.id === selectedFriendId) || activeFriends[0] || null;

  const comparison = useMemo(() => {
    if (!selectedFriend) return null;
    const myVisited = new Set(state.destinations.filter((d) => d.visited).map((d) => d.id));
    const friendVisited = new Set(selectedFriend.visitedDestinationIds);

    const common = state.destinations.filter((d) => myVisited.has(d.id) && friendVisited.has(d.id));
    const onlyMe = state.destinations.filter((d) => myVisited.has(d.id) && !friendVisited.has(d.id));
    const onlyFriend = state.destinations.filter(
      (d) => !myVisited.has(d.id) && friendVisited.has(d.id)
    );
    const unionCount = common.length + onlyMe.length + onlyFriend.length;
    const matchPct = unionCount > 0 ? Math.round((common.length / unionCount) * 100) : 0;

    return { common, onlyMe, onlyFriend, matchPct };
  }, [selectedFriend, state.destinations]);

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim() || !newFriendHandle.trim()) return;
    addFriendByHandle(newFriendName.trim(), newFriendHandle.trim(), newFriendLoc.trim());
    setNewFriendName('');
    setNewFriendHandle('');
    setAddModalOpen(false);
  };

  const handleCreateSharedTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const dest = state.destinations.find((d) => d.id === tripDestId);
    if (!dest || !tripTitle.trim()) return;
    createSharedTrip({
      title: tripTitle.trim(),
      destinationId: dest.id,
      destinationName: dest.name,
      date: tripDate,
      mode: tripMode,
      estimatedCostPhp: Number(tripCost) || 0,
      participantIds: selectedFriend ? [selectedFriend.id] : [],
      notes: tripNotes.trim(),
    });
    setTripTitle('');
    setTripNotes('');
    setTripModalOpen(false);
    setMainTab('trips');
  };

  const friendFirstName = selectedFriend ? selectedFriend.name.split(' ')[0] : '';

  const activeDiffList =
    comparison && diffView !== 'map'
      ? diffView === 'common'
        ? comparison.common
        : diffView === 'onlyMe'
        ? comparison.onlyMe
        : comparison.onlyFriend
      : [];

  return (
    <div className="space-y-6">
      {/* 1. Clean Single-Row Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">Friends</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Compare places, plan shared rides, and follow friends&apos; travel updates.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PillToggle
            size="sm"
            value={mainTab}
            onChange={setMainTab}
            options={[
              { value: 'compare', label: 'Compare' },
              { value: 'trips', label: `Shared Trips (${state.sharedTrips.length})` },
              { value: 'feed', label: 'Activity' },
            ]}
          />
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="larga-btn-secondary p-2 rounded-full cursor-pointer"
            title="Privacy settings"
            aria-label="Privacy settings"
          >
            <Shield className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Friend
          </button>
        </div>
      </div>

      {/* Pending Friend Requests (compact inline strip when present) */}
      {pendingRequests.length > 0 && (
        <div className="larga-surface rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {pendingRequests.map((req) => (
            <div key={req.id} className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border-[1.5px] border-[var(--border-strong)] flex items-center justify-center text-xs font-extrabold shrink-0">
                  {req.avatarInitials}
                </span>
                <div className="text-xs truncate">
                  <strong className="text-[var(--text-primary)]">{req.name}</strong>{' '}
                  <span className="text-[var(--text-secondary)]">wants to connect on Larga</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => acceptFriendRequest(req.id)}
                  className="larga-btn-primary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" /> Accept
                </button>
                <button
                  type="button"
                  onClick={() => removeFriend(req.id)}
                  className="larga-btn-secondary p-1.5 rounded-full cursor-pointer"
                  title="Decline"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 1: FOCUSED COMPARE STUDIO */}
      {mainTab === 'compare' && (
        <div className="space-y-5">
          {/* Compact Friend Picker Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {activeFriends.map((f) => {
              const active = f.id === selectedFriend?.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFriendId(f.id)}
                  className={`shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border-[1.5px] transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)] shadow-[1.5px_2px_0px_var(--border-hairline)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                      active
                        ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    }`}
                  >
                    {f.avatarInitials}
                  </span>
                  <span className="text-xs font-bold">{f.name}</span>
                </button>
              );
            })}
          </div>

          {selectedFriend && comparison ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* LEFT (5 cols): Inverted Black Match Card */}
              <div className="lg:col-span-5 rounded-3xl p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-widest opacity-75">
                      Travel Match
                    </span>
                    <span className="text-xs font-mono-code opacity-75">
                      {selectedFriend.username}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-code text-5xl font-bold">
                      {comparison.matchPct}%
                    </span>
                    <span className="text-xs opacity-80">
                      {comparison.common.length} shared stops
                    </span>
                  </div>

                  <div>
                    <h2 className="font-sketch text-3xl font-bold leading-tight">
                      You × {selectedFriend.name}
                    </h2>
                    <p className="text-xs opacity-80 mt-1 leading-relaxed">{selectedFriend.bio}</p>
                  </div>

                  {selectedFriend.shareSettings.showStats ? (
                    <div className="space-y-2.5 pt-2 text-xs">
                      <div className="flex items-center justify-between py-2 border-b border-current/20">
                        <span className="opacity-75">Trips Logged</span>
                        <span className="font-mono-code font-bold">
                          You {metrics.totalJourneys} · {friendFirstName} {selectedFriend.totalJourneys}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-current/20">
                        <span className="opacity-75">Total Distance</span>
                        <span className="font-mono-code font-bold">
                          {formatDistance(selectedFriend.totalDistanceKm)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="opacity-75">Favorite Ride</span>
                        <span className="font-bold inline-flex items-center gap-1.5">
                          <ModeIcon mode={selectedFriend.favoriteMode} className="w-3.5 h-3.5" />
                          {TRANSPORT_MODE_META[selectedFriend.favoriteMode].label}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-current/25 p-3.5 text-xs flex items-center gap-2 opacity-85">
                      <Lock className="w-4 h-4 shrink-0" />
                      {selectedFriend.name} keeps trip stats private.
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-current/20 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setTripModalOpen(true)}
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Plan Together
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFriend(selectedFriend.id)}
                    className="p-2 rounded-full border border-current/30 hover:bg-current/10 cursor-pointer opacity-75 hover:opacity-100"
                    title="Remove friend"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* RIGHT (7 cols): Tabbed Places Diff + Optional Map View */}
              <div className="lg:col-span-7 larga-surface rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        { id: 'common', label: `Both (${comparison.common.length})` },
                        { id: 'onlyMe', label: `Only You (${comparison.onlyMe.length})` },
                        {
                          id: 'onlyFriend',
                          label: `Only ${friendFirstName} (${comparison.onlyFriend.length})`,
                        },
                        { id: 'map', label: 'Map View' },
                      ] as const
                    ).map((t) => {
                      const active = diffView === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDiffView(t.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {diffView === 'map' ? (
                  selectedFriend.shareSettings.showMap ? (
                    <TravelMap
                      destinations={state.destinations}
                      theme={state.settings.theme}
                      zoomPreset="national"
                      showRoutes={false}
                      heightClass="h-[340px]"
                      friendVisitedIds={selectedFriend.visitedDestinationIds}
                      friendName={friendFirstName}
                    />
                  ) : (
                    <div className="larga-elevated rounded-2xl p-12 text-center text-xs text-[var(--text-secondary)]">
                      <Lock className="w-5 h-5 mx-auto mb-2 text-[var(--text-muted)]" />
                      {selectedFriend.name} has disabled shared map visibility.
                    </div>
                  )
                ) : activeDiffList.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No places in this category yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 content-start">
                    {activeDiffList.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => focusDestinationOnMap(d.id)}
                        className="larga-elevated rounded-2xl p-3.5 text-left hover:border-[var(--border-strong)] transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                            <MapPin className="w-3.5 h-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {d.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate">
                              {d.province}, {d.country}
                            </div>
                          </div>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<UserPlus className="w-5 h-5" />}
              title="No friends connected yet"
              description="Add a friend to compare your travel footprints and plan shared trips."
              action={
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold cursor-pointer"
                >
                  Add Friend
                </button>
              }
            />
          )}
        </div>
      )}

      {/* TAB 2: SHARED TRIPS */}
      {mainTab === 'trips' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTripModalOpen(true)}
              className="larga-btn-primary px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Plan Shared Trip
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.sharedTrips.map((st) => (
              <div
                key={st.id}
                className="larga-surface rounded-3xl p-5 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                      {st.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-bold text-[11px] shrink-0">
                      <ModeIcon mode={st.mode} className="w-3 h-3" />
                      {TRANSPORT_MODE_META[st.mode].shortLabel}
                    </span>
                  </div>
                  <div className="text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatShortDate(st.date)}
                    </span>
                    <span>·</span>
                    <span>{st.destinationName}</span>
                  </div>
                  {st.notes && <p className="text-[var(--text-muted)]">{st.notes}</p>}
                </div>
                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Created by {st.createdBy}</span>
                  <span className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                    Est. {formatMoney(st.estimatedCostPhp, state.settings.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FRIEND ACTIVITY FEED */}
      {mainTab === 'feed' && (
        <div className="larga-surface rounded-3xl p-6">
          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[8px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border-hairline)]">
            {activeFriends.flatMap((f) =>
              f.shareSettings.showRecentActivity
                ? f.recentActivity.map((act) => (
                    <div
                      key={act.id}
                      className="relative flex items-center justify-between gap-4 text-xs"
                    >
                      <span className="absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]" />
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[11px] font-extrabold shrink-0">
                          {f.avatarInitials}
                        </span>
                        <div className="min-w-0">
                          <span className="font-bold text-[var(--text-primary)]">{f.name}</span>{' '}
                          <span className="text-[var(--text-secondary)]">{act.text}</span>
                        </div>
                      </div>
                      <span className="font-mono-code text-[11px] text-[var(--text-muted)] shrink-0">
                        {formatShortDate(act.date)}
                      </span>
                    </div>
                  ))
                : []
            )}
          </div>
        </div>
      )}

      {/* Add Friend Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add a Friend"
        subtitle="Connect with fellow travelers to compare maps and plan shared rides."
      >
        <form onSubmit={handleAddFriend} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Full Name</label>
            <input
              type="text"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="e.g. Bianca Cruz"
              className="larga-input w-full px-3 py-2.5 rounded-xl font-semibold"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Username</label>
              <input
                type="text"
                value={newFriendHandle}
                onChange={(e) => setNewFriendHandle(e.target.value)}
                placeholder="e.g. @biancacruz"
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Home City</label>
              <input
                type="text"
                value={newFriendLoc}
                onChange={(e) => setNewFriendLoc(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
            >
              Connect Friend
            </button>
          </div>
        </form>
      </Modal>

      {/* Plan Shared Trip Modal */}
      <Modal
        open={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
        title="Plan a Shared Trip"
        subtitle="Coordinate a multi-passenger journey with your friends."
      >
        <form onSubmit={handleCreateSharedTrip} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Trip Title</label>
            <input
              type="text"
              value={tripTitle}
              onChange={(e) => setTripTitle(e.target.value)}
              placeholder="e.g. Weekend Ferry to Iloilo"
              className="larga-input w-full px-3 py-2.5 rounded-xl font-semibold"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Destination
              </label>
              <LargaSelect
                searchable
                value={tripDestId}
                onChange={setTripDestId}
                options={state.destinations.map((d) => ({
                  value: d.id,
                  label: d.name,
                  sublabel: `${d.province}, ${d.country}`,
                  icon: <MapPin className="w-3.5 h-3.5" />,
                }))}
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Date</label>
              <input
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Mode</label>
              <LargaSelect
                value={tripMode}
                onChange={(v) => setTripMode(v as TransportMode)}
                options={ALL_TRANSPORT_MODES.map((m) => ({
                  value: m,
                  label: TRANSPORT_MODE_META[m].label,
                  icon: <ModeIcon mode={m} className="w-3.5 h-3.5" />,
                }))}
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Est. Cost (₱)
              </label>
              <input
                type="number"
                value={tripCost}
                onChange={(e) => setTripCost(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code font-bold"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={tripNotes}
              onChange={(e) => setTripNotes(e.target.value)}
              className="larga-input w-full px-3 py-2.5 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTripModalOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
            >
              Create Shared Trip
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
