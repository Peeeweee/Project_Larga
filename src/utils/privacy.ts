import type { AppSettings, Destination, Journey } from '../types/larga';

/**
 * Rounds coordinates to ~11 km city-level precision (1 decimal place)
 * so shared maps and public passports never expose exact street addresses or home pins.
 */
export function roundToCityLevel(lat: number, lng: number): { lat: number; lng: number } {
  return {
    lat: Math.round(lat * 10) / 10,
    lng: Math.round(lng * 10) / 10,
  };
}

/**
 * Checks whether a place name or description matches any user-configured hidden privacy zone
 * (e.g., Home, School, Work, or a specific street/neighborhood keyword).
 */
export function isHiddenByPrivacyZone(text: string, hiddenZones: string[] = []): boolean {
  if (!hiddenZones.length) return false;
  const hay = text.toLowerCase();
  return hiddenZones.some((zone) => {
    const z = zone.trim().toLowerCase();
    return z.length >= 2 && hay.includes(z);
  });
}

/**
 * Sanitizes destinations before displaying on shared friend maps or public passports:
 * - Excludes destinations matching hidden Home/School/Work privacy zones
 * - Rounds coordinates to city-level precision when cityLevelRounding is enabled
 */
export function sanitizeDestinationsForSharing(
  destinations: Destination[],
  privacy: AppSettings['privacy']
): Destination[] {
  const hiddenZones = privacy.hiddenZones || [];
  const shouldRound = privacy.cityLevelRounding !== false;

  return destinations
    .filter((d) => !isHiddenByPrivacyZone(`${d.name} ${d.description} ${d.province}`, hiddenZones))
    .map((d) => {
      if (!shouldRound) return d;
      const rounded = roundToCityLevel(d.lat, d.lng);
      return {
        ...d,
        lat: rounded.lat,
        lng: rounded.lng,
      };
    });
}

/**
 * Filters journeys for shared feeds or public passports:
 * - Never exposes ongoing/planned trips when delaySharingUntilCompleted is ON
 * - Hides trips touching any hidden privacy zone (Home/School/Work)
 */
export function sanitizeJourneysForSharing(
  journeys: Journey[],
  privacy: AppSettings['privacy']
): Journey[] {
  const hiddenZones = privacy.hiddenZones || [];
  const delayUntilDone = privacy.delaySharingUntilCompleted !== false;

  return journeys.filter((j) => {
    if (delayUntilDone && j.status !== 'completed') return false;
    if (
      isHiddenByPrivacyZone(
        `${j.originName} ${j.destinationName} ${j.notes}`,
        hiddenZones
      )
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Safe Challenge Policy (#27):
 * Larga never generates challenges rewarding late-night, high-speed, or risky rides.
 * Every challenge must belong to a safe, constructive commuter category.
 */
export const SAFE_CHALLENGE_POLICY = {
  disallowLateNightRides: true,
  disallowRiskySpeedChallenges: true,
  requireSavingMix: true,
  allowedTags: ['saving', 'eco', 'daytime_explore', 'social'] as const,
};
