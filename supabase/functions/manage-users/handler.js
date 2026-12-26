// Account creation and deletion need the secret key, so they run here on
// Supabase's servers, never in the browser. Every request is checked for a
// signed-in administrator first.
const ROLES = ['admin', 'editor', 'viewer'];

export function createHandler(admin, allowedOrigin = '*') {
  const headers = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers });

  return async function handle(request) {
    if (request.method === 'OPTIONS') return new Response('ok', { headers });
    if (request.method !== 'POST') return reply(405, { error: 'Use POST.' });

    const token = request.headers.get('Authorization')?.replace(/^Bearer /i, '');
    if (!token) return reply(401, { error: 'Sign in first.' });
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth?.user) return reply(401, { error: 'Your session has expired. Sign in again.' });

    const { data: caller } = await admin.from('users').select('role').eq('id', auth.user.id).single();
    if (caller?.role !== 'admin') return reply(403, { error: 'Only administrators can manage accounts.' });

    let body;
    try {
      body = await request.json();
    } catch {
      return reply(400, { error: 'Invalid request.' });
    }
    const { action, email, password, full_name = '', role = 'viewer', userId } = body ?? {};
    const weak = typeof password !== 'string' || password.length < 10;

    if (action === 'create') {
      if (!email || weak) return reply(400, { error: 'Enter an email and a password of at least 10 characters.' });
      if (!ROLES.includes(role)) return reply(400, { error: 'Unknown role.' });
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name },
      });
      if (error) return reply(400, { error: error.message });
      const { error: roleError } = await admin.from('users').update({ role, full_name }).eq('id', data.user.id);
      if (roleError) return reply(500, { error: `Account created, but the role was not set: ${roleError.message}` });
      return reply(200, { id: data.user.id });
    }

    if (!userId) return reply(400, { error: 'Choose an account.' });

    if (action === 'reset_password') {
      if (weak) return reply(400, { error: 'Use a password of at least 10 characters.' });
      const { error } = await admin.auth.admin.updateUserById(userId, { password });
      return error ? reply(400, { error: error.message }) : reply(200, { ok: true });
    }

    if (action === 'delete') {
      if (userId === auth.user.id) return reply(400, { error: 'You cannot delete your own account.' });
      const { error } = await admin.auth.admin.deleteUser(userId);
      return error ? reply(400, { error: error.message }) : reply(200, { ok: true });
    }

    return reply(400, { error: 'Unknown action.' });
  };
}
