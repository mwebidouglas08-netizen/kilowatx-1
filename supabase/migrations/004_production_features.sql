-- ============================================================
-- KilowattX Production Tables: Carbon Vault, Bulk Buy, Investments
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard
-- ============================================================

-- 1. carbon_contributions
CREATE TABLE IF NOT EXISTS carbon_contributions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'smart_meter',
  kwh NUMERIC(12,2) NOT NULL,
  co2_tons NUMERIC(10,4) NOT NULL,
  revenue_share NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. carbon_pools
CREATE TABLE IF NOT EXISTS carbon_pools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  total_kwh NUMERIC(14,2) DEFAULT 0,
  total_co2_tons NUMERIC(12,4) DEFAULT 0,
  price_per_ton NUMERIC(8,2) DEFAULT 15,
  stage TEXT NOT NULL DEFAULT 'collecting' CHECK (stage IN ('collecting','aggregating','auditing','issued','sold')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expected_issuance TIMESTAMPTZ
);

-- 3. carbon_buyers
CREATE TABLE IF NOT EXISTS carbon_buyers (
  id TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL REFERENCES carbon_pools(id),
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  tons_purchased NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(12,2) NOT NULL,
  purchase_date TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. bulkbuy_pools
CREATE TABLE IF NOT EXISTS bulkbuy_pools (
  id TEXT PRIMARY KEY,
  item_name TEXT NOT NULL,
  description TEXT NOT NULL,
  retail_price_per_unit NUMERIC(10,2) NOT NULL,
  wholesale_price_per_unit NUMERIC(10,2) NOT NULL,
  min_threshold INTEGER NOT NULL DEFAULT 10,
  target_goal INTEGER NOT NULL DEFAULT 50,
  current_pledged INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','locked','processing','shipped','delivered','cancelled')),
  created_by TEXT NOT NULL DEFAULT 'KilowattX Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deadline TIMESTAMPTZ
);

-- 5. bulkbuy_pledges
CREATE TABLE IF NOT EXISTS bulkbuy_pledges (
  id TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL REFERENCES bulkbuy_pools(id),
  installer_id TEXT NOT NULL,
  installer_name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  total_cost NUMERIC(12,2) NOT NULL,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. investments
CREATE TABLE IF NOT EXISTS investments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  project_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  shares INTEGER NOT NULL,
  share_price NUMERIC(10,2) NOT NULL,
  total_amount NUMERIC(12,2) NOT NULL,
  expected_yield TEXT NOT NULL,
  invested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','matured','withdrawn'))
);

-- ============================================================
-- RLS Policies
-- ============================================================

-- carbon_contributions
ALTER TABLE carbon_contributions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on carbon_contributions" ON carbon_contributions;
CREATE POLICY "Allow public insert on carbon_contributions" ON carbon_contributions FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on carbon_contributions" ON carbon_contributions;
CREATE POLICY "Allow public select on carbon_contributions" ON carbon_contributions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on carbon_contributions" ON carbon_contributions;
CREATE POLICY "Allow public update on carbon_contributions" ON carbon_contributions FOR UPDATE USING (true);

-- carbon_pools
ALTER TABLE carbon_pools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on carbon_pools" ON carbon_pools;
CREATE POLICY "Allow public insert on carbon_pools" ON carbon_pools FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on carbon_pools" ON carbon_pools;
CREATE POLICY "Allow public select on carbon_pools" ON carbon_pools FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on carbon_pools" ON carbon_pools;
CREATE POLICY "Allow public update on carbon_pools" ON carbon_pools FOR UPDATE USING (true);

-- carbon_buyers
ALTER TABLE carbon_buyers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on carbon_buyers" ON carbon_buyers;
CREATE POLICY "Allow public insert on carbon_buyers" ON carbon_buyers FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on carbon_buyers" ON carbon_buyers;
CREATE POLICY "Allow public select on carbon_buyers" ON carbon_buyers FOR SELECT USING (true);

-- bulkbuy_pools
ALTER TABLE bulkbuy_pools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on bulkbuy_pools" ON bulkbuy_pools;
CREATE POLICY "Allow public insert on bulkbuy_pools" ON bulkbuy_pools FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on bulkbuy_pools" ON bulkbuy_pools;
CREATE POLICY "Allow public select on bulkbuy_pools" ON bulkbuy_pools FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on bulkbuy_pools" ON bulkbuy_pools;
CREATE POLICY "Allow public update on bulkbuy_pools" ON bulkbuy_pools FOR UPDATE USING (true);

-- bulkbuy_pledges
ALTER TABLE bulkbuy_pledges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on bulkbuy_pledges" ON bulkbuy_pledges;
CREATE POLICY "Allow public insert on bulkbuy_pledges" ON bulkbuy_pledges FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on bulkbuy_pledges" ON bulkbuy_pledges;
CREATE POLICY "Allow public select on bulkbuy_pledges" ON bulkbuy_pledges FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on bulkbuy_pledges" ON bulkbuy_pledges;
CREATE POLICY "Allow public update on bulkbuy_pledges" ON bulkbuy_pledges FOR UPDATE USING (true);

-- investments
ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert on investments" ON investments;
CREATE POLICY "Allow public insert on investments" ON investments FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select on investments" ON investments;
CREATE POLICY "Allow public select on investments" ON investments FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public update on investments" ON investments;
CREATE POLICY "Allow public update on investments" ON investments FOR UPDATE USING (true);

-- ============================================================
-- Enable Realtime
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE carbon_contributions;
ALTER PUBLICATION supabase_realtime ADD TABLE carbon_pools;
ALTER PUBLICATION supabase_realtime ADD TABLE carbon_buyers;
ALTER PUBLICATION supabase_realtime ADD TABLE bulkbuy_pools;
ALTER PUBLICATION supabase_realtime ADD TABLE bulkbuy_pledges;
ALTER PUBLICATION supabase_realtime ADD TABLE investments;

-- ============================================================
-- Seed Data: Realistic initial carbon pools
-- ============================================================
INSERT INTO carbon_pools (id, name, total_kwh, total_co2_tons, price_per_ton, stage, created_at, expected_issuance) VALUES
('pool_q3_2026', 'Q3 2026 East Africa Solar Pool', 22640, 18.11, 15, 'issued', now() - interval '60 days', now() + interval '30 days'),
('pool_q4_2026', 'Q4 2026 Off-Grid Micro-Grid Pool', 45200, 36.16, 16, 'aggregating', now() - interval '20 days', now() + interval '70 days'),
('pool_q1_2027', 'Q1 2027 Residential Solar Pool', 18900, 15.12, 15.5, 'collecting', now() - interval '5 days', now() + interval '90 days')
ON CONFLICT (id) DO NOTHING;

-- Seed Data: Initial contributions
INSERT INTO carbon_contributions (id, user_id, user_name, source_type, kwh, co2_tons, revenue_share, created_at) VALUES
('c_seed_1', 'u1', 'James M. (Nairobi)', 'smart_meter', 1250, 1.0, 11.25, now() - interval '30 days'),
('c_seed_2', 'u2', 'Grace W. (Mombasa)', 'solar_nft', 3400, 2.72, 30.60, now() - interval '28 days'),
('c_seed_3', 'u3', 'David O. (Kisumu)', 'smart_meter', 890, 0.71, 8.00, now() - interval '25 days'),
('c_seed_4', 'u4', 'Sunspot Energy (B2B)', 'utility_offset', 15000, 12.0, 135.00, now() - interval '20 days'),
('c_seed_5', 'u5', 'Amina H. (Garissa)', 'smart_meter', 2100, 1.68, 18.90, now() - interval '15 days')
ON CONFLICT (id) DO NOTHING;

-- Seed Data: Corporate buyers
INSERT INTO carbon_buyers (id, pool_id, name, industry, tons_purchased, total_price, purchase_date) VALUES
('b_seed_1', 'pool_q3_2026', 'Safaricom PLC', 'Telecom', 10, 150, now() - interval '25 days'),
('b_seed_2', 'pool_q3_2026', 'East African Breweries', 'Beverages', 8.11, 121.65, now() - interval '20 days')
ON CONFLICT (id) DO NOTHING;

-- Seed Data: Bulk buy pools
INSERT INTO bulkbuy_pools (id, item_name, description, retail_price_per_unit, wholesale_price_per_unit, min_threshold, target_goal, current_pledged, status, created_by, created_at, deadline) VALUES
('bb_pool_1', 'Jinko Solar 450W Mono PERC Panels', 'High-efficiency monocrystalline panels, 25-year warranty. Ideal for residential and commercial installs.', 150, 115, 50, 100, 35, 'open', 'KilowattX Admin', now(), now() + interval '14 days'),
('bb_pool_2', 'Growatt 5kW Hybrid Inverter', 'Single-phase hybrid inverter with built-in MPPT charge controller. Compatible with 48V battery banks.', 800, 620, 10, 25, 10, 'locked', 'Davis & Shirtliff', now() - interval '5 days', now() + interval '5 days'),
('bb_pool_3', 'Pylontech US3000C 48V 74Ah Battery', 'Lithium iron phosphate (LiFePO4) battery module. Scalable up to 16 units in parallel.', 1200, 950, 20, 50, 8, 'open', 'KilowattX Admin', now(), now() + interval '21 days')
ON CONFLICT (id) DO NOTHING;
