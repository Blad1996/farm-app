export type AuthAction = 'signup' | 'signin' | 'resend';
type Failure = { code?: string; status?: number; name?: string; message?: string; reasons?: string[] };
export type AuthFeedback = { message: string; reference: string; retryAfterSeconds: number };

// Only known descriptions and a bounded code are rendered. Never expose raw
// provider responses, account objects, passwords or tokens in the UI/logs.
export function authFeedback(error: unknown, action: AuthAction): AuthFeedback {
  const failure = error && typeof error === 'object' ? error as Failure : {};
  let code = typeof failure.code === 'string' && /^[a-z][a-z0-9_]{0,79}$/.test(failure.code) ? failure.code : '';
  const legacy = typeof failure.message === 'string' ? failure.message : '';
  if (!code) {
    if (/email rate limit exceeded/i.test(legacy)) code = 'over_email_send_rate_limit';
    else if (/email address not authorized/i.test(legacy)) code = 'email_address_not_authorized';
    else if (/error sending (confirmation|verification) email/i.test(legacy)) code = 'confirmation_email_failed';
  }
  const reference = code || (failure.status && failure.status >= 500 ? 'auth_server_error' : failure.status ? `auth_http_${failure.status}` : 'auth_connection_error');
  const result = (message: string, retryAfterSeconds = 0): AuthFeedback => ({ message, reference, retryAfterSeconds });
  switch (code) {
    case 'weak_password': {
      const reasons = Array.isArray(failure.reasons) ? failure.reasons : [];
      const minimum = Math.max(12, Math.min(128, Number(legacy.match(/at least\s+(\d+)\s+characters/i)?.[1]) || 12));
      return result(`Choose a stronger password with at least ${minimum} characters.${reasons.includes('characters') ? ' Include uppercase and lowercase letters, a number and a symbol.' : ''}${reasons.includes('pwned') ? ' This password has appeared in a data breach. Choose a different password.' : ' Avoid common or reused passwords.'}`);
    }
    case 'email_address_invalid': return result('Enter a valid email address that can receive confirmation emails.');
    case 'signup_disabled': return result('New account registration is disabled. Contact your administrator to enable sign-ups in Supabase Auth.');
    case 'email_provider_disabled': return result('Email and password access is disabled. Contact your administrator to enable it in Supabase Auth.');
    case 'email_address_not_authorized': return result('Confirmation email delivery is restricted by the authentication service. Contact your administrator to configure custom SMTP in Supabase Auth.');
    case 'confirmation_email_failed': return result('The authentication service could not send the confirmation email. Contact your administrator to check Supabase Auth email settings and logs.');
    case 'over_email_send_rate_limit': return result('The confirmation email limit has been reached. Try again later. If this continues, contact your administrator to check Supabase Auth email limits and SMTP settings.', 60);
    case 'over_request_rate_limit': return result('Too many attempts. Wait before trying again.', 60);
    case 'email_not_confirmed': return result('Confirm your email before signing in. Check your inbox and spam folder, or request another confirmation email below.');
    case 'email_exists': case 'user_already_exists': case 'invalid_credentials': return result(action === 'signin' ? 'Unable to sign in. Check your email and password. If you just registered, confirm your email first.' : 'Unable to complete registration with these details. If you already registered, sign in or request another confirmation email.');
    case 'captcha_failed': return result('The security check could not be completed. Contact your administrator to check the CAPTCHA configuration in Supabase Auth.');
    case 'unexpected_failure': case 'hook_timeout': case 'hook_timeout_after_retry': return result('The authentication service could not complete this request. Contact your administrator to check the Supabase Auth logs.');
    case 'request_timeout': return result('The request timed out. Check your connection before trying again.');
  }
  if (failure.status === 429) return result('Too many attempts. Wait before trying again.', 60);
  if (failure.status && failure.status >= 500) return result('The authentication service could not complete this request. Contact your administrator to check the Supabase Auth logs.');
  if (!failure.status) return result('Unable to connect to the authentication service. Check your connection and try again.');
  return result('The authentication service rejected this request. Contact your administrator with the error reference below.');
}

export function accountConfirmationRedirect(origin: string, search = '') {
  const url = new URL('/login', origin);
  const invitation = new URLSearchParams(search).get('invitation');
  if (invitation && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invitation)) url.searchParams.set('invitation', invitation);
  return url.toString();
}
