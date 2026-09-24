'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type CurrencyCode = 'KES' | 'USD' | 'NGN' | 'UGX' | 'TZS' | 'GHS' | 'ZAR' | 'EUR' | 'GBP';

export interface CurrencyRate {
  id: string;
  from_currency: CurrencyCode;
  to_currency: CurrencyCode;
  rate: number;
  updated_at: string;
}

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
  decimals: number;
}

const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', decimals: 2 },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling', decimals: 0 },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling', decimals: 0 },
  { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi', decimals: 2 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
];

const PREFERRED_CURRENCY_KEY = 'kilowattx_preferred_currency';
const RATES_CACHE_KEY = 'kilowattx_currency_rates_cache';
const RATES_CACHE_TTL = 3600000;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function generateId(): string {
  return `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function isMissingTableError(err: any): boolean {
  const msg = (err?.message || '') + (err?.details || '') + (err?.hint || '');
  return err?.code === '42P01' || msg.includes('Could not find the table') || msg.includes('schema cache');
}

function loadRatesCache(): { rates: CurrencyRate[]; timestamp: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > RATES_CACHE_TTL) {
      localStorage.removeItem(RATES_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveRatesCache(rates: CurrencyRate[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RATES_CACHE_KEY, JSON.stringify({ rates, timestamp: Date.now() }));
  } catch {}
}

const FALLBACK_RATES: CurrencyRate[] = [
  { id: 'fr_1', from_currency: 'USD', to_currency: 'KES', rate: 153.5, updated_at: new Date().toISOString() },
  { id: 'fr_2', from_currency: 'USD', to_currency: 'NGN', rate: 1540, updated_at: new Date().toISOString() },
  { id: 'fr_3', from_currency: 'USD', to_currency: 'UGX', rate: 3780, updated_at: new Date().toISOString() },
  { id: 'fr_4', from_currency: 'USD', to_currency: 'TZS', rate: 2510, updated_at: new Date().toISOString() },
  { id: 'fr_5', from_currency: 'USD', to_currency: 'GHS', rate: 12.2, updated_at: new Date().toISOString() },
  { id: 'fr_6', from_currency: 'USD', to_currency: 'ZAR', rate: 18.4, updated_at: new Date().toISOString() },
  { id: 'fr_7', from_currency: 'USD', to_currency: 'EUR', rate: 0.92, updated_at: new Date().toISOString() },
  { id: 'fr_8', from_currency: 'USD', to_currency: 'GBP', rate: 0.79, updated_at: new Date().toISOString() },
  { id: 'fr_9', from_currency: 'KES', to_currency: 'USD', rate: 1 / 153.5, updated_at: new Date().toISOString() },
  { id: 'fr_10', from_currency: 'EUR', to_currency: 'KES', rate: 166.8, updated_at: new Date().toISOString() },
  { id: 'fr_11', from_currency: 'GBP', to_currency: 'KES', rate: 194.3, updated_at: new Date().toISOString() },
];

export const currencyStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  getSupportedCurrencies(): CurrencyInfo[] {
    return SUPPORTED_CURRENCIES;
  },

  getCurrencyInfo(code: CurrencyCode): CurrencyInfo | undefined {
    return SUPPORTED_CURRENCIES.find((c) => c.code === code);
  },

  getPreferredCurrency(): CurrencyCode {
    if (typeof window === 'undefined') return 'KES';
    return (localStorage.getItem(PREFERRED_CURRENCY_KEY) as CurrencyCode) || 'KES';
  },

  setPreferredCurrency(code: CurrencyCode) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(PREFERRED_CURRENCY_KEY, code);
    notify();
  },

  async fetchRates(): Promise<CurrencyRate[]> {
    const cached = loadRatesCache();
    if (cached) return cached.rates;

    try {
      const { data, error } = await supabase
        .from('currency_rates')
        .select('*')
        .order('updated_at', { ascending: false });
      if (!error && data && data.length > 0) {
        saveRatesCache(data as CurrencyRate[]);
        return data as CurrencyRate[];
      }
      if (error && !isMissingTableError(error)) {
        console.warn('currency_rates fetch error:', error.message);
      }
    } catch {}

    saveRatesCache(FALLBACK_RATES);
    return FALLBACK_RATES;
  },

  async getRate(from: CurrencyCode, to: CurrencyCode): Promise<number> {
    if (from === to) return 1;
    const rates = await this.fetchRates();

    const direct = rates.find(
      (r) => r.from_currency === from && r.to_currency === to
    );
    if (direct) return direct.rate;

    const fromUsd = rates.find(
      (r) => r.from_currency === 'USD' && r.to_currency === from
    );
    const toUsd = rates.find(
      (r) => r.from_currency === 'USD' && r.to_currency === to
    );
    if (fromUsd && toUsd) {
      return toUsd.rate / fromUsd.rate;
    }

    const reverseFrom = rates.find(
      (r) => r.from_currency === to && r.to_currency === from
    );
    if (reverseFrom && reverseFrom.rate !== 0) {
      return 1 / reverseFrom.rate;
    }

    console.warn(`No conversion rate found for ${from} -> ${to}, returning 1`);
    return 1;
  },

  async convert(amount: number, from: CurrencyCode, to: CurrencyCode): Promise<number> {
    const rate = await this.getRate(from, to);
    const targetInfo = this.getCurrencyInfo(to);
    const decimals = targetInfo?.decimals ?? 2;
    const factor = Math.pow(10, decimals);
    return Math.round(amount * rate * factor) / factor;
  },

  formatCurrency(amount: number, code: CurrencyCode): string {
    const info = this.getCurrencyInfo(code);
    if (!info) return `${amount.toFixed(2)} ${code}`;
    try {
      const formatted = new Intl.NumberFormat('en-KE', {
        minimumFractionDigits: info.decimals,
        maximumFractionDigits: info.decimals,
      }).format(amount);
      return `${info.symbol}${formatted}`;
    } catch {
      const formatted = amount.toLocaleString('en-KE', {
        minimumFractionDigits: info.decimals,
        maximumFractionDigits: info.decimals,
      });
      return `${info.symbol}${formatted}`;
    }
  },

  async storeRate(from: CurrencyCode, to: CurrencyCode, rate: number): Promise<void> {
    const id = generateId();
    const rateEntry: CurrencyRate = {
      id,
      from_currency: from,
      to_currency: to,
      rate,
      updated_at: new Date().toISOString(),
    };

    try {
      const { data: existing } = await supabase
        .from('currency_rates')
        .select('id')
        .eq('from_currency', from)
        .eq('to_currency', to)
        .single();

      if (existing) {
        const { error } = await supabase
          .from('currency_rates')
          .update({ rate, updated_at: new Date().toISOString() } as any)
          .eq('id', existing.id);
        if (error && !isMissingTableError(error)) throw error;
      } else {
        const { error } = await supabase.from('currency_rates').insert(rateEntry as any);
        if (error && !isMissingTableError(error)) throw error;
      }
    } catch (err: any) {
      if (isMissingTableError(err)) {
        console.warn('currency_rates table missing — using local cache.');
        const cached = loadRatesCache();
        const rates = cached?.rates || [...FALLBACK_RATES];
        const idx = rates.findIndex(
          (r) => r.from_currency === from && r.to_currency === to
        );
        if (idx >= 0) rates[idx] = rateEntry;
        else rates.push(rateEntry);
        saveRatesCache(rates);
        notify();
        return;
      } else {
        throw err;
      }
    }
    saveRatesCache([rateEntry, ...FALLBACK_RATES.filter(r => !(r.from_currency === from && r.to_currency === to))]);
    notify();
  },

  clearRatesCache() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(RATES_CACHE_KEY);
  },
};

export function useCurrencyStore() {
  const [preferredCurrency, setPreferredCurrencyState] = useState<CurrencyCode>('KES');
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPreferredCurrencyState(currencyStore.getPreferredCurrency());
    currencyStore.fetchRates().then((r) => {
      setRates(r);
      setLoading(false);
    });
    const unsub = currencyStore.subscribe(() => {
      setPreferredCurrencyState(currencyStore.getPreferredCurrency());
      currencyStore.fetchRates().then(setRates);
    });
    return unsub;
  }, []);

  const setPreferredCurrency = (code: CurrencyCode) => {
    currencyStore.setPreferredCurrency(code);
  };

  return { preferredCurrency, rates, loading, setPreferredCurrency };
}

export function useCurrencyConverter() {
  const [result, setResult] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const convert = async (amount: number, from: CurrencyCode, to: CurrencyCode) => {
    setLoading(true);
    try {
      const converted = await currencyStore.convert(amount, from, to);
      setResult(converted);
      return converted;
    } finally {
      setLoading(false);
    }
  };

  return { result, loading, convert };
}

export function useRealtimeCurrencyRates() {
  const [rates, setRates] = useState<CurrencyRate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    currencyStore.fetchRates().then((r) => {
      setRates(r);
      setLoading(false);
    });
    const channel: RealtimeChannel = supabase
      .channel('currency-rates-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'currency_rates' },
        async () => {
          currencyStore.clearRatesCache();
          const updated = await currencyStore.fetchRates();
          setRates(updated);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { rates, loading };
}
