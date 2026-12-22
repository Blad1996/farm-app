'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from './supabase';

type Role = 'admin' | 'operator';
type Member = { user_id: string; email: string | null; role: Role };
type Invitation = { id: string; email: string; role: Role; status: string; expires_at: string; created_at: string };
type IncomingInvitation = { id: string; company_name: string; role: Role; expires_at: string };
type AccessEvent = { id: string; action: string; subject_email: string; role: Role; created_at: string };
type Snapshot = { role: Role; members: Member[]; invitations: Invitation[]; events: AccessEvent[] };
const roleName = (role: Role) => role === 'admin' ? 'Administrator' : 'Operator';
const dateTime = (value: string) => new Date(value).toLocaleString('en-CA');
const setupMessage = 'Team access is unavailable. Ask your administrator to apply the Team & Access database migration, then refresh.';
async function call<T>(name: string, args = {}): Promise<T> {
  if (!supabase) throw new Error('Sign in to use team access.');
  const result = await supabase.rpc(name, args).abortSignal(AbortSignal.timeout(20000));
  if (result.error) throw new Error(['PGRST202', 'PGRST205', '42883'].includes(result.error.code) ? setupMessage : result.error.message);
  return result.data as T;
}
const message = (error: unknown) => error instanceof Error ? error.message : 'Unable to complete this action. Please try again.';

