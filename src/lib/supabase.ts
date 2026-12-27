/**
 * SchemeConnect India - Supabase Client Configuration
 * Connects using the public Project URL and Publishable API Key.
 * All data access respects PostgreSQL Row Level Security (RLS) policies.
 */

import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(rawUrl: string): string {
  return rawUrl
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const SUPABASE_URL = normalizeSupabaseUrl(
  import.meta.env.VITE_SUPABASE_URL || 'https://zglqtbkpqzbvnjrhuxch.supabase.co'
);

const SUPABASE_PUBLISHABLE_KEY = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_dg7g36KHvZo8g3bDm3A9Bw_pFQCc1ki'
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns true if the given user ID is a Supabase Auth UUID (as opposed to a local demo persona ID).
 */
export function isSupabaseUserId(id?: string | null): id is string {
  return typeof id === 'string' && UUID_REGEX.test(id);
}
