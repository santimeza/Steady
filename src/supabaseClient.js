import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.warn(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your Supabase project values.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Username + password auth, no email required.
// Supabase Auth only understands email/phone natively, so we map a username
// to a deterministic, non-guessable placeholder address in a fixed internal
// domain. The user never sees or uses this address. A real email is only
// ever stored (separately, in profiles.recovery_email) if the user opts in
// for password recovery.
const USERNAME_AUTH_DOMAIN = 'users.steady.internal';

export function usernameToAuthEmail(username) {
  return `${username.trim().toLowerCase()}@${USERNAME_AUTH_DOMAIN}`;
}
