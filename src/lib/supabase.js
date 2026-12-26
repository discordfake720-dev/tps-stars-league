import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

/** True for keys that bypass Row Level Security and must never reach a browser. */
function isSecretKey(value) {
  if (value.startsWith('sb_secret_')) return true;
  try {
    const payload = value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'service_role';
  } catch {
    return false;
  }
}

export let configError = null;
if (url || key) {
  if (!url || !key) configError = 'Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or neither.';
  else if (isSecretKey(key))
    configError = 'A secret key is configured in the frontend. Replace it with the publishable (anon) key, then rotate the secret key in Supabase.';
}

export const supabase = url && key && !configError ? createClient(url, key) : null;
export const isDemo = !url && !key;
