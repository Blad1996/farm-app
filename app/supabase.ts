import { createClient } from '@supabase/supabase-js';
import { readEmailConfirmation } from './email-confirmation';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

let initialEmailConfirmation = typeof window === 'undefined' ? null : readEmailConfirmation(window.location.hash);
export function takeEmailConfirmationReturn() {
  const callback = initialEmailConfirmation;
  initialEmailConfirmation = null;
  return callback;
}

export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'implicit', detectSessionInUrl: !initialEmailConfirmation } }) : null;
