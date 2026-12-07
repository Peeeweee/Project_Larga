import type { CurrencyCode, LargaState } from '../types/larga';
import { createInitialState } from '../data/seedData';
import { sha256Hex } from './blockchain';

export type AuthProviderKind = 'google' | 'email' | 'wallet' | 'local';

export interface LargaAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  homeCity: string;
  avatarInitials: string;
  avatarUrl?: string;
  passwordHash: string;
  walletAddress?: string;
  authProvider?: AuthProviderKind;
  supabaseUserId?: string;
  isDemo?: boolean;
  createdAt: string;
}

const ACCOUNTS_KEY = 'larga_accounts_registry_v1';
const ACTIVE_ACCOUNT_KEY = 'larga_active_account_id_v1';
const LEGACY_STATE_KEY = 'larga_platform_state_v2';

export const DEMO_ACCOUNT_ID = 'acct-demo-paulo';

export function getAccountStateStorageKey(accountId: string): string {
  return `larga_platform_state_v2_${accountId}`;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  return sha256Hex(`larga-auth-v1|${salt.toLowerCase().trim()}|${password}`);
}

/**
 * Resizes and compresses an uploaded profile image into a crisp 240x240 JPEG
 * data URL so it stores cleanly in localStorage alongside the account profile.
 */
export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function makeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function generateDeterministicHex(seed: string, len: number): string {
  let h = 2166136261;
  let out = '';
  for (let i = 0; i < len; i++) {
    const ch = seed.charCodeAt(i % seed.length) || 42;
    h ^= ch + i * 31;
    h = Math.imul(h, 16777619);
    out += ((h >>> 0) % 16).toString(16);
  }
  return out;
}

export function createDemoAccountRecord(): LargaAccount {
  return {
    id: DEMO_ACCOUNT_ID,
    name: 'Paulo Mendoza',
    username: '@paulomendoza',
    email: 'paulo@larga.ph',
    homeCity: 'Davao City',
    avatarInitials: 'PM',
    // Pre-computed SHA-256 placeholder; demo login also accepts 'larga2026' directly
    passwordHash: 'demo-paulo-default',
    walletAddress: '0x94A7b2E1c8D05F31aE64C2b9F0e41A83d7C2B109',
    isDemo: true,
    createdAt: '2026-06-01T08:00:00Z',
  };
}

export function loadAccounts(): LargaAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      const initial = [createDemoAccountRecord()];
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as LargaAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [createDemoAccountRecord()];
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return [createDemoAccountRecord()];
  }
}

export function saveAccounts(accounts: LargaAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Returns the currently signed-in account ID, or null if signed out.
 * On very first visit (key never set), defaults to DEMO_ACCOUNT_ID so the app
 * opens immediately while still supporting full Sign Out / Switch / Create Account.
 */
export function loadActiveAccountId(): string | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (raw === null) {
      localStorage.setItem(ACTIVE_ACCOUNT_KEY, DEMO_ACCOUNT_ID);
      return DEMO_ACCOUNT_ID;
    }
    if (raw === '' || raw === 'signed_out') return null;
    return raw;
  } catch {
    return DEMO_ACCOUNT_ID;
  }
}

export function saveActiveAccountId(accountId: string | null): void {
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountId ?? 'signed_out');
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStateForAccount(account: LargaAccount): LargaState {
  const key = getAccountStateStorageKey(account.id);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as LargaState;
      if (parsed && Array.isArray(parsed.destinations) && Array.isArray(parsed.journeys)) {
        return parsed;
      }
    }
    // Migrate legacy single-user state into the demo account seamlessly
    if (account.id === DEMO_ACCOUNT_ID) {
      const legacyRaw = localStorage.getItem(LEGACY_STATE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as LargaState;
        if (parsed && Array.isArray(parsed.destinations) && Array.isArray(parsed.journeys)) {
          localStorage.setItem(key, legacyRaw);
          return parsed;
        }
      }
      const seeded = createInitialState();
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
  } catch {
    // Fall through to fresh state
  }

  return createFreshStateForNewAccount({
    name: account.name,
    username: account.username,
    homeCity: account.homeCity,
    walletAddress: account.walletAddress,
    currency: 'PHP',
    monthlyBudgetPhp: 5000,
    includeSampleTrips: false,
  });
}

export function saveStateForAccount(accountId: string, state: LargaState): void {
  try {
    localStorage.setItem(getAccountStateStorageKey(accountId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function createFreshStateForNewAccount(params: {
  name: string;
  username: string;
  homeCity: string;
  walletAddress?: string;
  currency: CurrencyCode;
  monthlyBudgetPhp: number;
  includeSampleTrips: boolean;
}): LargaState {
  const base = createInitialState();
  const passportDigits = String(Math.floor(1000 + Math.random() * 9000));
  const walletAddr =
    params.walletAddress ||
    `0x${generateDeterministicHex(`${params.username}-${Date.now()}`, 40)}`;
  const normalizedUsername = params.username.startsWith('@')
    ? params.username
    : `@${params.username}`;

  const profile = {
    ...base.profile,
    id: `user-${Date.now()}`,
    name: params.name.trim(),
    username: normalizedUsername,
    avatarInitials: makeInitials(params.name),
    bio: `Exploring from ${params.homeCity.trim() || 'the Philippines'} on Larga.`,
    homeCity: params.homeCity.trim() || 'Manila',
    joinedDate: new Date().toISOString().slice(0, 10),
    passportId: `LRG-PH-2026-${passportDigits}`,
    walletAddress: walletAddr,
    walletConnected: true,
    walletNetwork: params.walletAddress
      ? 'Polygon Amoy Testnet (Viem)'
      : 'Larga Testnet (Simulated)',
  };

  const settings = {
    ...base.settings,
    currency: params.currency,
    monthlyBudgetPhp: Math.max(500, params.monthlyBudgetPhp || 5000),
  };

  if (params.includeSampleTrips) {
    return {
      ...base,
      profile,
      settings,
      ledgerBlocks: [],
    };
  }

  // Fresh personal traveler logbook: keeps curated destinations & bookable routes,
  // clears visited stamps, trips, tickets, and planned trips so the user starts clean!
  return {
    ...base,
    profile,
    settings,
    destinations: base.destinations.map((d) => ({
      ...d,
      visited: false,
      visitedConfirmedAt: undefined,
      wishlist: false,
    })),
    journeys: [],
    tickets: [],
    plannedTrips: [],
    sharedTrips: [],
    friends: base.friends.map((f) => ({ ...f })),
    ledgerBlocks: [],
  };
}
