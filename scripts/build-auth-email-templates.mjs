import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const templates = new URL('../supabase/templates/', import.meta.url);
const previews = new URL('../public/email-preview/', import.meta.url);
const base = await readFile(new URL('confirm-signup.html', templates), 'utf8');
const startMarker = '<!-- acrevo:content:start -->', endMarker = '<!-- acrevo:content:end -->';
assert.equal(base.split(startMarker).length, 2); assert.equal(base.split(endMarker).length, 2);

const paragraph = text => `<p class="muted" style="margin:0 0 20px;color:#5f665f;font-size:15px;line-height:25px;">${text}</p>`;
const details = rows => `<table role="presentation" width="100%" class="soft" style="width:100%;background-color:#f1f5e9;border:1px solid #dfe8d5;border-radius:8px;margin:0 0 26px;"><tr><td style="padding:18px 20px;">${rows.map(([label, value]) => `<p class="muted" style="margin:0 0 4px;color:#5f665f;font-size:11px;line-height:18px;">${label}</p><p class="ink" style="margin:0 0 12px;color:#0f3d2e;font-size:14px;line-height:23px;font-weight:700;overflow-wrap:anywhere;word-break:break-word;">${value}</p>`).join('')}</td></tr></table>`;
const button = (label, url) => `<table role="presentation" class="button-table" style="margin:0 0 24px;"><tr><td bgcolor="#1f7a4d" align="center" style="background-color:#1f7a4d;border-radius:7px;mso-padding-alt:17px 30px;"><a href="${url}" style="display:block;padding:17px 30px;border:1px solid #1f7a4d;border-radius:7px;color:#ffffff;font-size:15px;line-height:20px;font-weight:700;text-decoration:none;text-align:center;mso-padding-alt:0;">${label}&nbsp; &rarr;</a></td></tr></table>`;
const fallback = url => `<div class="divider" style="border-top:1px solid #e4e8e1;margin:26px 0 18px;"></div><p class="muted" style="margin:0 0 8px;color:#5f665f;font-size:12px;line-height:20px;">Button not working? Copy and paste this link into your browser:</p><p style="margin:0;font-size:12px;line-height:20px;word-break:break-all;overflow-wrap:anywhere;"><a class="link" href="${url}" style="color:#1f7a4d;text-decoration:underline;word-break:break-all;">${url}</a></p>`;
const securityNote = paragraph('If you didn&rsquo;t make this change, contact your workspace administrator immediately. Never share your password or verification codes.');

