'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { adminMonitorStore } from './adminMonitorStore';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type EscrowStatus = 'created' | 'funded' | 'held' | 'released' | 'refunded' | 'cancelled' | 'disputed';

export interface EscrowTransaction {
  id: string;
  service_request_id: string;
  payer_id: string;
  payer_name: string;
  payee_id: string;
  payee_name: string;
  amount: number;
  currency: string;
  platform_fee: number;
  net_amount: number;
  status: EscrowStatus;
  funded_at?: string;
  held_at?: string;
  released_at?: string;
  refunded_at?: string;
  cancelled_at?: string;
  dispute_reason?: string;
  mpesa_receipt?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

const PLATFORM_FEE_PERCENT = 15;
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

function calculateFee(amount: number): number {
  return Math.round(amount * (PLATFORM_FEE_PERCENT / 100) * 100) / 100;
}

function calculateNet(amount: number): number {
  return Math.round((amount - calculateFee(amount)) * 100) / 100;
}

function loadLocalTransactions(): EscrowTransaction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('kilowattx_escrow_local');
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {}
  return [];
}

function saveLocalTransactions(list: EscrowTransaction[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('kilowattx_escrow_local', JSON.stringify(list));
  } catch {}
}

function upsertLocalTransaction(tx: EscrowTransaction) {
  const list = loadLocalTransactions();
  const idx = list.findIndex((t) => t.id === tx.id);
  if (idx >= 0) list[idx] = tx;
  else list.unshift(tx);
  saveLocalTransactions(list);
}

