import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { SharedTrip } from '../types/larga';

export interface CloudTravelerProfile {
  id: string;
  name: string;
  username: string;
  homeCity: string;
  passportId?: string;
  avatarUrl?: string;
}

/**
 * Searches real registered Larga travelers in Supabase `public.profiles`
 * by unique Passport ID (LRG-PH-...), @username, or display name.
 * Returns [] cleanly if offline or unconfigured.
 */
export async function searchCloudTravelers(
  query: string,
  excludeUserId?: string
): Promise<CloudTravelerProfile[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const trimmed = query.trim().replace(/^@+/, '');
  if (trimmed.length < 2) return [];

  try {
    let req = supabase
      .from('profiles')
      .select('id, name, username, home_city, passport_id, avatar_url')
      .or(`passport_id.ilike.%${trimmed}%,username.ilike.%${trimmed}%,name.ilike.%${trimmed}%`)
      .limit(10);

    if (excludeUserId) {
      req = req.neq('id', excludeUserId);
    }

    const { data, error } = await req;
    if (error || !data) return [];

    return data.map((row) => ({
      id: String(row.id),
      name: String(row.name || 'Larga Traveler'),
      username: String(row.username || '@traveler'),
      homeCity: String(row.home_city || 'Philippines'),
      passportId: typeof row.passport_id === 'string' ? row.passport_id : undefined,
      avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
    }));
  } catch {
    return [];
  }
}

/**
 * Sends a real cloud friend request row to Supabase `public.friendships`.
 */
export async function sendCloudFriendRequest(
  requesterId: string,
  addresseeId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Cloud sync is not configured.' };
  }
  try {
    const { error } = await supabase.from('friendships').upsert(
      {
        requester_id: requesterId,
        addressee_id: addresseeId,
        status: 'pending',
      },
      { onConflict: 'requester_id,addressee_id' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Request failed' };
  }
}

/**
 * Syncs a shared trip record to Supabase `public.shared_trips` for the signed-in creator.
 */
export async function syncSharedTripToCloud(
  trip: SharedTrip,
  creatorId: string
): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;
  try {
    const { error } = await supabase.from('shared_trips').upsert(
      {
        id: trip.id,
        creator_id: creatorId,
        title: trip.title,
        destination_id: trip.destinationId,
        destination_name: trip.destinationName,
        trip_date: trip.date,
        mode: trip.mode,
        estimated_cost_php: trip.estimatedCostPhp,
        participant_ids: trip.participantIds,
        notes: trip.notes,
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}
