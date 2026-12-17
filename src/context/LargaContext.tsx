import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import type {
  AchievementMetric,
  AppSettings,
  AvailableRoute,
  CurrencyCode,
  Destination,
  Friend,
  Journey,
  LargaBlock,
  LargaBlockEventType,
  LargaNotification,
  LargaState,
  NotificationCategory,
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
import { connectPolygonWallet, type EthereumProvider } from '../utils/polygonClient';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  loadOrProvisionCloudState,
  pushCloudTravelerState,
  type CloudSyncStatus,
} from '../services/cloudSync';
import {
  createDemoAccountRecord,
  createFreshStateForNewAccount,
  DEMO_ACCOUNT_ID,
  getAccountStateStorageKey,
  hashPassword,
  loadAccounts,
  loadActiveAccountId,
  loadStateForAccount,
  saveAccounts,
  saveActiveAccountId,
  saveStateForAccount,
  type LargaAccount,
} from '../utils/accounts';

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
  wipeAllTravelData: () => void;
  importOpenTransitRoutes: (routes: AvailableRoute[]) => void;

  // Destinations
  confirmVisit: (destinationId: string, visited: boolean) => void;
  toggleWishlist: (destinationId: string) => void;
  addCustomDestination: (dest: Destination) => void;
  updateCustomDestination: (id: string, patch: Partial<Destination>) => void;
  removeCustomDestination: (id: string) => void;
  addPlannedTrip: (trip: Omit<PlannedTrip, 'id'>) => void;
  updatePlannedTrip: (id: string, patch: Partial<PlannedTrip>) => void;
  removePlannedTrip: (id: string) => void;

  // Journeys
  addJourney: (journey: Omit<Journey, 'id'>) => void;
  updateJourney: (id: string, patch: Partial<Journey>) => void;
  deleteJourney: (id: string) => void;
  duplicateJourney: (id: string) => void;

  // Tickets
  purchaseTicket: (params: {
    routeId: string;
    departureDate: string;
    departureTime: string;
    passengers: number;
    reverse?: boolean;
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
  archiveTicket: (ticketId: string) => void;
  transferTicketToFriend: (ticketId: string, friendId: string) => void;

  // Friends & Social
  addFriendByHandle: (name: string, username: string, location: string) => void;
  acceptFriendRequest: (friendId: string) => void;
  removeFriend: (friendId: string) => void;
  createSharedTrip: (trip: Omit<SharedTrip, 'id' | 'createdBy'>) => void;
  updateSharedTrip: (id: string, patch: Partial<SharedTrip>) => void;
  deleteSharedTrip: (id: string) => void;

  // Challenges
  toggleJoinChallenge: (challengeId: string) => void;

  // Accounts & Authentication
  accounts: LargaAccount[];
  currentAccount: LargaAccount | null;
  isAuthenticated: boolean;
  authScreenMode: 'login' | 'signup';
  openAuthScreen: (mode?: 'login' | 'signup') => void;
  loginWithCredentials: (
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  loginAsDemo: () => void;
  loginWithPolygonWallet: (
    selectedProvider?: EthereumProvider,
    walletLabel?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (params: {
    name: string;
    email: string;
    username: string;
    password: string;
    homeCity: string;
    currency: CurrencyCode;
    monthlyBudgetPhp: number;
    includeSampleTrips: boolean;
  }) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  switchAccount: (accountId: string) => void;
  signOut: () => void;
  isCloudEnabled: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  syncNow: () => Promise<void>;
  passportTransition: PassportTransitionState | null;
  startSwitchAccountTransition: (account: LargaAccount) => void;
  startSignOutTransition: () => void;
  clearPassportTransition: () => void;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteCurrentAccount: () => void;
  removeSavedAccount: (accountId: string) => void;

  // Notifications & Backup Portability
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearAllNotifications: () => void;
  exportAccountBackup: () => string;
  importAccountBackup: (rawJson: string) => { ok: boolean; error?: string };
}

export interface PassportTransitionState {
  mode: 'switch' | 'signout';
  targetAccountId?: string;
  targetName: string;
  targetHandle: string;
  targetAvatarUrl?: string;
  targetInitials: string;
  ready?: boolean;
}

const LargaContext = createContext<LargaContextValue | null>(null);

export const LargaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accounts, setAccounts] = useState<LargaAccount[]>(() => loadAccounts());
  const [activeAccountId, setActiveAccountId] = useState<string | null>(() => {
    const initialAccounts = loadAccounts();
    const savedId = loadActiveAccountId();
    if (!savedId) return null;
    return initialAccounts.some((a) => a.id === savedId) ? savedId : initialAccounts[0]?.id ?? null;
  });
  const [authScreenMode, setAuthScreenMode] = useState<'login' | 'signup'>('login');

  const currentAccount = useMemo(
    () => (activeAccountId ? accounts.find((a) => a.id === activeAccountId) ?? null : null),
    [accounts, activeAccountId]
  );
  const isAuthenticated = Boolean(currentAccount);

  const [state, setState] = useState<LargaState>(() => {
    const initialAccounts = loadAccounts();
    const savedId = loadActiveAccountId();
    const target =
      (savedId ? initialAccounts.find((a) => a.id === savedId) : null) || initialAccounts[0];
    return target ? loadStateForAccount(target) : createInitialState();
  });
  const [activePage, setActivePage] = useState<PageId>('scan');
  const [focusedDestinationId, setFocusedDestinationId] = useState<string | null>(null);
  const [exploreInitialTab, setExploreInitialTab] = useState<'map' | 'discover'>('map');
  const [pendingOpenLogTrip, setPendingOpenLogTrip] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const oauthReturnRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      isSupabaseConfigured &&
      /(access_token=|refresh_token=|code=|provider_token=)/i.test(
        `${window.location.search}${window.location.hash}`
      )
  );
  const [passportTransition, setPassportTransition] = useState<PassportTransitionState | null>(() =>
    oauthReturnRef.current
      ? {
          mode: 'switch',
          targetName: 'Signing in with Google',
          targetHandle: 'Loading Cloud Passport',
          targetInitials: 'G',
          ready: false,
        }
      : null
  );
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(
    isSupabaseConfigured ? 'idle' : 'offline'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const hydratingCloudRef = useRef(false);
  const pendingCloudBootstrapRef = useRef<LargaState | null>(null);

  const inferNotificationCategory = (
    title: string,
    description?: string
  ): NotificationCategory => {
    const text = `${title} ${description || ''}`.toLowerCase();
    if (/ticket|boarding|refund|pass|transfer|scan/.test(text)) return 'ticket';
    if (/badge|achievement|challenge|xp|level/.test(text)) return 'badge';
    if (/friend|shared trip|request/.test(text)) return 'friend';
    if (/budget|spend|fare|csv/.test(text)) return 'budget';
    return 'system';
  };

  const pushToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);

    const category = inferNotificationCategory(toast.title, toast.description);
    const notif: LargaNotification = {
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: toast.title,
      description: toast.description,
      category,
      variant: toast.variant,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setState((prev) => ({
      ...prev,
      notifications: [notif, ...(prev.notifications || [])].slice(0, 40),
    }));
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

  // Persist accounts registry & active session
  useEffect(() => {
    saveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    saveActiveAccountId(activeAccountId);
  }, [activeAccountId]);

  // Persist current account state to its isolated localStorage slot
  useEffect(() => {
    if (!activeAccountId) return;
    saveStateForAccount(activeAccountId, state);
  }, [activeAccountId, state]);

  // Listen to Supabase Auth session changes (Google OAuth redirects, email sign-in, token refresh)
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;
    let cancelled = false;

    const hydrateFromSupabaseUser = async (
      user: import('@supabase/supabase-js').User,
      announceSignIn: boolean
    ) => {
      try {
        setSyncStatus('syncing');
        const bootstrapState = pendingCloudBootstrapRef.current || undefined;
        pendingCloudBootstrapRef.current = null;
        const { account, state: cloudState, isFirstSignIn, syncedAt } =
          await loadOrProvisionCloudState(user, bootstrapState);
        if (cancelled) return;

        hydratingCloudRef.current = true;
        saveStateForAccount(account.id, cloudState);
        setAccounts((prev) => {
          const exists = prev.some((a) => a.id === account.id);
          return exists
            ? prev.map((a) => (a.id === account.id ? { ...a, ...account } : a))
            : [account, ...prev];
        });
        setState(cloudState);
        setActiveAccountId(account.id);
        setSyncStatus('synced');
        setLastSyncedAt(syncedAt || new Date().toISOString());

        const isOAuthReturn = oauthReturnRef.current;
        oauthReturnRef.current = false;

        if (announceSignIn || isOAuthReturn) {
          setActivePage('dashboard');
        }
        if (isOAuthReturn) {
          // Reveal the real traveler on the boarding card, then release the overlay onto Home
          setPassportTransition((prev) =>
            prev
              ? {
                  ...prev,
                  targetName: account.name,
                  targetHandle: account.username,
                  targetAvatarUrl: account.avatarUrl,
                  targetInitials: account.avatarInitials,
                  ready: true,
                }
              : prev
          );
        }
        if (window.location.hash || /code=/.test(window.location.search)) {
          window.history?.replaceState?.(null, '', window.location.pathname);
        }

        if (announceSignIn) {
          pushToast({
            title: isFirstSignIn
              ? `Welcome to Larga, ${account.name}!`
              : `Welcome back, ${account.name}`,
            description:
              account.authProvider === 'google'
                ? 'Signed in with Google · Cloud Passport synced.'
                : 'Signed in · Cloud Passport synced.',
            variant: 'success',
          });
        }
      } catch (err) {
        if (!cancelled) {
          setSyncStatus('error');
          oauthReturnRef.current = false;
          setPassportTransition((prev) => (prev ? { ...prev, ready: true } : prev));
          pushToast({
            title: 'Cloud sync paused',
            description:
              err instanceof Error
                ? err.message
                : 'Could not reach Supabase right now. Working from local cache.',
            variant: 'warning',
          });
        }
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session?.user) {
        void hydrateFromSupabaseUser(data.session.user, false);
      } else if (oauthReturnRef.current) {
        // OAuth return without a session (cancelled/failed): release the overlay back to Login
        window.setTimeout(() => {
          if (oauthReturnRef.current) {
            oauthReturnRef.current = false;
            setPassportTransition((prev) => (prev ? { ...prev, ready: true } : prev));
          }
        }, 2500);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === 'SIGNED_IN' && session?.user) {
        void hydrateFromSupabaseUser(session.user, true);
      } else if (event === 'SIGNED_OUT') {
        setSyncStatus('idle');
        setLastSyncedAt(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [pushToast]);

  // Debounced auto-sync to Supabase Postgres whenever a cloud-linked account's state changes
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;
    if (!currentAccount?.supabaseUserId) return;
    if (hydratingCloudRef.current) {
      hydratingCloudRef.current = false;
      return;
    }

    const userId = currentAccount.supabaseUserId;
    const acctSnapshot = currentAccount;
    setSyncStatus('syncing');

    const timer = window.setTimeout(async () => {
      try {
        const syncedAt = await pushCloudTravelerState(userId, acctSnapshot, state);
        setSyncStatus('synced');
        if (syncedAt) setLastSyncedAt(syncedAt);
      } catch {
        setSyncStatus('error');
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [currentAccount, state]);

  // Initialize real SHA-256 Genesis (+ demo blocks only if account has sample data)
  useEffect(() => {
    if (state.ledgerBlocks && state.ledgerBlocks.length > 0) return;
    let cancelled = false;
    (async () => {
      let chain: LargaBlock[] = [await createGenesisBlock(state.profile.walletAddress)];
      if (state.tickets.length > 0 || state.journeys.length > 0) {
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
      }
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
  }, [state.ledgerBlocks, state.profile.walletAddress, state.tickets.length, state.journeys.length]);

  // Seed starter notifications once if undefined
  useEffect(() => {
    if (state.notifications !== undefined) return;
    const now = new Date().toISOString();
    const starters: LargaNotification[] = [
      {
        id: 'ntf-seed-1',
        title: 'Tamper-Proof Travel Chain Active',
        description: 'Your tickets, visits, and badges are automatically sealed with SHA-256.',
        category: 'system',
        variant: 'success',
        createdAt: now,
        read: false,
      },
      ...(state.tickets.length > 0
        ? [
            {
              id: 'ntf-seed-2',
              title: `Boarding Pass ${state.tickets[0].ticketCode} Ready`,
              description: `${state.tickets[0].originName} → ${state.tickets[0].destinationName}`,
              category: 'ticket' as const,
              variant: 'info' as const,
              createdAt: now,
              read: false,
            },
          ]
        : []),
    ];
    setState((prev) => (prev.notifications !== undefined ? prev : { ...prev, notifications: starters }));
  }, [state.notifications, state.tickets]);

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
      newlyUnlocked.forEach((id) => {
        const def = ACHIEVEMENT_DEFS.find((d) => d.id === id);
        if (def) {
          recordChainEvent(
            'BADGE_STAMPED',
            `Badge stamped · ${def.title} (${def.badgeCode})`,
            `BADGE-${def.badgeCode}|${today}`
          );
        }
      });
      if (state.settings.notifications.achievementUnlocks) {
        const firstDef = ACHIEVEMENT_DEFS.find((d) => d.id === newlyUnlocked[0]);
        if (firstDef) {
          pushToast({
            title: `Achievement Unlocked: ${firstDef.title}`,
            description: `+${firstDef.xp} XP · Stamped onto your SHA-256 Travel Chain.`,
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

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      if (activeAccountId) {
        setAccounts((prev) =>
          prev.map((a) =>
            a.id === activeAccountId
              ? {
                  ...a,
                  name: patch.name ?? a.name,
                  username: patch.username ?? a.username,
                  homeCity: patch.homeCity ?? a.homeCity,
                  avatarInitials: patch.avatarInitials ?? a.avatarInitials,
                  avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : a.avatarUrl,
                  walletAddress: patch.walletAddress ?? a.walletAddress,
                }
              : a
          )
        );
      }
      pushToast({ title: 'Profile updated', variant: 'success' });
    },
    [activeAccountId, pushToast]
  );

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
    localStorage.removeItem(getAccountStateStorageKey(activeAccountId || DEMO_ACCOUNT_ID));
    setState(createInitialState());
    pushToast({
      title: 'Demo data restored',
      description: 'All Philippine sample journeys, tickets, and destinations have been reset.',
      variant: 'info',
    });
  }, [activeAccountId, pushToast]);

  const wipeAllTravelData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) => ({
        ...d,
        visited: false,
        visitedConfirmedAt: undefined,
        wishlist: false,
      })),
      journeys: [],
      tickets: [],
      plannedTrips: [],
      sharedTrips: [],
      unlockedAchievementDates: {},
      ledgerBlocks: [],
    }));
    pushToast({
      title: 'All travel data deleted',
      description: 'Trips, tickets, visited stamps, and chain history have been wiped from this account.',
      variant: 'warning',
    });
  }, [pushToast]);

  const importOpenTransitRoutes = useCallback(
    (routes: AvailableRoute[]) => {
      if (routes.length === 0) return;
      setState((prev) => ({
        ...prev,
        availableRoutes: [...routes, ...prev.availableRoutes],
      }));
      pushToast({
        title: `Imported ${routes.length} open transit routes`,
        description: 'Now available in Tickets → Book Routes with community source credit.',
        variant: 'success',
      });
    },
    [pushToast]
  );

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

  const updateCustomDestination = useCallback(
    (id: string, patch: Partial<Destination>) => {
      setState((prev) => ({
        ...prev,
        destinations: prev.destinations.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
      pushToast({ title: 'Pinned place updated', variant: 'success' });
    },
    [pushToast]
  );

  const removeCustomDestination = useCallback(
    (id: string) => {
      const target = state.destinations.find((d) => d.id === id);
      setState((prev) => ({
        ...prev,
        destinations: prev.destinations.filter((d) => d.id !== id),
        plannedTrips: prev.plannedTrips.filter((p) => p.destinationId !== id),
      }));
      pushToast({
        title: target ? `Removed ${target.name}` : 'Pinned place removed',
        description: 'Deleted from your Discover list and Explore map.',
        variant: 'info',
      });
    },
    [state.destinations, pushToast]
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

  const updatePlannedTrip = useCallback(
    (id: string, patch: Partial<PlannedTrip>) => {
      setState((prev) => ({
        ...prev,
        plannedTrips: prev.plannedTrips.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      pushToast({ title: 'Planned trip updated', variant: 'success' });
    },
    [pushToast]
  );

  const removePlannedTrip = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannedTrips: prev.plannedTrips.filter((p) => p.id !== id),
    }));
  }, []);

  const duplicateJourney = useCallback(
    (id: string) => {
      const src = state.journeys.find((j) => j.id === id);
      if (!src) return;
      const today = new Date().toISOString().slice(0, 10);
      const copy: Journey = {
        ...src,
        id: `jrn-${Date.now()}`,
        date: today,
        linkedTicketId: undefined,
        expenseSource: 'manual',
      };
      setState((prev) => ({ ...prev, journeys: [copy, ...prev.journeys] }));
      pushToast({
        title: `Repeated ride: ${src.originName} → ${src.destinationName}`,
        description: `Logged for ${today} in My Trips.`,
        variant: 'success',
      });
    },
    [state.journeys, pushToast]
  );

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
      reverse?: boolean;
    }): Ticket | null => {
      const route = state.availableRoutes.find((r) => r.id === params.routeId);
      if (!route) return null;

      const origId = params.reverse ? route.destinationId : route.originId;
      const origName = params.reverse ? route.destinationName : route.originName;
      const destId = params.reverse ? route.originId : route.destinationId;
      const destName = params.reverse ? route.originName : route.destinationName;

      const nowIso = new Date().toISOString();
      const codeNum = Math.floor(1000 + Math.random() * 8999);
      const ticketCode = `LRG-2026-${codeNum}`;
      const seats = Array.from({ length: params.passengers }, (_, i) => `${10 + i}${['A', 'B', 'C', 'D'][i % 4]}`);
      const proof = mintSimulatedTicketProof(ticketCode, state.profile.walletAddress, nowIso);

      const ticket: Ticket = {
        id: `tkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ticketCode,
        routeId: route.id,
        originId: origId,
        originName: origName,
        destinationId: destId,
        destinationName: destName,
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
        `Ticket ${ticketCode} · ${origName} → ${destName}`,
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

  const archiveTicket = useCallback(
    (ticketId: string) => {
      const target = state.tickets.find((t) => t.id === ticketId);
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.filter((t) => t.id !== ticketId),
      }));
      pushToast({
        title: target ? `Archived ${target.ticketCode}` : 'Ticket archived',
        description: 'Removed from wallet list. Its SHA-256 chain proof remains intact.',
        variant: 'info',
      });
    },
    [state.tickets, pushToast]
  );

  const transferTicketToFriend = useCallback(
    (ticketId: string, friendId: string) => {
      const ticket = state.tickets.find((t) => t.id === ticketId);
      const friend = state.friends.find((f) => f.id === friendId);
      if (!ticket || !friend) return;
      const recipientAddress = `0x${friend.id.replace(/[^a-f0-9]/gi, '').padEnd(40, '7').slice(0, 40)}`;
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                ownerName: friend.name,
                ownerAddress: recipientAddress,
                status: 'used',
              }
            : t
        ),
      }));
      recordChainEvent(
        'TICKET_ISSUED',
        `Transferred ${ticket.ticketCode} to ${friend.name} (${friend.username})`,
        `${ticket.ticketCode}|TRANSFER|${friend.username}`
      );
      pushToast({
        title: `Transferred ${ticket.ticketCode} to ${friend.name}`,
        description: 'Transfer stamped onto your SHA-256 Travel Chain.',
        variant: 'success',
      });
    },
    [state.tickets, state.friends, pushToast, recordChainEvent]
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

  const updateSharedTrip = useCallback(
    (id: string, patch: Partial<SharedTrip>) => {
      setState((prev) => ({
        ...prev,
        sharedTrips: prev.sharedTrips.map((st) => (st.id === id ? { ...st, ...patch } : st)),
      }));
      pushToast({ title: 'Shared trip updated', variant: 'success' });
    },
    [pushToast]
  );

  const deleteSharedTrip = useCallback(
    (id: string) => {
      const target = state.sharedTrips.find((st) => st.id === id);
      setState((prev) => ({
        ...prev,
        sharedTrips: prev.sharedTrips.filter((st) => st.id !== id),
      }));
      pushToast({
        title: target ? `Deleted shared trip "${target.title}"` : 'Shared trip deleted',
        variant: 'info',
      });
    },
    [state.sharedTrips, pushToast]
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

  // --- Accounts & Multi-User Authentication ---
  const openAuthScreen = useCallback((mode: 'login' | 'signup' = 'login') => {
    setAuthScreenMode(mode);
    setActiveAccountId(null);
  }, []);

  const switchAccount = useCallback(
    (accountId: string) => {
      const target = accounts.find((a) => a.id === accountId);
      if (!target) return;
      const loaded = loadStateForAccount(target);
      setState(loaded);
      setActiveAccountId(target.id);
      setActivePage('dashboard');
      pushToast({
        title: `Switched to ${target.name}`,
        description: `${target.username} · Travel Passport loaded.`,
        variant: 'success',
      });
    },
    [accounts, pushToast]
  );

  const loginAsDemo = useCallback(() => {
    let demo = accounts.find((a) => a.id === DEMO_ACCOUNT_ID);
    if (!demo) {
      demo = createDemoAccountRecord();
      setAccounts((prev) => [demo!, ...prev]);
    }
    const loaded = loadStateForAccount(demo);
    setState(loaded);
    setActiveAccountId(demo.id);
    setActivePage('dashboard');
    pushToast({
      title: `Welcome back, ${demo.name}`,
      description: 'Signed into Demo Traveler account.',
      variant: 'success',
    });
  }, [accounts, pushToast]);

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error:
          'Supabase is not configured yet. Copy .env.example to .env.local and add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }
    try {
      sessionStorage.setItem('larga_skip_intro_once', '1');
    } catch {
      // ignore
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!supabase || !isSupabaseConfigured) {
        return {
          ok: false,
          error:
            'Email password reset requires Supabase Auth. Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env.local.',
        };
      }
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: getAuthRedirectUrl(),
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      pushToast({
        title: 'Password reset email sent',
        description: `Check ${cleanEmail} for your Larga password reset link.`,
        variant: 'success',
      });
      return { ok: true };
    },
    [pushToast]
  );

  const loginWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanId = identifier.trim().toLowerCase();
      if (!cleanId || !password) {
        return { ok: false, error: 'Please enter your email or @username and password.' };
      }

      // Try real Supabase Email/Password sign-in first when configured (excluding local Demo)
      if (supabase && isSupabaseConfigured && cleanId.includes('@') && cleanId !== 'paulo@larga.ph') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanId,
          password,
        });
        if (!error && data.user) {
          return { ok: true };
        }
        const hasLocal = accounts.some((a) => a.email.toLowerCase() === cleanId);
        if (!hasLocal && error) {
          return { ok: false, error: error.message };
        }
      }

      const match = accounts.find(
        (a) =>
          a.email.toLowerCase() === cleanId ||
          a.username.toLowerCase() === cleanId ||
          a.username.toLowerCase() === `@${cleanId}`
      );
      if (!match) {
        return {
          ok: false,
          error: 'No account found with that email or username.',
        };
      }

      const demoDefaultValid =
        match.isDemo && match.passwordHash === 'demo-paulo-default' && password === 'larga2026';
      const hashed = await hashPassword(password, match.email);
      if (!demoDefaultValid && hashed !== match.passwordHash) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }

      const loaded = loadStateForAccount(match);
      setState(loaded);
      setActiveAccountId(match.id);
      setActivePage('dashboard');
      pushToast({
        title: `Welcome back, ${match.name}`,
        description: `Signed in as ${match.username}.`,
        variant: 'success',
      });
      return { ok: true };
    },
    [accounts, pushToast]
  );

  const loginWithPolygonWallet = useCallback(
    async (
      selectedProvider?: EthereumProvider,
      walletLabel?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      try {
        const { address, walletName, networkName } = await connectPolygonWallet(
          selectedProvider,
          walletLabel
        );
        const lower = address.toLowerCase();
        const existing = accounts.find((a) => a.walletAddress?.toLowerCase() === lower);
        if (existing) {
          const loaded = loadStateForAccount(existing);
          setState(loaded);
          setActiveAccountId(existing.id);
          setActivePage('dashboard');
          pushToast({
            title: `Signed in with ${walletName}`,
            description: `${existing.name} (${address.slice(0, 6)}...${address.slice(-4)}) · ${networkName}`,
            variant: 'success',
          });
          return { ok: true };
        }

        // Auto-provision a new Web3 traveler account linked to this Polygon address
        const shortTag = address.slice(2, 6).toLowerCase();
        const newAcct: LargaAccount = {
          id: `acct-wallet-${Date.now()}`,
          name: `Traveler ${shortTag.toUpperCase()}`,
          username: `@larga_${shortTag}`,
          email: `${shortTag}@polygon.larga.ph`,
          homeCity: 'Manila',
          avatarInitials: shortTag.slice(0, 2).toUpperCase(),
          passwordHash: await hashPassword(address, `${shortTag}@polygon.larga.ph`),
          walletAddress: address,
          authProvider: 'wallet',
          createdAt: new Date().toISOString(),
        };
        const freshState = createFreshStateForNewAccount({
          name: newAcct.name,
          username: newAcct.username,
          homeCity: newAcct.homeCity,
          walletAddress: address,
          currency: 'PHP',
          monthlyBudgetPhp: 5000,
          includeSampleTrips: false,
        });
        saveStateForAccount(newAcct.id, freshState);
        setAccounts((prev) => [newAcct, ...prev]);
        setState(freshState);
        setActiveAccountId(newAcct.id);
        setActivePage('dashboard');
        pushToast({
          title: `${walletName} connected`,
          description: `Linked ${address.slice(0, 6)}...${address.slice(-4)} on ${networkName}.`,
          variant: 'success',
        });
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No Web3 wallet detected. Install MetaMask, Coinbase Wallet, Rabby, or Phantom — or sign in with Google.';
        return { ok: false, error: msg };
      }
    },
    [accounts, pushToast]
  );

  const registerAccount = useCallback(
    async (params: {
      name: string;
      email: string;
      username: string;
      password: string;
      homeCity: string;
      currency: CurrencyCode;
      monthlyBudgetPhp: number;
      includeSampleTrips: boolean;
    }): Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
      const cleanName = params.name.trim();
      const cleanEmail = params.email.trim().toLowerCase();
      const rawUser = params.username.trim().replace(/^@+/, '').toLowerCase();
      const cleanUsername = `@${rawUser || cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'traveler'}`;

      if (!cleanName || !cleanEmail || !params.password) {
        return { ok: false, error: 'Name, email, and password are required.' };
      }
      if (params.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters long.' };
      }

      const freshState = createFreshStateForNewAccount({
        name: cleanName,
        username: cleanUsername,
        homeCity: params.homeCity.trim() || 'Manila',
        currency: params.currency,
        monthlyBudgetPhp: params.monthlyBudgetPhp,
        includeSampleTrips: params.includeSampleTrips,
      });

      // Use real Supabase Auth when configured
      if (supabase && isSupabaseConfigured) {
        pendingCloudBootstrapRef.current = freshState;
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: params.password,
          options: {
            emailRedirectTo: getAuthRedirectUrl(),
            data: {
              full_name: cleanName,
              username: cleanUsername,
              home_city: params.homeCity.trim() || 'Manila',
            },
          },
        });
        if (error) {
          pendingCloudBootstrapRef.current = null;
          return { ok: false, error: error.message };
        }
        if (!data.session) {
          pendingCloudBootstrapRef.current = null;
          pushToast({
            title: 'Confirm your email',
            description: `We sent a verification link to ${cleanEmail}. Confirm it to activate your Cloud Passport.`,
            variant: 'info',
          });
          return { ok: true, needsEmailConfirmation: true };
        }
        return { ok: true };
      }

      if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists on this device.' };
      }
      if (accounts.some((a) => a.username.toLowerCase() === cleanUsername)) {
        return { ok: false, error: `Username ${cleanUsername} is already taken.` };
      }

      const newAcct: LargaAccount = {
        id: `acct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        homeCity: params.homeCity.trim() || 'Manila',
        avatarInitials: freshState.profile.avatarInitials,
        passwordHash: await hashPassword(params.password, cleanEmail),
        walletAddress: freshState.profile.walletAddress,
        authProvider: 'local',
        createdAt: new Date().toISOString(),
      };

      saveStateForAccount(newAcct.id, freshState);
      setAccounts((prev) => [...prev, newAcct]);
      setState(freshState);
      setActiveAccountId(newAcct.id);
      setActivePage('dashboard');
      pushToast({
        title: `Welcome to Larga, ${cleanName}!`,
        description: `Travel Pass ${freshState.profile.passportId} & SHA-256 Genesis block ready.`,
        variant: 'success',
      });
      return { ok: true };
    },
    [accounts, pushToast]
  );

  const signOut = useCallback(() => {
    if (supabase && isSupabaseConfigured && currentAccount?.supabaseUserId) {
      void supabase.auth.signOut();
    }
    setAuthScreenMode('login');
    setActiveAccountId(null);
    pushToast({
      title: 'Signed out',
      description: currentAccount?.supabaseUserId
        ? 'Your Cloud Passport and SHA-256 Travel Chain are safely synced.'
        : 'Your trips and SHA-256 Travel Chain remain safely saved on this device.',
      variant: 'info',
    });
  }, [currentAccount?.supabaseUserId, pushToast]);

  const syncNow = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured || !currentAccount?.supabaseUserId) {
      pushToast({
        title: 'Local-only account',
        description: 'Sign in with Google or a Supabase email account to enable Cloud Sync.',
        variant: 'info',
      });
      return;
    }
    try {
      setSyncStatus('syncing');
      const syncedAt = await pushCloudTravelerState(
        currentAccount.supabaseUserId,
        currentAccount,
        state
      );
      setSyncStatus('synced');
      if (syncedAt) setLastSyncedAt(syncedAt);
      pushToast({
        title: 'Cloud Passport synced',
        description: 'Your trips, tickets, and SHA-256 Travel Chain are up to date in Supabase.',
        variant: 'success',
      });
    } catch (err) {
      setSyncStatus('error');
      pushToast({
        title: 'Sync failed',
        description: err instanceof Error ? err.message : 'Could not sync to Supabase.',
        variant: 'warning',
      });
    }
  }, [currentAccount, state, pushToast]);

  const startSwitchAccountTransition = useCallback((account: LargaAccount) => {
    setPassportTransition({
      mode: 'switch',
      targetAccountId: account.id,
      targetName: account.name,
      targetHandle: account.username,
      targetAvatarUrl: account.avatarUrl,
      targetInitials: account.avatarInitials,
    });
  }, []);

  const startSignOutTransition = useCallback(() => {
    setPassportTransition({
      mode: 'signout',
      targetName: state.profile.name,
      targetHandle: state.profile.username,
      targetAvatarUrl: state.profile.avatarUrl,
      targetInitials: state.profile.avatarInitials,
    });
  }, [state.profile.name, state.profile.username, state.profile.avatarUrl, state.profile.avatarInitials]);

  const clearPassportTransition = useCallback(() => {
    setPassportTransition(null);
  }, []);

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!currentAccount) return { ok: false, error: 'No active account.' };
      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      if (currentAccount.supabaseUserId && supabase && isSupabaseConfigured) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {
          return { ok: false, error: error.message };
        }
        pushToast({
          title: 'Password updated',
          description: 'Your Supabase account password has been updated.',
          variant: 'success',
        });
        return { ok: true };
      }
      const demoDefaultValid =
        currentAccount.isDemo &&
        currentAccount.passwordHash === 'demo-paulo-default' &&
        currentPassword === 'larga2026';
      const currentHashed = await hashPassword(currentPassword, currentAccount.email);
      if (!demoDefaultValid && currentHashed !== currentAccount.passwordHash) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      const nextHash = await hashPassword(newPassword, currentAccount.email);
      setAccounts((prev) =>
        prev.map((a) => (a.id === currentAccount.id ? { ...a, passwordHash: nextHash } : a))
      );
      pushToast({
        title: 'Password updated',
        description: 'Your new SHA-256 salted password is now active.',
        variant: 'success',
      });
      return { ok: true };
    },
    [currentAccount, pushToast]
  );

  const deleteCurrentAccount = useCallback(() => {
    if (!currentAccount) return;
    const removedName = currentAccount.name;
    const removedId = currentAccount.id;
    try {
      localStorage.removeItem(getAccountStateStorageKey(removedId));
    } catch {
      // ignore
    }
    setAccounts((prev) => prev.filter((a) => a.id !== removedId));
    setAuthScreenMode('login');
    setActiveAccountId(null);
    pushToast({
      title: 'Account deleted',
      description: `${removedName}'s local account and travel data were permanently removed.`,
      variant: 'warning',
    });
  }, [currentAccount, pushToast]);

  const removeSavedAccount = useCallback(
    (accountId: string) => {
      const target = accounts.find((a) => a.id === accountId);
      if (!target) return;
      try {
        localStorage.removeItem(getAccountStateStorageKey(accountId));
      } catch {
        // ignore
      }
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      if (activeAccountId === accountId) {
        setActiveAccountId(null);
      }
      pushToast({
        title: 'Saved passport removed',
        description: target.supabaseUserId
          ? `${target.name} was removed from this device. Their Cloud Passport stays safe in Supabase.`
          : `${target.name} and their local trips were removed from this device.`,
        variant: 'warning',
      });
    },
    [accounts, activeAccountId, pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: [],
    }));
  }, []);

  const exportAccountBackup = useCallback((): string => {
    const bundle = {
      largaBackupVersion: 1,
      exportedAt: new Date().toISOString(),
      accountEmail: currentAccount?.email || '',
      state,
    };
    return JSON.stringify(bundle, null, 2);
  }, [currentAccount, state]);

  const importAccountBackup = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson);
        const candidate: LargaState = parsed?.state ? parsed.state : parsed;
        if (
          !candidate ||
          !candidate.profile ||
          !Array.isArray(candidate.destinations) ||
          !Array.isArray(candidate.journeys) ||
          !Array.isArray(candidate.tickets)
        ) {
          return {
            ok: false,
            error: 'Invalid Larga backup file. Missing required profile, destinations, journeys, or tickets.',
          };
        }
        setState(candidate);
        pushToast({
          title: 'Full Larga backup restored',
          description: `${candidate.journeys.length} trips, ${candidate.tickets.length} tickets, and ${(candidate.ledgerBlocks || []).length} SHA-256 blocks loaded.`,
          variant: 'success',
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file. Please select a valid .json backup.' };
      }
    },
    [pushToast]
  );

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
        wipeAllTravelData,
        importOpenTransitRoutes,
        confirmVisit,
        toggleWishlist,
        addCustomDestination,
        updateCustomDestination,
        removeCustomDestination,
        addPlannedTrip,
        updatePlannedTrip,
        removePlannedTrip,
        addJourney,
        updateJourney,
        deleteJourney,
        duplicateJourney,
        purchaseTicket,
        saveScannedTicketAndTrip,
        validateAndBoardTicket,
        requestRefundTicket,
        confirmPendingTicket,
        archiveTicket,
        transferTicketToFriend,
        addFriendByHandle,
        acceptFriendRequest,
        removeFriend,
        createSharedTrip,
        updateSharedTrip,
        deleteSharedTrip,
        toggleJoinChallenge,
        accounts,
        currentAccount,
        isAuthenticated,
        authScreenMode,
        openAuthScreen,
        loginWithCredentials,
        loginWithGoogle,
        requestPasswordReset,
        loginAsDemo,
        loginWithPolygonWallet,
        registerAccount,
        switchAccount,
        signOut,
        isCloudEnabled: isSupabaseConfigured,
        syncStatus,
        lastSyncedAt,
        syncNow,
        passportTransition,
        startSwitchAccountTransition,
        startSignOutTransition,
        clearPassportTransition,
        changePassword,
        deleteCurrentAccount,
        removeSavedAccount,
        markNotificationRead,
        markAllNotificationsRead,
        clearAllNotifications,
        exportAccountBackup,
        importAccountBackup,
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
