import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isValidUrl = (value) =>
  typeof value === 'string' &&
  value.startsWith('https://') &&
  !value.includes('your-project-id');

const isValidKey = (value) =>
  typeof value === 'string' &&
  value.length > 20 &&
  !value.includes('your-supabase-anon-key');

export const isSupabaseConfigured =
  isValidUrl(supabaseUrl) && isValidKey(supabaseAnonKey);

/**
 * Frontend Supabase client initialized strictly with the public anon key.
 * NEVER import or expose SUPABASE_SERVICE_ROLE_KEY in frontend code.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
