-- Household profiles for ordinary people (personal dashboard)
CREATE TABLE IF NOT EXISTS household_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  meter_number TEXT NOT NULL DEFAULT '',
  household_size INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

ALTER TABLE household_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on household_profiles" ON household_profiles;
CREATE POLICY "Allow public insert on household_profiles" ON household_profiles FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on household_profiles" ON household_profiles;
CREATE POLICY "Allow public select on household_profiles" ON household_profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on household_profiles" ON household_profiles;
CREATE POLICY "Allow public update on household_profiles" ON household_profiles FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete on household_profiles" ON household_profiles;
CREATE POLICY "Allow public delete on household_profiles" ON household_profiles FOR DELETE USING (true);

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE household_profiles;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
