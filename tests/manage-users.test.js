import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/manage-users/handler.js';

function setup(role) {
  const calls = [];
  const admin = {
    auth: {
      getUser: async (token) => (token === 'good' ? { data: { user: { id: 'me' } } } : { data: {}, error: new Error('bad') }),
      admin: {
        createUser: async (u) => { calls.push(['create', u.email]); return { data: { user: { id: 'new' } } }; },
        deleteUser: async (id) => { calls.push(['delete', id]); return {}; },
        updateUserById: async (id) => { calls.push(['password', id]); return {}; },
      },
    },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: { role } }) }) }),
      update: (values) => ({ eq: async () => { calls.push(['role', values.role]); return {}; } }),
    }),
  };
  const handle = createHandler(admin);
  const send = (body, token = 'good') =>
    handle(new Request('http://x', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }));
  return { calls, send };
}

const create = { action: 'create', email: 'a@b.co', password: 'long-enough-1', role: 'editor' };

test('rejects anonymous, expired and non-admin callers', async () => {
  assert.equal((await setup('admin').send(create, null)).status, 401);
  assert.equal((await setup('admin').send(create, 'stale')).status, 401);
  for (const role of ['editor', 'viewer']) {
    const { send, calls } = setup(role);
    assert.equal((await send(create)).status, 403);
    assert.equal(calls.length, 0);
  }
});

test('admin can create, reset and delete, with validation', async () => {
  const { send, calls } = setup('admin');
  assert.equal((await send(create)).status, 200);
  assert.equal((await send({ ...create, password: 'short' })).status, 400);
  assert.equal((await send({ ...create, role: 'owner' })).status, 400);
  assert.equal((await send({ action: 'delete', userId: 'me' })).status, 400);
  assert.equal((await send({ action: 'delete', userId: 'other' })).status, 200);
  assert.equal((await send({ action: 'reset_password', userId: 'other', password: 'long-enough-2' })).status, 200);
  assert.deepEqual(calls, [['create', 'a@b.co'], ['role', 'editor'], ['delete', 'other'], ['password', 'other']]);
});