const definitions = [
  { id:'invite-user', name:'Invite user', key:'invite', group:'Authentication', subject:'You are invited to Acrevo', eyebrow:'MAKE ROOM FOR YOUR TEAM', hero:'Better together.<br /><span style="color:#b9df8d;">Welcome to Acrevo.</span>', title:'You have been invited', text:'An administrator has invited you to create or access your Acrevo account. Use the link below to continue your account setup.', fields:[['Invited email','{{ .Email }}']], action:'Accept invitation', hint:'Follow the on-screen steps to finish setting up your account. Access to a company workspace depends on the membership assigned by its administrator.', ignore:'Not expecting an invitation? You can ignore this email.' },
  { id:'magic-link', name:'Magic link', key:'magic_link', group:'Authentication', subject:'Your sign-in link | Acrevo', eyebrow:'YOUR WORKSPACE IS WAITING', hero:'Back to your farm.<br /><span style="color:#b9df8d;">Back in focus.</span>', title:'Your sign-in link', text:'You requested a link to sign in to Acrevo. Use the button below to continue.', fields:[['Account email','{{ .Email }}']], action:'Sign in to Acrevo', hint:'Use this link only if you requested it. Any required two-step verification still applies when you open your workspace.', ignore:'Didn’t request a sign-in link? You can ignore this email.' },
  { id:'reset-password', name:'Reset password', key:'recovery', group:'Authentication', subject:'Reset your password | Acrevo', eyebrow:'A SECURE WAY BACK', hero:'A fresh password.<br /><span style="color:#b9df8d;">A clearer start.</span>', title:'Reset your password', text:'We received a request to reset the password for your Acrevo account. Follow the link below to choose a new password.', fields:[['Account email','{{ .Email }}']], action:'Reset password', hint:'Choose a strong password that you do not use on other sites. This link is for your account only.', ignore:'Didn’t request a password reset? Ignore this email. This request alone does not change your password.' },
  { id:'change-email', name:'Change email address', key:'email_change', group:'Authentication', subject:'Confirm your email change | Acrevo', eyebrow:'KEEP YOUR ACCOUNT CONNECTED', hero:'A new address.<br /><span style="color:#b9df8d;">The same workspace.</span>', title:'Confirm your email change', text:'A request was made to change the email address linked to your Acrevo account. Review the details before confirming.', fields:[['Current email','{{ .Email }}'],['Requested email','{{ .NewEmail }}']], action:'Confirm email change', hint:'Depending on your account settings, you may need to confirm the change from both your current and new email addresses.', ignore:'Didn’t request this change? Do not confirm it. Contact your workspace administrator.' },
  { id:'reauthentication', name:'Reauthentication', key:'reauthentication', group:'Authentication', subject:'Your verification code | Acrevo', eyebrow:'ONE MORE SECURITY CHECK', hero:'Your account.<br /><span style="color:#b9df8d;">Your confirmation.</span>', title:'Confirm it is you', text:'Use this email verification code in the Acrevo screen where you requested it to continue the sensitive account action.', fields:[['Account email','{{ .Email }}']], otp:true, hint:'This email code is separate from the code in Google Authenticator. Use it only for the action you requested, and never share it.', ignore:'Didn’t request this code? Do not use or share it. Contact your workspace administrator if you suspect unexpected account activity.' },
  { id:'password-changed', name:'Password changed', key:'password_changed_notification', group:'Security notification', subject:'Your password was changed | Acrevo', title:'Your password was changed', text:'The password for your Acrevo account was changed. This email is a notification of a completed change.', fields:[['Account email','{{ .Email }}']] },
  { id:'email-changed', name:'Email address changed', key:'email_changed_notification', group:'Security notification', subject:'Your email address was changed | Acrevo', title:'Your email address was changed', text:'The email address linked to your Acrevo account was updated. Review the change below.', fields:[['Previous email','{{ .OldEmail }}'],['Current email','{{ .Email }}']] },
  { id:'phone-changed', name:'Phone number changed', key:'phone_changed_notification', group:'Security notification', subject:'Your phone number was changed | Acrevo', title:'Your phone number was changed', text:'The phone number associated with your Acrevo account was updated. Review the change below.', fields:[['Account email','{{ .Email }}'],['Previous phone number','{{ .OldPhone }}'],['Current phone number','{{ .Phone }}']] },
  { id:'sign-in-method-linked', name:'Sign-in method linked', key:'identity_linked_notification', group:'Security notification', subject:'A sign-in method was linked | Acrevo', title:'A sign-in method was linked', text:'A sign-in provider was linked to your Acrevo account. Review this update to your account access.', fields:[['Account email','{{ .Email }}'],['Sign-in provider','{{ .Provider }}']] },
  { id:'sign-in-method-removed', name:'Sign-in method removed', key:'identity_unlinked_notification', group:'Security notification', subject:'A sign-in method was removed | Acrevo', title:'A sign-in method was removed', text:'A sign-in provider was removed from your Acrevo account. Review this update to your account access.', fields:[['Account email','{{ .Email }}'],['Removed provider','{{ .Provider }}']] },
  { id:'verification-method-added', name:'Verification method added', key:'mfa_factor_enrolled_notification', group:'Security notification', subject:'A verification method was added | Acrevo', title:'A verification method was added', text:'A new two-step verification method was added to your Acrevo account.', fields:[['Account email','{{ .Email }}'],['Verification method','{{ .FactorType }}']] },
  { id:'verification-method-removed', name:'Verification method removed', key:'mfa_factor_unenrolled_notification', group:'Security notification', subject:'A verification method was removed | Acrevo', title:'A verification method was removed', text:'A two-step verification method was removed from your Acrevo account. Review this change to your account security.', fields:[['Account email','{{ .Email }}'],['Removed verification method','{{ .FactorType }}']] },
];

