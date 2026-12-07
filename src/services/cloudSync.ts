import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { LargaState } from '../types/larga';
import {
  createFreshStateForNewAccount,
  type AuthProviderKind,
  type LargaAccount,
} from '../utils/accounts';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export function detectSupabaseProvider(user: SupabaseUser): AuthProviderKind {
  const provider =
    (user.app_metadata?.provider as string | undefined) ||
    user.identities?.[0]?.provider ||
    'email';
  if (provider === 'google') return 'google';
  return 'email';
}

export function buildAccountFromSupabaseUser(user: SupabaseUser): LargaAccount {
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const email = (user.email || `${user.id.slice(0, 8)}@larga.ph`).toLowerCase();
  const rawName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    email.split('@')[0] ||
    'Larga Traveler';
  const rawUsername =
    (typeof meta.username === 'string' && meta.username.trim()) ||
    rawName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) ||
    `traveler_${user.id.slice(0, 5)}`;
  const username = rawUsername.startsWith('@') ? rawUsername : `@${rawUsername}`;
  const homeCity =
    (typeof meta.home_city === 'string' && meta.home_city.trim()) || 'Manila';
  const avatarUrl =
    (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta.picture === 'string' && meta.picture.trim()) ||
    undefined;

  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  const avatarInitials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : rawName.slice(0, 2).toUpperCase();

  return {
    id: `sb-${user.id}`,
    supabaseUserId: user.id,
    name: rawName,
    username,
    email,
    homeCity,
    avatarInitials,
    avatarUrl,
    passwordHash: 'supabase-managed',
    authProvider: detectSupabaseProvider(user),
    createdAt: user.created_at || new Date().toISOString(),
  };
}

/**
 * Loads the authenticated user's LargaState from Supabase Postgres.
 * If this is their very first sign-in (e.g. brand-new Google OAuth user),
 * provisions a fresh Travel Passport with their Google profile info and saves it to Postgres.
 */
export async function loadOrProvisionCloudState(
  user: SupabaseUser,
  localFallback?: LargaState
): Promise<{
  account: LargaAccount;
  state: LargaState;
  isFirstSignIn: boolean;
  syncedAt: string | null;
}> {
  const account = buildAccountFromSupabaseUser(user);

  if (!supabase || !isSupabaseConfigured) {
    const fallbackState =
      localFallback ||
      createFreshStateForNewAccount({
        name: account.name,
        username: account.username,
        homeCity: account.homeCity,
        currency: 'PHP',
        monthlyBudgetPhp: 5000,
        includeSampleTrips: false,
      });
    return { account, state: fallbackState, isFirstSignIn: false, syncedAt: null };
  }

  const { data: stateRow, error: fetchError } = await supabase
    .from('traveler_states')
    .select('state_json, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!fetchError && stateRow && stateRow.state_json) {
    const cloudState = stateRow.state_json as LargaState;
    // Merge Google avatar/name if the user has not set a custom avatar yet
    const mergedProfile = {
      ...cloudState.profile,
      avatarUrl: cloudState.profile?.avatarUrl || account.avatarUrl,
    };
    const mergedState: LargaState = {
      ...cloudState,
      profile: mergedProfile,
    };
    const syncedAccount: LargaAccount = {
      ...account,
      name: mergedProfile.name || account.name,
      username: mergedProfile.username || account.username,
      homeCity: mergedProfile.homeCity || account.homeCity,
      avatarInitials: mergedProfile.avatarInitials || account.avatarInitials,
      avatarUrl: mergedProfile.avatarUrl,
      walletAddress: mergedProfile.walletAddress,
    };
    return {
      account: syncedAccount,
      state: mergedState,
      isFirstSignIn: false,
      syncedAt: (stateRow.updated_at as string | null) || new Date().toISOString(),
    };
  }

  // First time signing in on Supabase: use localFallback if migrating, otherwise create a fresh passport
  const freshState: LargaState =
    localFallback ||
    createFreshStateForNewAccount({
      name: account.name,
      username: account.username,
      homeCity: account.homeCity,
      currency: 'PHP',
      monthlyBudgetPhp: 5000,
      includeSampleTrips: false,
    });

  if (account.avatarUrl && !freshState.profile.avatarUrl) {
    freshState.profile = { ...freshState.profile, avatarUrl: account.avatarUrl };
  }

  const syncedAt = await pushCloudTravelerState(user.id, account, freshState);
  return {
    account: {
      ...account,
      walletAddress: freshState.profile.walletAddress,
    },
    state: freshState,
    isFirstSignIn: true,
    syncedAt,
  };
}

/**
 * Upserts both `public.profiles` and `public.traveler_states` in Supabase Postgres.
 */
export async function pushCloudTravelerState(
  userId: string,
  account: LargaAccount,
  state: LargaState
): Promise<string | null> {
  if (!supabase || !isSupabaseConfigured) return null;

  const blocks = state.ledgerBlocks || [];
  const headHash = blocks.length > 0 ? blocks[blocks.length - 1].blockHash : null;
  const nowIso = new Date().toISOString();

  const [profileRes, stateRes] = await Promise.all([
    supabase.from('profiles').upsert(
      {
        id: userId,
        email: account.email,
        name: state.profile.name,
        username: state.profile.username,
        home_city: state.profile.homeCity,
        avatar_url: state.profile.avatarUrl || null,
        passport_id: state.profile.passportId,
        wallet_address: state.profile.walletAddress || null,
        auth_provider: account.authProvider || 'email',
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    ),
    supabase.from('traveler_states').upsert(
      {
        user_id: userId,
        state_json: state,
        ledger_head_hash: headHash,
        blocks_count: blocks.length,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    ),
  ]);

  if (profileRes.error) {
    throw new Error(profileRes.error.message);
  }
  if (stateRes.error) {
    throw new Error(stateRes.error.message);
  }

  return nowIso;
}