export const escrowStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  getPlatformFeePercent(): number {
    return PLATFORM_FEE_PERCENT;
  },

  calculateFees(amount: number): { fee: number; net: number } {
    return { fee: calculateFee(amount), net: calculateNet(amount) };
  },

  async createEscrow(
    serviceRequestId: string,
    payerId: string,
    payerName: string,
    payeeId: string,
    payeeName: string,
    amount: number,
    currency: string = 'KES',
    notes?: string
  ): Promise<EscrowTransaction> {
    const fee = calculateFee(amount);
    const net = calculateNet(amount);
    const now = new Date().toISOString();
    const tx: EscrowTransaction = {
      id: generateId(),
      service_request_id: serviceRequestId,
      payer_id: payerId,
      payer_name: payerName,
      payee_id: payeeId,
      payee_name: payeeName,
      amount,
      currency,
      platform_fee: fee,
      net_amount: net,
      status: 'created',
      notes,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from('escrow_transactions').insert(tx as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('escrow_transactions table missing — using local fallback.');
        upsertLocalTransaction(tx);
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction(tx);
    }

    const notifId = generateId();
    void Promise.resolve(
      supabase.from('notifications').insert({
        id: notifId,
        user_id: payerId,
        title: 'Escrow Created',
        message: `Escrow of ${currency} ${amount.toFixed(2)} created for service. Awaiting payment.`,
        type: 'info',
        read: false,
        created_at: now,
      } as any).select() as unknown as Promise<any>
    ).catch(() => {});

    adminMonitorStore.logEvent('escrow_created', 'info', 'Escrow Created', `Escrow of ${currency} ${amount.toFixed(2)} created by ${payerName} for payee ${payeeName}.`, 'escrow', tx.id, payerId, payerName).catch(() => {});

    notify();
    return tx;
  },

  async fundEscrow(escrowId: string, mpesaReceipt: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status !== 'created') throw new Error(`Cannot fund escrow in '${tx.status}' status.`);

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'funded',
      funded_at: now,
      mpesa_receipt: mpesaReceipt,
      updated_at: now,
    };

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    const notifId = generateId();
    void Promise.resolve(
      supabase.from('notifications').insert({
        id: notifId,
        user_id: tx.payee_id,
        title: 'Payment Received',
        message: `Escrow payment of ${tx.currency} ${tx.amount.toFixed(2)} has been funded. You can start the job.`,
        type: 'success',
        read: false,
        created_at: now,
      } as any).select() as unknown as Promise<any>
    ).catch(() => {});

    adminMonitorStore.logEvent('escrow_funded', 'success', 'Escrow Funded', `Escrow ${escrowId} funded with M-Pesa receipt ${mpesaReceipt}. Amount: ${tx.currency} ${tx.amount.toFixed(2)}.`, 'escrow', escrowId, tx.payer_id, tx.payer_name).catch(() => {});

    notify();
    return { ...tx, ...updates };
  },

  async holdFunds(escrowId: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status !== 'funded') throw new Error(`Cannot hold funds in '${tx.status}' status.`);

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'held',
      held_at: now,
      updated_at: now,
    };

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    notify();
    return { ...tx, ...updates };
  },

  async releaseFunds(escrowId: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status !== 'held' && tx.status !== 'funded') {
      throw new Error(`Cannot release funds in '${tx.status}' status.`);
    }

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'released',
      released_at: now,
      updated_at: now,
    };

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    const notifPayloads = [
      {
        id: generateId(),
        user_id: tx.payee_id,
        title: 'Funds Released',
        message: `Payment of ${tx.currency} ${tx.net_amount.toFixed(2)} has been released to you (after ${PLATFORM_FEE_PERCENT}% platform fee).`,
        type: 'success',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: tx.payer_id,
        title: 'Escrow Completed',
        message: `Escrow for ${tx.currency} ${tx.amount.toFixed(2)} has been released to ${tx.payee_name}.`,
        type: 'success',
        read: false,
        created_at: now,
      },
    ];

    for (const notif of notifPayloads) {
      void Promise.resolve(
        supabase.from('notifications').insert(notif as any).select() as unknown as Promise<any>
      ).catch(() => {});
    }

    adminMonitorStore.logEvent('escrow_released', 'success', 'Escrow Released', `Escrow ${escrowId} released. ${tx.currency} ${tx.net_amount.toFixed(2)} paid to ${tx.payee_name} (after ${PLATFORM_FEE_PERCENT}% platform fee).`, 'escrow', escrowId, tx.payer_id, tx.payer_name).catch(() => {});

    notify();
    return { ...tx, ...updates };
  },

  async refundEscrow(escrowId: string, reason?: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status === 'released' || tx.status === 'refunded') {
      throw new Error(`Cannot refund escrow in '${tx.status}' status.`);
    }

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'refunded',
      refunded_at: now,
      updated_at: now,
    };
    if (reason) updates.notes = `${tx.notes ? tx.notes + ' | ' : ''}Refund reason: ${reason}`;

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    const notifPayloads = [
      {
        id: generateId(),
        user_id: tx.payer_id,
        title: 'Refund Processed',
        message: `Your payment of ${tx.currency} ${tx.amount.toFixed(2)} has been refunded.${reason ? ` Reason: ${reason}` : ''}`,
        type: 'info',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: tx.payee_id,
        title: 'Escrow Refunded',
        message: `Escrow for ${tx.currency} ${tx.amount.toFixed(2)} has been refunded to ${tx.payer_name}.`,
        type: 'warning',
        read: false,
        created_at: now,
      },
    ];

    for (const notif of notifPayloads) {
      void Promise.resolve(
        supabase.from('notifications').insert(notif as any).select() as unknown as Promise<any>
      ).catch(() => {});
    }

    adminMonitorStore.logEvent('escrow_refunded', 'warning', 'Escrow Refunded', `Escrow ${escrowId} refunded to ${tx.payer_name}. Amount: ${tx.currency} ${tx.amount.toFixed(2)}.${reason ? ` Reason: ${reason}` : ''}`, 'escrow', escrowId, tx.payer_id, tx.payer_name).catch(() => {});

    notify();
    return { ...tx, ...updates };
  },

  async cancelEscrow(escrowId: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status !== 'created') {
      throw new Error(`Cannot cancel escrow in '${tx.status}' status. Only 'created' escrows can be cancelled.`);
    }

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'cancelled',
      cancelled_at: now,
      updated_at: now,
    };

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    const notifId = generateId();
    void Promise.resolve(
      supabase.from('notifications').insert({
        id: notifId,
        user_id: tx.payee_id,
        title: 'Escrow Cancelled',
        message: `Escrow for ${tx.currency} ${tx.amount.toFixed(2)} has been cancelled by ${tx.payer_name}.`,
        type: 'warning',
        read: false,
        created_at: now,
      } as any).select() as unknown as Promise<any>
    ).catch(() => {});

    notify();
    return { ...tx, ...updates };
  },

  async disputeEscrow(escrowId: string, reason: string): Promise<EscrowTransaction> {
    const tx = await this.getEscrow(escrowId);
    if (!tx) throw new Error('Escrow transaction not found.');
    if (tx.status !== 'held' && tx.status !== 'funded') {
      throw new Error(`Cannot dispute escrow in '${tx.status}' status.`);
    }

    const now = new Date().toISOString();
    const updates: Partial<EscrowTransaction> = {
      status: 'disputed',
      dispute_reason: reason,
      updated_at: now,
    };

    const { error } = await supabase
      .from('escrow_transactions')
      .update(updates as any)
      .eq('id', escrowId);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalTransaction({ ...tx, ...updates });
      } else {
        throw error;
      }
    } else {
      upsertLocalTransaction({ ...tx, ...updates });
    }

    const notifPayloads = [
      {
        id: generateId(),
        user_id: tx.payee_id,
        title: 'Escrow Disputed',
        message: `Escrow for ${tx.currency} ${tx.amount.toFixed(2)} has been disputed. Reason: ${reason}`,
        type: 'error',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: 'admin',
        title: 'Escrow Dispute',
        message: `Escrow ${escrowId} disputed by ${tx.payer_name}. Amount: ${tx.currency} ${tx.amount.toFixed(2)}. Reason: ${reason}`,
        type: 'error',
        read: false,
        created_at: now,
      },
    ];

    for (const notif of notifPayloads) {
      void Promise.resolve(
        supabase.from('notifications').insert(notif as any).select() as unknown as Promise<any>
      ).catch(() => {});
    }

    notify();
    return { ...tx, ...updates };
  },

  async getEscrow(escrowId: string): Promise<EscrowTransaction | null> {
    try {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select('*')
        .eq('id', escrowId)
        .single();
      if (!error && data) return data as EscrowTransaction;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocalTransactions().find((t) => t.id === escrowId) || null;
  },

  async getUserEscrows(userId: string): Promise<EscrowTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select('*')
        .or(`payer_id.eq.${userId},payee_id.eq.${userId}`)
        .order('created_at', { ascending: false });
      if (!error && data) return data as EscrowTransaction[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocalTransactions().filter(
      (t) => t.payer_id === userId || t.payee_id === userId
    );
  },

  async getServiceRequestEscrows(serviceRequestId: string): Promise<EscrowTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select('*')
        .eq('service_request_id', serviceRequestId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as EscrowTransaction[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocalTransactions().filter(
      (t) => t.service_request_id === serviceRequestId
    );
  },

  async getAllEscrows(): Promise<EscrowTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) return data as EscrowTransaction[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocalTransactions();
  },

  async getEscrowStats(userId?: string): Promise<{
    totalEscrows: number;
    totalHeld: number;
    totalReleased: number;
    totalRefunded: number;
    totalFees: number;
  }> {
    const escrows = userId ? await this.getUserEscrows(userId) : await this.getAllEscrows();
    return {
      totalEscrows: escrows.length,
      totalHeld: escrows
        .filter((e) => e.status === 'held' || e.status === 'funded')
        .reduce((s, e) => s + e.amount, 0),
      totalReleased: escrows
        .filter((e) => e.status === 'released')
        .reduce((s, e) => s + e.net_amount, 0),
      totalRefunded: escrows
        .filter((e) => e.status === 'refunded')
        .reduce((s, e) => s + e.amount, 0),
      totalFees: escrows
        .filter((e) => e.status === 'released')
        .reduce((s, e) => s + e.platform_fee, 0),
    };
  },
};

export function useEscrowStore(userId?: string) {
  const [escrows, setEscrows] = useState<EscrowTransaction[]>([]);
  const [stats, setStats] = useState({
    totalEscrows: 0,
    totalHeld: 0,
    totalReleased: 0,
    totalRefunded: 0,
    totalFees: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = userId ? await escrowStore.getUserEscrows(userId) : await escrowStore.getAllEscrows();
      setEscrows(data);
      const s = await escrowStore.getEscrowStats(userId);
      setStats(s);
      setLoading(false);
    };
    fetchData();
    const unsub = escrowStore.subscribe(() => {
      fetchData();
    });
    return unsub;
  }, [userId]);

  return { escrows, stats, loading };
}

export function useRealtimeEscrows(userId?: string) {
  const [escrows, setEscrows] = useState<EscrowTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = userId ? await escrowStore.getUserEscrows(userId) : await escrowStore.getAllEscrows();
      setEscrows(data);
      setLoading(false);
    };
    fetchData();
    const channel: RealtimeChannel = supabase
      .channel('escrow-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'escrow_transactions' },
        async () => { fetchData(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  return { escrows, loading };
}
