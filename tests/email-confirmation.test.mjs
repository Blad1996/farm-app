import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { readEmailConfirmation, confirmationLoginPath, checkEmailConfirmation } from '../app/email-confirmation.ts';

test('signup returns are handled separately from sign-in and password recovery links', () => {
  assert.deepEqual(readEmailConfirmation('#access_token=sample-token&refresh_token=private-refresh&type=signup'), { accessToken: 'sample-token', errorCode: '' });
  assert.equal(readEmailConfirmation('#access_token=sample-token&type=recovery'), null);
  assert.equal(readEmailConfirmation('#access_token=sample-token&type=magiclink'), null);
  assert.equal(readEmailConfirmation('#capabilities'), null);
  assert.equal(readEmailConfirmation(''), null);
  assert.deepEqual(readEmailConfirmation('#error=access_denied&error_code=otp_expired'), { accessToken: '', errorCode: 'otp_expired' });
});

test('login returns preserve only valid invitations and cannot redirect externally or retain tokens', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  assert.equal(confirmationLoginPath(`?invitation=${id}&next=https://other.example&access_token=private`), `/login?invitation=${id}`);
  assert.equal(confirmationLoginPath('?next=//other.example&invitation=invalid&confirmed=true'), '/login');
});

test('a confirmation is checked with the SDK without persisting a login session', async () => {
  const requests = [], storageWrites = [];
  const client = createClient('https://auth.example.test', 'public-test-key', {
    auth: { detectSessionInUrl: false, autoRefreshToken: false, storage: {
      getItem: () => null, setItem: (...args) => storageWrites.push(args), removeItem: (...args) => storageWrites.push(args),
    } },
    global: { fetch: async (input, options) => {
      requests.push({ url: String(input), method: options?.method, authorization: new Headers(options?.headers).get('authorization') });
      return new Response(JSON.stringify({ id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'member@example.test', email_confirmed_at: '2026-12-30T00:00:00Z', created_at: '2026-12-30T00:00:00Z', app_metadata: {}, user_metadata: {}, identities: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    } },
  });
  const callback = readEmailConfirmation('#access_token=sample-token&refresh_token=private-refresh&type=signup');
  assert.equal(await checkEmailConfirmation(client, callback), 'confirmed');
  assert.equal(callback.accessToken, '', 'the temporary token is cleared after checking');
  assert.equal(requests.length, 1); assert.equal(requests[0].method, 'GET');
  assert.equal(requests[0].url, 'https://auth.example.test/auth/v1/user');
  assert.equal(requests[0].authorization, 'Bearer sample-token');
  assert.deepEqual(storageWrites, []);
  assert.equal((await client.auth.getSession()).data.session, null);
});

test('expired, missing, invalid and unconfirmed returns never show a successful confirmation', async () => {
  let calls = 0;
  const client = { auth: { getUser: async () => { calls++; return { data: { user: null }, error: new Error('Invalid token') }; } } };
  assert.equal(await checkEmailConfirmation(client, { accessToken: '', errorCode: 'otp_expired' }), 'expired');
  assert.equal(await checkEmailConfirmation(client, { accessToken: '', errorCode: '' }), 'invalid');
  assert.equal(calls, 0);
  const invalid = { accessToken: 'invalid-token', errorCode: '' };
  assert.equal(await checkEmailConfirmation(client, invalid), 'invalid'); assert.equal(invalid.accessToken, '');
  const unconfirmed = { auth: { getUser: async () => ({ data: { user: { email_confirmed_at: null } }, error: null }) } };
  assert.equal(await checkEmailConfirmation(unconfirmed, { accessToken: 'sample-token', errorCode: '' }), 'invalid');
  const offline = { auth: { getUser: async () => { throw new TypeError('Network unavailable'); } } };
  const callback = { accessToken: 'sample-token', errorCode: '' };
  assert.equal(await checkEmailConfirmation(offline, callback), 'invalid'); assert.equal(callback.accessToken, '');
});
