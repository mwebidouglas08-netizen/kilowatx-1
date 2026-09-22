'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export type VerificationStage = 'collecting' | 'aggregating' | 'auditing' | 'issued' | 'sold';

export interface EnergyContribution {
  id: string;
  userId: string;
  userName: string;
  sourceType: 'smart_meter' | 'solar_nft' | 'utility_offset';
  kWh: number;
  co2Tons: number;
  revenueShare: number;
  createdAt: number;
}

export interface CarbonPool {
  id: string;
  name: string;
  totalKwh: number;
  totalCo2Tons: number;
  pricePerTon: number;
  stage: VerificationStage;
  createdAt: number;
  expectedIssuance: number;
  buyers: CorporateBuyer[];
}

export interface CorporateBuyer {
  id: string;
  name: string;
  industry: string;
  tonsPurchased: number;
  totalPrice: number;
  purchaseDate: number;
}

export const KWH_TO_CO2_FACTOR = 0.0008;
const PLATFORM_FEE_RATE = 0.25;
const USER_SHARE_RATE = 0.75;

const listeners = new Set<() => void>();
let cachedState: { contributions: EnergyContribution[]; pools: CarbonPool[]; stats: { totalKwh: number; totalCo2: number; treesEquivalent: number; revenue: number; distributed: number } } | null = null;

function notify() { listeners.forEach((l) => l()); }

function mapContribution(row: any): EnergyContribution {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    sourceType: row.source_type,
    kWh: Number(row.kwh),
    co2Tons: Number(row.co2_tons),
    revenueShare: Number(row.revenue_share),
    createdAt: new Date(row.created_at).getTime(),
  };
}

function mapPool(row: any, buyers: CorporateBuyer[]): CarbonPool {
  return {
    id: row.id,
    name: row.name,
    totalKwh: Number(row.total_kwh),
    totalCo2Tons: Number(row.total_co2_tons),
    pricePerTon: Number(row.price_per_ton),
    stage: row.stage,
    createdAt: new Date(row.created_at).getTime(),
    expectedIssuance: row.expected_issuance ? new Date(row.expected_issuance).getTime() : Date.now() + 90 * 86400000,
    buyers,
  };
}

async function fetchAll() {
  const [contributionsRes, poolsRes, buyersRes] = await Promise.all([
    supabase.from('carbon_contributions').select('*').order('created_at', { ascending: false }),
    supabase.from('carbon_pools').select('*').order('created_at', { ascending: false }),
    supabase.from('carbon_buyers').select('*'),
  ]);

  const contributions = (contributionsRes.data || []).map(mapContribution);
  const allBuyers = (buyersRes.data || []).map((b: any) => ({
    id: b.id,
    name: b.name,
    industry: b.industry,
    tonsPurchased: Number(b.tons_purchased),
    totalPrice: Number(b.total_price),
    purchaseDate: new Date(b.purchase_date).getTime(),
  }));

  const pools = (poolsRes.data || []).map((row: any) => {
    const poolBuyers = allBuyers.filter((b) => false); // will be linked below
    return mapPool(row, []);
  });

  // Link buyers to pools
  const buyersData = buyersRes.data || [];
  pools.forEach((pool) => {
    pool.buyers = buyersData
      .filter((b: any) => b.pool_id === pool.id)
      .map((b: any) => ({
        id: b.id,
        name: b.name,
        industry: b.industry,
        tonsPurchased: Number(b.tons_purchased),
        totalPrice: Number(b.total_price),
        purchaseDate: new Date(b.purchase_date).getTime(),
      }));
  });

  const totalKwh = contributions.reduce((s, c) => s + c.kWh, 0);
  const totalCo2 = contributions.reduce((s, c) => s + c.co2Tons, 0);
  const treesEquivalent = Math.floor(totalCo2 * 45);
  const revenue = allBuyers.reduce((s, b) => s + b.totalPrice, 0);
  const distributed = revenue * USER_SHARE_RATE;

  cachedState = { contributions, pools, stats: { totalKwh, totalCo2, treesEquivalent, revenue, distributed } };
  return cachedState;
}

