// web/src/lib/bulkBuyStore.ts
'use client';

import { useState, useEffect } from 'react';

export type PoolStatus = 'open' | 'locked' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface ProcurementPool {
  id: string;
  itemName: string;
  description: string;
  retailPricePerUnit: number;
  wholesalePricePerUnit: number; // Unlocked price
  minThreshold: number;
  targetGoal: number;
  currentPledged: number;
  status: PoolStatus;
  createdBy: string;
  createdAt: number;
  deadline: number;
}

export interface Pledge {
  id: string;
  poolId: string;
  installerId: string;
  installerName: string;
  quantity: number;
  totalCost: number;
  isPaid: boolean;
  createdAt: number;
}

const STORAGE_KEY = 'kilowattx_bulkbuy_data';

interface BulkBuyData {
  pools: ProcurementPool[];
  pledges: Pledge[];
  currentInstallerId: string;
  currentInstallerName: string;
}

const SEED_POOLS: ProcurementPool[] = [
  {
    id: 'pool_1',
    itemName: 'Jinko Solar 450W Mono PERC Panels',
    description: 'High-efficiency monocrystalline panels, 25-year warranty. Ideal for residential and commercial installs.',
    retailPricePerUnit: 150,
    wholesalePricePerUnit: 115,
    minThreshold: 50,
    targetGoal: 100,
    currentPledged: 35,
    status: 'open',
    createdBy: 'KilowattX Admin',
    createdAt: Date.now(),
    deadline: Date.now() + 14 * 24 * 60 * 60 * 1000, // 14 days
  },
  {
    id: 'pool_2',
    itemName: 'Growatt 5kW Hybrid Inverter',
    description: 'Single-phase hybrid inverter with built-in MPPT charge controller. Compatible with 48V battery banks.',
    retailPricePerUnit: 800,
    wholesalePricePerUnit: 620,
    minThreshold: 10,
    targetGoal: 25,
    currentPledged: 10,
    status: 'locked', // Threshold met, awaiting payment
    createdBy: 'Davis & Shirtliff',
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    deadline: Date.now() + 5 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'pool_3',
    itemName: 'Pylontech US3000C 48V 74Ah Battery',
    description: 'Lithium iron phosphate (LiFePO4) battery module. Scalable up to 16 units in parallel.',
    retailPricePerUnit: 1200,
    wholesalePricePerUnit: 950,
    minThreshold: 20,
    targetGoal: 50,
    currentPledged: 8,
    status: 'open',
    createdBy: 'KilowattX Admin',
    createdAt: Date.now(),
    deadline: Date.now() + 21 * 24 * 60 * 60 * 1000,
  },
];

function getInitialData(): BulkBuyData {
  if (typeof window === 'undefined') {
    return { pools: SEED_POOLS, pledges: [], currentInstallerId: 'inst_1', currentInstallerName: 'Sunspot Energy (Demo)' };
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { /* ignore */ }
  }
  return { pools: SEED_POOLS, pledges: [], currentInstallerId: 'inst_1', currentInstallerName: 'Sunspot Energy (Demo)' };
}

let data: BulkBuyData = getInitialData();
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

export const bulkBuyStore = {
  getState: () => data,
  subscribe,

  createPool: (pool: Omit<ProcurementPool, 'id' | 'currentPledged' | 'status' | 'createdAt'>) => {
    const newPool: ProcurementPool = {
      ...pool,
      id: `pool_${Date.now()}`,
      currentPledged: 0,
      status: 'open',
      createdAt: Date.now(),
    };
    data.pools = [newPool, ...data.pools];
    save();
    return newPool.id;
  },

  pledgeUnits: (poolId: string, quantity: number) => {
    const pool = data.pools.find((p) => p.id === poolId);
    if (!pool) return;

    // Add pledge
    const newPledge: Pledge = {
      id: `pledge_${Date.now()}`,
      poolId,
      installerId: data.currentInstallerId,
      installerName: data.currentInstallerName,
      quantity,
      totalCost: quantity * pool.wholesalePricePerUnit,
      isPaid: false,
      createdAt: Date.now(),
    };
    data.pledges = [...data.pledges, newPledge];

    // Update pool
    pool.currentPledged += quantity;
    if (pool.currentPledged >= pool.minThreshold && pool.status === 'open') {
      pool.status = 'locked';
    }
    save();
    return newPledge.id;
  },

  confirmPayment: (pledgeId: string) => {
    data.pledges = data.pledges.map((p) => 
      p.id === pledgeId ? { ...p, isPaid: true } : p
    );
    
    // Check if all pledges in a locked pool are paid to move to processing
    const pledge = data.pledges.find((p) => p.id === pledgeId);
    if (pledge) {
      const pool = data.pools.find((p) => p.id === pledge.poolId);
      if (pool && pool.status === 'locked') {
        const poolPledges = data.pledges.filter((p) => p.poolId === pool.id);
        const allPaid = poolPledges.every((p) => p.isPaid);
        if (allPaid) {
          pool.status = 'processing';
        }
      }
    }
    save();
  },

  switchInstaller: (installerId: string, installerName: string) => {
    data.currentInstallerId = installerId;
    data.currentInstallerName = installerName;
    save();
  },

  getMyPledges: () => data.pledges.filter((p) => p.installerId === data.currentInstallerId),
  getCurrentInstaller: () => ({ id: data.currentInstallerId, name: data.currentInstallerName }),
};

export function useBulkBuyStore() {
  const [state, setState] = useState(() => bulkBuyStore.getState());
  useEffect(() => {
    const unsubscribe = bulkBuyStore.subscribe(() => setState(bulkBuyStore.getState()));
    return () => { unsubscribe(); };
  }, []);
  return state;
}
