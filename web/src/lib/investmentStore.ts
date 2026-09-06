'use client';

import { useState, useEffect } from 'react';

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

const STORAGE_KEY = 'kilowattx_investments';
const USER_KEY = 'kilowattx_current_user_id';

function getUserId(): string {
  if (typeof window === 'undefined') return 'anonymous';
  return localStorage.getItem(USER_KEY) || 'anonymous';
}

function getInvestments(): Investment[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { return []; }
  }
  return [];
}

function saveInvestments(investments: Investment[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(investments));
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function notify() {
  listeners.forEach((l) => l());
}

export const investmentStore = {
  subscribe,

  getInvestments: (): Investment[] => getInvestments(),

  getUserInvestments: (): Investment[] => {
    const userId = getUserId();
    return getInvestments().filter(i => i.userId === userId);
  },

  invest: (projectId: string, projectTitle: string, companyName: string, shares: number, sharePrice: number, expectedYield: string): Investment | null => {
    if (shares <= 0) return null;
    const userId = getUserId();
    const totalAmount = shares * sharePrice;

    const investment: Investment = {
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      projectId,
      projectTitle,
      companyName,
      userId,
      userName: userId === 'anonymous' ? 'Guest User' : userId,
      shares,
      sharePrice,
      totalAmount,
      expectedYield,
      investedAt: new Date().toISOString(),
      status: 'active',
    };

    const all = getInvestments();
    all.push(investment);
    saveInvestments(all);
    notify();
    return investment;
  },

  getTotalInvested: (): number => {
    return getInvestments()
      .filter(i => i.userId === getUserId())
      .reduce((sum, i) => sum + i.totalAmount, 0);
  },

  getPortfolioSummary: () => {
    const userInvestments = getInvestments().filter(i => i.userId === getUserId());
    const totalInvested = userInvestments.reduce((sum, i) => sum + i.totalAmount, 0);
    const totalShares = userInvestments.reduce((sum, i) => sum + i.shares, 0);
    const activeInvestments = userInvestments.filter(i => i.status === 'active').length;
    return { totalInvested, totalShares, activeInvestments, investments: userInvestments };
  },
};
