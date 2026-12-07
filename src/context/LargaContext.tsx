import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import type {
  AchievementMetric,
  AppSettings,
  Destination,
  Friend,
  Journey,
  LargaBlock,
  LargaBlockEventType,
  LargaState,
  PageId,
  PlannedTrip,
  SharedTrip,
  Ticket,
  ToastNotification,
  TransportMode,
  UserProfile,
} from '../types/larga';
import { ACHIEVEMENT_DEFS, createInitialState } from '../data/seedData';
import {
  appendChainedBlock,
  createGenesisBlock,
  mintSimulatedTicketProof,
} from '../utils/blockchain';
import { connectPolygonWallet } from '../utils/polygonClient';

const STORAGE_KEY = 'larga_platform_state_v2';

export interface DerivedMetrics {
  totalDestinationsVisited: number;
  totalDestinationsCount: number;
  explorationPercent: number;
  totalJourneys: number;
  totalDistanceKm: number;
  totalExpensesPhp: number;
  thisMonthExpensesPhp: number;
  expenseBreakdown: {
    ticketLinkedJourneysPhp: number;
    unlinkedTicketsPhp: number;
    manualJourneysPhp: number;
    otherExpensesPhp: number;
  };
  averageFarePhp: number;
  averageDistanceKm: number;
  mostUsedMode: TransportMode;
  leastUsedMode: TransportMode;
  mostTraveledRoute: string;
  mostVisitedDestination: string;
  modesUsedCount: number;
  regionsVisitedCount: number;
  islandsVisitedCount: number;
  countriesVisitedCount: number;
  verifiedTicketsCount: number;
  totalXp: number;
  explorerLevel: number;
  explorerTitle: string;
  metricValue: (metric: AchievementMetric) => number;
}

interface LargaContextValue {
  state: LargaState;
  metrics: DerivedMetrics;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  focusedDestinationId: string | null;
  focusDestinationOnMap: (destinationId: string) => void;
  clearFocusedDestination: () => void;
  exploreInitialTab: 'map' | 'discover';
  setExploreInitialTab: (tab: 'map' | 'discover') => void;
  pendingOpenLogTrip: boolean;
  openLogTripModal: () => void;
  clearPendingOpenLogTrip: () => void;
  toasts: ToastNotification[];
  pushToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Theme & Settings
  setTheme: (theme: 'dark' | 'light') => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  toggleWalletConnection: () => void;
  connectMetaMaskPolygon: () => Promise<void>;
  resetDemoData: () => void;

  // Destinations
  confirmVisit: (destinationId: string, visited: boolean) => void;
  toggleWishlist: (destinationId: string) => void;
  addCustomDestination: (dest: Destination) => void;
  addPlannedTrip: (trip: Omit<PlannedTrip, 'id'>) => void;
  removePlannedTrip: (id: string) => void;

  // Journeys
  addJourney: (journey: Omit<Journey, 'id'>) => void;
  updateJourney: (id: string, patch: Partial<Journey>) => void;
  deleteJourney: (id: string) => void;

  // Tickets
  purchaseTicket: (params: {
    routeId: string;
    departureDate: string;
    departureTime: string;
    passengers: number;
  }) => Ticket | null;
  saveScannedTicketAndTrip: (params: {
    originId: string;
    originName: string;
    destinationId: string;
    destinationName: string;
    mode: TransportMode;
    operator: string;
    farePhp: number;
    distanceKm: number;
    date: string;
    time: string;
    ticketCode: string;
    seatNumber: string;
    notes: string;
    visitConfirmed: boolean;
  }) => void;
  validateAndBoardTicket: (ticketId: string, alsoLogJourney: boolean) => void;
  requestRefundTicket: (ticketId: string) => void;
  confirmPendingTicket: (ticketId: string) => void;

  // Friends & Social
  addFriendByHandle: (name: string, username: string, location: string) => void;
  acceptFriendRequest: (friendId: string) => void;
  removeFriend: (friendId: string) => void;
  createSharedTrip: (trip: Omit<SharedTrip, 'id' | 'createdBy'>) => void;

  // Challenges
  toggleJoinChallenge: (challengeId: string) => void;
}

const LargaContext = createContext<LargaContextValue | null>(null);

