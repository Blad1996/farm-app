begin;

create table public.company_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  email text not null check(length(email) between 3 and 254 and email=lower(trim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  role text not null check(role in ('admin','operator')),
  status text not null default 'pending' check(status in ('pending','accepted','revoked')),
  invited_by uuid references auth.users on delete set null,
  accepted_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '7 days',
  responded_at timestamptz
);
create unique index one_pending_company_invitation on public.company_invitations(company_id,email) where status='pending';
create index on public.company_invitations(email) where status='pending';
create table public.company_access_events (
  id uuid primary key default gen_random_uuid(),company_id uuid not null references public.companies on delete cascade,
  actor_id uuid references auth.users on delete set null,action text not null,
  subject_email text not null,role text,created_at timestamptz not null default now()
);
create index on public.company_access_events(company_id,created_at desc);
alter table public.company_invitations enable row level security;
alter table public.company_access_events enable row level security;
revoke all on public.company_invitations,public.company_access_events from public,anon,authenticated;

create function public.team_access_snapshot(p_company uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare own_role text; begin
  perform public.require_inventory_mfa();
  select m.role into own_role from public.company_members m where m.company_id=p_company and m.user_id=auth.uid();
  if own_role is null then raise exception 'Workspace access is unavailable.' using errcode='42501'; end if;
  if own_role<>'admin' then return jsonb_build_object('role',own_role,'members','[]'::jsonb,'invitations','[]'::jsonb,'events','[]'::jsonb); end if;
  return jsonb_build_object('role',own_role,
    'members',coalesce((select jsonb_agg(jsonb_build_object('user_id',m.user_id,'email',u.email,'role',m.role) order by u.email,m.user_id)
      from public.company_members m join auth.users u on u.id=m.user_id where m.company_id=p_company),'[]'::jsonb),
    'invitations',coalesce((select jsonb_agg(to_jsonb(i)-'company_id'-'invited_by'-'accepted_by' order by i.created_at desc,i.id)
      from (select * from public.company_invitations where company_id=p_company order by created_at desc,id limit 100) i),'[]'::jsonb),
    'events',coalesce((select jsonb_agg(to_jsonb(e)-'company_id' order by e.created_at desc,e.id)
      from (select * from public.company_access_events where company_id=p_company order by created_at desc,id limit 50) e),'[]'::jsonb));
end $$;

create function public.my_company_invitations()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare account_email text; begin
  perform public.require_inventory_mfa();
  select lower(trim(u.email)) into account_email from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null;
  if account_email is null then raise exception 'Confirm your account email before accepting invitations.' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'company_name',c.name,'role',i.role,'expires_at',i.expires_at) order by i.created_at desc,i.id)
    from public.company_invitations i join public.companies c on c.id=i.company_id
    where i.email=account_email and i.status='pending' and i.expires_at>now()),'[]'::jsonb);
end $$;

create function public.invite_company_member(p_company uuid,p_email text,p_role text)
returns uuid language plpgsql security definer set search_path='' as $$
declare target_email text:=lower(trim(p_email)); invitation_id uuid; begin
  perform public.require_inventory_mfa();
  -- Every membership mutation takes the company lock before checking privileges.
  -- Concurrent removals/demotions cannot remove the last administrator.
  perform 1 from public.companies where id=p_company for update;
  if not exists(select 1 from public.company_members where company_id=p_company and user_id=auth.uid() and role='admin') then
    raise exception 'Only administrators can invite members.' using errcode='42501'; end if;
  if p_role is null or p_role not in ('admin','operator') then raise exception 'Choose a valid role.'; end if;
  if target_email is null or length(target_email)>254 or target_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Enter a valid email address.'; end if;
  if exists(select 1 from public.company_members m join auth.users u on u.id=m.user_id where m.company_id=p_company and lower(trim(u.email))=target_email) then raise exception 'This email already belongs to a workspace member.'; end if;
  if exists(select 1 from public.company_invitations where company_id=p_company and email=target_email and status='pending' and expires_at>now()) then raise exception 'An active invitation already exists. Revoke it before changing the role.'; end if;
  if (select count(*) from public.company_invitations where company_id=p_company and status='pending' and expires_at>now())>=50 then raise exception 'Revoke an invitation before creating more (maximum 50 active invitations).'; end if;
  update public.company_invitations set status='revoked',responded_at=now() where company_id=p_company and email=target_email and status='pending';
  insert into public.company_invitations(company_id,email,role,invited_by) values(p_company,target_email,p_role,auth.uid()) returning id into invitation_id;
  insert into public.company_access_events(company_id,actor_id,action,subject_email,role) values(p_company,auth.uid(),'invited',target_email,p_role);
  return invitation_id;
