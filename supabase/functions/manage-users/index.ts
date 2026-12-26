// Deploy: supabase functions deploy manage-users --no-verify-jwt
// (the handler verifies the caller's token and role itself).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createHandler } from './handler.js';

const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
const secretKey = keys ? JSON.parse(keys).default : Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Optional: set the ALLOWED_ORIGIN secret to your site address.
Deno.serve(createHandler(admin, Deno.env.get('ALLOWED_ORIGIN') ?? '*'));
