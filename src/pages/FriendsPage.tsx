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
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import { TravelMap, type MapZoomPreset } from '../components/map/TravelMap';
import {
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

  const [selectedFriendId, setSelectedFriendId] = useState<string>(activeFriends[0]?.id || '');
  const [mapZoom, setMapZoom] = useState<MapZoomPreset>('national');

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
  };

  const friendFirstName = selectedFriend ? selectedFriend.name.split(' ')[0] : '';

  return (
    <div className="space-y-6">
      {/* 1. Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-sketch text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            <span className="ink-highlight">Friends &amp; Social Travel</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Compare travel footprints, see where friends have been, and plan shared rides together.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setTripModalOpen(true)}
            className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Shared Trip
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

      {/* Privacy Notice if paused */}
      {!state.settings.privacy.shareMapWithFriends && (
        <div className="larga-elevated rounded-2xl px-4 py-3 text-xs flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Lock className="w-4 h-4 text-[var(--text-primary)]" />
            Your travel map sharing is currently paused in Privacy Settings.
          </span>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="underline font-bold text-[var(--text-primary)] cursor-pointer"
          >
            Adjust
          </button>
        </div>
      )}

      {/* Incoming Requests Strip */}
      {pendingRequests.length > 0 && (
        <div className="larga-surface rounded-3xl p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Incoming Friend Requests ({pendingRequests.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="larga-elevated rounded-2xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] flex items-center justify-center text-xs font-extrabold shrink-0">
                    {req.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {req.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {req.username} · {req.location}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptFriendRequest(req.id)}
                    className="larga-btn-primary px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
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
        </div>
      )}

      {/* 2. Horizontal Friend Avatar Selector Bar */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {activeFriends.map((f) => {
          const active = f.id === selectedFriend?.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFriendId(f.id)}
              className={`shrink-0 flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full border-[1.5px] transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-[var(--border-strong)] shadow-[2px_3px_0px_var(--border-hairline)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold border ${
                  active
                    ? 'bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] border-transparent'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)]'
                }`}
              >
                {f.avatarInitials}
              </span>
              <div className="text-left">
                <div className="text-xs font-bold leading-tight">{f.name}</div>
                <div className={`text-[10px] ${active ? 'opacity-75' : 'text-[var(--text-muted)]'}`}>
                  {f.visitedDestinationIds.length} places · {f.location}
                </div>
              </div>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-3 rounded-full border-[1.5px] border-dashed border-[var(--border-strong)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      {/* 3. Hero Comparison Pair: Inverted Travel Match Card (5 cols) + Shared Map (7 cols) */}
      {selectedFriend && comparison ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Inverted Black "Travel Match" Head-to-Head Card */}
            <div className="lg:col-span-5 rounded-3xl p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest opacity-75">
                    Travel Match
                  </span>
                  <div className="flex items-center -space-x-2">
                    <span className="w-8 h-8 rounded-full bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] text-xs font-extrabold flex items-center justify-center border-2 border-[var(--pill-active-bg)]">
                      {state.profile.avatarInitials}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] text-xs font-extrabold flex items-center justify-center border-2 border-[var(--pill-active-bg)]">
                      {selectedFriend.avatarInitials}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="font-mono-code text-5xl font-bold tracking-tight">
                    {comparison.matchPct}%
                  </span>
                  <span className="text-xs opacity-80">
                    overlap · {comparison.common.length} shared places
                  </span>
                </div>

                <div>
                  <h2 className="font-sketch text-3xl font-bold leading-tight">
                    You × {selectedFriend.name}
                  </h2>
                  <p className="text-xs opacity-80 mt-1 leading-relaxed">{selectedFriend.bio}</p>
                </div>

                {/* Head-to-Head Stats (Respecting Privacy) */}
                {selectedFriend.shareSettings.showStats ? (
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div className="rounded-2xl border border-current/20 p-3">
                      <div className="text-[10px] uppercase opacity-70">Trips</div>
                      <div className="font-mono-code font-bold text-sm mt-0.5">
                        {metrics.totalJourneys} / {selectedFriend.totalJourneys}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-current/20 p-3">
                      <div className="text-[10px] uppercase opacity-70">Distance</div>
                      <div className="font-mono-code font-bold text-sm mt-0.5 truncate">
                        {Math.round(selectedFriend.totalDistanceKm).toLocaleString()} km
                      </div>
                    </div>
                    <div className="rounded-2xl border border-current/20 p-3">
                      <div className="text-[10px] uppercase opacity-70">Top Mode</div>
                      <div className="font-bold text-sm mt-0.5 inline-flex items-center gap-1">
                        <ModeIcon mode={selectedFriend.favoriteMode} className="w-3.5 h-3.5" />
                        {TRANSPORT_MODE_META[selectedFriend.favoriteMode].shortLabel}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-current/25 p-3.5 text-xs flex items-center gap-2 opacity-85">
                    <Lock className="w-4 h-4 shrink-0" />
                    {selectedFriend.name} keeps detailed travel statistics private.
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-current/20 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTripModalOpen(true)}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Plan Trip Together
                </button>
                <button
                  type="button"
                  onClick={() => removeFriend(selectedFriend.id)}
                  className="px-3 py-2 rounded-full text-xs font-bold border border-current/30 hover:bg-current/10 inline-flex items-center gap-1 cursor-pointer opacity-80 hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>

            {/* Shared Exploration Map Card */}
            <div className="lg:col-span-7 larga-surface rounded-3xl p-5 flex flex-col justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
                    Shared Travel Map
                  </h2>
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)] mt-0.5 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Both (
                      {comparison.common.length})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Only You (
                      {comparison.onlyMe.length})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Only{' '}
                      {friendFirstName} ({comparison.onlyFriend.length})
                    </span>
                  </div>
                </div>
                <PillToggle
                  size="sm"
                  value={mapZoom}
                  onChange={setMapZoom}
                  options={[
                    { value: 'national', label: 'PH' },
                    { value: 'global', label: 'World' },
                  ]}
                />
              </div>

              {selectedFriend.shareSettings.showMap ? (
                <div className="flex-1 min-h-[300px]">
                  <TravelMap
                    destinations={state.destinations}
                    theme={state.settings.theme}
                    zoomPreset={mapZoom}
                    showRoutes={false}
                    heightClass="h-[310px]"
                    friendVisitedIds={selectedFriend.visitedDestinationIds}
                    friendName={friendFirstName}
                  />
                </div>
              ) : (
                <div className="larga-elevated rounded-2xl p-12 text-center text-xs text-[var(--text-secondary)]">
                  <Lock className="w-5 h-5 mx-auto mb-2 text-[var(--text-muted)]" />
                  {selectedFriend.name} has disabled shared map visibility.
                </div>
              )}
            </div>
          </div>

          {/* 4. 3-Column Destination Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="larga-surface rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)]">Both Visited</span>
                <span className="font-mono-code font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  {comparison.common.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {comparison.common.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => focusDestinationOnMap(d.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] font-semibold cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" /> {d.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="larga-surface rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)]">Only You</span>
                <span className="font-mono-code font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  {comparison.onlyMe.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {comparison.onlyMe.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => focusDestinationOnMap(d.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] font-semibold cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" /> {d.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="larga-surface rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)]">
                  Only {friendFirstName}
                </span>
                <span className="font-mono-code font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  {comparison.onlyFriend.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {comparison.onlyFriend.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => focusDestinationOnMap(d.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] font-semibold cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" /> {d.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="larga-surface rounded-3xl p-10 text-center text-xs text-[var(--text-secondary)]">
          Add a friend to compare your travel footprints and plan shared trips.
        </div>
      )}

      {/* 5. Bottom Row: Shared Trips (6 cols) + Friend Activity Timeline (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 larga-surface rounded-3xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
              <span className="ink-highlight">Shared Trips</span>
            </h2>
            <button
              type="button"
              onClick={() => setTripModalOpen(true)}
              className="text-xs font-bold underline cursor-pointer"
            >
              + Plan Trip
            </button>
          </div>
          <div className="space-y-2.5">
            {state.sharedTrips.map((st) => (
              <div key={st.id} className="larga-elevated rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--text-primary)]">{st.title}</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-bold text-[11px]">
                    <ModeIcon mode={st.mode} className="w-3 h-3" />
                    {TRANSPORT_MODE_META[st.mode].shortLabel}
                  </span>
                </div>
                <div className="text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatShortDate(st.date)}
                  </span>
                  <span>·</span>
                  <span>{st.destinationName}</span>
                  <span>·</span>
                  <span className="font-mono-code font-bold text-[var(--text-primary)]">
                    Est. {formatMoney(st.estimatedCostPhp, state.settings.currency)}
                  </span>
                </div>
                {st.notes && <p className="text-[11px] text-[var(--text-muted)]">{st.notes}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 larga-surface rounded-3xl p-5 space-y-3.5">
          <h2 className="font-sketch text-2xl font-bold text-[var(--text-primary)]">
            <span className="ink-highlight">Friend Activity</span>
          </h2>
          <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border-hairline)]">
            {activeFriends.flatMap((f) =>
              f.shareSettings.showRecentActivity
                ? f.recentActivity.map((act) => (
                    <div
                      key={act.id}
                      className="relative flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="absolute -left-5 top-1 w-3.5 h-3.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]" />
                      <div>
                        <span className="font-bold text-[var(--text-primary)]">{f.name}</span>{' '}
                        <span className="text-[var(--text-secondary)]">{act.text}</span>
                      </div>
                      <span className="text-[11px] font-mono-code text-[var(--text-muted)] shrink-0">
                        {formatShortDate(act.date)}
                      </span>
                    </div>
                  ))
                : []
            )}
          </div>
        </div>
      </div>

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

      {/* Create Shared Trip Modal (Branded LargaSelect dropdowns) */}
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
