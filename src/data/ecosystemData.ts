import type { Journey, TransportMode } from '../types/larga';

export const FREE_MONTHLY_SCAN_LIMIT = 15;

export interface SponsoredTourismQuest {
  id: string;
  title: string;
  sponsor: string;
  description: string;
  targetDestinationIds: string[];
  requiredCount: number;
  rewardText: string;
}

/**
 * #33 Sponsored Quests from Tourism Offices (earned via verified visits only)
 */
export const SPONSORED_TOURISM_QUESTS: SponsoredTourismQuest[] = [
  {
    id: 'quest-mindanao-explorer',
    title: 'Mindanao Southern Loop Quest',
    sponsor: 'DOT Region XI Tourism Partner',
    description: 'Confirm verified visits across 3 Mindanao hubs to unlock a tourism stamp & souvenir voucher.',
    targetDestinationIds: ['davao-city', 'tagum-city', 'mati-city', 'samal-island', 'gensan', 'cdo-city'],
    requiredCount: 3,
    rewardText: 'Verified Mindanao Tourism Stamp + Local Pasalubong Voucher',
  },
  {
    id: 'quest-visayas-islands',
    title: 'Visayas Heritage & Port Quest',
    sponsor: 'Central & Western Visayas Tourism Council',
    description: 'Visit 2 Visayas port cities by ferry or flight to earn a regional heritage reward.',
    targetDestinationIds: ['cebu-city', 'bohol-tagbilaran', 'iloilo-city', 'siargao'],
    requiredCount: 2,
    rewardText: 'Visayas Port Explorer Stamp + Museum Pass Discount',
  },
  {
    id: 'quest-luzon-highlands',
    title: 'Luzon Rail & Highlands Quest',
    sponsor: 'Luzon Commuter Tourism Initiative',
    description: 'Log verified arrivals in Manila, Quezon City, or Baguio City.',
    targetDestinationIds: ['manila', 'quezon-city', 'baguio-city'],
    requiredCount: 2,
    rewardText: 'Luzon Heritage Commuter Stamp',
  },
];

export interface LocalStopDeal {
  id: string;
  merchant: string;
  nearStop: string;
  perk: string;
  category: string;
}

/**
 * #34 Optional Local Deals Near Stops (strictly opt-in, OFF by default)
 */
export const LOCAL_STOP_DEALS: LocalStopDeal[] = [
  {
    id: 'deal-ecoland-coffee',
    merchant: 'Kape Dabaw Roasters',
    nearStop: 'Ecoland Bus Terminal · Davao City',
    perk: '15% off iced coffee when showing a same-day Larga bus stamp',
    category: 'Coffee & Snacks',
  },
  {
    id: 'deal-pier1-pasalubong',
    merchant: 'Sugbo Heritage Pasalubong',
    nearStop: 'Pier 1 Fast Craft Terminal · Cebu City',
    perk: '₱50 off orders ₱400+ for verified ferry passengers',
    category: 'Pasalubong',
  },
  {
    id: 'deal-cubao-commuter',
    merchant: 'Tindahan sa Cubao Hub',
    nearStop: 'Cubao MRT-3 / Bus Hub · Quezon City',
    perk: 'Free upsize on commuter breakfast sets before 9 AM',
    category: 'Quick Bites',
  },
];

/**
 * #32 Consent-Based, Strictly Anonymous Commute Insights Aggregator
 * Strips ALL PII (names, emails, wallets, notes, exact timestamps) before export
 * so cities & transport groups receive aggregate route demand & fare fairness metrics only.
 */
export function buildAnonymousCommuteInsights(journeys: Journey[]) {
  const modeCounts: Partial<Record<TransportMode, number>> = {};
  const routeStats: Record<string, { rides: number; avgFarePhp: number; avgKm: number }> = {};

  for (const j of journeys) {
    modeCounts[j.mode] = (modeCounts[j.mode] || 0) + 1;
    const key = `${j.originName} -> ${j.destinationName}`;
    const existing = routeStats[key];
    if (!existing) {
      routeStats[key] = { rides: 1, avgFarePhp: j.farePhp, avgKm: j.distanceKm };
    } else {
      const n = existing.rides + 1;
      existing.avgFarePhp = Math.round((existing.avgFarePhp * existing.rides + j.farePhp) / n);
      existing.avgKm = Number(((existing.avgKm * existing.rides + j.distanceKm) / n).toFixed(1));
      existing.rides = n;
    }
  }

  return {
    schema: 'larga-anonymous-commute-insights-v1',
    generatedAtDate: new Date().toISOString().slice(0, 10),
    piiIncluded: false,
    totalSampledRides: journeys.length,
    modeDistribution: modeCounts,
    topCorridors: Object.entries(routeStats)
      .map(([corridor, stats]) => ({ corridor, ...stats }))
      .sort((a, b) => b.rides - a.rides)
      .slice(0, 12),
  };
}
