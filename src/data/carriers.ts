import type { Destination, TransportMode } from '../types/larga';

export interface CarrierOption {
  name: string;
  country: string; // e.g. 'Philippines', 'Japan', 'Singapore', 'International'
  area?: string;   // e.g. 'Mindanao', 'Visayas', 'Luzon', 'Metro Manila', 'All'
  badge: string;
}

/**
 * Geographically tagged Philippine & International transit operators grouped by mode.
 */
export const FAMOUS_CARRIERS_BY_MODE: Record<TransportMode, CarrierOption[]> = {
  bus: [
    // Mindanao
    { name: 'Bachelor Express', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Rural Transit Mindanao', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Yellow Bus Line', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Davao Metro Shuttle', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Mindanao Star Bus', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    // Visayas
    { name: 'Ceres Liner (Vallacar)', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Sugbo Transit', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    // Luzon & Metro Manila
    { name: 'Victory Liner', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'Genesis Transport', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'Partas Transportation', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'Five Star Bus', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'Solid North Transit', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'DLTB Co.', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'JAM Liner', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'Philtranco', country: 'Philippines', area: 'All', badge: 'PH Nationwide' },
    { name: 'RRCG P2P Bus', country: 'Philippines', area: 'Metro Manila', badge: 'Metro Manila' },
    { name: 'UBE Express Airport Bus', country: 'Philippines', area: 'Metro Manila', badge: 'Metro Manila' },
    // International
    { name: 'JR Bus', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'Willer Express', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'SBS Transit Bus', country: 'Singapore', area: 'All', badge: 'Singapore' },
    { name: 'FlixBus', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Greyhound Lines', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'National Express', country: 'International', area: 'All', badge: 'Intl' },
  ],
  airplane: [
    { name: 'Philippine Airlines (PAL)', country: 'Philippines', area: 'All', badge: 'PH Carrier' },
    { name: 'Cebu Pacific', country: 'Philippines', area: 'All', badge: 'PH Carrier' },
    { name: 'AirAsia Philippines', country: 'Philippines', area: 'All', badge: 'PH Carrier' },
    { name: 'Cebgo', country: 'Philippines', area: 'All', badge: 'PH Regional' },
    { name: 'Sunlight Air', country: 'Philippines', area: 'All', badge: 'PH Regional' },
    { name: 'ANA (All Nippon Airways)', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'Japan Airlines (JAL)', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'Singapore Airlines', country: 'Singapore', area: 'All', badge: 'Singapore' },
    { name: 'Scoot', country: 'Singapore', area: 'All', badge: 'Singapore' },
    { name: 'Cathay Pacific', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Emirates', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Qatar Airways', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Korean Air', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Delta Air Lines', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Lufthansa', country: 'International', area: 'All', badge: 'Intl' },
  ],
  ferry: [
    { name: 'Island City Ferry (Samal / Davao)', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Mae Wess Ro-Ro', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'OceanJet Fast Craft', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'SuperCat Fast Ferry', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Lite Ferries', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Cokaliong Shipping', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Trans-Asia Shipping', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Weesam Express', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Starlite Ferries', country: 'Philippines', area: 'Luzon', badge: 'Luzon / Visayas' },
    { name: 'Montenegro Shipping Lines', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: '2GO Travel', country: 'Philippines', area: 'All', badge: 'PH Inter-Island' },
    { name: 'FastCat (Archipelago)', country: 'Philippines', area: 'All', badge: 'PH Inter-Island' },
    { name: 'Star Ferry (Hong Kong)', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Stena Line', country: 'International', area: 'All', badge: 'Intl' },
  ],
  train: [
    { name: 'LRT-1 (LRMC)', country: 'Philippines', area: 'Metro Manila', badge: 'Metro Manila' },
    { name: 'LRT-2 (LRTA)', country: 'Philippines', area: 'Metro Manila', badge: 'Metro Manila' },
    { name: 'MRT-3 Line', country: 'Philippines', area: 'Metro Manila', badge: 'Metro Manila' },
    { name: 'PNR (Philippine National Railways)', country: 'Philippines', area: 'Luzon', badge: 'Luzon' },
    { name: 'JR Shinkansen', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'Tokyo Metro', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'JR East / Yamanote Line', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'Singapore MRT (SMRT)', country: 'Singapore', area: 'All', badge: 'Singapore' },
    { name: 'MTR Hong Kong', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Seoul Metro', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Eurostar', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Deutsche Bahn (ICE)', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Amtrak', country: 'International', area: 'All', badge: 'Intl' },
  ],
  jeepney: [
    { name: 'Davao PUJ (Traditional Jeepney)', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao' },
    { name: 'Cebu Modern PUV / Beep', country: 'Philippines', area: 'Visayas', badge: 'Visayas' },
    { name: 'Traditional PUJ (City Jeepney)', country: 'Philippines', area: 'All', badge: 'Local PH' },
    { name: 'Modern PUV / E-Jeepney', country: 'Philippines', area: 'All', badge: 'Local PH' },
    { name: 'UV Express Van', country: 'Philippines', area: 'All', badge: 'Local PH' },
  ],
  taxi: [
    { name: 'GrabCar', country: 'Philippines', area: 'All', badge: 'PH / SEA' },
    { name: 'GrabTaxi', country: 'Philippines', area: 'All', badge: 'PH / SEA' },
    { name: 'Metered City Taxi', country: 'Philippines', area: 'All', badge: 'Local PH' },
    { name: 'JoyRide Car / MC Taxi', country: 'Philippines', area: 'Luzon', badge: 'Luzon / Visayas' },
    { name: 'Angkas', country: 'Philippines', area: 'Metro Manila', badge: 'Manila / Cebu' },
    { name: 'Move It', country: 'Philippines', area: 'Metro Manila', badge: 'Manila / Cebu' },
    { name: 'InDrive', country: 'Philippines', area: 'All', badge: 'Local PH' },
    { name: 'GO Taxi (Japan)', country: 'Japan', area: 'All', badge: 'Japan' },
    { name: 'ComfortDelGro Taxi', country: 'Singapore', area: 'All', badge: 'Singapore' },
    { name: 'Uber', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Lyft', country: 'International', area: 'All', badge: 'Intl' },
    { name: 'Bolt', country: 'International', area: 'All', badge: 'Intl' },
  ],
  other: [
    { name: 'Tricycle / Pedicab', country: 'Philippines', area: 'All', badge: 'Local PH' },
    { name: 'Habal-Habal', country: 'Philippines', area: 'Mindanao', badge: 'Mindanao / Visayas' },
    { name: 'Airport Shuttle', country: 'International', area: 'All', badge: 'All Areas' },
    { name: 'Bicycle / E-Bike', country: 'International', area: 'All', badge: 'All Areas' },
    { name: 'Carpool / Private Vehicle', country: 'International', area: 'All', badge: 'All Areas' },
    { name: 'Walking', country: 'International', area: 'All', badge: 'All Areas' },
  ],
};

/**
 * Returns carriers sorted and matched to the user's selected origin country & area/region
 * (e.g. Mindanao -> Bachelor Express first; Metro Manila -> LRT/MRT first; Japan -> Shinkansen first).
 */
export function getCarriersForOrigin(
  mode: TransportMode,
  origin?: Destination | null
): CarrierOption[] {
  const all = FAMOUS_CARRIERS_BY_MODE[mode] || [];
  if (!origin) return all;

  const originCountry = (origin.country || '').toLowerCase();
  const originIsland = (origin.islandGroup || '').toLowerCase();
  const originProvince = (origin.province || '').toLowerCase();
  const originRegion = (origin.region || '').toLowerCase();
  const isMetroManila =
    originProvince.includes('manila') ||
    originRegion.includes('ncr') ||
    origin.name.toLowerCase().includes('manila') ||
    origin.name.toLowerCase().includes('quezon');

  const score = (c: CarrierOption): number => {
    const cCountry = c.country.toLowerCase();
    const cArea = (c.area || 'all').toLowerCase();

    // Exact area match inside same country (highest priority!)
    if (cCountry === originCountry) {
      if (isMetroManila && cArea === 'metro manila') return 100;
      if (originIsland && cArea === originIsland) return 95;
      if (cArea === 'all') return 80;
      return 60; // Same country, different island/area
    }
    if (cCountry === 'international') return 30;
    return 10; // Other specific country
  };

  return [...all].sort((a, b) => score(b) - score(a));
}
