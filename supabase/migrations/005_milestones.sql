-- KilowattX Production Milestones Migration
-- Adds tables for: auth, GIS matching, service requests, quotations,
-- escrow, meter connectivity, consumption analytics, currency conversion,
-- admin monitoring, and enhanced production features

-- ============================================================
-- 1. USER AUTH & PROFILES (enhanced household auth)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'household' CHECK (role IN ('household', 'technician', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES user_accounts(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. GIS / TECHNICIAN LOCATION
-- ============================================================
CREATE TABLE IF NOT EXISTS technician_locations (
  id TEXT PRIMARY KEY,
  technician_id TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  address TEXT,
  city TEXT,
  county TEXT,
  country TEXT DEFAULT 'Kenya',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tech_location_coords ON technician_locations (latitude, longitude);

-- ============================================================
-- 3. TECHNICIAN SKILLS & QUALIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS technician_skills (
  id TEXT PRIMARY KEY,
  technician_id TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  proficiency TEXT DEFAULT 'intermediate' CHECK (proficiency IN ('beginner', 'intermediate', 'advanced', 'expert')),
  certified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS technician_qualifications (
  id TEXT PRIMARY KEY,
  technician_id TEXT NOT NULL,
  qualification_name TEXT NOT NULL,
  issuing_body TEXT,
  issue_date DATE,
  expiry_date DATE,
  document_url TEXT,
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. SERVICE REQUESTS (enhanced)
-- ============================================================
CREATE TABLE IF NOT EXISTS service_requests_v2 (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  customer_lat DOUBLE PRECISION,
  customer_lng DOUBLE PRECISION,
  customer_address TEXT,
  issue_type TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'quoted', 'accepted', 'in_progress', 'completed', 'approved', 'cancelled', 'disputed')),
  preferred_date TEXT,
  preferred_time TEXT,
  estimated_cost DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. QUOTATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS quotations (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES service_requests_v2(id) ON DELETE CASCADE,
  technician_id TEXT NOT NULL,
  technician_name TEXT,
  amount DECIMAL(10,2) NOT NULL,
  breakdown TEXT,
  estimated_duration TEXT,
  valid_until TIMESTAMPTZ,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'withdrawn')),
  ai_score DECIMAL(5,2),
  ai_reasoning TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. ESCROW PAYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS escrow_transactions (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES service_requests_v2(id),
  quotation_id TEXT REFERENCES quotations(id),
  customer_id TEXT NOT NULL,
  technician_id TEXT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  platform_fee DECIMAL(10,2) NOT NULL,
  technician_amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'KES',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'funded', 'held', 'released', 'refunded', 'disputed')),
  funded_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  payment_method TEXT,
  transaction_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. CUSTOMER SERVICE HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS customer_history (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 8. RATINGS & REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  technician_id TEXT NOT NULL,
  request_id TEXT REFERENCES service_requests_v2(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS technician_ratings (
  technician_id TEXT PRIMARY KEY,
  avg_rating DECIMAL(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_jobs INTEGER DEFAULT 0,
  completion_rate DECIMAL(5,2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 9. METER CONNECTIVITY
-- ============================================================
CREATE TABLE IF NOT EXISTS meters (
  id TEXT PRIMARY KEY,
  meter_number TEXT UNIQUE NOT NULL,
  customer_id TEXT,
  household_id TEXT,
  meter_type TEXT DEFAULT 'prepaid' CHECK (meter_type IN ('prepaid', 'postpaid', 'smart')),
  utility_provider TEXT DEFAULT 'KPLC',
  status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'error', 'tampered')),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  last_reading DECIMAL(12,2),
  last_reading_at TIMESTAMPTZ,
  firmware_version TEXT,
  installation_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meter_readings (
  id TEXT PRIMARY KEY,
  meter_id TEXT NOT NULL REFERENCES meters(id) ON DELETE CASCADE,
  reading_kwh DECIMAL(12,2) NOT NULL,
  reading_date TIMESTAMPTZ NOT NULL,
  source TEXT DEFAULT 'smart_meter' CHECK (source IN ('smart_meter', 'manual', 'estimated', 'kplc_api')),
  is_abnormal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_meter_readings_date ON meter_readings (meter_id, reading_date DESC);

-- ============================================================
-- 10. APPLIANCE CONSUMPTION
-- ============================================================
CREATE TABLE IF NOT EXISTS appliance_consumption (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  meter_id TEXT,
  appliance_name TEXT NOT NULL,
  category TEXT,
  estimated_kwh DECIMAL(10,2),
  actual_kwh DECIMAL(10,2),
  cost_per_kwh DECIMAL(8,4),
  total_cost DECIMAL(10,2),
  consumption_pct DECIMAL(5,2),
  period_start DATE,
  period_end DATE,
  is_estimated BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 11. CURRENCY CONVERSION
-- ============================================================
CREATE TABLE IF NOT EXISTS currency_rates (
  id TEXT PRIMARY KEY,
  base_currency TEXT NOT NULL DEFAULT 'USD',
  target_currency TEXT NOT NULL,
  rate DECIMAL(12,6) NOT NULL,
  source TEXT DEFAULT 'exchangerate_api',
  fetched_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_currency (
  user_id TEXT PRIMARY KEY,
  currency TEXT NOT NULL DEFAULT 'KES',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 12. CARBON CREDIT TRADING (enhanced)
-- ============================================================
CREATE TABLE IF NOT EXISTS carbon_trades (
  id TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL,
  seller_id TEXT NOT NULL,
  buyer_id TEXT,
  buyer_name TEXT,
  tons DECIMAL(10,2) NOT NULL,
  price_per_ton DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'listed' CHECK (status IN ('listed', 'pending', 'settled', 'cancelled')),
  listed_at TIMESTAMPTZ DEFAULT NOW(),
  settled_at TIMESTAMPTZ,
  registry_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS carbon_retirements (
  id TEXT PRIMARY KEY,
  trade_id TEXT NOT NULL,
  buyer_id TEXT NOT NULL,
  tons DECIMAL(10,2) NOT NULL,
  retirement_reason TEXT,
  certificate_number TEXT,
  retired_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 13. BULK BUY ORDERS (enhanced)
-- ============================================================
CREATE TABLE IF NOT EXISTS bulkbuy_orders (
  id TEXT PRIMARY KEY,
  pool_id TEXT NOT NULL,
  supplier_id TEXT,
  product_name TEXT NOT NULL,
  product_category TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2),
  total_price DECIMAL(12,2),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  order_date TIMESTAMPTZ DEFAULT NOW(),
  delivery_date TIMESTAMPTZ,
  tracking_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 14. NFT ASSETS (enhanced)
-- ============================================================
CREATE TABLE IF NOT EXISTS nft_assets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('solar_farm', 'panel_array', 'battery_bank', 'micro_grid')),
  location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  capacity_kw DECIMAL(10,2),
  total_value DECIMAL(12,2),
  total_shares INTEGER NOT NULL,
  shares_sold INTEGER DEFAULT 0,
  price_per_share DECIMAL(10,2),
  expected_yield_pct DECIMAL(5,2),
  actual_yield_kwh DECIMAL(12,2),
  revenue_distributed DECIMAL(12,2) DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'funded', 'generating', 'completed')),
  contract_address TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nft_ownerships (
  id TEXT PRIMARY KEY,
  nft_id TEXT NOT NULL REFERENCES nft_assets(id),
  owner_id TEXT NOT NULL,
  shares INTEGER NOT NULL,
  purchase_price DECIMAL(12,2),
  purchase_date TIMESTAMPTZ DEFAULT NOW(),
  revenue_earned DECIMAL(12,2) DEFAULT 0
);

-- ============================================================
-- 15. DAO GOVERNANCE (enhanced)
-- ============================================================
CREATE TABLE IF NOT EXISTS dao_proposals_v2 (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  proposal_type TEXT NOT NULL CHECK (proposal_type IN ('treasury', 'infrastructure', 'policy', 'partnership', 'technical')),
  creator_id TEXT NOT NULL,
  creator_name TEXT,
  budget_amount DECIMAL(12,2),
  implementation_plan TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'passed', 'rejected', 'executing', 'completed', 'expired')),
  votes_for INTEGER DEFAULT 0,
  votes_against INTEGER DEFAULT 0,
  quorum_pct DECIMAL(5,2) DEFAULT 0,
  total_members INTEGER DEFAULT 0,
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  execution_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dao_members (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  membership_type TEXT DEFAULT 'regular' CHECK (membership_type IN ('regular', 'contributor', 'validator', 'council')),
  voting_power INTEGER DEFAULT 1,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  total_contributions DECIMAL(12,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dao_votes (
  id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES dao_proposals_v2(id),
  voter_id TEXT NOT NULL,
  vote_choice TEXT NOT NULL CHECK (vote_choice IN ('yes', 'no', 'abstain')),
  voting_power INTEGER DEFAULT 1,
  rationale TEXT,
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(proposal_id, voter_id)
);

CREATE TABLE IF NOT EXISTS dao_treasury (
  id TEXT PRIMARY KEY DEFAULT 'main',
  total_funds DECIMAL(12,2) DEFAULT 0,
  allocated_funds DECIMAL(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'KES',
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 16. ADMIN ACTIVITY LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_logs_date ON admin_activity_logs (created_at DESC);

-- ============================================================
-- 17. SYSTEM EVENTS & SECURITY LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS system_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  message TEXT NOT NULL,
  source TEXT,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO currency_rates (id, base_currency, target_currency, rate, source) VALUES
  ('usd_kes', 'USD', 'KES', 153.50, 'exchangerate_api'),
  ('usd_ngn', 'USD', 'NGN', 1540.00, 'exchangerate_api'),
  ('usd_ugx', 'USD', 'UGX', 3780.00, 'exchangerate_api'),
  ('usd_tzs', 'USD', 'TZS', 2510.00, 'exchangerate_api'),
  ('usd_ghs', 'USD', 'GHS', 14.80, 'exchangerate_api'),
  ('usd_zar', 'USD', 'ZAR', 18.20, 'exchangerate_api'),
  ('usd_eur', 'USD', 'EUR', 0.92, 'exchangerate_api'),
  ('usd_gbp', 'USD', 'GBP', 0.79, 'exchangerate_api')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dao_treasury (id, total_funds, allocated_funds, currency) VALUES
  ('main', 124500.00, 35000.00, 'KES')
ON CONFLICT (id) DO NOTHING;

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE service_requests_v2;
ALTER PUBLICATION supabase_realtime ADD TABLE quotations;
ALTER PUBLICATION supabase_realtime ADD TABLE escrow_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE meters;
ALTER PUBLICATION supabase_realtime ADD TABLE meter_readings;
ALTER PUBLICATION supabase_realtime ADD TABLE reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE dao_proposals_v2;
ALTER PUBLICATION supabase_realtime ADD TABLE dao_votes;
