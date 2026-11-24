# Supabase setup

## Fresh project

Run the migrations **in order** in the SQL editor
(`https://supabase.com/dashboard/project/<ref>/sql`), or with the CLI:

```bash
supabase db push
```

| File | Purpose |
| --- | --- |
| `001_initial_schema.sql` | Care module tables (applications, technicians, requests, notifications) |
| `002_fix_notifications_id.sql` | Fixes the `notifications.id` default for older installs |
| `003_household_profiles.sql` | Household profiles |
| `004_production_features.sql` | Carbon, bulk-buy, investments |
| `005_milestones.sql` | Auth, GIS, escrow, meters, governance, monitoring |
| `006_rls_hardening.sql` | **Replaces the blanket anon policies with auth-scoped RLS** |

## Security model

- `006_rls_hardening.sql` is **required**. Migrations 001–005 grant the `anon`
  role full CRUD and leave 27 tables without RLS, which with the public anon
  key means anyone can read customer PII and mutate escrow/governance data.
- After 006, the client can only read/write rows it owns (matched against
  `auth.uid()`). Admin-only writes check the `app_metadata.role = 'admin'`
  claim.
- The FastAPI backend talks to Postgres with its own credentials (Render
  database / `service_role`) and is unaffected by RLS.

## Auth roles

Assign the admin claim once per admin account:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
where email = 'admin@example.com';
```

## Verify

```sql
-- Should all return true
select relname, relrowsecurity from pg_class
where relname in ('technician_applications','user_accounts','escrow_transactions');

-- Should return no policies for the anon role
select schemaname, tablename, policyname, roles
from pg_policies where 'anon' = any(roles);
```