function replaceOnce(html, before, after) {
  assert.ok(html.includes(before), `Base email is missing: ${before}`);
  assert.equal(html.indexOf(before), html.lastIndexOf(before), 'Base slot must be unique');
  return html.replace(before, after);
}
function render(definition) {
  const security = definition.group === 'Security notification';
  const url = security ? '{{ .SiteURL }}' : '{{ .ConfirmationURL }}';
  const content = `<p class="muted" style="margin:0 0 10px;color:#5f665f;font-size:10px;line-height:16px;letter-spacing:1.6px;font-weight:700;">${security ? 'ACCOUNT SECURITY UPDATE' : 'YOUR ACREVO ACCOUNT'}</p>
    <h2 class="ink" style="margin:0 0 16px;color:#0f3d2e;font-size:25px;line-height:32px;letter-spacing:-0.7px;font-weight:700;">${definition.title}</h2>
    ${paragraph(definition.text)}${details(definition.fields)}
    ${definition.otp ? `<div class="soft" style="background-color:#f1f5e9;border:1px solid #dfe8d5;border-radius:8px;padding:22px;text-align:center;margin:0 0 24px;"><p class="muted" style="margin:0 0 10px;color:#5f665f;font-size:11px;line-height:18px;">YOUR VERIFICATION CODE</p><p class="ink" style="margin:0;color:#0f3d2e;font-family:Consolas,monospace;font-size:30px;line-height:42px;font-weight:700;letter-spacing:5px;">{{ .Token }}</p></div>` : button(definition.action || 'Open Acrevo', url)}
    ${security ? securityNote : paragraph(definition.hint)}
    ${definition.otp ? '' : fallback(url)}`;
  let html = base.slice(0, base.indexOf(startMarker) + startMarker.length) + '\n' + content + '\n' + base.slice(base.indexOf(endMarker));
  html = replaceOnce(html, 'Confirm your email | Acrevo', definition.subject);
  html = replaceOnce(html, 'A little clarity starts here. Confirm your email to get started with Acrevo.', definition.subject + '. ' + (security ? 'Review this update to your account security.' : 'A message about your Acrevo account.'));
  html = replaceOnce(html, 'YOUR NEXT SEASON STARTS HERE', definition.eyebrow || 'KEEPING YOUR ACCOUNT IN VIEW');
  html = replaceOnce(html, 'A clearer view.<br /><span style="color: #b9df8d;">A fresh start.</span>', definition.hero || 'Your account.<br /><span style="color:#b9df8d;">Kept in view.</span>');
  html = replaceOnce(html, 'Your fields, stock and everyday farm work.<br />One connected workspace.', security ? 'A notification about your account.<br />A little awareness goes a long way.' : 'One connected workspace.<br />Every acre, accounted for.');
  html = replaceOnce(html, 'Didn&rsquo;t create an Acrevo account? You can safely ignore this email.', definition.ignore || 'Recognize this change? No further action is needed.');
  html = replaceOnce(html, 'An account confirmation email. Keep this link private.', security ? 'An account security notification from Acrevo.' : definition.otp ? 'An account verification email. Keep your code private.' : 'An account email from Acrevo. Keep this link private.');
  return html.replace(/[ \t]+$/gm, '');
}

const samples = { Email:'you@example.com', NewEmail:'new-address@example.com', OldEmail:'previous-address@example.com', Phone:'+1 416 555 0101', OldPhone:'+1 416 555 0100', Provider:'Google', FactorType:'totp', Token:'123456', ConfirmationURL:'#preview-only', SiteURL:'#preview-only' };
function preview(html) {
  const rendered = html.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_, variable) => { assert.ok(Object.hasOwn(samples, variable), `Unknown variable: ${variable}`); return samples[variable]; });
  assert.ok(!rendered.includes('{{'), 'Preview must contain only sample values');
  return rendered;
}
function validate(html, key) {
  assert.ok(!/<script|<form|<iframe|\son\w+\s*=/i.test(html), 'Email cannot contain scripts or forms');
  const variables = [...html.matchAll(/\{\{\s*\.(\w+)\s*\}\}/g)].map(match => match[1]);
  const specific = { email_change:['NewEmail'], email_changed_notification:['OldEmail'], phone_changed_notification:['Phone','OldPhone'], identity_linked_notification:['Provider'], identity_unlinked_notification:['Provider'], mfa_factor_enrolled_notification:['FactorType'], mfa_factor_unenrolled_notification:['FactorType'] };
  const allowed = new Set(['Email', ...(specific[key] || []), ...(key.endsWith('_notification') ? ['SiteURL'] : key === 'reauthentication' ? ['Token'] : ['ConfirmationURL'])]);
  for (const variable of variables) assert.ok(Object.hasOwn(samples, variable) && allowed.has(variable), `Unsupported variable for ${key}: ${variable}`);
  const stack = [], voidTags = new Set(['meta','br','hr','img','input','link']);
  for (const match of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)) {
    const tag = match[2].toLowerCase(); if (voidTags.has(tag)) continue;
    if (match[1]) assert.equal(stack.pop(), tag, 'HTML nesting must remain balanced'); else stack.push(tag);
  }
  assert.deepEqual(stack, []);
  if (key.endsWith('_notification')) { assert.ok(!variables.includes('ConfirmationURL') && !variables.includes('Token')); }
  else if (key === 'reauthentication') { assert.ok(variables.includes('Token') && !variables.includes('ConfirmationURL')); }
  else { assert.equal((html.match(/href="\{\{ \.ConfirmationURL \}\}"/g) || []).length, 2); }
  assert.ok(Buffer.byteLength(html) < 100_000, 'Keep individual emails below typical clipping thresholds');
}