export const carbonVaultStore = {
  getState: () => cachedState || { contributions: [], pools: [], stats: { totalKwh: 0, totalCo2: 0, treesEquivalent: 0, revenue: 0, distributed: 0 } },
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },

  init: async () => {
    await fetchAll();
    notify();
  },

  addContribution: async (userName: string, sourceType: EnergyContribution['sourceType'], kWh: number) => {
    const co2Tons = kWh * KWH_TO_CO2_FACTOR;
    const id = `c_${Date.now()}`;
    const { error } = await supabase.from('carbon_contributions').insert({
      id,
      user_id: `u_${Date.now()}`,
      user_name: userName,
      source_type: sourceType,
      kwh: kWh,
      co2_tons: co2Tons,
      revenue_share: 0,
    });
    if (error) throw error;

    // Add to aggregating pool
    if (cachedState) {
      const pool = cachedState.pools.find((p) => p.stage === 'aggregating' || p.stage === 'collecting');
      if (pool) {
        await supabase.from('carbon_pools').update({
          total_kwh: pool.totalKwh + kWh,
          total_co2_tons: pool.totalCo2Tons + co2Tons,
        }).eq('id', pool.id);
      }
    }

    await fetchAll();
    notify();
    return id;
  },

  simulateSale: async (poolId: string, buyerName: string, industry: string, tons: number) => {
    if (!cachedState) return;
    const pool = cachedState.pools.find((p) => p.id === poolId);
    if (!pool || pool.stage !== 'issued') return;

    const totalPrice = tons * pool.pricePerTon;
    const id = `b_${Date.now()}`;

    await supabase.from('carbon_buyers').insert({
      id,
      pool_id: poolId,
      name: buyerName,
      industry,
      tons_purchased: tons,
      total_price: totalPrice,
    });

    await supabase.from('carbon_pools').update({ stage: 'sold' }).eq('id', poolId);

    await fetchAll();
    notify();
  },

  retireCredit: async (
    creditId: string,
    tons: number,
    retireeName: string,
    retireeOrg: string,
    reason: string,
    standard: string
  ) => {
    const certId = `CRT-${Date.now()}`;
    const record = {
      id: `ret_${Date.now()}`,
      creditId,
      tonsRetired: tons,
      retireeName,
      retireeOrg,
      reason,
      certificateId: certId,
      retiredAt: Date.now(),
      registryReference: `${standard}-${certId}`,
    };

    if (typeof window !== 'undefined') {
      try {
        const key = 'kilowattx_carbon_retirements_local';
        const raw = localStorage.getItem(key);
        const list = raw ? JSON.parse(raw) : [];
        list.unshift(record);
        localStorage.setItem(key, JSON.stringify(list));
      } catch {}
    }

    await fetchAll();
    notify();
    return record;
  },

  advancePoolStage: async (poolId: string) => {
    if (!cachedState) return;
    const pool = cachedState.pools.find((p) => p.id === poolId);
    if (!pool) return;
    const stages: VerificationStage[] = ['collecting', 'aggregating', 'auditing', 'issued', 'sold'];
    const idx = stages.indexOf(pool.stage);
    if (idx < stages.length - 1) {
      await supabase.from('carbon_pools').update({ stage: stages[idx + 1] }).eq('id', poolId);
      await fetchAll();
      notify();
    }
  },

  getTotalStats: () => {
    if (cachedState) return cachedState.stats;
    return { totalKwh: 0, totalCo2: 0, treesEquivalent: 0, revenue: 0, distributed: 0 };
  },
};

export function useCarbonVaultStore() {
  const [state, setState] = useState(() => carbonVaultStore.getState());
  useEffect(() => {
    carbonVaultStore.init();
    const unsub = carbonVaultStore.subscribe(() => setState(carbonVaultStore.getState()));
    return unsub;
  }, []);
  return state;
}

export { PLATFORM_FEE_RATE, USER_SHARE_RATE };
