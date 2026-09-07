'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';

export interface Investment {
  id: string;
  projectId: string;
  projectTitle: string;
  companyName: string;
  userId: string;
  userName: string;
  shares: number;
  sharePrice: number;
  totalAmount: number;
  expectedYield: string;
  investedAt: string;
  status: 'active' | 'matured' | 'withdrawn';
}

const listeners = new Set<() => void>();

function notify() { listeners.forEach((l) => l()); }

function getUserId(): string {
  if (typeof window === 'undefined') return 'anonymous';
  return localStorage.getItem('kilowattx_current_user_id') || 'anonymous';
}

function mapInvestment(row: any): Investment {
  return {
    id: row.id,
    projectId: row.project_id,
    projectTitle: row.project_title,
    companyName: row.company_name,
    userId: row.user_id,
    userName: row.user_name,
    shares: row.shares,
    sharePrice: Number(row.share_price),
    totalAmount: Number(row.total_amount),
    expectedYield: row.expected_yield,
    investedAt: row.invested_at,
    status: row.status,
  };
}

export const investmentStore = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },

  getInvestments: async (): Promise<Investment[]> => {
    const { data } = await supabase.from('investments').select('*').order('invested_at', { ascending: false });
    return (data || []).map(mapInvestment);
  },

  getUserInvestments: async (): Promise<Investment[]> => {
    const userId = getUserId();
    const { data } = await supabase.from('investments').select('*').eq('user_id', userId).order('invested_at', { ascending: false });
    return (data || []).map(mapInvestment);
  },

  invest: async (projectId: string, projectTitle: string, companyName: string, shares: number, sharePrice: number, expectedYield: string): Promise<Investment | null> => {
    if (shares <= 0) return null;
    const userId = getUserId();
    const totalAmount = shares * sharePrice;
    const id = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const { error } = await supabase.from('investments').insert({
      id,
      project_id: projectId,
      project_title: projectTitle,
      company_name: companyName,
      user_id: userId,
      user_name: userId === 'anonymous' ? 'Guest User' : userId,
      shares,
      share_price: sharePrice,
      total_amount: totalAmount,
      expected_yield: expectedYield,
      status: 'active',
    });
    if (error) throw error;

    notify();
    return {
      id, projectId, projectTitle, companyName, userId,
      userName: userId === 'anonymous' ? 'Guest User' : userId,
      shares, sharePrice, totalAmount, expectedYield,
      investedAt: new Date().toISOString(), status: 'active',
    };
  },

  getTotalInvested: async (): Promise<number> => {
    const investments = await investmentStore.getUserInvestments();
    return investments.reduce((s, i) => s + i.totalAmount, 0);
  },

  getPortfolioSummary: async () => {
    const investments = await investmentStore.getUserInvestments();
    const totalInvested = investments.reduce((s, i) => s + i.totalAmount, 0);
    const totalShares = investments.reduce((s, i) => s + i.shares, 0);
    const activeInvestments = investments.filter((i) => i.status === 'active').length;
    return { totalInvested, totalShares, activeInvestments, investments };
  },
};

// Hook version for components
export function useInvestmentStore() {
  const [portfolio, setPortfolio] = useState({ totalInvested: 0, totalShares: 0, activeInvestments: 0, investments: [] as Investment[] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    investmentStore.getPortfolioSummary().then((p) => { setPortfolio(p); setLoading(false); });
    const unsub = investmentStore.subscribe(() => {
      investmentStore.getPortfolioSummary().then(setPortfolio);
    });
    return unsub;
  }, []);

  return { ...portfolio, loading };
}
