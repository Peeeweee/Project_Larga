import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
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
  Pencil,
  Search,
  Copy,
  Loader2,
  Cloud,
  QrCode,
} from 'lucide-react';
import { useLarga } from '../context/LargaContext';
import type { SharedTrip, TransportMode } from '../types/larga';
import { getTranslations } from '../i18n/translations';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  searchCloudTravelers,
  sendCloudFriendRequest,
  type CloudTravelerProfile,
} from '../services/socialSync';
import { sanitizeDestinationsForSharing } from '../utils/privacy';
import { TravelMap } from '../components/map/TravelMap';
import {
  ConfirmDialog,
  EmptyState,
  LargaSelect,
  Modal,
  ModeIcon,
  PillToggle,
} from '../components/ui/Primitives';
import {
  ALL_TRANSPORT_MODES,
  addDaysIso,
  formatDistance,
  formatMoney,
  formatShortDate,
  TRANSPORT_MODE_META,
} from '../utils/format';

export const FriendsPage: React.FC = () => {
  const {
    state,
    accounts,
    currentAccount,
    metrics,
    addFriendByHandle,
    acceptFriendRequest,
    removeFriend,
    createSharedTrip,
    updateSharedTrip,
    deleteSharedTrip,
    focusDestinationOnMap,
    setActivePage,
    pushToast,
  } = useLarga();

  const activeFriends = state.friends.filter((f) => f.status === 'friend');
  const pendingRequests = state.friends.filter((f) => f.status === 'pending_incoming');

  const [mainTab, setMainTab] = useState<'compare' | 'trips' | 'feed'>('compare');
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>(
    activeFriends[0] ? [activeFriends[0].id] : []
  );
  const [diffView, setDiffView] = useState<'common' | 'onlyMe' | 'onlyFriend'>('common');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmRemoveFriend, setConfirmRemoveFriend] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [confirmDeclineRequest, setConfirmDeclineRequest] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [editingSharedTrip, setEditingSharedTrip] = useState<SharedTrip | null>(null);
  const [editStTitle, setEditStTitle] = useState('');
  const [editStDate, setEditStDate] = useState('');
  const [editStCost, setEditStCost] = useState('');
  const [editStNotes, setEditStNotes] = useState('');
  const [confirmEditSharedOpen, setConfirmEditSharedOpen] = useState(false);
  const [confirmDeleteShared, setConfirmDeleteShared] = useState<SharedTrip | null>(null);

  const openEditSharedTrip = (st: SharedTrip) => {
    setEditingSharedTrip(st);
    setEditStTitle(st.title);
    setEditStDate(st.date);
    setEditStCost(String(st.estimatedCostPhp));
    setEditStNotes(st.notes);
  };
  const [addModalTab, setAddModalTab] = useState<'find' | 'invite' | 'manual'>('find');
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendHandle, setNewFriendHandle] = useState('');
  const [newFriendLoc, setNewFriendLoc] = useState('Davao City');
  const [cloudQuery, setCloudQuery] = useState('');
  const [cloudSearching, setCloudSearching] = useState(false);
  const [cloudMatches, setCloudMatches] = useState<CloudTravelerProfile[]>([]);

  const existingFriendHandles = useMemo(
    () => new Set(state.friends.map((f) => f.username.toLowerCase())),
    [state.friends]
  );

  // Merge cloud Supabase matches + other local device accounts so disambiguation works online & offline
  const combinedMatches = useMemo(() => {
    const q = cloudQuery.trim().replace(/^@+/, '').toLowerCase();
    const seen = new Set<string>();
    const results: (CloudTravelerProfile & { source: 'cloud' | 'device' })[] = [];

    for (const m of cloudMatches) {
      const key = m.username.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        results.push({ ...m, source: 'cloud' });
      }
    }

    if (q.length >= 2) {
      for (const acct of accounts) {
        if (acct.id === currentAccount?.id) continue;
        const hay = `${acct.name} ${acct.username} ${acct.homeCity}`.toLowerCase();
        const key = acct.username.toLowerCase();
        if (hay.includes(q) && !seen.has(key)) {
          seen.add(key);
          results.push({
            id: acct.supabaseUserId || acct.id,
            name: acct.name,
            username: acct.username,
            homeCity: acct.homeCity,
            avatarUrl: acct.avatarUrl,
            source: 'device',
          });
        }
      }
    }
    return results;
  }, [cloudMatches, accounts, currentAccount?.id, cloudQuery]);

  useEffect(() => {
    if (!addModalOpen || !isSupabaseConfigured) return;
    const q = cloudQuery.trim();
    if (q.length < 2) {
      setCloudMatches([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCloudSearching(true);
      const hits = await searchCloudTravelers(q, currentAccount?.supabaseUserId);
      if (!cancelled) {
        setCloudMatches(hits);
        setCloudSearching(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [addModalOpen, cloudQuery, currentAccount?.supabaseUserId]);

  const handleConnectCloudTraveler = async (profile: CloudTravelerProfile) => {
    if (currentAccount?.supabaseUserId) {
      const res = await sendCloudFriendRequest(currentAccount.supabaseUserId, profile.id);
      if (!res.ok && res.error) {
        pushToast({
          title: 'Cloud request note',
          description: res.error,
          variant: 'info',
        });
      }
    }
    addFriendByHandle(profile.name, profile.username, profile.homeCity);
    setCloudQuery('');
    setCloudMatches([]);
    setAddModalOpen(false);
  };

  const handleCopySplitSummary = (st: SharedTrip) => {
    const headcount = Math.max(1, (st.participantIds?.length || 0) + 1);
    const perPerson = Math.round(st.estimatedCostPhp / headcount);
    const text = `Larga Shared Trip · ${st.title}\nRoute/Dest: ${st.destinationName} (${formatShortDate(st.date)})\nTotal Est.: ${formatMoney(st.estimatedCostPhp, state.settings.currency)}\nSplit (${headcount} travelers): ${formatMoney(perPerson, state.settings.currency)} each`;
    void navigator.clipboard?.writeText(text);
    pushToast({
      title: 'Fare split copied',
      description: `${formatMoney(perPerson, state.settings.currency)} per person (${headcount} travelers).`,
      variant: 'success',
    });
  };

  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [tripTitle, setTripTitle] = useState('');
  const [tripDestId, setTripDestId] = useState('iloilo-city');
  const [tripDate, setTripDate] = useState(() => addDaysIso(10));
  const [tripMode, setTripMode] = useState<TransportMode>('ferry');
  const [tripCost, setTripCost] = useState('2500');
  const [tripNotes, setTripNotes] = useState('');

  const selectedFriends = useMemo(() => {
    const valid = activeFriends.filter((f) => selectedFriendIds.includes(f.id));
    if (valid.length > 0) return valid;
    return activeFriends[0] ? [activeFriends[0]] : [];
  }, [activeFriends, selectedFriendIds]);

  const toggleSelectFriend = (id: string) => {
    setSelectedFriendIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // keep at least 1 selected
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const isMultiCompare = selectedFriends.length > 1;
  const primaryFriend = selectedFriends[0] || null;
  const friendFirstName = primaryFriend ? primaryFriend.name.split(' ')[0] : '';

  const comparison = useMemo(() => {
    if (selectedFriends.length === 0) return null;
    const myVisited = new Set(state.destinations.filter((d) => d.visited).map((d) => d.id));
    const friendSets = selectedFriends.map((f) => new Set(f.visitedDestinationIds));

    // "All of Us" (intersection of you + every selected friend)
    const common = state.destinations.filter(
      (d) => myVisited.has(d.id) && friendSets.every((s) => s.has(d.id))
    );
    // "Only You" (you visited, none of the selected friends visited)
    const onlyMe = state.destinations.filter(
      (d) => myVisited.has(d.id) && friendSets.every((s) => !s.has(d.id))
    );
    // "Friends Only" (you haven't visited, at least 1 selected friend visited)
    const onlyFriend = state.destinations.filter(
      (d) => !myVisited.has(d.id) && friendSets.some((s) => s.has(d.id))
    );

    // Combined friend visited IDs for Shared Map (respecting each friend's showMap privacy)
    const mapFriendVisitedIds = Array.from(
      new Set(
        selectedFriends
          .filter((f) => f.shareSettings.showMap)
          .flatMap((f) => f.visitedDestinationIds)
      )
    );
    const anyMapShared = selectedFriends.some((f) => f.shareSettings.showMap);

    const anyVisitedUnion = state.destinations.filter(
      (d) => myVisited.has(d.id) || friendSets.some((s) => s.has(d.id))
    ).length;
    const matchPct =
      anyVisitedUnion > 0 ? Math.round((common.length / anyVisitedUnion) * 100) : 0;

    return {
      common,
      onlyMe,
      onlyFriend,
      matchPct,
      mapFriendVisitedIds,
      anyMapShared,
    };
  }, [selectedFriends, state.destinations]);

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
      participantIds: selectedFriends.map((f) => f.id),
      notes: tripNotes.trim(),
    });
    setTripTitle('');
    setTripNotes('');
    setTripModalOpen(false);
    setMainTab('trips');
  };

  const activeDiffList = comparison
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
            <span className="ink-highlight">{getTranslations(state.settings.language).pages.friendsTitle}</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {getTranslations(state.settings.language).pages.friendsSubtitle}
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
                  onClick={() => setConfirmDeclineRequest({ id: req.id, name: req.name })}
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
          {/* Multi-Select Friend Picker Strip (Click 1 or more friends to compare!) */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {activeFriends.map((f) => {
                const active = selectedFriends.some((sf) => sf.id === f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleSelectFriend(f.id)}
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
                    {active && isMultiCompare && <Check className="w-3 h-3 opacity-80" />}
                  </button>
                );
              })}
            </div>

            {activeFriends.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (selectedFriends.length === activeFriends.length) {
                    setSelectedFriendIds([activeFriends[0].id]);
                  } else {
                    setSelectedFriendIds(activeFriends.map((f) => f.id));
                  }
                }}
                className="text-xs font-bold underline underline-offset-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                {selectedFriends.length === activeFriends.length
                  ? 'Reset to 1 friend'
                  : `Compare all (${activeFriends.length})`}
              </button>
            )}
          </div>

          {primaryFriend && comparison ? (
            <div className="space-y-5">
              {/* Compact Full-Width Inverted Black "Travel Match" Hero Banner (1-on-1 OR Group!) */}
              <div className="rounded-3xl p-5 sm:p-6 bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)] border-2 border-[var(--border-strong)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex items-center -space-x-2.5 shrink-0">
                    <span className="w-11 h-11 rounded-full bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] text-sm font-extrabold flex items-center justify-center border-2 border-[var(--pill-active-bg)]">
                      {state.profile.avatarInitials}
                    </span>
                    {selectedFriends.slice(0, 3).map((sf) => (
                      <span
                        key={sf.id}
                        className="w-11 h-11 rounded-full bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] text-sm font-extrabold flex items-center justify-center border-2 border-[var(--pill-active-bg)]"
                      >
                        {sf.avatarInitials}
                      </span>
                    ))}
                    {selectedFriends.length > 3 && (
                      <span className="w-11 h-11 rounded-full bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] text-xs font-extrabold flex items-center justify-center border-2 border-[var(--pill-active-bg)]">
                        +{selectedFriends.length - 3}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-sketch text-3xl font-bold leading-none">
                        {isMultiCompare
                          ? `You × ${selectedFriends.length} Friends`
                          : `You × ${primaryFriend.name}`}
                      </h2>
                      <span className="font-mono-code text-xs font-bold px-2.5 py-0.5 rounded-full border border-current/30">
                        {comparison.matchPct}% {isMultiCompare ? 'Squad Overlap' : 'Match'}
                      </span>
                    </div>
                    <p className="text-xs opacity-80 mt-1 line-clamp-1">
                      {isMultiCompare
                        ? `Comparing with ${selectedFriends.map((f) => f.name.split(' ')[0]).join(', ')} · click pills above to add or remove.`
                        : primaryFriend.bio}
                    </p>
                  </div>
                </div>

                {/* Inline Stats + Actions */}
                <div className="flex items-center gap-4 flex-wrap lg:justify-end">
                  {isMultiCompare ? (
                    <div className="flex items-center gap-4 text-xs border-t lg:border-t-0 lg:border-l border-current/20 pt-3 lg:pt-0 lg:pl-5">
                      <div>
                        <div className="text-[10px] uppercase opacity-70">All Visited</div>
                        <div className="font-mono-code font-bold">
                          {comparison.common.length} places
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase opacity-70">Squad Distance</div>
                        <div className="font-mono-code font-bold">
                          {formatDistance(
                            selectedFriends
                              .filter((f) => f.shareSettings.showStats)
                              .reduce((acc, f) => acc + f.totalDistanceKm, metrics.totalDistanceKm)
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase opacity-70">Friends Only</div>
                        <div className="font-mono-code font-bold">
                          {comparison.onlyFriend.length} new stops
                        </div>
                      </div>
                    </div>
                  ) : primaryFriend.shareSettings.showStats ? (
                    <div className="flex items-center gap-4 text-xs border-t lg:border-t-0 lg:border-l border-current/20 pt-3 lg:pt-0 lg:pl-5">
                      <div>
                        <div className="text-[10px] uppercase opacity-70">Trips</div>
                        <div className="font-mono-code font-bold">
                          {metrics.totalJourneys} / {primaryFriend.totalJourneys}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase opacity-70">Distance</div>
                        <div className="font-mono-code font-bold">
                          {formatDistance(primaryFriend.totalDistanceKm)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase opacity-70">Top Mode</div>
                        <div className="font-bold inline-flex items-center gap-1">
                          <ModeIcon mode={primaryFriend.favoriteMode} className="w-3.5 h-3.5" />
                          {TRANSPORT_MODE_META[primaryFriend.favoriteMode].shortLabel}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs inline-flex items-center gap-1.5 opacity-80 border border-current/25 px-3 py-1.5 rounded-full">
                      <Lock className="w-3.5 h-3.5" /> Stats private
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTripModalOpen(true)}
                      className="px-4 py-2 rounded-full text-xs font-bold bg-[var(--pill-active-fg)] text-[var(--pill-active-bg)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Plan Together
                    </button>
                    {!isMultiCompare && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemoveFriend({ id: primaryFriend.id, name: primaryFriend.name })
                        }
                        className="p-2 rounded-full border border-current/30 hover:bg-current/10 cursor-pointer opacity-80 hover:opacity-100"
                        title="Remove friend"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Balanced 50/50 Bento: Places List (6 cols) + Live Shared Map (6 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left: Places Comparison List */}
                <div className="lg:col-span-6 larga-surface rounded-3xl p-5 flex flex-col gap-4">
                  <div className="flex items-center gap-1.5 flex-wrap pb-3 border-b border-[var(--border-hairline)]">
                    {(
                      [
                        {
                          id: 'common',
                          label: `${isMultiCompare ? 'All of Us' : 'Both'} (${comparison.common.length})`,
                        },
                        { id: 'onlyMe', label: `Only You (${comparison.onlyMe.length})` },
                        {
                          id: 'onlyFriend',
                          label: `${isMultiCompare ? 'Friends Only' : `Only ${friendFirstName}`} (${comparison.onlyFriend.length})`,
                        },
                      ] as const
                    ).map((t) => {
                      const active = diffView === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDiffView(t.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] transition-colors cursor-pointer ${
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

                  {activeDiffList.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                      No places in this category yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                      {activeDiffList.map((d) => {
                        const visitedByWhichFriends = selectedFriends.filter((f) =>
                          f.visitedDestinationIds.includes(d.id)
                        );
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => focusDestinationOnMap(d.id)}
                            className="w-full larga-elevated rounded-2xl px-3.5 py-3 text-left hover:border-[var(--border-strong)] transition-colors flex items-center justify-between gap-2 cursor-pointer group"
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
                            <div className="flex items-center gap-2 shrink-0">
                              {isMultiCompare && visitedByWhichFriends.length > 0 && (
                                <div className="flex items-center -space-x-1">
                                  {visitedByWhichFriends.map((vf) => (
                                    <span
                                      key={vf.id}
                                      title={vf.name}
                                      className="w-5 h-5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[9px] font-extrabold flex items-center justify-center"
                                    >
                                      {vf.avatarInitials}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right: Live Shared Map */}
                <div className="lg:col-span-6 larga-surface rounded-3xl p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-sketch text-xl font-bold text-[var(--text-primary)]">
                      Shared Map
                    </span>
                    <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />{' '}
                        {isMultiCompare ? 'Shared' : 'Both'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-sky-500" /> You
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-violet-500" />{' '}
                        {isMultiCompare ? 'Friends' : friendFirstName}
                      </span>
                    </div>
                  </div>

                  {comparison.anyMapShared ? (
                    <TravelMap
                      destinations={sanitizeDestinationsForSharing(
                        state.destinations,
                        state.settings.privacy
                      )}
                      theme={state.settings.theme}
                      zoomPreset="national"
                      showRoutes={false}
                      heightClass="h-[320px]"
                      friendVisitedIds={comparison.mapFriendVisitedIds}
                      friendName={isMultiCompare ? 'your selected friends' : friendFirstName}
                    />
                  ) : (
                    <div className="larga-elevated rounded-2xl p-12 text-center text-xs text-[var(--text-secondary)] flex-1 flex flex-col items-center justify-center">
                      <Lock className="w-5 h-5 mb-2 text-[var(--text-muted)]" />
                      Selected friends have disabled shared map visibility.
                    </div>
                  )}
                </div>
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] font-bold text-[11px]">
                        <ModeIcon mode={st.mode} className="w-3 h-3" />
                        {TRANSPORT_MODE_META[st.mode].shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditSharedTrip(st)}
                        className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Edit shared trip"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteShared(st)}
                        className="p-1.5 rounded-full border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Delete shared trip"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-muted)]">
                      Created by {st.createdBy} · {Math.max(1, (st.participantIds?.length || 0) + 1)} travelers
                    </span>
                    <span className="font-mono-code text-base font-bold text-[var(--text-primary)]">
                      Est. {formatMoney(st.estimatedCostPhp, state.settings.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Per-person split:{' '}
                      <strong className="font-mono-code text-[var(--text-primary)]">
                        {formatMoney(
                          Math.round(
                            st.estimatedCostPhp / Math.max(1, (st.participantIds?.length || 0) + 1)
                          ),
                          state.settings.currency
                        )}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopySplitSummary(st)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-primary)] hover:underline cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Copy Split
                    </button>
                  </div>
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

      {/* Add Friend Modal — Unique ID / @username Search, My Invite QR, and Manual Fallback */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add a Friend"
        subtitle="Find travelers by unique @username or Passport ID — no guessing between similar names."
      >
        <div className="space-y-4 text-xs">
          <div className="flex justify-center">
            <PillToggle
              size="sm"
              value={addModalTab}
              onChange={setAddModalTab}
              options={[
                { value: 'find', label: 'Find by ID / @handle' },
                { value: 'invite', label: 'My Invite QR' },
                { value: 'manual', label: 'Manual Add' },
              ]}
            />
          </div>

          {/* TAB 1: SEARCH BY UNIQUE @USERNAME OR PASSPORT ID */}
          {addModalTab === 'find' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={cloudQuery}
                  onChange={(e) => setCloudQuery(e.target.value)}
                  placeholder="Search @username, Passport ID (LRG-PH-...), or name..."
                  className="larga-input w-full pl-9 pr-9 py-2.5 rounded-xl text-xs font-medium"
                  autoFocus
                />
                {cloudSearching && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {combinedMatches.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                  {combinedMatches.map((m) => {
                    const alreadyAdded = existingFriendHandles.has(m.username.toLowerCase());
                    const initials = m.name
                      .split(/\s+/)
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <div
                        key={`${m.source}-${m.id}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[11px] font-extrabold shrink-0 overflow-hidden">
                            {m.avatarUrl ? (
                              <img src={m.avatarUrl} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                              <span>{m.name}</span>
                              {m.passportId && (
                                <span className="text-[9px] font-mono-code px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                                  {m.passportId}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-code text-[var(--text-muted)] truncate flex items-center gap-1.5">
                              <span>{m.username}</span>
                              <span>·</span>
                              <span>{m.homeCity}</span>
                              {m.source === 'cloud' && (
                                <span className="inline-flex items-center gap-0.5 text-[10px]">
                                  · <Cloud className="w-2.5 h-2.5" /> Cloud
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {alreadyAdded ? (
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)] shrink-0">
                            Connected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleConnectCloudTraveler(m)}
                            className="larga-btn-primary px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            Connect
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : cloudQuery.trim().length >= 2 && !cloudSearching ? (
                <div className="larga-elevated rounded-2xl p-4 text-center space-y-2">
                  <div className="font-bold text-[var(--text-primary)]">
                    No account matched &ldquo;{cloudQuery}&rdquo;
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Ask your friend for their unique <strong>@username</strong> or <strong>Passport ID</strong>, or share your Invite QR in the next tab.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const raw = cloudQuery.trim();
                      if (raw.startsWith('@')) {
                        setNewFriendHandle(raw);
                      } else {
                        setNewFriendName(raw);
                      }
                      setAddModalTab('manual');
                    }}
                    className="larga-btn-secondary px-3.5 py-1.5 rounded-full text-[11px] font-bold cursor-pointer"
                  >
                    Add manually instead →
                  </button>
                </div>
              ) : (
                <div className="larga-elevated rounded-2xl p-4 text-[11px] text-[var(--text-secondary)] space-y-1.5">
                  <div className="font-bold text-[var(--text-primary)]">
                    Disambiguate similar names easily
                  </div>
                  <p>
                    Every traveler has a unique <strong>@username</strong>, <strong>Passport ID</strong>, avatar, and home city so you always connect with the right person.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY INVITE QR & UNIQUE CODE */}
          {addModalTab === 'invite' && (
            <div className="larga-elevated rounded-2xl p-5 text-center space-y-4">
              <div className="inline-block p-3 bg-white rounded-2xl border-2 border-[var(--border-strong)]">
                <QRCodeSVG
                  value={`${window.location.origin}${window.location.pathname}?passport=${encodeURIComponent(
                    state.profile.username.replace(/^@/, '')
                  )}`}
                  size={140}
                />
              </div>
              <div className="space-y-1">
                <div className="font-bold text-sm text-[var(--text-primary)]">{state.profile.name}</div>
                <div className="font-mono-code text-xs text-[var(--text-secondary)]">
                  {state.profile.username} · {state.profile.passportId}
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(state.profile.passportId);
                    pushToast({
                      title: 'Passport ID copied',
                      description: `Share ${state.profile.passportId} so friends find your exact account.`,
                      variant: 'success',
                    });
                  }}
                  className="larga-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Passport ID
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}${window.location.pathname}?passport=${encodeURIComponent(
                      state.profile.username.replace(/^@/, '')
                    )}`;
                    void navigator.clipboard?.writeText(url);
                    pushToast({
                      title: 'Friend invite link copied',
                      description: url,
                      variant: 'success',
                    });
                  }}
                  className="larga-btn-primary px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" /> Copy Invite Link
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: MANUAL / OFFLINE FALLBACK */}
          {addModalTab === 'manual' && (
            <form
              onSubmit={(e) => {
                const normalized = newFriendHandle.trim().startsWith('@')
                  ? newFriendHandle.trim().toLowerCase()
                  : `@${newFriendHandle.trim().toLowerCase()}`;
                if (existingFriendHandles.has(normalized)) {
                  e.preventDefault();
                  pushToast({
                    title: 'Already connected',
                    description: `${normalized} is already in your Friends list.`,
                    variant: 'warning',
                  });
                  return;
                }
                handleAddFriend(e);
              }}
              className="space-y-3.5"
            >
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
                  <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                    Unique @username
                  </label>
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
          )}
        </div>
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
      {/* Edit Shared Trip Modal */}
      <Modal
        open={Boolean(editingSharedTrip)}
        onClose={() => setEditingSharedTrip(null)}
        title="Edit Shared Trip"
        subtitle={editingSharedTrip?.destinationName}
        maxWidthClass="max-w-md"
      >
        {editingSharedTrip && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmEditSharedOpen(true);
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                Trip Title
              </label>
              <input
                type="text"
                required
                value={editStTitle}
                onChange={(e) => setEditStTitle(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Target Date
                </label>
                <input
                  type="date"
                  required
                  value={editStDate}
                  onChange={(e) => setEditStDate(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1.5">
                  Est. Cost (₱)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editStCost}
                  onChange={(e) => setEditStCost(e.target.value)}
                  className="larga-input w-full px-3 py-2.5 rounded-xl font-mono-code"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-[var(--text-secondary)] mb-1.5">Notes</label>
              <textarea
                rows={2}
                value={editStNotes}
                onChange={(e) => setEditStNotes(e.target.value)}
                className="larga-input w-full px-3 py-2.5 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSharedTrip(null)}
                className="larga-btn-secondary px-4 py-2 rounded-full font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="larga-btn-primary px-5 py-2 rounded-full font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Confirm Remove Friend Dialog */}
      <ConfirmDialog
        open={Boolean(confirmRemoveFriend)}
        onClose={() => setConfirmRemoveFriend(null)}
        onConfirm={() => {
          if (confirmRemoveFriend) removeFriend(confirmRemoveFriend.id);
        }}
        actionType="delete"
        title="Remove Friend?"
        description={
          confirmRemoveFriend
            ? `Are you sure you want to remove ${confirmRemoveFriend.name} from your Larga friends list? You can always reconnect later.`
            : ''
        }
        confirmLabel="Yes, Remove"
      />

      {/* Confirm Decline Friend Request Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDeclineRequest)}
        onClose={() => setConfirmDeclineRequest(null)}
        onConfirm={() => {
          if (confirmDeclineRequest) removeFriend(confirmDeclineRequest.id);
        }}
        actionType="delete"
        badge="DECLINE REQUEST"
        title="Decline Friend Request?"
        description={
          confirmDeclineRequest
            ? `Decline the connection request from ${confirmDeclineRequest.name}?`
            : ''
        }
        confirmLabel="Yes, Decline"
      />

      {/* Confirm Edit Shared Trip Dialog */}
      <ConfirmDialog
        open={confirmEditSharedOpen && Boolean(editingSharedTrip)}
        onClose={() => setConfirmEditSharedOpen(false)}
        onConfirm={() => {
          if (!editingSharedTrip) return;
          updateSharedTrip(editingSharedTrip.id, {
            title: editStTitle.trim() || editingSharedTrip.title,
            date: editStDate,
            estimatedCostPhp: Math.max(0, Number(editStCost) || 0),
            notes: editStNotes.trim(),
          });
          setEditingSharedTrip(null);
        }}
        actionType="edit"
        title="Save Shared Trip Changes?"
        description="Update this shared trip's title, schedule, and estimated cost for your travel squad."
        confirmLabel="Yes, Save Changes"
        details={
          editingSharedTrip
            ? [
                { label: 'Title', value: editStTitle.trim() || editingSharedTrip.title },
                { label: 'Date', value: formatShortDate(editStDate) },
              ]
            : undefined
        }
      />

      {/* Confirm Delete Shared Trip Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDeleteShared)}
        onClose={() => setConfirmDeleteShared(null)}
        onConfirm={() => {
          if (confirmDeleteShared) deleteSharedTrip(confirmDeleteShared.id);
        }}
        actionType="delete"
        badge="DELETE SHARED TRIP"
        title="Delete Shared Trip?"
        description="This will permanently remove this shared trip plan from your Friends tab."
        confirmLabel="Yes, Delete Trip"
        details={
          confirmDeleteShared
            ? [
                { label: 'Trip', value: confirmDeleteShared.title },
                { label: 'Destination', value: confirmDeleteShared.destinationName },
              ]
            : undefined
        }
      />
    </div>
  );
};
