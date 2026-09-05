-- Fix broken default for notifications.id from 001
-- 001 used now()::bigint which is invalid and causes insert without id to fail
-- This patch fixes existing installations: run in Supabase SQL Editor

ALTER TABLE notifications ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;

-- Ensure realtime is enabled (idempotent)
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