export function MyInvitations({ onAccepted }: { onAccepted: (companyId: string) => void }) {
  const [rows, setRows] = useState<IncomingInvitation[]>([]), [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    let cancelled = false; setLoading(true); setError('');
    call<IncomingInvitation[]>('my_company_invitations').then(data => { if (!cancelled) setRows(data); })
      .catch(failure => { if (!cancelled) setError(message(failure)); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [revision]);
  async function accept(id: string) {
    if (lock.current) return; lock.current = true; setBusy(true); setError('');
    try { const companyId = await call<string>('accept_company_invitation', { p_invitation: id }); onAccepted(companyId); setRevision(value => value + 1); }
    catch (failure) { setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section className="panel team-card"><div className="team-heading"><h2>Invitations for you</h2><button type="button" className="button secondary small" disabled={busy || loading} onClick={() => setRevision(value => value + 1)}>Refresh</button></div>
    <p>Only invitations sent to your verified account email appear here. Accept after signing in and completing two-step verification.</p>
    {loading && <p role="status">Loading invitations…</p>}{error && <p className="error" role="alert">{error}</p>}
    {!loading && !error && !rows.length && <p>No pending invitations for this account. Check that you used the invited email. An invitation may also have expired or been revoked.</p>}
    {rows.map(row => <div className="team-incoming" key={row.id}><div><strong>{row.company_name}</strong><p>{roleName(row.role)} · Expires {dateTime(row.expires_at)}</p></div><button type="button" className="button" disabled={busy} onClick={() => void accept(row.id)}>Accept invitation</button></div>)}
  </section>;
}

export default function TeamAccess({ companyId, currentUserId, onMembershipChanged }: { companyId: string; currentUserId: string; onMembershipChanged: (companyId?: string) => void }) {
  const [data, setData] = useState<Snapshot | null>(null), [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [email, setEmail] = useState(''), [role, setRole] = useState<Role>('operator');
  const [confirmation, setConfirmation] = useState<{ member: Member; role: Role; remove: boolean } | null>(null);
  const [share, setShare] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    let cancelled = false; setLoading(true); setError(''); setData(null);
    call<Snapshot>('team_access_snapshot', { p_company: companyId }).then(value => { if (!cancelled) setData(value); })
      .catch(failure => { if (!cancelled) setError(message(failure)); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [companyId, revision]);
  async function run(action: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { await action(); setRevision(value => value + 1); }
    catch (failure) { setError(message(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  function invite(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const id = await call<string>('invite_company_member', { p_company: companyId, p_email: email.trim(), p_role: role });
      setShare(`${window.location.origin}/login?invitation=${encodeURIComponent(id)}`);
      setEmail(''); setRole('operator'); setNotice('Invitation created. Share the link with the recipient. No email has been sent.');
    });
  }
  const adminCount = data?.members.filter(member => member.role === 'admin').length ?? 0;
  const roleHelp = <div className="team-permissions"><div><h3>Administrator</h3><p>Manage the team, catalogue, purchases, farm operations, notification settings and company appearance.</p></div><div><h3>Operator</h3><p>View company records, record inventory movements and receive confirmed purchase orders. Cannot manage members or company settings.</p></div></div>;
  return <>
    <MyInvitations onAccepted={id => onMembershipChanged(id)} />
    <section className="panel team-card"><div className="team-heading"><h2>Workspace access</h2><button className="button secondary small" disabled={busy || loading} onClick={() => setRevision(value => value + 1)}>Refresh</button></div>
      {roleHelp}{loading && <p role="status">Loading team…</p>}{error && <p className="error" role="alert">{error}</p>}{notice && <p className="notice" role="status">{notice}</p>}
      {data && <p>Your role: <strong>{roleName(data.role)}</strong>.</p>}
      {data?.role === 'operator' && <p>Only administrators can view the member directory, invite people and change access.</p>}
    </section>
    {data?.role === 'admin' && <>
      <section className="panel team-card"><h2>Invite a member</h2><form onSubmit={invite}><fieldset disabled={busy}><div className="form-grid">
        <label className="field"><span>Email address</span><input type="email" required maxLength={254} value={email} autoComplete="off" onChange={event => setEmail(event.target.value)} /></label>
        <label className="field"><span>Role</span><select value={role} onChange={event => setRole(event.target.value as Role)}><option value="operator">Operator</option><option value="admin">Administrator</option></select></label></div>
        <p className="field-help">Invitations expire after seven days. The recipient must create an account or sign in using this email, confirm it and set up Google Authenticator. Administrator access includes managing other members.</p>
        <button className="button" disabled={busy} aria-busy={busy}>{busy ? 'Saving…' : 'Create invitation'}</button></fieldset></form>
        {share && <div className="team-share"><label className="field"><span>Invitation link</span><input readOnly value={share} onFocus={event => event.target.select()} /></label><button type="button" className="button secondary" onClick={async () => { try { await navigator.clipboard.writeText(share); setNotice('Invitation link copied.'); } catch { setNotice('Select and copy the invitation link above.'); } }}>Copy link</button><p className="field-help">The link does not grant access by itself. Acceptance requires the invited verified email.</p></div>}
      </section>
      <section className="panel team-card"><h2>Members ({data.members.length})</h2><div className="table-wrap"><table><thead><tr><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>{data.members.map(member => {
        const lastAdmin = member.role === 'admin' && adminCount === 1;
        return <tr key={member.user_id}><td>{member.email || 'Email unavailable'}{member.user_id === currentUserId && ' (you)'}</td><td>{roleName(member.role)}</td><td><div className="actions"><button className="button secondary small" disabled={busy || lastAdmin} onClick={() => setConfirmation({ member, role: member.role === 'admin' ? 'operator' : 'admin', remove: false })}>{member.role === 'admin' ? 'Make operator' : 'Make administrator'}</button><button className="button secondary small" disabled={busy || lastAdmin} onClick={() => setConfirmation({ member, role: member.role, remove: true })}>Remove</button>{lastAdmin && <span className="field-help">Last administrator</span>}</div></td></tr>;
      })}</tbody></table></div>
      {confirmation && <div className="team-confirm" role="region" aria-label="Confirm access change"><h3>{confirmation.remove ? 'Remove member?' : 'Change role?'}</h3><p>{confirmation.remove ? `Remove ${confirmation.member.email} from this workspace? Their existing records will remain.` : `Change ${confirmation.member.email} to ${roleName(confirmation.role)}?`}{confirmation.member.user_id === currentUserId && ' This changes your own access.'}</p><div className="actions"><button className="button" disabled={busy} onClick={() => void run(async () => {
        await call('manage_company_member', { p_company: companyId, p_user: confirmation.member.user_id, p_role: confirmation.role, p_remove: confirmation.remove });
        const ownAccess = confirmation.member.user_id === currentUserId;
        setConfirmation(null); setNotice('Workspace access updated.'); if (ownAccess) onMembershipChanged();
      })}>Confirm change</button><button className="button secondary" disabled={busy} onClick={() => setConfirmation(null)}>Cancel</button></div></div>}
      </section>
      <section className="panel team-card"><h2>Invitations</h2><div className="table-wrap"><table><thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Expires</th><th>Actions</th></tr></thead><tbody>{data.invitations.map(item => {
        const expired = Date.parse(item.expires_at) <= Date.now(), pending = item.status === 'pending';
        return <tr key={item.id}><td>{item.email}</td><td>{roleName(item.role)}</td><td>{pending && expired ? 'Expired' : item.status === 'pending' ? 'Pending' : item.status === 'accepted' ? 'Accepted' : 'Revoked'}</td><td>{dateTime(item.expires_at)}</td><td><div className="actions">{pending && !expired && <button className="button secondary small" disabled={busy} onClick={() => setShare(`${window.location.origin}/login?invitation=${encodeURIComponent(item.id)}`)}>Show link</button>}{pending && <button className="button secondary small" disabled={busy} onClick={() => void run(async () => { await call('revoke_company_invitation', { p_company: companyId, p_invitation: item.id }); setShare(''); setNotice('Invitation revoked.'); })}>Revoke</button>}</div></td></tr>;
      })}</tbody></table></div>{!data.invitations.length && <p>No invitations yet.</p>}<p className="field-help">Showing up to 100 recent invitations. Revoke an active invitation before changing its role.</p></section>
      <section className="panel team-card"><h2>Recent access changes</h2><div className="table-wrap"><table><thead><tr><th>Date</th><th>Action</th><th>Email</th><th>Role</th></tr></thead><tbody>{data.events.map(event => <tr key={event.id}><td>{dateTime(event.created_at)}</td><td>{event.action}</td><td>{event.subject_email}</td><td>{roleName(event.role)}</td></tr>)}</tbody></table></div>{!data.events.length && <p>No access changes recorded yet.</p>}<p className="field-help">Showing the latest 50 changes.</p></section>
    </>}
  </>;
}
