create table if not exists public.annual_course_payment_ledger (
  payment_intent_id text primary key,
  session_id text unique,
  user_id uuid references auth.users(id) on delete set null,
  paid_at timestamptz,
  revoked boolean not null default false
);
alter table public.annual_course_payment_ledger enable row level security;
revoke all on public.annual_course_payment_ledger from public, anon, authenticated;
grant select, insert, update on public.annual_course_payment_ledger to service_role;
insert into public.annual_course_payment_ledger(payment_intent_id,session_id,user_id,paid_at,revoked)
select stripe_payment_intent_id,stripe_session_id,user_id,purchased_at,status='revoked'
from public.annual_course_access where stripe_payment_intent_id is not null
on conflict do nothing;

create or replace function public.fulfill_verified_annual_course(p_user_id uuid,p_session_id text,p_payment_id text,p_paid_at timestamptz,p_amount integer,p_currency text)
returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare v_row public.annual_course_payment_ledger%rowtype; v_exp timestamptz;
begin
  if p_user_id is null or p_session_id is null or p_session_id !~ '^cs_' or p_payment_id is null or p_payment_id !~ '^pi_' or p_paid_at is null or p_paid_at > now() + interval '5 minutes' or p_amount is distinct from 20000 or lower(p_currency) is distinct from 'usd' then
    raise exception 'Invalid course fulfillment parameters';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_payment_id,0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_user_id::text,1));
  select * into v_row from public.annual_course_payment_ledger where payment_intent_id=p_payment_id;
  if found then
    if v_row.revoked then return null; end if;
    if v_row.session_id is distinct from p_session_id or v_row.user_id is distinct from p_user_id then raise exception 'Payment ownership mismatch'; end if;
    select expires_at into v_exp from public.annual_course_access where user_id=p_user_id and status='active';
    return v_exp;
  end if;
  insert into public.annual_course_payment_ledger(payment_intent_id,session_id,user_id,paid_at) values(p_payment_id,p_session_id,p_user_id,p_paid_at);
  insert into public.annual_course_access(user_id,stripe_session_id,stripe_payment_intent_id,amount_cents,currency,status,purchased_at,expires_at,last_verified_at,updated_at)
  values(p_user_id,p_session_id,p_payment_id,p_amount,'usd','active',p_paid_at,p_paid_at+interval '1 year',now(),now())
  on conflict(user_id) do update set stripe_session_id=excluded.stripe_session_id,stripe_payment_intent_id=excluded.stripe_payment_intent_id,amount_cents=excluded.amount_cents,currency=excluded.currency,status='active',purchased_at=excluded.purchased_at,expires_at=excluded.expires_at,last_verified_at=now(),updated_at=now()
  where public.annual_course_access.purchased_at < excluded.purchased_at
  returning expires_at into v_exp;
  if v_exp is null then select expires_at into v_exp from public.annual_course_access where user_id=p_user_id and status='active'; end if;
  return v_exp;
end; $$;
revoke all on function public.fulfill_verified_annual_course(uuid,text,text,timestamptz,integer,text) from public,anon,authenticated;
grant execute on function public.fulfill_verified_annual_course(uuid,text,text,timestamptz,integer,text) to service_role;

create or replace function public.revoke_verified_annual_course(p_payment_id text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_payment_id is null or p_payment_id !~ '^pi_' then raise exception 'Invalid payment identifier'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_payment_id,0));
  insert into public.annual_course_payment_ledger(payment_intent_id,revoked) values(p_payment_id,true)
  on conflict(payment_intent_id) do update set revoked=true;
  update public.annual_course_access set status='revoked',last_verified_at=now(),updated_at=now()
  where stripe_payment_intent_id=p_payment_id;
end; $$;
revoke all on function public.revoke_verified_annual_course(text) from public,anon,authenticated;
grant execute on function public.revoke_verified_annual_course(text) to service_role;
revoke execute on function public.activate_annual_course_access(text,text,text,integer,text) from public,anon,authenticated;
revoke execute on function public.reconcile_annual_course_access(text,text) from public,anon,authenticated;
