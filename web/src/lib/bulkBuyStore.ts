'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export type PoolStatus = 'open' | 'locked' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface ProcurementPool {
  id: string;
  itemName: string;
  description: string;
  retailPricePerUnit: number;
  wholesalePricePerUnit: number;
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

const listeners = new Set<() => void>();
let cachedData: { pools: ProcurementPool[]; pledges: Pledge[]; currentInstallerId: string; currentInstallerName: string } | null = null;

function notify() { listeners.forEach((l) => l()); }

function mapPool(row: any): ProcurementPool {
  return {
    id: row.id,
    itemName: row.item_name,
    description: row.description,
    retailPricePerUnit: Number(row.retail_price_per_unit),
    wholesalePricePerUnit: Number(row.wholesale_price_per_unit),
    minThreshold: row.min_threshold,
    targetGoal: row.target_goal,
    currentPledged: row.current_pledged,
    status: row.status,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at).getTime(),
    deadline: row.deadline ? new Date(row.deadline).getTime() : Date.now() + 14 * 86400000,
  };
}

function mapPledge(row: any): Pledge {
  return {
    id: row.id,
    poolId: row.pool_id,
    installerId: row.installer_id,
    installerName: row.installer_name,
    quantity: row.quantity,
    totalCost: Number(row.total_cost),
    isPaid: row.is_paid,
    createdAt: new Date(row.created_at).getTime(),
  };
}

async function fetchAll() {
  const [poolsRes, pledgesRes] = await Promise.all([
    supabase.from('bulkbuy_pools').select('*').order('created_at', { ascending: false }),
    supabase.from('bulkbuy_pledges').select('*').order('created_at', { ascending: false }),
  ]);

  const pools = (poolsRes.data || []).map(mapPool);
  const pledges = (pledgesRes.data || []).map(mapPledge);

  cachedData = {
    pools,
    pledges,
    currentInstallerId: cachedData?.currentInstallerId || 'inst_current',
    currentInstallerName: cachedData?.currentInstallerName || 'My Company',
  };
  return cachedData;
}

export const bulkBuyStore = {
  getState: () => cachedData || { pools: [], pledges: [], currentInstallerId: 'inst_current', currentInstallerName: 'My Company' },
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },

  init: async () => {
    await fetchAll();
    notify();
  },

  pledgeUnits: async (poolId: string, quantity: number) => {
    if (!cachedData) return;
    const pool = cachedData.pools.find((p) => p.id === poolId);
    if (!pool) return;

    const id = `pledge_${Date.now()}`;
    const totalCost = quantity * pool.wholesalePricePerUnit;

    await supabase.from('bulkbuy_pledges').insert({
      id,
      pool_id: poolId,
      installer_id: cachedData.currentInstallerId,
      installer_name: cachedData.currentInstallerName,
      quantity,
      total_cost: totalCost,
      is_paid: false,
    });

    const newPledged = pool.currentPledged + quantity;
    const newStatus = newPledged >= pool.minThreshold && pool.status === 'open' ? 'locked' : pool.status;

    await supabase.from('bulkbuy_pools').update({
      current_pledged: newPledged,
      status: newStatus,
    }).eq('id', poolId);

    await fetchAll();
    notify();
    return id;
  },

  confirmPayment: async (pledgeId: string) => {
    await supabase.from('bulkbuy_pledges').update({ is_paid: true }).eq('id', pledgeId);

    if (cachedData) {
      const pledge = cachedData.pledges.find((p) => p.id === pledgeId);
      if (pledge) {
        const pool = cachedData.pools.find((p) => p.id === pledge.poolId);
        if (pool && pool.status === 'locked') {
          const poolPledges = cachedData.pledges.filter((p) => p.poolId === pool.id);
          const allPaid = poolPledges.every((p) => p.isPaid || p.id === pledgeId);
          if (allPaid) {
            await supabase.from('bulkbuy_pools').update({ status: 'processing' }).eq('id', pool.id);
          }
        }
      }
    }

    await fetchAll();
    notify();
  },

  switchInstaller: (installerId: string, installerName: string) => {
    if (cachedData) {
      cachedData.currentInstallerId = installerId;
      cachedData.currentInstallerName = installerName;
    }
    notify();
  },

  getMyPledges: () => {
    if (!cachedData) return [];
    return cachedData.pledges.filter((p) => p.installerId === cachedData!.currentInstallerId);
  },

  getCurrentInstaller: () => {
    if (!cachedData) return { id: 'inst_current', name: 'My Company' };
    return { id: cachedData.currentInstallerId, name: cachedData.currentInstallerName };
  },
};

export function useBulkBuyStore() {
  const [state, setState] = useState(() => bulkBuyStore.getState());
  useEffect(() => {
    bulkBuyStore.init();
    const unsub = bulkBuyStore.subscribe(() => setState(bulkBuyStore.getState()));
    return unsub;
  }, []);
  return state;
}
