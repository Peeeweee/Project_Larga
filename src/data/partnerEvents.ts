export interface PartnerEventBadge {
  id: string;
  badgeCode: string;
  title: string;
  partnerName: string;
  hostDestinationId: string;
  hostCityName: string;
  seasonLabel: string;
  description: string;
  soulboundNote: string;
}

/**
 * #15 Partner Event Collectible Badges — Tourism & Festival Soulbound Stamps.
 * Earned strictly via verified visit/check-in to the host city; non-transferable and never sold.
 */
export const PARTNER_EVENT_BADGES: PartnerEventBadge[] = [
  {
    id: 'evt-kadayawan-dvo',
    badgeCode: 'EVT-KADAYAWAN-2026',
    title: 'Kadayawan Festival Explorer',
    partnerName: 'Davao City Tourism Partner',
    hostDestinationId: 'davao-city',
    hostCityName: 'Davao City',
    seasonLabel: 'August Festival Edition',
    description: 'Earned by logging a verified visit or ticket arrival in Davao City.',
    soulboundNote: 'Earned Only · Non-Transferable · Never Sold',
  },
  {
    id: 'evt-sinulog-ceb',
    badgeCode: 'EVT-SINULOG-2026',
    title: 'Sinulog Heritage Stamp',
    partnerName: 'Cebu Tourism Office Partner',
    hostDestinationId: 'cebu-city',
    hostCityName: 'Cebu City',
    seasonLabel: 'January Heritage Edition',
    description: 'Earned by logging a verified ferry, flight, or bus arrival in Cebu City.',
    soulboundNote: 'Earned Only · Non-Transferable · Never Sold',
  },
  {
    id: 'evt-panagbenga-bag',
    badgeCode: 'EVT-PANAGBENGA-2026',
    title: 'Panagbenga Bloom Pass',
    partnerName: 'Baguio Cordillera Partner',
    hostDestinationId: 'baguio-city',
    hostCityName: 'Baguio City',
    seasonLabel: 'February Flower Festival',
    description: 'Earned by confirming a verified highland bus trip to Baguio City.',
    soulboundNote: 'Earned Only · Non-Transferable · Never Sold',
  },
  {
    id: 'evt-dinagyang-ilo',
    badgeCode: 'EVT-DINAGYANG-2026',
    title: 'Dinagyang River & Port Stamp',
    partnerName: 'Iloilo City Tourism Partner',
    hostDestinationId: 'iloilo-city',
    hostCityName: 'Iloilo City',
    seasonLabel: 'Visayas Culture Edition',
    description: 'Earned by logging a verified ferry or flight arrival in Iloilo City.',
    soulboundNote: 'Earned Only · Non-Transferable · Never Sold',
  },
];
