'use client';

import { useEffect } from 'react';
import { confirmationLoginPath, readEmailConfirmation } from './email-confirmation';

// Handles existing email templates that return to Site URL (the public home).
// The fragment stays in the browser and is never included in a server request.
export default function EmailConfirmationRedirect() {
  useEffect(() => {
    if (readEmailConfirmation(window.location.hash)) window.location.replace(confirmationLoginPath(window.location.search) + window.location.hash);
  }, []);
  return null;
}
