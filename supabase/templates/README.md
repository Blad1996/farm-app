# Acrevo authentication email collection

The collection contains 13 English templates: six authentication emails and
seven security notifications. Each `.html` has a matching `-subject.txt`.
`manifest.json` maps the files to the Supabase template keys.

## Preview and installation

Open `http://localhost:3000/email-preview/index.html` while the app is running,
or open `public/email-preview/index.html` directly, to browse every design.
Previews contain fictional addresses/codes and inactive links. They never send
emails or use real accounts.

In **Supabase → Authentication → Emails → Templates**, open the matching type,
paste the subject from its `.txt` and the complete body from its `.html`, then
save. Repeat for each template you want to use. Enable the individual security
notifications you want Supabase to send; saving their designs does not enable
them automatically.

| Supabase email type | HTML file | Matching subject file |
| --- | --- | --- |
| Confirm signup | `confirm-signup.html` | `confirm-signup-subject.txt` |
| Invite user | `invite-user.html` | `invite-user-subject.txt` |
| Magic link | `magic-link.html` | `magic-link-subject.txt` |
| Change email address | `change-email.html` | `change-email-subject.txt` |
| Reset password | `reset-password.html` | `reset-password-subject.txt` |
| Reauthentication | `reauthentication.html` | `reauthentication-subject.txt` |
| Password changed | `password-changed.html` | `password-changed-subject.txt` |
| Email address changed | `email-changed.html` | `email-changed-subject.txt` |
| Phone number changed | `phone-changed.html` | `phone-changed-subject.txt` |
| Sign-in method linked | `sign-in-method-linked.html` | `sign-in-method-linked-subject.txt` |
| Sign-in method removed | `sign-in-method-removed.html` | `sign-in-method-removed-subject.txt` |
| Verification method added | `verification-method-added.html` | `verification-method-added-subject.txt` |
| Verification method removed | `verification-method-removed.html` | `verification-method-removed-subject.txt` |

These files are not database migrations. Pushing them to GitHub does not update
hosted Supabase templates or send any messages. No app rebuild is needed when
you save a hosted email template. Existing emails retain their original content.

## Preserve the correct variables

Keep `{{ .ConfirmationURL }}` intact in action emails. Supabase verifies that
link before redirecting to the app; a direct login URL cannot replace it.
Reauthentication uses `{{ .Token }}`, an email code rather than a Google
Authenticator code. It does not use a confirmation-link button.

The change-email confirmation uses `{{ .NewEmail }}`. The completed-change
notification instead uses `{{ .OldEmail }}` and `{{ .Email }}`. Phone, sign-in
provider and verification-method notices use only their supported variables.
Security notifications link to the configured `{{ .SiteURL }}`; they never
contain verification tokens or a link that performs an account change.
No fixed link/code lifetime is promised by these templates.

## Application support

- **Signup confirmation** is integrated with the Acrevo login flow.
- **Supabase Invite user** is an Auth invitation from the dashboard/admin API.
  It is distinct from Acrevo's **Team & Access** membership invitations. This
  template does not email those custom invitations or grant company membership.
  An Auth-invitation password-setup screen remains pending in the app.
- Password reset, email change and email reauthentication still need their
  respective request/finish screens. Saving these templates prepares their
  email designs; it does not implement those flows in Acrevo.
- Magic links and the other security notice types follow the providers/features
  enabled in Supabase. The app currently offers password login with TOTP.
- Security notifications require the corresponding Supabase settings and a
  working email sender. They use the project email quota.

## Regeneration and checks

Edit the definitions in `scripts/build-auth-email-templates.mjs`, then run:

```sh
node scripts/build-auth-email-templates.mjs
```

The signup HTML is the shared layout source. Keep its `acrevo:content` markers.
The generator preserves the brand, validates nested HTML, supported variables
per email type, token/link usage and preview substitution, then writes the other
templates, all subjects, manifest and public previews. The original command
`node scripts/preview-confirmation-email.mjs` still regenerates just the signup
preview.

The emails use inline styles and presentation tables, with mobile/dark-mode
enhancements. They need no external images, JavaScript or downloaded fonts.
Actual Gmail/Outlook rendering and delivery remain to be checked with real
messages; static HTML validation does not replace those checks. Restart a
production Next server after adding public preview files for the first time.

Reference: https://supabase.com/docs/guides/auth/auth-email-templates
