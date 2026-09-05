'use client';
import { useState, useEffect } from 'react';
import { solarPartners as seedPartners, SolarPartner } from './solarPartners';

const STORAGE_KEY = 'kilowattx_solar_companies_v2';

function load(): SolarPartner[] {
  if (typeof window === 'undefined') return seedPartners;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return seedPartners;
}

function save(partners: SolarPartner[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(partners));
  }
  listeners.forEach((l) => l());
}

const listeners = new Set<() => void>();
function subscribe(cb: () => void): () => void { listeners.add(cb); return () => { listeners.delete(cb); }; }

let cache: SolarPartner[] | null = null;
function getCache(): SolarPartner[] {
  if (cache) return cache;
  cache = load();
  return cache;
}

export const solarCompanyStore = {
  getAll(): SolarPartner[] {
    return [...getCache()];
  },
  subscribe,

  add(partner: Omit<SolarPartner, 'id'>): string {
    const list = getCache();
    const id = `sc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next = [{ ...partner, id }, ...list];
    cache = next;
    save(next);
    return id;
  },

  update(id: string, patch: Partial<SolarPartner>) {
    const list = getCache();
    const next = list.map((p) => (p.id === id ? { ...p, ...patch } : p));
    cache = next;
    save(next);
  },

  remove(id: string) {
    const list = getCache();
    const next = list.filter((p) => p.id !== id);
    cache = next;
    save(next);
  },

  toggleVerified(id: string) {
    const list = getCache();
    const next = list.map((p) => (p.id === id ? { ...p, verified: !p.verified } : p));
    cache = next;
    save(next);
  },

  reset() {
    cache = [...seedPartners];
    save(cache);
  },
};

export function useSolarCompanies() {
  const [companies, setCompanies] = useState<SolarPartner[]>(() => solarCompanyStore.getAll());
  useEffect(() => {
    setCompanies(solarCompanyStore.getAll());
    return solarCompanyStore.subscribe(() => setCompanies(solarCompanyStore.getAll()));
  }, []);
  return companies;
}
