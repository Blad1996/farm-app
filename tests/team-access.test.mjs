import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { mockStorage } from './helpers/storage.mjs';

test('team invitations and membership changes enforce verified identity and administrator boundaries', async t => {
  const db = new PGlite();
  const owner = crypto.randomUUID(), operator = crypto.randomUUID(), otherAdmin = crypto.randomUUID(), outsider = crypto.randomUUID(), unverified = crypto.randomUUID();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key); insert into auth.users values('${owner}'),('${operator}'),('${otherAdmin}'),('${outsider}'),('${unverified}');
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
      grant usage on schema auth,public to anon,authenticated; grant execute on function auth.jwt(),auth.uid() to anon,authenticated;`);
    await mockStorage(db);
    const directory = new URL('../supabase/migrations/', import.meta.url);
    for (const file of (await readdir(directory)).filter(name => name.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, directory), 'utf8'));
    await db.query('update auth.users set email_confirmed_at=null where id=$1', [unverified]);
    async function asUser(user, aal = 'aal2', role = 'authenticated') {
      await db.exec('reset role');
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ sub: user, aal, role, email: `${operator}@example.test` })]);
      await db.exec(`set role ${role}`);
    }
    await asUser(owner);
    const company = (await db.query("select public.create_inventory_company('Team Farm') as c")).rows[0].c.id;
    const invite = async (user, role = 'operator', target = company) => (await db.query('select public.invite_company_member($1,$2,$3) as id', [target, ` ${user}@EXAMPLE.TEST `, role])).rows[0].id;
    const snapshot = async (target = company) => (await db.query('select public.team_access_snapshot($1) as s', [target])).rows[0].s;
    const inbox = async () => (await db.query('select public.my_company_invitations() as rows')).rows[0].rows;
    const accept = async id => (await db.query('select public.accept_company_invitation($1) as c', [id])).rows[0].c;
    const manage = (user, role, remove = false, target = company) => db.query('select public.manage_company_member($1,$2,$3,$4)', [target, user, role, remove]);
    const revoke = (id, target = company) => db.query('select public.revoke_company_invitation($1,$2)', [target, id]);
    let operatorInvite, secondInvite;
    await t.test('admin invitations persist with normalized email, expiry, role and audit history', async () => {
      operatorInvite = await invite(operator);
      const data = await snapshot(), row = data.invitations[0];
      assert.equal(row.email, `${operator}@example.test`); assert.equal(row.role, 'operator');
      assert.ok(Date.parse(row.expires_at) > Date.parse(row.created_at) + 6 * 86400000);
      assert.equal(data.events[0].action, 'invited');
      await assert.rejects(invite(operator, 'admin'), /active invitation already exists/);
      await assert.rejects(invite(outsider, 'owner'), /valid role/);
      await assert.rejects(db.query('select public.invite_company_member($1,$2,$3)', [company, 'bad email', 'admin']), /valid email/);
      await assert.rejects(db.query('select * from public.company_invitations'), /permission denied/);
      await assert.rejects(db.query("update public.company_members set role='admin'"), /permission denied/);
      await assert.rejects(db.query('select * from public.company_access_events'), /permission denied/);
    });
    await t.test('only the verified recipient can see or accept an invitation, even with a spoofed JWT email', async () => {
      await asUser(outsider); assert.deepEqual(await inbox(), []);
      await assert.rejects(accept(operatorInvite), /unavailable for your verified email/);
      await assert.rejects(snapshot(), /unavailable/);
      await asUser(operator); assert.equal((await inbox())[0].id, operatorInvite);
      assert.equal(await accept(operatorInvite), company); assert.equal(await accept(operatorInvite), company, 'retries are idempotent');
      assert.deepEqual(await inbox(), []);
      assert.equal((await snapshot()).role, 'operator'); assert.deepEqual((await snapshot()).members, []);
      assert.equal((await db.query('select * from public.companies')).rows.length, 1);
    });
    await t.test('operators cannot invite, revoke, promote or remove members', async () => {
      await assert.rejects(invite(outsider), /administrators/);
      await assert.rejects(revoke(operatorInvite), /administrators/);
      await assert.rejects(manage(operator, 'admin'), /administrators/);
      await assert.rejects(manage(owner, null, true), /administrators/);
    });
    await t.test('expired, revoked and unverified invitations never grant access', async () => {
      await asUser(owner); const revoked = await invite(outsider, 'admin'); await revoke(revoked);
      await asUser(outsider); await assert.rejects(accept(revoked), /expired or is no longer available/);
      await asUser(owner); const expired = await invite(outsider);
      await db.exec('reset role'); await db.query("update public.company_invitations set expires_at=now()-interval '1 day' where id=$1", [expired]);
      await asUser(outsider); assert.deepEqual(await inbox(), []); await assert.rejects(accept(expired), /expired/);
      await asUser(owner); const unverifiedInvite = await invite(unverified);
      await asUser(unverified); await assert.rejects(inbox(), /Confirm your account email/); await assert.rejects(accept(unverifiedInvite), /Confirm your account email/);
      await asUser(owner); const replacement = await invite(outsider); assert.notEqual(replacement, expired); await revoke(replacement);
    });
    await t.test('the last admin cannot be demoted or removed; membership changes take effect immediately', async () => {
      await asUser(owner); await assert.rejects(manage(owner, 'operator'), /at least one administrator/);
      await assert.rejects(manage(owner, null, true), /at least one administrator/);
      secondInvite = await invite(otherAdmin, 'admin'); await asUser(otherAdmin); await accept(secondInvite);
      await manage(owner, 'operator'); await asUser(owner); await assert.rejects(invite(outsider), /administrators/);
      await asUser(otherAdmin); await manage(owner, 'admin');
      assert.equal((await snapshot()).members.filter(member => member.role === 'admin').length, 2);
      await manage(operator, 'admin'); await asUser(operator); assert.equal((await snapshot()).role, 'admin');
      await asUser(owner); await manage(operator, 'operator'); await manage(operator, null, true);
      await asUser(operator); await assert.rejects(snapshot(), /unavailable/);
      await assert.rejects(accept(operatorInvite), /no longer available/, 'old accepted invitation cannot restore removed access');
      assert.equal((await db.query('select * from public.companies')).rows.length, 0);
    });
    await t.test('one account can join another company without changing an existing company or role', async () => {
      await asUser(outsider); const own = (await db.query("select public.create_inventory_company('Other Farm') as c")).rows[0].c.id;
      await assert.rejects(invite(operator, 'admin', company), /administrators/);
      await assert.rejects(manage(owner, 'operator', false, company), /administrators/);
      await assert.rejects(revoke(secondInvite, own), /unavailable/);
      const invitation = await invite(owner, 'operator', own);
      await asUser(owner); await accept(invitation);
      assert.equal((await db.query('select * from public.companies')).rows.length, 2);
      assert.equal((await snapshot()).role, 'admin'); assert.equal((await snapshot(own)).role, 'operator');
      await assert.rejects(invite(owner), /already belongs/);
      const events = (await snapshot()).events; assert.ok(events.some(event => event.action === 'member removed'));
      assert.ok(events.some(event => event.action === 'role changed'));
    });
    await t.test('anonymous and AAL1 sessions cannot use any access management endpoint', async () => {
      for (const [user, aal, role] of [[owner, 'aal1', 'authenticated'], [null, '', 'anon']]) {
        await asUser(user, aal, role);
        await assert.rejects(snapshot()); await assert.rejects(inbox()); await assert.rejects(invite(operator));
        await assert.rejects(manage(owner, 'operator')); await assert.rejects(accept(operatorInvite)); await assert.rejects(revoke(secondInvite));
      }
    });
  } finally { await db.close(); }
});