await mkdir(previews, { recursive:true });
const manifest = [{ id:'confirm-signup', name:'Confirm signup', key:'confirmation', group:'Authentication', subject:(await readFile(new URL('confirm-signup-subject.txt', templates), 'utf8')).trim() }];
validate(base, 'confirmation');
await writeFile(new URL('confirm-signup.html', previews), preview(base), 'utf8');
for (const definition of definitions) {
  const html = render(definition); validate(html, definition.key);
  await writeFile(new URL(`${definition.id}.html`, templates), html, 'utf8');
  await writeFile(new URL(`${definition.id}-subject.txt`, templates), definition.subject + '\n', 'utf8');
  await writeFile(new URL(`${definition.id}.html`, previews), preview(html), 'utf8');
  manifest.push(Object.fromEntries(['id','name','key','group','subject'].map(key => [key, definition[key]])));
}
await writeFile(new URL('manifest.json', templates), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const catalogue = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acrevo email collection</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f5ef;color:#17201b;font:16px/1.7 Arial,Helvetica,sans-serif}main{max-width:1160px;margin:auto;padding:52px 24px}header{margin-bottom:40px}.brand{font-size:30px;font-weight:800;color:#0f3d2e;letter-spacing:-1px}.eyebrow{color:#1f7a4d;font-size:11px;letter-spacing:2px;font-weight:bold;margin-top:30px}h1{font-size:clamp(32px,5vw,52px);color:#0f3d2e;line-height:1.1;letter-spacing:-2px;margin:16px 0}header p{max-width:680px;color:#5f665f}section{margin-top:38px}h2{color:#0f3d2e;font-size:22px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}article{background:white;border:1px solid #dce3d7;border-radius:12px;overflow:hidden}article>div{padding:24px}.stripe{height:7px;background:linear-gradient(90deg,#0f3d2e 50%,#1f7a4d 50%,#9bd34a)}h3{font-size:19px;line-height:1.4;color:#0f3d2e;margin:0 0 12px}article p{font-size:13px;color:#5f665f;margin:0 0 22px;min-height:44px}.links{display:flex;align-items:center;gap:16px;flex-wrap:wrap}a{color:#1f7a4d;font-size:13px}a:focus-visible{outline:3px solid #9bd34a;outline-offset:4px}.primary{background:#1f7a4d;color:white;padding:10px 15px;border-radius:6px;text-decoration:none;font-weight:bold}footer{margin-top:40px;padding-top:24px;border-top:1px solid #dce3d7;font-size:13px;color:#5f665f}
</style></head><body><main><header><div class="brand">Acrevo.</div><p class="eyebrow">THE ACCOUNT EMAIL COLLECTION</p><h1>Every message,<br>thoughtfully connected.</h1><p>13 branded authentication and security emails. Explore each design with sample data, or open the original template to copy into Supabase.</p></header>${['Authentication','Security notification'].map(group => `<section><h2>${group === 'Authentication' ? 'Authentication' : 'Security notifications'}</h2><div class="grid">${manifest.filter(item => item.group === group).map(item => `<article><div class="stripe"></div><div><h3>${item.name}</h3><p>${item.subject}</p><div class="links"><a class="primary" href="${item.id}.html">View email &rarr;</a><a href="https://github.com/Blad1996/farm-app/blob/main/supabase/templates/${item.id}.html">Template source</a></div></div></article>`).join('')}</div></section>`).join('')}<footer>Preview only &middot; Sample addresses and codes &middot; No emails are sent.<br>Templates must be saved in Supabase before use. Application support varies by email flow; see the setup guide.</footer></main></body></html>`;
await writeFile(new URL('index.html', previews), catalogue, 'utf8');
console.log(`Generated and validated ${manifest.length} email templates, subjects and previews. Catalogue: /email-preview/index.html`);
