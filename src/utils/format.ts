import type { CurrencyCode, TransportMode } from '../types/larga';

const RATES_FROM_PHP: Record<CurrencyCode, { symbol: string; rate: number }> = {
  PHP: { symbol: '₱', rate: 1 },
  USD: { symbol: '$', rate: 0.0175 },
  EUR: { symbol: '€', rate: 0.0162 },
  JPY: { symbol: '¥', rate: 2.65 },
};

export function formatMoney(amountPhp: number, currency: CurrencyCode = 'PHP'): string {
  const { symbol, rate } = RATES_FROM_PHP[currency] ?? RATES_FROM_PHP.PHP;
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

export const ALL_TRANSPORT_MODES: TransportMode[] = [
  'bus',
  'jeepney',
  'taxi',
  'train',
  'ferry',
  'airplane',
  'other',
];
