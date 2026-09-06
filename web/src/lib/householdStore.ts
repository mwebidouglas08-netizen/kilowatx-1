'use client';
import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export interface HouseholdProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  meter_number: string;
  household_size: number;
  created_at: string;
  updated_at?: string;
}

const CURRENT_HOUSEHOLD_KEY = 'kilowattx_household_id';
const API_BASE = (() => {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
  return !raw || raw.includes('kilowattx-backend') ? 'https://kilowatx-1.onrender.com' : raw;
})();

function fireHouseholdEmail(body: Record<string, any>) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    fetch(`${API_BASE}/api/v1/care/email/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })
      .then(async (res) => {
        const j = await res.json().catch(() => ({}));
        if (j.email_sent === false) console.warn('Household email not sent:', j.reason || JSON.stringify(j));
      })
      .catch(() => {})
      .finally(() => clearTimeout(t));
  } catch {}
}

export const householdStore = {
  getCurrentId(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(CURRENT_HOUSEHOLD_KEY);
  },
  setCurrentId(id: string | null) {
    if (typeof window === 'undefined') return;
    if (id) localStorage.setItem(CURRENT_HOUSEHOLD_KEY, id);
    else localStorage.removeItem(CURRENT_HOUSEHOLD_KEY);
  },
  logout() { this.setCurrentId(null); },

  async getProfile(id: string): Promise<HouseholdProfile | null> {
    try {
      const { data, error } = await supabase.from('household_profiles').select('*').eq('id', id).single();
      if (error) return null;
      return data as HouseholdProfile;
    } catch { return null; }
  },

  async getAll(): Promise<HouseholdProfile[]> {
    try {
      const { data, error } = await supabase.from('household_profiles').select('*').order('created_at', { ascending: false });
      if (error) return [];
      return (data as HouseholdProfile[]) || [];
    } catch { return []; }
  },

  async createProfile(p: Omit<HouseholdProfile, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    const id = `hh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const row = { id, ...p, created_at: new Date().toISOString() };
    const { error } = await supabase.from('household_profiles').insert(row as any);
    if (error) throw error;
    this.setCurrentId(id);
    // welcome email + in-app notification (fire-and-forget)
    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2,4)}`;
    void (supabase.from('notifications').insert({
      id: notifId, user_id: id, title: 'Welcome to KilowattX!',
      message: `Welcome ${p.name}! Your personal dashboard is ready. Track energy, bills & carbon savings.`,
      type: 'success', read: false, created_at: new Date().toISOString(),
    } as any) as unknown as Promise<void>).catch(() => {});
    fireHouseholdEmail({ to_email: p.email, name: p.name, type: 'household_welcome' });
    return id;
  },

  async updateProfile(id: string, patch: Partial<HouseholdProfile>): Promise<void> {
    const { error } = await supabase.from('household_profiles').update({ ...patch, updated_at: new Date().toISOString() } as any).eq('id', id);
    if (error) throw error;
    // notify + email on update (fire-and-forget)
    const profile = await this.getProfile(id);
    if (profile) {
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2,4)}`;
      void (supabase.from('notifications').insert({
        id: notifId, user_id: id, title: 'Profile Updated',
        message: `Your household profile was updated successfully.`,
        type: 'info', read: false, created_at: new Date().toISOString(),
      } as any) as unknown as Promise<void>).catch(() => {});
      fireHouseholdEmail({ to_email: profile.email, name: profile.name, type: 'household_update' });
    }
  },

  async deleteProfile(id: string): Promise<void> {
    const { error } = await supabase.from('household_profiles').delete().eq('id', id);
    if (error) throw error;
    if (this.getCurrentId() === id) this.logout();
  },
};

export function useHouseholdProfile() {
  const [profile, setProfile] = useState<HouseholdProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    const cur = householdStore.getCurrentId();
    setId(cur);
    if (!cur) { setLoading(false); return; }
    householdStore.getProfile(cur).then((p) => { setProfile(p); setLoading(false); });
    const ch = supabase.channel(`hh-${cur}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'household_profiles', filter: `id=eq.${cur}` }, async () => {
        const np = await householdStore.getProfile(cur);
        setProfile(np);
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  return { profile, loading, id, refresh: async () => { if (id) setProfile(await householdStore.getProfile(id)); } };
}
