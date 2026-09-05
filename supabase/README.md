# Supabase Setup for KilowattX Care Module

## Quick Fix (2 minutes)

1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/rqkknqwlbluvspjdmgpz/sql)
2. Click **New Query**
3. Paste the contents of `migrations/001_initial_schema.sql`
4. Click **Run**

This creates all 4 tables and sets up RLS policies so the app can insert/select data.

## What the SQL does

| Table | Purpose |
|-------|---------|
| `technician_applications` | Stores technician KYC registration submissions |
| `technicians` | Approved technicians with ratings and earnings |
| `service_requests` | Customer service requests and job tracking |
| `notifications` | In-app notifications for users and technicians |

All tables have:
- **RLS enabled** with public insert/select/update/delete policies
- **Realtime enabled** for live updates in the UI

## Verify it worked

After running the SQL, test the technician signup again at `/care/technician/signup`.
