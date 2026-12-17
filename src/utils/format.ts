import type { CurrencyCode, TransportMode } from '../types/larga';

const FALLBACK_RATES_FROM_PHP: Record<CurrencyCode, { symbol: string; rate: number }> = {
  PHP: { symbol: '₱', rate: 1 },
  USD: { symbol: '$', rate: 0.0175 },
  EUR: { symbol: '€', rate: 0.0162 },
  JPY: { symbol: '¥', rate: 2.65 },
};

const FX_CACHE_KEY = 'larga_fx_rates_v1';
const FX_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface CachedFxPayload {
  fetchedAt: number;
  date: string;
  rates: Partial<Record<CurrencyCode, number>>;
}

const activeRates: Record<CurrencyCode, { symbol: string; rate: number }> = {
  PHP: { ...FALLBACK_RATES_FROM_PHP.PHP },
  USD: { ...FALLBACK_RATES_FROM_PHP.USD },
  EUR: { ...FALLBACK_RATES_FROM_PHP.EUR },
  JPY: { ...FALLBACK_RATES_FROM_PHP.JPY },
};

let lastFxDate: string | null = null;
let usingLiveFx = false;

function hydrateCachedRates(): CachedFxPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedFxPayload;
    if (!parsed || typeof parsed.fetchedAt !== 'number' || !parsed.rates) return null;
    (['USD', 'EUR', 'JPY'] as CurrencyCode[]).forEach((code) => {
      const r = parsed.rates[code];
      if (typeof r === 'number' && Number.isFinite(r) && r > 0) {
        activeRates[code] = { symbol: FALLBACK_RATES_FROM_PHP[code].symbol, rate: r };
      }
    });
    lastFxDate = parsed.date || null;
    usingLiveFx = true;
    return parsed;
  } catch {
    return null;
  }
}

hydrateCachedRates();

/**
 * Fetches daily PHP -> USD/EUR/JPY exchange rates from Frankfurter (free, no API key)
 * and caches them in localStorage for 24h. Falls back cleanly to static rates offline.
 */
export async function refreshLiveExchangeRates(force = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const cached = hydrateCachedRates();
  if (!force && cached && Date.now() - cached.fetchedAt < FX_TTL_MS) {
    return true;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    const res = await fetch(
      'https://api.frankfurter.dev/v1/latest?base=PHP&symbols=USD,EUR,JPY',
      { cache: 'no-store' }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as {
      date?: string;
      rates?: Record<string, number>;
    };
    if (!data?.rates) return false;

    const updated: Partial<Record<CurrencyCode, number>> = {};
    (['USD', 'EUR', 'JPY'] as CurrencyCode[]).forEach((code) => {
      const val = data.rates?.[code];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        activeRates[code] = { symbol: FALLBACK_RATES_FROM_PHP[code].symbol, rate: val };
        updated[code] = val;
      }
    });

    if (Object.keys(updated).length === 0) return false;
    lastFxDate = data.date || new Date().toISOString().slice(0, 10);
    usingLiveFx = true;

    try {
      const payload: CachedFxPayload = {
        fetchedAt: Date.now(),
        date: lastFxDate,
        rates: updated,
      };
      localStorage.setItem(FX_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
    return true;
  } catch {
    return false;
  }
}

export function getExchangeRateStatus(): { live: boolean; date: string | null } {
  return { live: usingLiveFx, date: lastFxDate };
}

export function formatMoney(amountPhp: number, currency: CurrencyCode = 'PHP'): string {
  const { symbol, rate } = activeRates[currency] ?? FALLBACK_RATES_FROM_PHP.PHP;
  const converted = amountPhp * rate;
  const decimals = currency === 'JPY' ? 0 : converted >= 1000 ? 0 : 2;
  return `${symbol}${converted.toLocaleString('en-PH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatDistance(km: number): string {
  return `${km.toLocaleString('en-PH', { maximumFractionDigits: 1 })} km`;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const TRANSPORT_MODE_META: Record<
  TransportMode,
  { label: string; color: string; shortLabel: string }
> = {
  bus: { label: 'Bus', color: '#10b981', shortLabel: 'Bus' },
  jeepney: { label: 'Jeepney', color: '#f59e0b', shortLabel: 'Jeepney' },
  taxi: { label: 'Taxi', color: '#eab308', shortLabel: 'Taxi' },
  train: { label: 'Train', color: '#8b5cf6', shortLabel: 'Train' },
  ferry: { label: 'Ferry', color: '#0ea5e9', shortLabel: 'Ferry' },
  airplane: { label: 'Airplane', color: '#ec4899', shortLabel: 'Flight' },
  other: { label: 'Other', color: '#6b7280', shortLabel: 'Other' },
};

/**
 * Average CO₂ emission factors in kg CO₂e per passenger-kilometer (DEFRA / IEA estimates).
 * Used for the Eco-Transit & Carbon Footprint estimator.
 */
export const CO2_KG_PER_PASSENGER_KM: Record<TransportMode, number> = {
  train: 0.035,
  bus: 0.068,
  jeepney: 0.085,
  ferry: 0.115,
  taxi: 0.171,
  airplane: 0.255,
  other: 0.11,
};

export const PRIVATE_CAR_CO2_KG_PER_KM = 0.171;

export const ALL_TRANSPORT_MODES: TransportMode[] = [
  'bus',
  'jeepney',
  'taxi',
  'train',
  'ferry',
  'airplane',
  'other',
];
