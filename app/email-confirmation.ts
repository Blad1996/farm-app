import { accountConfirmationRedirect } from './auth-feedback.ts';

export type EmailConfirmationReturn = { accessToken: string; errorCode: string };
export type ConfirmationOutcome = 'confirmed' | 'expired' | 'invalid';

export function readEmailConfirmation(hash: string): EmailConfirmationReturn | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const type = params.get('type');
  if (type && type !== 'signup') return null;
  if (type !== 'signup' && !params.has('error') && !params.has('error_code')) return null;
  return { accessToken: params.get('access_token') || '', errorCode: params.get('error_code') || (params.has('error') ? 'invalid_link' : '') };
}

export function confirmationLoginPath(search: string) {
  const url = new URL(accountConfirmationRedirect('https://local.invalid', search));
  return url.pathname + url.search;
}

type ConfirmationClient = { auth: { getUser: (token: string) => Promise<{ data: { user: { email_confirmed_at?: string | null } | null }; error: unknown }> } };
export async function checkEmailConfirmation(client: ConfirmationClient, callback: EmailConfirmationReturn): Promise<ConfirmationOutcome> {
  try {
    if (callback.errorCode === 'otp_expired') return 'expired';
    if (callback.errorCode || !callback.accessToken) return 'invalid';
    // Validate with Supabase, without saving a session or consuming a refresh
    // token. Confirming an address must not sign the visitor into the workspace.
    const result = await client.auth.getUser(callback.accessToken);
    return !result.error && result.data.user?.email_confirmed_at ? 'confirmed' : 'invalid';
  } catch { return 'invalid'; }
  finally { callback.accessToken = ''; }
}