end $$;

create function public.revoke_company_invitation(p_company uuid,p_invitation uuid)
returns void language plpgsql security definer set search_path='' as $$
declare invitation public.company_invitations%rowtype; begin
  perform public.require_inventory_mfa();
  perform 1 from public.companies where id=p_company for update;
  if not exists(select 1 from public.company_members where company_id=p_company and user_id=auth.uid() and role='admin') then raise exception 'Only administrators can revoke invitations.' using errcode='42501'; end if;
  select * into invitation from public.company_invitations where id=p_invitation and company_id=p_company for update;
  if not found then raise exception 'Invitation is unavailable.'; end if;
  if invitation.status<>'pending' then return; end if;
  update public.company_invitations set status='revoked',responded_at=now() where id=p_invitation;
  insert into public.company_access_events(company_id,actor_id,action,subject_email,role) values(p_company,auth.uid(),'invitation revoked',invitation.email,invitation.role);
end $$;

create function public.accept_company_invitation(p_invitation uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare invitation public.company_invitations%rowtype; target_company uuid; account_email text; begin
  perform public.require_inventory_mfa();
  select lower(trim(u.email)) into account_email from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null;
  if account_email is null then raise exception 'Confirm your account email before accepting invitations.' using errcode='42501'; end if;
  select company_id into target_company from public.company_invitations where id=p_invitation and email=account_email;
  if target_company is null then raise exception 'Invitation is unavailable for your verified email.' using errcode='42501'; end if;
  perform 1 from public.companies where id=target_company for update;
  select * into invitation from public.company_invitations where id=p_invitation for update;
  if invitation.status='accepted' and invitation.accepted_by=auth.uid() and exists(select 1 from public.company_members where company_id=target_company and user_id=auth.uid()) then return target_company; end if;
  if invitation.status<>'pending' or invitation.expires_at<=now() then raise exception 'This invitation has expired or is no longer available.'; end if;
  -- A later invitation must never change an existing membership's role.
  insert into public.company_members(company_id,user_id,role) values(target_company,auth.uid(),invitation.role) on conflict(company_id,user_id) do nothing;
  update public.company_invitations set status='accepted',accepted_by=auth.uid(),responded_at=now() where id=p_invitation;
  insert into public.company_access_events(company_id,actor_id,action,subject_email,role) values(target_company,auth.uid(),'invitation accepted',account_email,invitation.role);
  return target_company;
end $$;

create function public.manage_company_member(p_company uuid,p_user uuid,p_role text,p_remove boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare old_role text; target_email text; begin
  perform public.require_inventory_mfa();
  perform 1 from public.companies where id=p_company for update;
  if not exists(select 1 from public.company_members where company_id=p_company and user_id=auth.uid() and role='admin') then raise exception 'Only administrators can manage members.' using errcode='42501'; end if;
  if p_remove is null then raise exception 'Choose an action.'; end if;
  if not p_remove and (p_role is null or p_role not in ('admin','operator')) then raise exception 'Choose a valid role.'; end if;
  select m.role,u.email into old_role,target_email from public.company_members m join auth.users u on u.id=m.user_id where m.company_id=p_company and m.user_id=p_user;
  if old_role is null then raise exception 'Member is unavailable.'; end if;
  if old_role='admin' and (p_remove or p_role='operator') and (select count(*) from public.company_members where company_id=p_company and role='admin')<=1 then raise exception 'The workspace must retain at least one administrator.'; end if;
  if p_remove then
    delete from public.company_members where company_id=p_company and user_id=p_user;
    -- Cancel outstanding invitations to this address so removal cannot be undone by an old invitation.
    update public.company_invitations set status='revoked',responded_at=now() where company_id=p_company and email=lower(trim(target_email)) and status='pending';
  else
    if old_role=p_role then return; end if;
    update public.company_members set role=p_role where company_id=p_company and user_id=p_user;
  end if;
  insert into public.company_access_events(company_id,actor_id,action,subject_email,role) values(p_company,auth.uid(),case when p_remove then 'member removed' else 'role changed' end,coalesce(target_email,''),case when p_remove then old_role else p_role end);
end $$;

revoke all on function public.team_access_snapshot(uuid),public.my_company_invitations(),public.invite_company_member(uuid,text,text),public.revoke_company_invitation(uuid,uuid),public.accept_company_invitation(uuid),public.manage_company_member(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.team_access_snapshot(uuid),public.my_company_invitations(),public.invite_company_member(uuid,text,text),public.revoke_company_invitation(uuid,uuid),public.accept_company_invitation(uuid),public.manage_company_member(uuid,uuid,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
