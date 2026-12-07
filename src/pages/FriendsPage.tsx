import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Users,
  Lock,
  Check,
  X,
  Plus,
  Calendar,
  Shield,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { TransportMode } from '../types/larga';
import { TravelMap } from '../components/map/TravelMap';
import { Modal, ModeBadge, SectionHeader } from '../components/ui/Primitives';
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
    setActivePage,
  } = useLarga();

  const activeFriends = state.friends.filter((f) => f.status === 'friend');
  const pendingRequests = state.friends.filter((f) => f.status === 'pending_incoming');

  const [selectedFriendId, setSelectedFriendId] = useState<string>(
    activeFriends[0]?.id || ''
  );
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
    return { common, onlyMe, onlyFriend };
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

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Friends &amp; Social Travel"
        subtitle="Compare geographical exploration, discover places friends have visited, and plan shared journeys."
        action={
          <>
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              Privacy Controls
            </button>
            <button
              type="button"
              onClick={() => setTripModalOpen(true)}
              className="larga-btn-secondary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Shared Trip
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="larga-btn-primary px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Friend
            </button>
          </>
        }
      />

      {/* User Privacy Notice */}
      {!state.settings.privacy.shareMapWithFriends && (
        <div className="larga-elevated rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Lock className="w-4 h-4 text-amber-500" />
            Your travel map sharing is currently paused in Privacy Settings. Friends cannot see your map.
          </span>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="underline font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Adjust
          </button>
        </div>
      )}

      {/* Pending Friend Requests */}
      {pendingRequests.length > 0 && (
        <div className="larga-surface rounded-xl p-4 space-y-2.5">
          <div className="text-xs font-semibold text-[var(--text-primary)]">
            Incoming Friend Requests ({pendingRequests.length})
          </div>
          <div className="space-y-2">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="larga-elevated rounded-lg p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-semibold">
                    {req.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {req.name}{' '}
                      <span className="font-normal text-[var(--text-muted)]">{req.username}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {req.location} · {req.bio}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptFriendRequest(req.id)}
                    className="larga-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFriend(req.id)}
                    className="larga-btn-secondary p-1.5 rounded-lg cursor-pointer"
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

      {/* Friends Directory + Comparison Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Friends List */}
        <div className="larga-surface rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Friends ({activeFriends.length})
            </h2>
            <Users className="w-4 h-4 text-[var(--text-muted)]" />
          </div>

          <div className="space-y-2">
            {activeFriends.map((f) => {
              const active = f.id === selectedFriend?.id;
              return (
                <div
                  key={f.id}
                  onClick={() => setSelectedFriendId(f.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-semibold shrink-0">
                        {f.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {f.name}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {f.username} · {f.location}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFriend(f.id);
                      }}
                      className="text-[11px] text-[var(--text-muted)] hover:text-rose-500 px-1.5 py-0.5 cursor-pointer"
                      title="Remove friend"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-2 line-clamp-2">
                    {f.bio}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Comparison Map & Breakdown */}
        <div className="xl:col-span-2 space-y-4">
          {selectedFriend && comparison ? (
            <>
              <div className="larga-surface rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      Shared Travel Map: You vs. {selectedFriend.name}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Only destinations explicitly shared by each user are shown.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Both ({comparison.common.length})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Only You ({comparison.onlyMe.length})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Only {selectedFriend.name.split(' ')[0]} ({comparison.onlyFriend.length})
                    </span>
                  </div>
                </div>

                {selectedFriend.shareSettings.showMap ? (
                  <TravelMap
                    destinations={state.destinations}
                    theme={state.settings.theme}
                    zoomPreset="national"
                    showRoutes={false}
                    heightClass="h-[340px]"
                    friendVisitedIds={selectedFriend.visitedDestinationIds}
                    friendName={selectedFriend.name.split(' ')[0]}
                  />
                ) : (
                  <div className="larga-elevated rounded-xl p-8 text-center text-xs text-[var(--text-secondary)]">
                    <Lock className="w-5 h-5 mx-auto mb-2 text-[var(--text-muted)]" />
                    {selectedFriend.name} has disabled shared map visibility.
                  </div>
                )}

                {/* Destination Lists Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="larga-elevated rounded-lg p-3">
                    <div className="font-semibold text-emerald-500 mb-1.5">
                      Commonly Visited ({comparison.common.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {comparison.common.map((d) => (
                        <span
                          key={d.id}
                          className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px]"
                        >
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="larga-elevated rounded-lg p-3">
                    <div className="font-semibold text-sky-500 mb-1.5">
                      Unique to You ({comparison.onlyMe.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {comparison.onlyMe.map((d) => (
                        <span
                          key={d.id}
                          className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px]"
                        >
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="larga-elevated rounded-lg p-3">
                    <div className="font-semibold text-violet-400 mb-1.5">
                      Unique to {selectedFriend.name.split(' ')[0]} ({comparison.onlyFriend.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {comparison.onlyFriend.map((d) => (
                        <span
                          key={d.id}
                          className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px]"
                        >
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats Comparison (Respecting Privacy) */}
              <div className="larga-surface rounded-xl p-5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                  Statistics Comparison
                </h3>
                {selectedFriend.shareSettings.showStats ? (
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="larga-elevated rounded-lg p-3">
                      <div className="text-[var(--text-muted)]">Total Journeys</div>
                      <div className="mt-1 font-mono-code font-semibold text-sm">
                        You: {metrics.totalJourneys} · {selectedFriend.name.split(' ')[0]}: {selectedFriend.totalJourneys}
                      </div>
                    </div>
                    <div className="larga-elevated rounded-lg p-3">
                      <div className="text-[var(--text-muted)]">Distance Traveled</div>
                      <div className="mt-1 font-mono-code font-semibold text-sm">
                        You: {formatDistance(metrics.totalDistanceKm)} ·{' '}
                        {formatDistance(selectedFriend.totalDistanceKm)}
                      </div>
                    </div>
                    <div className="larga-elevated rounded-lg p-3">
                      <div className="text-[var(--text-muted)]">Favorite Mode</div>
                      <div className="mt-1 font-semibold text-sm">
                        {TRANSPORT_MODE_META[metrics.mostUsedMode].label} vs{' '}
                        {TRANSPORT_MODE_META[selectedFriend.favoriteMode].label}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="larga-elevated rounded-lg p-4 text-xs text-[var(--text-secondary)] flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    {selectedFriend.name} keeps detailed travel statistics private.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="larga-surface rounded-xl p-10 text-center text-xs text-[var(--text-secondary)]">
              Add or select a friend to compare your travel history and shared map.
            </div>
          )}
        </div>
      </div>

      {/* Friend Activity Feed & Shared Trips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="larga-surface rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Friend Activity Feed
          </h2>
          <div className="divide-y divide-[var(--border-hairline)]">
            {activeFriends.flatMap((f) =>
              f.shareSettings.showRecentActivity
                ? f.recentActivity.map((act) => (
                    <div key={act.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">{f.name}</span>{' '}
                        <span className="text-[var(--text-secondary)]">{act.text}</span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                        {formatShortDate(act.date)}
                      </span>
                    </div>
                  ))
                : []
            )}
          </div>
        </div>

        <div className="larga-surface rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Shared Transportation Trips
            </h2>
            <button
              type="button"
              onClick={() => setTripModalOpen(true)}
              className="text-xs font-medium underline cursor-pointer"
            >
              + Plan Trip
            </button>
          </div>
          <div className="space-y-2.5">
            {state.sharedTrips.map((st) => (
              <div key={st.id} className="larga-elevated rounded-lg p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{st.title}</span>
                  <ModeBadge mode={st.mode} />
                </div>
                <div className="text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatShortDate(st.date)}
                  </span>
                  <span>·</span>
                  <span>{st.destinationName}</span>
                  <span>·</span>
                  <span className="font-mono-code">
                    Est. {formatMoney(st.estimatedCostPhp, state.settings.currency)}
                  </span>
                </div>
                {st.notes && <p className="text-[11px] text-[var(--text-muted)]">{st.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Friend Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add a Friend on Larga"
        subtitle="Connect with fellow travelers to compare maps and plan shared rides."
      >
        <form onSubmit={handleAddFriend} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Full Name</label>
            <input
              type="text"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="e.g. Bianca Cruz"
              className="larga-input w-full px-3 py-2 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Username</label>
            <input
              type="text"
              value={newFriendHandle}
              onChange={(e) => setNewFriendHandle(e.target.value)}
              placeholder="e.g. @biancacruz"
              className="larga-input w-full px-3 py-2 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Home City</label>
            <input
              type="text"
              value={newFriendLoc}
              onChange={(e) => setNewFriendLoc(e.target.value)}
              className="larga-input w-full px-3 py-2 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Connect Friend
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Shared Trip Modal */}
      <Modal
        open={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
        title="Create Shared Travel Activity"
        subtitle="Coordinate a multi-passenger journey with your friends."
      >
        <form onSubmit={handleCreateSharedTrip} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Trip Title</label>
            <input
              type="text"
              value={tripTitle}
              onChange={(e) => setTripTitle(e.target.value)}
              placeholder="e.g. Weekend Ferry to Iloilo"
              className="larga-input w-full px-3 py-2 rounded-lg"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">
                Destination
              </label>
              <select
                value={tripDestId}
                onChange={(e) => setTripDestId(e.target.value)}
                className="larga-input w-full px-3 py-2 rounded-lg"
              >
                {state.destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">Date</label>
              <input
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
                className="larga-input w-full px-3 py-2 rounded-lg"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">Mode</label>
              <select
                value={tripMode}
                onChange={(e) => setTripMode(e.target.value as TransportMode)}
                className="larga-input w-full px-3 py-2 rounded-lg"
              >
                {ALL_TRANSPORT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {TRANSPORT_MODE_META[m].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">
                Est. Cost (PHP ₱)
              </label>
              <input
                type="number"
                value={tripCost}
                onChange={(e) => setTripCost(e.target.value)}
                className="larga-input w-full px-3 py-2 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={tripNotes}
              onChange={(e) => setTripNotes(e.target.value)}
              className="larga-input w-full px-3 py-2 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTripModalOpen(false)}
              className="larga-btn-secondary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="larga-btn-primary px-4 py-2 rounded-lg font-medium cursor-pointer"
            >
              Create Shared Trip
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
