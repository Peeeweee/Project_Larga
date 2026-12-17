export type PageId =
  | 'scan'
  | 'dashboard'
  | 'explore'
  | 'journeys'
  | 'tickets'
  | 'analytics'
  | 'friends'
  | 'challenges'
  | 'discovery'
  | 'profile'
  | 'settings'
  | 'ecosystem';

export type TransportMode =
  | 'bus'
  | 'jeepney'
  | 'taxi'
  | 'train'
  | 'ferry'
  | 'airplane'
  | 'other';

export type GeoLevel = 'city' | 'municipality' | 'province' | 'region' | 'country';

export type DestinationCategory =
  | 'urban'
  | 'coastal'
  | 'mountain'
  | 'heritage'
  | 'island'
  | 'international';

export interface Destination {
  id: string;
  name: string;
  level: GeoLevel;
  province: string;
  region: string;
  country: string;
  islandGroup: 'Mindanao' | 'Visayas' | 'Luzon' | 'International';
  lat: number;
  lng: number;
  visited: boolean;
  visitedConfirmedAt?: string;
  wishlist: boolean;
  category: DestinationCategory;
  estimatedBudgetPhp: number;
  transportModes: TransportMode[];
  description: string;
  nearbyAttractions: string[];
  friendRecommendedBy?: string[];
  accessibilityScore: number; // 1-100
  popular?: boolean;
  savedFromExplore?: boolean;
}

export type JourneyStatus = 'completed' | 'ongoing' | 'planned';
export type ExpenseSource = 'ticket' | 'manual' | 'other';

export interface Journey {
  id: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  mode: TransportMode;
  operator: string;
  farePhp: number;
  distanceKm: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: JourneyStatus;
  linkedTicketId?: string;
  expenseSource: ExpenseSource;
  notes: string;
  tripGroup?: string;
  discountApplied?: boolean;
  discountSavedPhp?: number;
  photoLabel?: string;
  photoUrl?: string;
  receiptUrl?: string;
  visitConfirmed: boolean;
}

export type TicketStatus =
  | 'pending'
  | 'confirmed'
  | 'used'
  | 'cancelled'
  | 'refunded'
  | 'expired';

export interface SimulatedBlockchainProof {
  simulated: true;
  network: string;
  txHash: string;
  blockNumber: number;
  contractAddress: string;
  tokenId: string;
  verifiedAt: string;
  status: 'verified' | 'pending';
}

export interface Ticket {
  id: string;
  ticketCode: string;
  routeId: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  mode: TransportMode;
  operator: string;
  departureDate: string;
  departureTime: string;
  passengers: number;
  unitFarePhp: number;
  totalFarePhp: number;
  status: TicketStatus;
  seatNumbers: string[];
  purchasedAt: string;
  validatedAt?: string;
  refundStatus: 'none' | 'requested' | 'processed';
  linkedJourneyId?: string;
  ownerAddress: string;
  ownerName: string;
  blockchain: SimulatedBlockchainProof;
}

export interface AvailableRoute {
  id: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  mode: TransportMode;
  operator: string;
  scheduleTimes: string[];
  durationText: string;
  distanceKm: number;
  farePhp: number;
  seatsAvailable: number;
  terminalName: string;
}

export interface FriendActivityItem {
  id: string;
  text: string;
  date: string;
  mode?: TransportMode;
}

export interface Friend {
  id: string;
  name: string;
  username: string;
  avatarInitials: string;
  bio: string;
  location: string;
  status: 'friend' | 'pending_incoming' | 'pending_outgoing';
  shareSettings: {
    showMap: boolean;
    showStats: boolean;
    showRecentActivity: boolean;
  };
  visitedDestinationIds: string[];
  totalJourneys: number;
  totalDistanceKm: number;
  favoriteMode: TransportMode;
  unlockedAchievementIds: string[];
  recentActivity: FriendActivityItem[];
}

