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
const LOCAL_HOUSEHOLDS_KEY = 'kilowattx_household_profiles_local';
const API_BASE = (() => {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
  return !raw || raw.includes('kilowattx-backend') ? 'https://kilowatx-1.onrender.com' : raw;
})();

function isMissingTableError(err: any): boolean {
  const msg = (err?.message || '') + (err?.details || '') + (err?.hint || '');
  return err?.code === '42P01' || msg.includes('Could not find the table') || msg.includes('schema cache') || msg.toLowerCase().includes('household_profiles');
}

function loadLocal(): HouseholdProfile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_HOUSEHOLDS_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p)) return p; }
  } catch {}
  return [];
}
function saveLocal(list: HouseholdProfile[]) {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(LOCAL_HOUSEHOLDS_KEY, JSON.stringify(list)); } catch {}
}
function upsertLocal(profile: HouseholdProfile) {
  const list = loadLocal();
  const idx = list.findIndex((p) => p.id === profile.id);
  if (idx >= 0) list[idx] = profile; else list.unshift(profile);
  saveLocal(list);
}
function removeLocal(id: string) {
  saveLocal(loadLocal().filter((p) => p.id !== id));
}

function fireHouseholdEmail(body: Record<string, any>) {
  try {
    const email = body.to_email || body.email;
    const name = body.name || 'there';
    if (!email) return;

    const appUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://kilowatx-1-nine.vercel.app';

    if (body.type === 'household_welcome') {
      supabase.functions
        .invoke('send-welcome-email', {
          body: { email, name, appUrl },
        })
        .catch(() => {});
      return;
    }

    if (body.type === 'household_update') {
      supabase.functions
        .invoke('send-account-update-email', {
          body: {
            email,
            name,
            changedFields: Array.isArray(body.changedFields) && body.changedFields.length > 0
              ? body.changedFields
              : ['Household Profile'],
            updatedAt: new Date().toUTCString(),
            appUrl,
          },
        })
        .catch(() => {});
      return;
    }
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
      if (!error && data) return data as HouseholdProfile;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    // fallback to local storage when table missing
    return loadLocal().find((p) => p.id === id) || null;
  },

  async getAll(): Promise<HouseholdProfile[]> {
    try {
      const { data, error } = await supabase.from('household_profiles').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        // keep local in sync when supabase works
        if (data.length > 0) saveLocal(data as HouseholdProfile[]);
        return (data as HouseholdProfile[]) || [];
      }
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal();
  },

  async createProfile(p: Omit<HouseholdProfile, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    const id = `hh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const row: HouseholdProfile = { id, ...p, created_at: new Date().toISOString() } as HouseholdProfile;
    const { error } = await supabase.from('household_profiles').insert(row as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('household_profiles table missing — using local fallback. Run 003_household_profiles.sql in Supabase.');
        upsertLocal(row);
      } else {
        throw error;
      }
    } else {
      upsertLocal(row);
    }
    this.setCurrentId(id);
    // welcome email + in-app notification (fire-and-forget, never blocks)
    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2,4)}`;
    void Promise.resolve(supabase.from('notifications').insert({
      id: notifId, user_id: id, title: 'Welcome to KilowattX!',
      message: `Welcome ${p.name}! Your personal dashboard is ready. Track energy, bills & carbon savings.`,
      type: 'success', read: false, created_at: new Date().toISOString(),
    } as any) as unknown as Promise<any>).catch(() => {});
    fireHouseholdEmail({ to_email: p.email, name: p.name, type: 'household_welcome' });
    return id;
  },

  async updateProfile(id: string, patch: Partial<HouseholdProfile>): Promise<void> {
    const { error } = await supabase.from('household_profiles').update({ ...patch, updated_at: new Date().toISOString() } as any).eq('id', id);
    if (error) {
      if (isMissingTableError(error)) {
        const cur = loadLocal().find((p) => p.id === id);
        if (cur) upsertLocal({ ...cur, ...patch, updated_at: new Date().toISOString() } as HouseholdProfile);
      } else {
        throw error;
      }
    } else {
      const cur = loadLocal().find((p) => p.id === id);
      if (cur) upsertLocal({ ...cur, ...patch, updated_at: new Date().toISOString() } as HouseholdProfile);
    }
    // notify + email on update (fire-and-forget)
    const profile = await this.getProfile(id);
    if (profile) {
      const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2,4)}`;
      void Promise.resolve(supabase.from('notifications').insert({
        id: notifId, user_id: id, title: 'Profile Updated',
        message: `Your household profile was updated successfully.`,
        type: 'info', read: false, created_at: new Date().toISOString(),
      } as any) as unknown as Promise<any>).catch(() => {});
      const fieldLabels: Record<string, string> = {
        name: 'Full Name',
        email: 'Email Address',
        phone: 'Phone Number',
        address: 'Home Address',
        meter_number: 'Meter Number',
        household_size: 'Household Size',
      };
      const changedFields = Object.keys(patch)
        .filter((k) => k !== 'updated_at' && (patch as any)[k] !== undefined)
        .map((k) => fieldLabels[k] || k);
      fireHouseholdEmail({ to_email: profile.email, name: profile.name, type: 'household_update', changedFields });
    }
  },

  async deleteProfile(id: string): Promise<void> {
    const { error } = await supabase.from('household_profiles').delete().eq('id', id);
    if (error && !isMissingTableError(error)) throw error;
    removeLocal(id);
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
