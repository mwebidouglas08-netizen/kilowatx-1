-- ============================================================
-- 006: Row Level Security hardening
--
-- 001/003/004 granted the anon role full SELECT/INSERT/UPDATE/DELETE on
-- every table, and 005 created 27 tables with RLS disabled. With the anon
-- key embedded in the frontend that allows anyone to read technician PII,
-- approve themselves, or mutate escrow data.
--
-- This migration replaces those policies with auth-scoped ones:
--   * authenticated users may read/update their own rows
--   * inserts are allowed only where the client legitimately creates data,
--     and never with another user's id
--   * deletes are removed for anon entirely
--   * service_role (backend) bypasses RLS and is unaffected
--
-- Run in the Supabase SQL editor after 001-005.
-- ============================================================

-- Helper: current user id (Supabase auth) as text
create or replace function public.current_user_id() returns text
language sql stable as $$
  select coalesce(auth.uid()::text, '')
$$;

-- Helper: is the caller an admin? Reads the JWT role claim only; assign the
-- claim with a Supabase Auth Hook or a custom access token hook.
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
$$;

-- ------------------------------------------------------------
-- 1. technician_applications (PII: phone, mpesa_number, ID docs)
-- ------------------------------------------------------------
alter table technician_applications enable row level security;

drop policy if exists "Allow public insert on technician_applications" on technician_applications;
drop policy if exists "Allow public select on technician_applications" on technician_applications;
drop policy if exists "Allow public update on technician_applications" on technician_applications;

create policy "applications: owner insert"
  on technician_applications for insert to authenticated
  with check (true);

create policy "applications: owner or admin select"
  on technician_applications for select to authenticated
  using (public.is_admin() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "applications: admin update"
  on technician_applications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- 2. technicians (public directory, write by admin only)
-- ------------------------------------------------------------
alter table technicians enable row level security;

drop policy if exists "Allow public insert on technicians" on technicians;
drop policy if exists "Allow public select on technicians" on technicians;
drop policy if exists "Allow public update on technicians" on technicians;
drop policy if exists "Allow public delete on technicians" on technicians;

-- Directory fields only; technicians.mpesa_number should be moved to a
-- private table. Until then, restrict SELECT to authenticated users.
create policy "technicians: authenticated select"
  on technicians for select to authenticated
  using (true);

create policy "technicians: admin write"
  on technicians for insert to authenticated
  with check (public.is_admin());

create policy "technicians: admin update"
  on technicians for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "technicians: admin delete"
  on technicians for delete to authenticated
  using (public.is_admin());

-- ------------------------------------------------------------
-- 3. service_requests
-- ------------------------------------------------------------
alter table service_requests enable row level security;

drop policy if exists "Allow public insert on service_requests" on service_requests;
drop policy if exists "Allow public select on service_requests" on service_requests;
drop policy if exists "Allow public update on service_requests" on service_requests;

create policy "requests: customer insert own"
  on service_requests for insert to authenticated
  with check (user_id = public.current_user_id());

create policy "requests: participants select"
  on service_requests for select to authenticated
  using (
    public.is_admin()
    or user_id = public.current_user_id()
    or technician_id = public.current_user_id()
  );

create policy "requests: participants update"
  on service_requests for update to authenticated
  using (
    public.is_admin()
    or user_id = public.current_user_id()
    or technician_id = public.current_user_id()
  )
  with check (
    public.is_admin()
    or user_id = public.current_user_id()
    or technician_id = public.current_user_id()
  );

-- ------------------------------------------------------------
-- 4. notifications (per-user inbox)
-- ------------------------------------------------------------
alter table notifications enable row level security;

drop policy if exists "Allow public insert on notifications" on notifications;
drop policy if exists "Allow public select on notifications" on notifications;
drop policy if exists "Allow public update on notifications" on notifications;
drop policy if exists "Allow public delete on notifications" on notifications;

create policy "notifications: owner all"
  on notifications for all to authenticated
  using (user_id = public.current_user_id())
  with check (user_id = public.current_user_id());

-- ------------------------------------------------------------
-- 5. household_profiles (PII)
-- ------------------------------------------------------------
alter table household_profiles enable row level security;

drop policy if exists "Allow public insert on household_profiles" on household_profiles;
drop policy if exists "Allow public select on household_profiles" on household_profiles;
drop policy if exists "Allow public update on household_profiles" on household_profiles;
drop policy if exists "Allow public delete on household_profiles" on household_profiles;

create policy "household: owner all"
  on household_profiles for all to authenticated
  using (id = public.current_user_id())
  with check (id = public.current_user_id());

-- ------------------------------------------------------------
-- 6. user_accounts / user_sessions (credentials!) — 005 created no RLS
-- ------------------------------------------------------------
alter table if exists user_accounts enable row level security;
alter table if exists user_sessions enable row level security;

do $$
begin
  if to_regclass('public.user_accounts') is not null then
    execute 'drop policy if exists "accounts: self select" on user_accounts';
    execute 'create policy "accounts: self select" on user_accounts for select to authenticated using (id = public.current_user_id())';
    execute 'drop policy if exists "accounts: admin all" on user_accounts';
    execute 'create policy "accounts: admin all" on user_accounts for all to authenticated using (public.is_admin()) with check (public.is_admin())';
  end if;
  if to_regclass('public.user_sessions') is not null then
    execute 'drop policy if exists "sessions: self" on user_sessions';
    execute 'create policy "sessions: self" on user_sessions for all to authenticated using (user_id = public.current_user_id()) with check (user_id = public.current_user_id())';
  end if;
end $$;

-- ------------------------------------------------------------
-- 7. escrow_transactions: background writes only
-- ------------------------------------------------------------
alter table if exists escrow_transactions enable row level security;

do $$
begin
  if to_regclass('public.escrow_transactions') is not null then
    execute 'drop policy if exists "escrow: participants select" on escrow_transactions';
    execute 'create policy "escrow: participants select" on escrow_transactions for select to authenticated using (public.is_admin() or payer_id = public.current_user_id() or payee_id = public.current_user_id())';
  end if;
end $$;

-- ------------------------------------------------------------
-- 8. Enable RLS on every remaining app table that 004/005 created
--    (writes go through the backend's service_role key).
-- ------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'carbon_contributions','carbon_pools','carbon_buyers','carbon_trades',
    'carbon_retirements','bulkbuy_pools','bulkbuy_pledges','bulkbuy_orders',
    'investments','nft_assets','nft_ownerships','dao_proposals_v2','dao_members',
    'dao_votes','dao_treasury','admin_activity_logs','system_events',
    'technician_locations','technician_skills','technician_qualifications',
    'quotations','customer_history','reviews','technician_ratings',
    'meters','meter_readings','appliance_consumption','currency_rates','user_currency'
  ]
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table %I enable row level security', t);
      -- Read-only public reference data
      if t in ('currency_rates','dao_proposals_v2','dao_members','dao_treasury','nft_assets','carbon_pools','bulkbuy_pools','meters','reviews','technician_locations','technician_skills','technician_qualifications') then
        execute format('drop policy if exists "%s: public read" on %I', t, t);
        execute format('create policy "%s: public read" on %I for select to authenticated using (true)', t, t);
      end if;
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------
-- 9. Stop leaking the anon key's implicit grant
-- ------------------------------------------------------------
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- Ensure the backend keeps full access.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