export interface SharedTrip {
  id: string;
  title: string;
  destinationId: string;
  destinationName: string;
  date: string;
  mode: TransportMode;
  estimatedCostPhp: number;
  participantIds: string[];
  notes: string;
  createdBy: string;
}

export type AchievementMetric =
  | 'journeys_count'
  | 'cities_visited'
  | 'regions_visited'
  | 'islands_visited'
  | 'modes_used'
  | 'countries_visited'
  | 'distance_km'
  | 'tickets_verified';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  badgeCode: string;
  metric: AchievementMetric;
  target: number;
  xp: number;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: 'monthly' | 'mode' | 'destination' | 'saving';
  safetyTag?: 'saving' | 'eco' | 'daytime_explore' | 'social';
  metric: AchievementMetric;
  target: number;
  joined: boolean;
  rewardXp: number;
  deadline: string;
}

export interface PlannedTrip {
  id: string;
  destinationId: string;
  destinationName: string;
  targetDate: string;
  preferredMode: TransportMode;
  estimatedCostPhp: number;
  notes: string;
}

export interface UserProfile {
  name: string;
  username: string;
  bio: string;
  homeCity: string;
  avatarInitials: string;
  avatarUrl?: string;
  walletAddress: string;
  walletConnected: boolean;
  walletNetwork: string;
  passportId: string;
  memberSince: string;
}

export type CurrencyCode = 'PHP' | 'USD' | 'EUR' | 'JPY';
export type LanguageCode = 'en' | 'fil' | 'ceb';

export interface AppSettings {
  theme: 'dark' | 'light';
  currency: CurrencyCode;
  language: LanguageCode;
  monthlyBudgetPhp: number;
  locationTracking: boolean;
  skipOpeningIntro?: boolean;
  discountTier?: 'none' | 'student' | 'senior' | 'pwd';
  planTier?: 'free' | 'premium' | 'business';
  ecosystem?: {
    shareAnonymousCommuteInsights: boolean;
    showLocalDealsNearStops: boolean;
  };
  privacy: {
    shareMapWithFriends: boolean;
    shareStatsWithFriends: boolean;
    shareActivityFeed: boolean;
    allowFriendRequests: boolean;
    publicPassport: boolean;
    delaySharingUntilCompleted?: boolean;
    cityLevelRounding?: boolean;
    hiddenZones?: string[];
  };
  notifications: {
    ticketReminders: boolean;
    achievementUnlocks: boolean;
    friendActivity: boolean;
    budgetAlerts: boolean;
  };
}

export interface ToastNotification {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export type LargaBlockEventType =
  | 'GENESIS'
  | 'TICKET_ISSUED'
  | 'TICKET_SCANNED'
  | 'TICKET_BOARDED'
  | 'TICKET_REFUNDED'
  | 'VISIT_CONFIRMED'
  | 'BADGE_STAMPED';

export interface LargaBlock {
  index: number;
  timestamp: string;
  eventType: LargaBlockEventType;
  summary: string;
  payload: string;
  ownerAddress: string;
  previousHash: string;
  blockHash: string;
  signature?: string;
}

export type NotificationCategory = 'ticket' | 'badge' | 'friend' | 'budget' | 'system';

export interface LargaNotification {
  id: string;
  title: string;
  description?: string;
  category: NotificationCategory;
  variant: 'success' | 'info' | 'warning' | 'error';
  createdAt: string;
  read: boolean;
}

export interface LargaState {
  profile: UserProfile;
  settings: AppSettings;
  destinations: Destination[];
  journeys: Journey[];
  tickets: Ticket[];
  availableRoutes: AvailableRoute[];
  friends: Friend[];
  sharedTrips: SharedTrip[];
  challenges: Challenge[];
  plannedTrips: PlannedTrip[];
  unlockedAchievementDates: Record<string, string>;
  ledgerBlocks?: LargaBlock[];
  notifications?: LargaNotification[];
}
