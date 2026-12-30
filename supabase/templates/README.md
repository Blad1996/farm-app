# Acrevo authentication emails

## Confirm signup

- Subject: the contents of `confirm-signup-subject.txt`.
- Body: the complete contents of `confirm-signup.html`.
- Dashboard: **Supabase → Authentication → Emails → Templates → Confirm signup**.

Paste the subject and HTML body, then save. This folder is not a database
migration: pushing it to GitHub does not update a hosted Supabase template.
No application rebuild is required to change the hosted email template.

Keep every `{{ .ConfirmationURL }}` exactly as supplied. Supabase generates this
verification URL and includes the requested return to `/login`. Replacing it
with a direct login link would skip email verification. `{{ .Email }}` is filled
by Supabase. The template does not assume a fixed link expiry duration.

The email uses the Acrevo palette, a text wordmark, inline styles and presentation
tables. It needs no externally hosted images, JavaScript or downloaded fonts.
Mobile and dark-mode CSS progressively enhance the base email. Actual rendering
varies by mail client; confirm with an actual delivered email in your target
clients before considering Gmail/Outlook compatibility verified.

## Preview

Run `node scripts/preview-confirmation-email.mjs` and open
`http://localhost:3000/email-preview/confirm-signup.html` while the app is running,
or open `public/email-preview/confirm-signup.html` directly. The generated preview
has sample data and a non-functional verification link; it never sends email.
Regenerate the preview whenever the source template changes. With a production
Next server, restart it after adding the public preview for the first time.

For a real test, save the template in Supabase and explicitly use the app's
registration or confirmation resend flow. Existing emails retain their original
content. Reference: https://supabase.com/docs/guides/auth/auth-email-templates
