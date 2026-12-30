import { readFile, writeFile, mkdir } from 'node:fs/promises';

const source = new URL('../supabase/templates/confirm-signup.html', import.meta.url);
const directory = new URL('../public/email-preview/', import.meta.url);
const html = (await readFile(source, 'utf8'))
  .replaceAll('{{ .Email }}', 'you@example.com')
  .replaceAll('{{ .ConfirmationURL }}', '#preview-only');
if (/\{\{/.test(html)) throw new Error('Preview contains an unresolved template variable.');
await mkdir(directory, { recursive: true });
await writeFile(new URL('confirm-signup.html', directory), html, 'utf8');
console.log('Email preview ready: /email-preview/confirm-signup.html (sample data, no email sent).');