function loadPersistedState(): LargaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as LargaState;
    if (!parsed || !Array.isArray(parsed.destinations) || !Array.isArray(parsed.journeys)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export const LargaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LargaState>(() => loadPersistedState());
  const [activePage, setActivePage] = useState<PageId>('scan');
  const [focusedDestinationId, setFocusedDestinationId] = useState<string | null>(null);
  const [exploreInitialTab, setExploreInitialTab] = useState<'map' | 'discover'>('map');
  const [pendingOpenLogTrip, setPendingOpenLogTrip] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const pushToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Initialize real SHA-256 Genesis + initial blocks if ledgerBlocks is empty
  useEffect(() => {
    if (state.ledgerBlocks && state.ledgerBlocks.length > 0) return;
    let cancelled = false;
    (async () => {
      let chain: LargaBlock[] = [await createGenesisBlock(state.profile.walletAddress)];
      chain = await appendChainedBlock(chain, {
        eventType: 'TICKET_ISSUED',
        summary: 'Ticket LRG-2026-8841 · Davao City → Cagayan de Oro City',
        payload: 'LRG-2026-8841|PHP685',
        ownerAddress: state.profile.walletAddress,
      });
      chain = await appendChainedBlock(chain, {
        eventType: 'VISIT_CONFIRMED',
        summary: 'Visit confirmed · Manila, Philippines',
        payload: 'manila|2026-11-18',
        ownerAddress: state.profile.walletAddress,
      });
      chain = await appendChainedBlock(chain, {
        eventType: 'BADGE_STAMPED',
        summary: 'Badge stamped · Island Hopper (IH-03)',
        payload: 'BADGE-IH-03',
        ownerAddress: state.profile.walletAddress,
      });
      if (!cancelled) {
        setState((prev) =>
          prev.ledgerBlocks && prev.ledgerBlocks.length > 0
            ? prev
            : { ...prev, ledgerBlocks: chain }
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.ledgerBlocks, state.profile.walletAddress]);

  const recordChainEvent = useCallback(
    (eventType: LargaBlockEventType, summary: string, payload: string) => {
      const ownerAddress = state.profile.walletAddress;
      setState((prev) => {
        const currentChain = prev.ledgerBlocks || [];
        void appendChainedBlock(currentChain, {
          eventType,
          summary,
          payload,
          ownerAddress,
        }).then((nextChain) => {
          setState((latest) => ({ ...latest, ledgerBlocks: nextChain }));
        });
        return prev;
      });
    },
    [state.profile.walletAddress]
  );

  // Derived metrics (single source of truth across all 10 pages)
  const metrics = useMemo<DerivedMetrics>(() => {
    const visitedDests = state.destinations.filter((d) => d.visited);
    const totalDestinationsVisited = visitedDests.length;
    const totalDestinationsCount = state.destinations.length;
    const explorationPercent =
      totalDestinationsCount > 0
        ? Math.round((totalDestinationsVisited / totalDestinationsCount) * 100)
        : 0;

    const completedJourneys = state.journeys.filter((j) => j.status === 'completed');
    const totalJourneys = state.journeys.length;
    const totalDistanceKm = state.journeys.reduce((acc, j) => acc + (j.distanceKm || 0), 0);

    // Deduplicated spending calculation
    let ticketLinkedJourneysPhp = 0;
    let manualJourneysPhp = 0;
    let otherExpensesPhp = 0;
    for (const j of state.journeys) {
      if (j.expenseSource === 'ticket') ticketLinkedJourneysPhp += j.farePhp;
      else if (j.expenseSource === 'other') otherExpensesPhp += j.farePhp;
      else manualJourneysPhp += j.farePhp;
    }

    const unlinkedTicketsPhp = state.tickets
      .filter(
        (t) =>
          !t.linkedJourneyId &&
          t.status !== 'cancelled' &&
          t.status !== 'refunded'
      )
      .reduce((acc, t) => acc + t.totalFarePhp, 0);

    const totalExpensesPhp =
      ticketLinkedJourneysPhp + manualJourneysPhp + otherExpensesPhp + unlinkedTicketsPhp;

    // Current month (2026-12 based on app timeline, or latest active month)
    const currentMonthPrefix = '2026-12';
    const thisMonthJourneysPhp = state.journeys
      .filter((j) => j.date.startsWith(currentMonthPrefix))
      .reduce((acc, j) => acc + j.farePhp, 0);
    const thisMonthUnlinkedTicketsPhp = state.tickets
      .filter(
        (t) =>
          !t.linkedJourneyId &&
          t.status !== 'cancelled' &&
          t.status !== 'refunded' &&
          t.purchasedAt.startsWith(currentMonthPrefix)
      )
      .reduce((acc, t) => acc + t.totalFarePhp, 0);
    const thisMonthExpensesPhp = thisMonthJourneysPhp + thisMonthUnlinkedTicketsPhp;

    const averageFarePhp =
      totalJourneys > 0
        ? state.journeys.reduce((acc, j) => acc + j.farePhp, 0) / totalJourneys
        : 0;
    const averageDistanceKm = totalJourneys > 0 ? totalDistanceKm / totalJourneys : 0;

    // Mode counts
    const modeCounts: Record<string, number> = {};
    for (const j of state.journeys) {
      modeCounts[j.mode] = (modeCounts[j.mode] || 0) + 1;
    }
    const modeEntries = Object.entries(modeCounts).sort((a, b) => b[1] - a[1]);
    const mostUsedMode = (modeEntries[0]?.[0] as TransportMode) || 'bus';
    const leastUsedMode =
      (modeEntries[modeEntries.length - 1]?.[0] as TransportMode) || 'train';
    const modesUsedCount = Object.keys(modeCounts).length;

    // Most traveled route
    const routeCounts: Record<string, number> = {};
    for (const j of state.journeys) {
      const key = `${j.originName} → ${j.destinationName}`;
      routeCounts[key] = (routeCounts[key] || 0) + 1;
    }
    const mostTraveledRoute =
      Object.entries(routeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'No routes yet';

    // Most visited destination
    const destCounts: Record<string, number> = {};
    for (const j of state.journeys) {
      destCounts[j.destinationName] = (destCounts[j.destinationName] || 0) + 1;
    }
    const mostVisitedDestination =
      Object.entries(destCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';

    const regionsVisitedCount = new Set(visitedDests.map((d) => d.region)).size;
    const islandsVisitedCount = new Set(
      visitedDests.filter((d) => d.islandGroup !== 'International').map((d) => d.islandGroup)
    ).size;
    const countriesVisitedCount = new Set(visitedDests.map((d) => d.country)).size;
    const verifiedTicketsCount = state.tickets.filter(
      (t) => t.blockchain.status === 'verified' && t.status !== 'cancelled' && t.status !== 'refunded'
    ).length;

    const metricValue = (metric: AchievementMetric): number => {
      switch (metric) {
        case 'journeys_count':
          return completedJourneys.length;
        case 'cities_visited':
          return totalDestinationsVisited;
        case 'regions_visited':
          return regionsVisitedCount;
        case 'islands_visited':
          return islandsVisitedCount;
        case 'modes_used':
          return modesUsedCount;
        case 'countries_visited':
          return countriesVisitedCount;
        case 'distance_km':
          return Math.round(totalDistanceKm);
        case 'tickets_verified':
          return verifiedTicketsCount;
      }
    };

    const totalXp = ACHIEVEMENT_DEFS.reduce((acc, def) => {
      return metricValue(def.metric) >= def.target ? acc + def.xp : acc;
    }, 0);
    const explorerLevel = Math.max(1, Math.floor(totalXp / 400) + 1);
    const titles = [
      'Commuter',
      'Route Seeker',
      'Provincial Navigator',
      'Archipelago Explorer',
      'Multi-Modal Pathfinder',
      'Global Transit Master',
    ];
    const explorerTitle = titles[Math.min(titles.length - 1, explorerLevel - 1)];

    return {
      totalDestinationsVisited,
      totalDestinationsCount,
      explorationPercent,
      totalJourneys,
      totalDistanceKm,
      totalExpensesPhp,
      thisMonthExpensesPhp,
      expenseBreakdown: {
        ticketLinkedJourneysPhp,
        unlinkedTicketsPhp,
        manualJourneysPhp,
        otherExpensesPhp,
      },
      averageFarePhp,
      averageDistanceKm,
      mostUsedMode,
      leastUsedMode,
      mostTraveledRoute,
      mostVisitedDestination,
      modesUsedCount,
      regionsVisitedCount,
      islandsVisitedCount,
      countriesVisitedCount,
      verifiedTicketsCount,
      totalXp,
      explorerLevel,
      explorerTitle,
      metricValue,
    };
  }, [state.destinations, state.journeys, state.tickets]);

  // Auto-unlock achievements when conditions are met
  useEffect(() => {
    const newlyUnlocked: string[] = [];
    for (const def of ACHIEVEMENT_DEFS) {
      if (
        !state.unlockedAchievementDates[def.id] &&
        metrics.metricValue(def.metric) >= def.target
      ) {
        newlyUnlocked.push(def.id);
      }
    }
    if (newlyUnlocked.length > 0) {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const nextDates = { ...prev.unlockedAchievementDates };
        newlyUnlocked.forEach((id) => {
          nextDates[id] = today;
        });
        return { ...prev, unlockedAchievementDates: nextDates };
      });
      if (state.settings.notifications.achievementUnlocks) {
        const firstDef = ACHIEVEMENT_DEFS.find((d) => d.id === newlyUnlocked[0]);
        if (firstDef) {
          pushToast({
            title: `Achievement Unlocked: ${firstDef.title}`,
            description: `+${firstDef.xp} XP · ${firstDef.description}`,
            variant: 'success',
          });
        }
      }
    }
  }, [metrics, state.unlockedAchievementDates, state.settings.notifications.achievementUnlocks, pushToast]);

  const setTheme = useCallback((theme: 'dark' | 'light') => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        privacy: patch.privacy ? { ...prev.settings.privacy, ...patch.privacy } : prev.settings.privacy,
        notifications: patch.notifications
          ? { ...prev.settings.notifications, ...patch.notifications }
          : prev.settings.notifications,
      },
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
    pushToast({ title: 'Profile updated', variant: 'success' });
  }, [pushToast]);

  const toggleWalletConnection = useCallback(() => {
    setState((prev) => {
      const nextConnected = !prev.profile.walletConnected;
      return {
        ...prev,
        profile: { ...prev.profile, walletConnected: nextConnected },
      };
    });
    pushToast({
      title: 'Travel Pass status updated',
      variant: 'info',
    });
  }, [pushToast]);

  const connectMetaMaskPolygon = useCallback(async () => {
    try {
      const { address, networkName } = await connectPolygonWallet();
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          walletAddress: address,
          walletConnected: true,
          walletNetwork: networkName,
        },
      }));
      pushToast({
        title: `Connected to ${networkName}`,
        description: `${address.slice(0, 8)}...${address.slice(-6)} via Viem`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Wallet connection unavailable',
        description: err instanceof Error ? err.message : 'Could not connect browser wallet.',
        variant: 'info',
      });
    }
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
    pushToast({
      title: 'Demo data restored',
      description: 'All Philippine sample journeys, tickets, and destinations have been reset.',
      variant: 'info',
    });
  }, [pushToast]);

  const confirmVisit = useCallback(
    (destinationId: string, visited: boolean) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        destinations: prev.destinations.map((d) =>
          d.id === destinationId
            ? {
                ...d,
                visited,
                visitedConfirmedAt: visited ? d.visitedConfirmedAt || today : undefined,
                wishlist: visited ? false : d.wishlist,
              }
            : d
        ),
      }));
      const dest = state.destinations.find((d) => d.id === destinationId);
      if (dest) {
        if (visited) {
          recordChainEvent(
            'VISIT_CONFIRMED',
            `Visit confirmed · ${dest.name}, ${dest.country}`,
            `${dest.id}|${today}`
          );
        }
        pushToast({
          title: visited ? `Visit confirmed: ${dest.name}` : `Marked ${dest.name} as unexplored`,
          variant: visited ? 'success' : 'info',
        });
      }
    },
    [state.destinations, pushToast, recordChainEvent]
  );

  const toggleWishlist = useCallback(
    (destinationId: string) => {
      let nextVal = false;
      let destName = '';
      setState((prev) => ({
        ...prev,
        destinations: prev.destinations.map((d) => {
          if (d.id === destinationId) {
            nextVal = !d.wishlist;
            destName = d.name;
            return { ...d, wishlist: nextVal };
          }
          return d;
        }),
      }));
      pushToast({
        title: nextVal ? `Added ${destName} to wishlist` : `Removed ${destName} from wishlist`,
        variant: 'info',
      });
    },
    [pushToast]
  );

  const addCustomDestination = useCallback(
    (dest: Destination) => {
      setState((prev) => {
        if (prev.destinations.some((d) => d.id === dest.id)) return prev;
        return { ...prev, destinations: [dest, ...prev.destinations] };
      });
      pushToast({
        title: `Added ${dest.name} to your Explore Map`,
        variant: 'success',
      });
    },
    [pushToast]
  );

  const addPlannedTrip = useCallback(
    (trip: Omit<PlannedTrip, 'id'>) => {
      const id = `pt-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        plannedTrips: [{ ...trip, id }, ...prev.plannedTrips],
      }));
      pushToast({
        title: `Added ${trip.destinationName} to planned trips`,
        variant: 'success',
      });
    },
    [pushToast]
  );

  const removePlannedTrip = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannedTrips: prev.plannedTrips.filter((p) => p.id !== id),
    }));
  }, []);

  const addJourney = useCallback(
    (journeyInput: Omit<Journey, 'id'>) => {
      const id = `jrn-${Date.now()}`;
      const newJourney: Journey = { ...journeyInput, id };
      setState((prev) => {
        // Only mark destination as visited if user explicitly confirmed the visit
        const updatedDestinations = journeyInput.visitConfirmed
          ? prev.destinations.map((d) =>
              d.id === journeyInput.destinationId
                ? {
                    ...d,
                    visited: true,
                    visitedConfirmedAt: d.visitedConfirmedAt || journeyInput.date,
                    wishlist: false,
                  }
                : d
            )
          : prev.destinations;

        return {
          ...prev,
          journeys: [newJourney, ...prev.journeys],
          destinations: updatedDestinations,
        };
      });
      pushToast({
        title: `Journey recorded: ${journeyInput.originName} → ${journeyInput.destinationName}`,
        description: journeyInput.visitConfirmed
          ? 'Destination visit confirmed and analytics updated.'
          : 'Recorded as transit only (destination not marked visited).',
        variant: 'success',
      });
    },
    [pushToast]
  );

  const updateJourney = useCallback(
    (id: string, patch: Partial<Journey>) => {
      setState((prev) => {
        const updatedJourneys = prev.journeys.map((j) => (j.id === id ? { ...j, ...patch } : j));
        const target = updatedJourneys.find((j) => j.id === id);
        let updatedDestinations = prev.destinations;
        if (target && patch.visitConfirmed === true) {
          updatedDestinations = prev.destinations.map((d) =>
            d.id === target.destinationId
              ? { ...d, visited: true, visitedConfirmedAt: d.visitedConfirmedAt || target.date }
              : d
          );
        }
        return {
          ...prev,
          journeys: updatedJourneys,
          destinations: updatedDestinations,
        };
      });
      pushToast({ title: 'Journey updated', variant: 'success' });
    },
    [pushToast]
  );

  const deleteJourney = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        journeys: prev.journeys.filter((j) => j.id !== id),
        tickets: prev.tickets.map((t) =>
          t.linkedJourneyId === id ? { ...t, linkedJourneyId: undefined } : t
        ),
      }));
      pushToast({ title: 'Journey removed', variant: 'info' });
    },
    [pushToast]
  );

  const purchaseTicket = useCallback(
    (params: {
      routeId: string;
      departureDate: string;
      departureTime: string;
      passengers: number;
    }): Ticket | null => {
      const route = state.availableRoutes.find((r) => r.id === params.routeId);
      if (!route) return null;

      const nowIso = new Date().toISOString();
      const codeNum = Math.floor(1000 + Math.random() * 8999);
      const ticketCode = `LRG-2026-${codeNum}`;
      const seats = Array.from({ length: params.passengers }, (_, i) => `${10 + i}${['A', 'B', 'C', 'D'][i % 4]}`);
      const proof = mintSimulatedTicketProof(ticketCode, state.profile.walletAddress, nowIso);

      const ticket: Ticket = {
        id: `tkt-${Date.now()}`,
        ticketCode,
        routeId: route.id,
        originId: route.originId,
        originName: route.originName,
        destinationId: route.destinationId,
        destinationName: route.destinationName,
        mode: route.mode,
        operator: route.operator,
        departureDate: params.departureDate,
        departureTime: params.departureTime,
        passengers: params.passengers,
        unitFarePhp: route.farePhp,
        totalFarePhp: route.farePhp * params.passengers,
        status: 'confirmed',
        seatNumbers: seats,
        purchasedAt: nowIso,
        refundStatus: 'none',
        ownerAddress: state.profile.walletAddress,
        ownerName: state.profile.name,
        blockchain: proof,
      };

      setState((prev) => ({
        ...prev,
        tickets: [ticket, ...prev.tickets],
      }));

      recordChainEvent(
        'TICKET_ISSUED',
        `Ticket ${ticketCode} · ${route.originName} → ${route.destinationName}`,
        `${ticketCode}|PHP${route.farePhp * params.passengers}`
      );

      pushToast({
        title: `Ticket ${ticketCode} saved`,
        description: `Verified SHA-256 digital stamp appended to your travel chain.`,
        variant: 'success',
      });
      return ticket;
    },
    [state.availableRoutes, state.profile.walletAddress, state.profile.name, pushToast, recordChainEvent]
  );

  const saveScannedTicketAndTrip = useCallback(
    (params: {
      originId: string;
      originName: string;
      destinationId: string;
      destinationName: string;
      mode: TransportMode;
      operator: string;
      farePhp: number;
      distanceKm: number;
      date: string;
      time: string;
      ticketCode: string;
      seatNumber: string;
      notes: string;
      visitConfirmed: boolean;
    }) => {
      const nowIso = new Date().toISOString();
      const ticketId = `tkt-${Date.now()}`;
      const journeyId = `jrn-${Date.now() + 1}`;
      const proof = mintSimulatedTicketProof(params.ticketCode, state.profile.walletAddress, nowIso);

      const scannedTicket: Ticket = {
        id: ticketId,
        ticketCode: params.ticketCode,
        routeId: 'scanned-official',
        originId: params.originId,
        originName: params.originName,
        destinationId: params.destinationId,
        destinationName: params.destinationName,
        mode: params.mode,
        operator: params.operator,
        departureDate: params.date,
        departureTime: params.time,
        passengers: 1,
        unitFarePhp: params.farePhp,
        totalFarePhp: params.farePhp,
        status: 'used',
        seatNumbers: [params.seatNumber || 'Open'],
        purchasedAt: nowIso,
        validatedAt: nowIso,
        refundStatus: 'none',
        linkedJourneyId: journeyId,
        ownerAddress: state.profile.walletAddress,
        ownerName: state.profile.name,
        blockchain: proof,
      };

      const scannedJourney: Journey = {
        id: journeyId,
        originId: params.originId,
        originName: params.originName,
        destinationId: params.destinationId,
        destinationName: params.destinationName,
        mode: params.mode,
        operator: params.operator,
        farePhp: params.farePhp,
        distanceKm: params.distanceKm,
        date: params.date,
        time: params.time,
        status: 'completed',
        linkedTicketId: ticketId,
        expenseSource: 'ticket',
        notes: params.notes,
        visitConfirmed: params.visitConfirmed,
      };

      setState((prev) => ({
        ...prev,
        tickets: [scannedTicket, ...prev.tickets],
        journeys: [scannedJourney, ...prev.journeys],
        destinations: params.visitConfirmed
          ? prev.destinations.map((d) =>
              d.id === params.destinationId
                ? {
                    ...d,
                    visited: true,
                    visitedConfirmedAt: d.visitedConfirmedAt || params.date,
                    wishlist: false,
                  }
                : d
            )
          : prev.destinations,
      }));

      recordChainEvent(
        'TICKET_SCANNED',
        `Scanned ticket ${params.ticketCode} · ${params.originName} → ${params.destinationName}`,
        `${params.ticketCode}|PHP${params.farePhp}`
      );

      pushToast({
        title: `Official ticket saved: ${params.originName} → ${params.destinationName}`,
        description: 'Added to My Tickets & My Trips with a SHA-256 tamper-proof stamp.',
        variant: 'success',
      });
    },
    [state.profile.walletAddress, state.profile.name, pushToast, recordChainEvent]
  );

  const confirmPendingTicket = useCallback(
    (ticketId: string) => {
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: 'confirmed',
                blockchain: {
                  ...t.blockchain,
                  status: 'verified',
                  verifiedAt: new Date().toISOString(),
                },
              }
            : t
        ),
      }));
      pushToast({
        title: 'Ticket confirmed on simulated ledger',
        variant: 'success',
      });
    },
    [pushToast]
  );

  const validateAndBoardTicket = useCallback(
    (ticketId: string, alsoLogJourney: boolean) => {
      const ticket = state.tickets.find((t) => t.id === ticketId);
      if (!ticket) return;
      const route = state.availableRoutes.find((r) => r.id === ticket.routeId);
      const nowIso = new Date().toISOString();
      const newJourneyId = alsoLogJourney ? `jrn-${Date.now()}` : ticket.linkedJourneyId;

      setState((prev) => {
        const updatedTickets = prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: 'used' as const,
                validatedAt: nowIso,
                linkedJourneyId: newJourneyId,
                blockchain: { ...t.blockchain, status: 'verified' as const },
              }
            : t
        );

        let updatedJourneys = prev.journeys;
        if (alsoLogJourney && !ticket.linkedJourneyId) {
          const j: Journey = {
            id: newJourneyId!,
            originId: ticket.originId,
            originName: ticket.originName,
            destinationId: ticket.destinationId,
            destinationName: ticket.destinationName,
            mode: ticket.mode,
            operator: ticket.operator,
            farePhp: ticket.totalFarePhp,
            distanceKm: route?.distanceKm ?? 120,
            date: ticket.departureDate,
            time: ticket.departureTime,
            status: 'completed',
            linkedTicketId: ticket.id,
            expenseSource: 'ticket',
            notes: `Boarded using Larga digital ticket ${ticket.ticketCode} (simulated on-chain verification).`,
            visitConfirmed: false,
          };
          updatedJourneys = [j, ...prev.journeys];
        }

        return {
          ...prev,
          tickets: updatedTickets,
          journeys: updatedJourneys,
        };
      });

      recordChainEvent(
        'TICKET_BOARDED',
        `Boarded ${ticket.ticketCode} · ${ticket.originName} → ${ticket.destinationName}`,
        `${ticket.ticketCode}|BOARDED`
      );

      pushToast({
        title: `Ticket ${ticket.ticketCode} validated & boarded`,
        description: alsoLogJourney
          ? 'Linked journey created without duplicating fare in analytics. Confirm visit on Explore Map if you stayed!'
          : 'Ticket marked as used.',
        variant: 'success',
      });
    },
    [state.tickets, state.availableRoutes, pushToast, recordChainEvent]
  );

  const requestRefundTicket = useCallback(
    (ticketId: string) => {
      const target = state.tickets.find((t) => t.id === ticketId);
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? { ...t, status: 'refunded', refundStatus: 'processed' }
            : t
        ),
      }));
      if (target) {
        recordChainEvent(
          'TICKET_REFUNDED',
          `Refunded ${target.ticketCode} · ${target.originName} → ${target.destinationName}`,
          `${target.ticketCode}|REFUNDED`
        );
      }
      pushToast({
        title: 'Ticket refund recorded',
        description: 'Fare excluded from active spending analytics.',
        variant: 'info',
      });
    },
    [state.tickets, pushToast, recordChainEvent]
  );

  const addFriendByHandle = useCallback(
    (name: string, username: string, location: string) => {
      const cleanHandle = username.startsWith('@') ? username : `@${username}`;
      const initials = name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const newFriend: Friend = {
        id: `fr-${Date.now()}`,
        name,
        username: cleanHandle,
        avatarInitials: initials || 'TR',
        bio: 'Larga traveler connected via friend invite.',
        location: location || 'Philippines',
        status: 'friend',
        shareSettings: { showMap: true, showStats: true, showRecentActivity: true },
        visitedDestinationIds: ['davao-city', 'cebu-city', 'manila', 'iloilo-city'],
        totalJourneys: 9,
        totalDistanceKm: 2150,
        favoriteMode: 'bus',
        unlockedAchievementIds: ['ach-first-journey'],
        recentActivity: [
          { id: `fa-${Date.now()}`, text: 'Connected with you on Larga', date: new Date().toISOString().slice(0, 10) },
        ],
      };
      setState((prev) => ({
        ...prev,
        friends: [newFriend, ...prev.friends],
      }));
      pushToast({ title: `Added ${name} to friends`, variant: 'success' });
    },
    [pushToast]
  );

  const acceptFriendRequest = useCallback(
    (friendId: string) => {
      setState((prev) => ({
        ...prev,
        friends: prev.friends.map((f) =>
          f.id === friendId ? { ...f, status: 'friend' } : f
        ),
      }));
      pushToast({ title: 'Friend request accepted', variant: 'success' });
    },
    [pushToast]
  );

  const removeFriend = useCallback(
    (friendId: string) => {
      setState((prev) => ({
        ...prev,
        friends: prev.friends.filter((f) => f.id !== friendId),
      }));
      pushToast({ title: 'Friend removed', variant: 'info' });
    },
    [pushToast]
  );

  const createSharedTrip = useCallback(
    (trip: Omit<SharedTrip, 'id' | 'createdBy'>) => {
      setState((prev) => ({
        ...prev,
        sharedTrips: [
          { ...trip, id: `st-${Date.now()}`, createdBy: prev.profile.name },
          ...prev.sharedTrips,
        ],
      }));
      pushToast({ title: `Shared trip created: ${trip.title}`, variant: 'success' });
    },
    [pushToast]
  );

  const toggleJoinChallenge = useCallback(
    (challengeId: string) => {
      setState((prev) => ({
        ...prev,
        challenges: prev.challenges.map((c) =>
          c.id === challengeId ? { ...c, joined: !c.joined } : c
        ),
      }));
      pushToast({ title: 'Challenge participation updated', variant: 'info' });
    },
    [pushToast]
  );

  const focusDestinationOnMap = useCallback((destinationId: string) => {
    setFocusedDestinationId(destinationId);
    setExploreInitialTab('map');
    setActivePage('explore');
  }, []);

  const navigatePage = useCallback((page: PageId) => {
    if (page === 'discovery') {
      setExploreInitialTab('discover');
      setActivePage('explore');
      return;
    }
    setActivePage(page);
  }, []);

  const clearFocusedDestination = useCallback(() => {
    setFocusedDestinationId(null);
  }, []);

  const openLogTripModal = useCallback(() => {
    setPendingOpenLogTrip(true);
    setActivePage('journeys');
  }, []);

  const clearPendingOpenLogTrip = useCallback(() => {
    setPendingOpenLogTrip(false);
  }, []);

  return (
    <LargaContext.Provider
      value={{
        state,
        metrics,
        activePage,
        setActivePage: navigatePage,
        focusedDestinationId,
        focusDestinationOnMap,
        clearFocusedDestination,
        exploreInitialTab,
        setExploreInitialTab,
        pendingOpenLogTrip,
        openLogTripModal,
        clearPendingOpenLogTrip,
        toasts,
        pushToast,
        dismissToast,
        setTheme,
        updateSettings,
        updateProfile,
        toggleWalletConnection,
        connectMetaMaskPolygon,
        resetDemoData,
        confirmVisit,
        toggleWishlist,
        addCustomDestination,
        addPlannedTrip,
        removePlannedTrip,
        addJourney,
        updateJourney,
        deleteJourney,
        purchaseTicket,
        saveScannedTicketAndTrip,
        validateAndBoardTicket,
        requestRefundTicket,
        confirmPendingTicket,
        addFriendByHandle,
        acceptFriendRequest,
        removeFriend,
        createSharedTrip,
        toggleJoinChallenge,
      }}
    >
      {children}
    </LargaContext.Provider>
  );
};

export function useLarga(): LargaContextValue {
  const ctx = useContext(LargaContext);
  if (!ctx) throw new Error('useLarga must be used inside LargaProvider');
  return ctx;
}
