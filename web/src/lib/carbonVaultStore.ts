// web/src/lib/carbonVaultStore.ts
'use client';

import { useState, useEffect } from 'react';

export type VerificationStage = 'collecting' | 'aggregating' | 'auditing' | 'issued' | 'sold';

export interface EnergyContribution {
  id: string;
  userId: string;
  userName: string;
  sourceType: 'smart_meter' | 'solar_nft' | 'utility_offset';
  kWh: number;
  co2Tons: number;
  revenueShare: number; // 75% of sale price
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

const STORAGE_KEY = 'kilowattx_carbon_vault_data';

// Conversion factor: 1 MWh solar displaces ~0.8 tons CO2 (Kenya grid + diesel baseline)
const KWH_TO_CO2_FACTOR = 0.0008;
const PLATFORM_FEE_RATE = 0.25;
const USER_SHARE_RATE = 0.75;

interface CarbonVaultData {
  contributions: EnergyContribution[];
  pools: CarbonPool[];
  totalRevenueGenerated: number;
  totalDistributedToUsers: number;
}

const SEED_DATA: CarbonVaultData = {
  contributions: [
    { id: 'c1', userId: 'u1', userName: 'James M. (Nairobi)', sourceType: 'smart_meter', kWh: 1250, co2Tons: 1.0, revenueShare: 11.25, createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000 },
    { id: 'c2', userId: 'u2', userName: 'Grace W. (Mombasa)', sourceType: 'solar_nft', kWh: 3400, co2Tons: 2.72, revenueShare: 30.60, createdAt: Date.now() - 28 * 24 * 60 * 60 * 1000 },
    { id: 'c3', userId: 'u3', userName: 'David O. (Kisumu)', sourceType: 'smart_meter', kWh: 890, co2Tons: 0.71, revenueShare: 8.00, createdAt: Date.now() - 25 * 24 * 60 * 60 * 1000 },
    { id: 'c4', userId: 'u4', userName: 'Sunspot Energy (B2B)', sourceType: 'utility_offset', kWh: 15000, co2Tons: 12.0, revenueShare: 135.00, createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000 },
    { id: 'c5', userId: 'u5', userName: 'Amina H. (Garissa)', sourceType: 'smart_meter', kWh: 2100, co2Tons: 1.68, revenueShare: 18.90, createdAt: Date.now() - 15 * 24 * 60 * 60 * 1000 },
  ],
  pools: [
    {
      id: 'pool_c1',
      name: 'Q3 2024 East Africa Solar Pool',
      totalKwh: 22640,
      totalCo2Tons: 18.11,
      pricePerTon: 15,
      stage: 'sold',
      createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000,
      expectedIssuance: Date.now() - 30 * 24 * 60 * 60 * 1000,
      buyers: [
        { id: 'b1', name: 'Safaricom PLC', industry: 'Telecom', tonsPurchased: 10, totalPrice: 150, purchaseDate: Date.now() - 25 * 24 * 60 * 60 * 1000 },
        { id: 'b2', name: 'East African Breweries', industry: 'Beverages', tonsPurchased: 8.11, totalPrice: 121.65, purchaseDate: Date.now() - 20 * 24 * 60 * 60 * 1000 },
      ],
    },
    {
      id: 'pool_c2',
      name: 'Q4 2024 Off-Grid Micro-Grid Pool',
      totalKwh: 45200,
      totalCo2Tons: 36.16,
      pricePerTon: 16,
      stage: 'auditing',
      createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
      expectedIssuance: Date.now() + 40 * 24 * 60 * 60 * 1000,
      buyers: [],
    },
    {
      id: 'pool_c3',
      name: 'Q1 2025 Residential Solar Pool',
      totalKwh: 18900,
      totalCo2Tons: 15.12,
      pricePerTon: 15.5,
      stage: 'aggregating',
      createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
      expectedIssuance: Date.now() + 75 * 24 * 60 * 60 * 1000,
      buyers: [],
    },
  ],
  totalRevenueGenerated: 271.65,
  totalDistributedToUsers: 203.74,
};

function getInitialData(): CarbonVaultData {
  if (typeof window === 'undefined') {
    return SEED_DATA;
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { /* ignore */ }
  }
  return SEED_DATA;
}

let data: CarbonVaultData = getInitialData();
const listeners = new Set<() => void>();

function save() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const carbonVaultStore = {
  getState: () => data,
  subscribe,

  addContribution: (userName: string, sourceType: EnergyContribution['sourceType'], kWh: number) => {
    const co2Tons = kWh * KWH_TO_CO2_FACTOR;
    const newContribution: EnergyContribution = {
      id: `c_${Date.now()}`,
      userId: `u_${Date.now()}`,
      userName,
      sourceType,
      kWh,
      co2Tons,
      revenueShare: 0, // Calculated on sale
      createdAt: Date.now(),
    };
    data.contributions = [newContribution, ...data.contributions];

    // Add to the currently aggregating pool
    const aggregatingPool = data.pools.find((p) => p.stage === 'aggregating' || p.stage === 'collecting');
    if (aggregatingPool) {
      aggregatingPool.totalKwh += kWh;
      aggregatingPool.totalCo2Tons += co2Tons;
    }
    save();
    return newContribution.id;
  },

  simulateSale: (poolId: string, buyerName: string, industry: string, tons: number) => {
    const pool = data.pools.find((p) => p.id === poolId);
    if (!pool || pool.stage !== 'issued') return;

    const totalPrice = tons * pool.pricePerTon;
    const platformFee = totalPrice * PLATFORM_FEE_RATE;
    const userDistribution = totalPrice * USER_SHARE_RATE;

    const newBuyer: CorporateBuyer = {
      id: `b_${Date.now()}`,
      name: buyerName,
      industry,
      tonsPurchased: tons,
      totalPrice,
      purchaseDate: Date.now(),
    };

    pool.buyers.push(newBuyer);
    pool.stage = 'sold';
    data.totalRevenueGenerated += totalPrice;
    data.totalDistributedToUsers += userDistribution;

    // Distribute revenue to contributors proportionally
    const poolContributions = data.contributions.filter((c) => 
      c.createdAt >= pool.createdAt && c.createdAt <= pool.expectedIssuance
    );
    const totalCo2InPool = poolContributions.reduce((sum, c) => sum + c.co2Tons, 0);
    
    poolContributions.forEach((c) => {
      const share = (c.co2Tons / totalCo2InPool) * userDistribution;
      c.revenueShare += share;
    });

    save();
  },

  advancePoolStage: (poolId: string) => {
    const pool = data.pools.find((p) => p.id === poolId);
    if (!pool) return;
    
    const stages: VerificationStage[] = ['collecting', 'aggregating', 'auditing', 'issued', 'sold'];
    const currentIndex = stages.indexOf(pool.stage);
    if (currentIndex < stages.length - 1) {
      pool.stage = stages[currentIndex + 1];
      save();
    }
  },

  getTotalStats: () => {
    const totalKwh = data.contributions.reduce((sum, c) => sum + c.kWh, 0);
    const totalCo2 = data.contributions.reduce((sum, c) => sum + c.co2Tons, 0);
    const treesEquivalent = Math.floor(totalCo2 * 45); // 1 ton CO2 ≈ 45 trees over lifetime
    return { totalKwh, totalCo2, treesEquivalent, revenue: data.totalRevenueGenerated, distributed: data.totalDistributedToUsers };
  },
};

export function useCarbonVaultStore() {
  const [state, setState] = useState(() => carbonVaultStore.getState());
  useEffect(() => {
    const unsubscribe = carbonVaultStore.subscribe(() => setState(carbonVaultStore.getState()));
    return () => { unsubscribe(); };
  }, []);
  return state;
}

export { KWH_TO_CO2_FACTOR, PLATFORM_FEE_RATE, USER_SHARE_RATE };
