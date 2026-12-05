import { createClient } from '@supabase/supabase-js';

const ACTIVE_SUPABASE_URL = 'https://azyycklgfzmyxpztqugw.supabase.co';
const ACTIVE_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6eXlja2xnZnpteXhwenRxdWd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MjEzNjksImV4cCI6MjExMTA5NzM2OX0.qOU8TC_fkOvWmM4m2Vnk30kHFQDUkvF8rzNsaLCQ6SI';

const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const envAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

// Guard against the paused legacy project ref (rqkknqwlbluvspjdmgpz) still being set in deployment env vars
const isPausedLegacyProject = !envUrl || envUrl.includes('rqkknqwlbluvspjdmgpz.supabase.co');

const supabaseUrl = isPausedLegacyProject ? ACTIVE_SUPABASE_URL : envUrl;
const supabaseAnonKey = isPausedLegacyProject || !envAnonKey ? ACTIVE_SUPABASE_ANON_KEY : envAnonKey;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
