import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthApiError, AuthRetryableFetchError, AuthWeakPasswordError } from '@supabase/auth-js';
import { authFeedback, accountConfirmationRedirect } from '../app/auth-feedback.ts';

test('registration distinguishes email restrictions, quotas and disabled access using SDK errors', () => {
  const cases = [
    ['email_address_not_authorized', /custom SMTP/],
    ['over_email_send_rate_limit', /email limit has been reached/],
    ['over_request_rate_limit', /Too many attempts/],
    ['signup_disabled', /registration is disabled/],
    ['email_provider_disabled', /password access is disabled/],
    ['email_address_invalid', /valid email address/],
    ['captcha_failed', /CAPTCHA/],
    ['unexpected_failure', /Supabase Auth logs/],
  ];
  for (const [code, expected] of cases) {
    const feedback = authFeedback(new AuthApiError('Internal response deliberately withheld', 400, code), 'signup');
    assert.match(feedback.message, expected); assert.equal(feedback.reference, code);
    assert.equal(feedback.retryAfterSeconds, code.startsWith('over_') ? 60 : 0);
  }
});

test('password errors explain server policy without exposing raw provider messages', () => {
  const feedback = authFeedback(new AuthWeakPasswordError('Password should be at least 16 characters.', 422, ['length', 'characters', 'pwned']), 'signup');
  assert.match(feedback.message, /at least 16 characters/); assert.match(feedback.message, /uppercase and lowercase/); assert.match(feedback.message, /data breach/);
  assert.match(authFeedback(new AuthWeakPasswordError('Too short', 422, []), 'signup').message, /at least 12 characters/);
});

test('SDK 500 mail errors and network failures remain diagnosable without logging secrets', () => {
  const mail = authFeedback(new AuthRetryableFetchError('Error sending confirmation email', 500), 'signup');
  assert.equal(mail.reference, 'confirmation_email_failed'); assert.match(mail.message, /could not send/);
  const server = authFeedback(new AuthRetryableFetchError('Database exception with private data', 500), 'signup');
  assert.equal(server.reference, 'auth_server_error'); assert.doesNotMatch(server.message, /private data/);
  const network = authFeedback(new TypeError('Failed to fetch secret-token'), 'resend');
  assert.equal(network.reference, 'auth_connection_error'); assert.doesNotMatch(network.message, /secret-token/);
  const legacy = authFeedback(new AuthApiError('email rate limit exceeded', 429), 'resend');
  assert.equal(legacy.reference, 'over_email_send_rate_limit'); assert.equal(legacy.retryAfterSeconds, 60);
});

test('account-existence responses do not confirm whether an address is registered', () => {
  for (const code of ['email_exists', 'user_already_exists', 'invalid_credentials']) {
    const feedback = authFeedback(new AuthApiError('account@example.test already registered', 400, code), 'signup');
    assert.match(feedback.message, /If you already registered/); assert.doesNotMatch(feedback.message, /account@example.test/);
  }
  assert.match(authFeedback(new AuthApiError('', 400, 'email_not_confirmed'), 'signin').message, /Confirm your email/);
  const unknown = authFeedback({ code: 'secret<token>', status: 422, message: 'private response' }, 'signup');
  assert.equal(unknown.reference, 'auth_http_422'); assert.doesNotMatch(unknown.message, /private response/);
});

test('confirmation redirects keep the invitation but drop unrelated or external redirect parameters', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  assert.equal(accountConfirmationRedirect('https://farm.example', `?invitation=${id}&next=https://other.example&token=secret`), `https://farm.example/login?invitation=${id}`);
  assert.equal(accountConfirmationRedirect('http://localhost:3000', '?invitation=https://other.example'), 'http://localhost:3000/login');
  assert.equal(accountConfirmationRedirect('https://farm.example'), 'https://farm.example/login');
});
