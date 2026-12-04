import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Lazily create the Supabase client so a missing env var degrades the
 * Supabase-backed features instead of white-screening every page that
 * imports a store.
 */
let cached: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function createSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see web/.env.example).'
    );
  }
  return createClient(url, anonKey);
}

/**
 * Proxy client: safe to import anywhere. The first real call throws a clear
 * configuration error, which stores already catch and fall back to local data.
 */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (!cached) cached = createSupabaseClient();
    const value = (cached as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === 'function' ? value.bind(cached) : value;
  },
});
