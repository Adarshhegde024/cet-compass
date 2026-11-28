import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The project URL and publishable key are public by design: they ship to every
// visitor's browser, and Row Level Security (supabase/migrations) protects the data.
// They're built in so hosted builds (e.g. Lovable) work without extra setup;
// VITE_ env variables override them, e.g. to point a local build at another project.
const DEFAULT_URL = "https://hegludkglgmoecphzkur.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_FSpQfXgC3LvJai0ytcaqAQ_UcFnXydz";

const url = (import.meta.env.VITE_SUPABASE_URL || DEFAULT_URL).trim();
const anonKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  DEFAULT_PUBLISHABLE_KEY
).trim();

/** True when the Supabase URL and key are configured. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/**
 * Supabase client, or null when the project isn't configured yet.
 * Pages show a "not connected" notice instead of crashing in that case.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "CET Navigator isn't connected to its database yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
    );
  }
  return supabase;
}
