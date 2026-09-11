'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type EventType =
  | 'user_registered'
  | 'user_verified'
  | 'kyc_submitted'
  | 'kyc_approved'
  | 'kyc_rejected'
  | 'service_request_created'
  | 'service_request_completed'
  | 'service_request_approved'
  | 'quotation_submitted'
  | 'quotation_accepted'
  | 'quotation_rejected'
  | 'payment_initiated'
  | 'payment_completed'
  | 'payment_failed'
  | 'escrow_created'
  | 'escrow_funded'
  | 'escrow_released'
  | 'escrow_refunded'
  | 'technician_approved'
  | 'technician_rejected'
  | 'meter_registered'
  | 'meter_reading'
  | 'carbon_credit_earned'
  | 'investment_created'
  | 'bulk_buy_joined'
  | 'admin_login'
  | 'admin_action'
  | 'system_event'
  | 'error_event';

export type Severity = 'info' | 'success' | 'warning' | 'error' | 'critical';

export interface AdminStats {
  totalUsers: number;
  totalTechnicians: number;
  activeTechnicians: number;
  totalHouseholds: number;
  totalServiceRequests: number;
  openServiceRequests: number;
  inProgressServiceRequests: number;
  completedServiceRequests: number;
  totalQuotations: number;
  totalRevenue: number;
  totalEscrowHeld: number;
  totalEscrowReleased: number;
  totalPlatformFees: number;
  totalMeters: number;
  totalCarbonCredits: number;
  totalInvestments: number;
  totalBulkBuys: number;
  pendingKYC: number;
  approvedKYC: number;
  rejectedKYC: number;
  todayRegistrations: number;
  todayRequests: number;
  todayPayments: number;
  todayRevenue: number;
}

export interface SystemEvent {
  id: string;
  type: EventType;
  severity: Severity;
  title: string;
  message: string;
  entity_type?: string;
  entity_id?: string;
  user_id?: string;
  user_name?: string;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  admin_id: string;
  admin_name: string;
  action: string;
  target_type?: string;
  target_id?: string;
  details?: string;
  ip_address?: string;
  created_at: string;
}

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

function loadLocal(key: string): any[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {}
  return [];
}

function saveLocal(key: string, list: any[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

function upsertLocalItem(key: string, item: { id: string }) {
  const list = loadLocal(key);
  const idx = list.findIndex((i: any) => i.id === item.id);
  if (idx >= 0) list[idx] = item;
  else list.unshift(item);
  if (list.length > 500) list.length = 500;
  saveLocal(key, list);
}

const EVENTS_KEY = 'kilowattx_admin_events_local';
const LOGS_KEY = 'kilowattx_admin_logs_local';

export const adminMonitorStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async logEvent(
    type: EventType,
    severity: Severity,
    title: string,
    message: string,
    entityType?: string,
    entityId?: string,
    userId?: string,
    userName?: string,
    metadata?: Record<string, any>
  ): Promise<SystemEvent> {
    const now = new Date().toISOString();
    const event: SystemEvent = {
      id: generateId(),
      type,
      severity,
      title,
      message,
      entity_type: entityType,
      entity_id: entityId,
      user_id: userId,
      user_name: userName,
      metadata,
      created_at: now,
    };

    const { error } = await supabase.from('system_events').insert(event as any);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalItem(EVENTS_KEY, event);
      } else {
        console.warn('system_events insert failed:', error.message);
        upsertLocalItem(EVENTS_KEY, event);
      }
    } else {
      upsertLocalItem(EVENTS_KEY, event);
    }

    notify();
    return event;
  },

  async logAdminAction(
    adminId: string,
    adminName: string,
    action: string,
    targetType?: string,
    targetId?: string,
    details?: string,
    ipAddress?: string
  ): Promise<ActivityLog> {
    const now = new Date().toISOString();
    const log: ActivityLog = {
      id: generateId(),
      admin_id: adminId,
      admin_name: adminName,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
      ip_address: ipAddress,
      created_at: now,
    };

    const { error } = await supabase.from('activity_logs').insert(log as any);
    if (error) {
      if (isMissingTableError(error)) {
        upsertLocalItem(LOGS_KEY, log);
      } else {
        console.warn('activity_logs insert failed:', error.message);
        upsertLocalItem(LOGS_KEY, log);
      }
    } else {
      upsertLocalItem(LOGS_KEY, log);
    }

    await this.logEvent('admin_action', 'info', 'Admin Action', `${adminName} ${action}`, targetType, targetId, adminId, adminName);

    notify();
    return log;
  },

  async getEvents(
    filters?: { type?: EventType; severity?: Severity; limit?: number; offset?: number }
  ): Promise<SystemEvent[]> {
    try {
      let query = supabase.from('system_events').select('*').order('created_at', { ascending: false });
      if (filters?.type) query = query.eq('type', filters.type);
      if (filters?.severity) query = query.eq('severity', filters.severity);
      if (filters?.limit) query = query.limit(filters.limit);
      if (filters?.offset) query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);

      const { data, error } = await query;
      if (!error && data) return data as SystemEvent[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(EVENTS_KEY).slice(0, filters?.limit || 100);
  },

  async getRecentEvents(limit: number = 20): Promise<SystemEvent[]> {
    return this.getEvents({ limit });
  },

  async getEventsByType(type: EventType, limit: number = 50): Promise<SystemEvent[]> {
    return this.getEvents({ type, limit });
  },

  async getEventsBySeverity(severity: Severity, limit: number = 50): Promise<SystemEvent[]> {
    return this.getEvents({ severity, limit });
  },

  async getActivityLogs(filters?: { adminId?: string; limit?: number; offset?: number }): Promise<ActivityLog[]> {
    try {
      let query = supabase.from('activity_logs').select('*').order('created_at', { ascending: false });
      if (filters?.adminId) query = query.eq('admin_id', filters.adminId);
      if (filters?.limit) query = query.limit(filters.limit);
      if (filters?.offset) query = query.range(filters.offset, filters.offset + (filters.limit || 50) - 1);

      const { data, error } = await query;
      if (!error && data) return data as ActivityLog[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(LOGS_KEY).slice(0, filters?.limit || 100);
  },

  async getAdminLogs(adminId: string): Promise<ActivityLog[]> {
    return this.getActivityLogs({ adminId });
  },

  async getStats(): Promise<AdminStats> {
    const defaults: AdminStats = {
      totalUsers: 0,
      totalTechnicians: 0,
      activeTechnicians: 0,
      totalHouseholds: 0,
      totalServiceRequests: 0,
      openServiceRequests: 0,
      inProgressServiceRequests: 0,
      completedServiceRequests: 0,
      totalQuotations: 0,
      totalRevenue: 0,
      totalEscrowHeld: 0,
      totalEscrowReleased: 0,
      totalPlatformFees: 0,
      totalMeters: 0,
      totalCarbonCredits: 0,
      totalInvestments: 0,
      totalBulkBuys: 0,
      pendingKYC: 0,
      approvedKYC: 0,
      rejectedKYC: 0,
      todayRegistrations: 0,
      todayRequests: 0,
      todayPayments: 0,
      todayRevenue: 0,
    };

    try {
      const [
        usersRes,
        techsRes,
        householdsRes,
        requestsRes,
        quotationsRes,
        escrowRes,
        metersRes,
        carbonRes,
        investmentsRes,
        bulkBuysRes,
      ] = await Promise.allSettled([
        supabase.from('users').select('id', { count: 'exact', head: true }),
        supabase.from('technicians').select('*'),
        supabase.from('household_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('service_requests_v2').select('*'),
        supabase.from('quotations').select('id', { count: 'exact', head: true }),
        supabase.from('escrow_transactions').select('*'),
        supabase.from('meters').select('id', { count: 'exact', head: true }),
        supabase.from('carbon_credits').select('id', { count: 'exact', head: true }),
        supabase.from('investments').select('id', { count: 'exact', head: true }),
        supabase.from('bulk_buys').select('id', { count: 'exact', head: true }),
      ]);

      if (usersRes.status === 'fulfilled' && usersRes.value.count != null) {
        defaults.totalUsers = usersRes.value.count;
      }

      if (techsRes.status === 'fulfilled' && techsRes.value.data) {
        const techs = techsRes.value.data as any[];
        defaults.totalTechnicians = techs.length;
        defaults.activeTechnicians = techs.filter((t) => t.status === 'approved').length;
      }

      if (householdsRes.status === 'fulfilled' && householdsRes.value.count != null) {
        defaults.totalHouseholds = householdsRes.value.count;
      }

      if (requestsRes.status === 'fulfilled' && requestsRes.value.data) {
        const reqs = requestsRes.value.data as any[];
        defaults.totalServiceRequests = reqs.length;
        defaults.openServiceRequests = reqs.filter((r) => r.status === 'open').length;
        defaults.inProgressServiceRequests = reqs.filter(
          (r) => r.status === 'in_progress' || r.status === 'accepted'
        ).length;
        defaults.completedServiceRequests = reqs.filter((r) => r.status === 'approved').length;
        defaults.totalRevenue = reqs
          .filter((r) => r.status === 'approved')
          .reduce((s: number, r: any) => s + (r.final_amount || 0), 0);

        const today = new Date().toISOString().split('T')[0];
        defaults.todayRequests = reqs.filter((r: any) => r.created_at?.startsWith(today)).length;
      }

      if (quotationsRes.status === 'fulfilled' && quotationsRes.value.count != null) {
        defaults.totalQuotations = quotationsRes.value.count;
      }

      if (escrowRes.status === 'fulfilled' && escrowRes.value.data) {
        const escrows = escrowRes.value.data as any[];
        defaults.totalEscrowHeld = escrows
          .filter((e) => e.status === 'held' || e.status === 'funded')
          .reduce((s: number, e: any) => s + (e.amount || 0), 0);
        defaults.totalEscrowReleased = escrows
          .filter((e) => e.status === 'released')
          .reduce((s: number, e: any) => s + (e.net_amount || 0), 0);
        defaults.totalPlatformFees = escrows
          .filter((e) => e.status === 'released')
          .reduce((s: number, e: any) => s + (e.platform_fee || 0), 0);
      }

      if (metersRes.status === 'fulfilled' && metersRes.value.count != null) {
        defaults.totalMeters = metersRes.value.count;
      }

      if (carbonRes.status === 'fulfilled' && carbonRes.value.count != null) {
        defaults.totalCarbonCredits = carbonRes.value.count;
      }

      if (investmentsRes.status === 'fulfilled' && investmentsRes.value.count != null) {
        defaults.totalInvestments = investmentsRes.value.count;
      }

      if (bulkBuysRes.status === 'fulfilled' && bulkBuysRes.value.count != null) {
        defaults.totalBulkBuys = bulkBuysRes.value.count;
      }
    } catch {
      // Return defaults on any error
    }

    return defaults;
  },

  async getDashboardData(): Promise<{
    stats: AdminStats;
    recentEvents: SystemEvent[];
    recentLogs: ActivityLog[];
    eventTypeBreakdown: Record<EventType, number>;
    severityBreakdown: Record<Severity, number>;
  }> {
    const [stats, recentEvents, recentLogs] = await Promise.all([
      this.getStats(),
      this.getRecentEvents(20),
      this.getActivityLogs({ limit: 20 }),
    ]);

    const eventTypeBreakdown: Record<string, number> = {};
    const severityBreakdown: Record<string, number> = {};

    for (const event of recentEvents) {
      eventTypeBreakdown[event.type] = (eventTypeBreakdown[event.type] || 0) + 1;
      severityBreakdown[event.severity] = (severityBreakdown[event.severity] || 0) + 1;
    }

    return {
      stats,
      recentEvents,
      recentLogs,
      eventTypeBreakdown: eventTypeBreakdown as Record<EventType, number>,
      severityBreakdown: severityBreakdown as Record<Severity, number>,
    };
  },

  async getHourlyActivity(hours: number = 24): Promise<{ hour: string; events: number; severity: Severity }[]> {
    const events = await this.getEvents({ limit: 1000 });
    const now = new Date();
    const buckets: { hour: string; events: number; severity: Severity }[] = [];

    for (let i = 0; i < hours; i++) {
      const hourDate = new Date(now.getTime() - (hours - 1 - i) * 60 * 60 * 1000);
      const hourStr = hourDate.toISOString().slice(0, 13);
      const hourEvents = events.filter((e) => e.created_at.startsWith(hourStr));

      let dominantSeverity: Severity = 'info';
      const severityOrder: Severity[] = ['critical', 'error', 'warning', 'success', 'info'];
      for (const sev of severityOrder) {
        if (hourEvents.some((e) => e.severity === sev)) {
          dominantSeverity = sev;
          break;
        }
      }

      buckets.push({
        hour: hourStr,
        events: hourEvents.length,
        severity: dominantSeverity,
      });
    }

    return buckets;
  },

  async clearOldEvents(daysToKeep: number = 90): Promise<number> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysToKeep);
    const cutoffStr = cutoff.toISOString();

    try {
      const { data, error } = await supabase
        .from('system_events')
        .select('id')
        .lt('created_at', cutoffStr);

      if (error || !data || data.length === 0) return 0;

      const ids = data.map((d: any) => d.id);
      await supabase.from('system_events').delete().in('id', ids);
      return ids.length;
    } catch {
      return 0;
    }
  },

  async deleteEvent(eventId: string): Promise<void> {
    const { error } = await supabase.from('system_events').delete().eq('id', eventId);
    if (error && !isMissingTableError(error)) throw error;
    notify();
  },

  async deleteLog(logId: string): Promise<void> {
    const { error } = await supabase.from('activity_logs').delete().eq('id', logId);
    if (error && !isMissingTableError(error)) throw error;
    notify();
  },
};

export function useAdminMonitor() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalTechnicians: 0,
    activeTechnicians: 0,
    totalHouseholds: 0,
    totalServiceRequests: 0,
    openServiceRequests: 0,
    inProgressServiceRequests: 0,
    completedServiceRequests: 0,
    totalQuotations: 0,
    totalRevenue: 0,
    totalEscrowHeld: 0,
    totalEscrowReleased: 0,
    totalPlatformFees: 0,
    totalMeters: 0,
    totalCarbonCredits: 0,
    totalInvestments: 0,
    totalBulkBuys: 0,
    pendingKYC: 0,
    approvedKYC: 0,
    rejectedKYC: 0,
    todayRegistrations: 0,
    todayRequests: 0,
    todayPayments: 0,
    todayRevenue: 0,
  });
  const [events, setEvents] = useState<SystemEvent[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [s, e, l] = await Promise.all([
        adminMonitorStore.getStats(),
        adminMonitorStore.getRecentEvents(20),
        adminMonitorStore.getActivityLogs({ limit: 20 }),
      ]);
      setStats(s);
      setEvents(e);
      setLogs(l);
      setLoading(false);
    };
    fetchData();

    const unsub = adminMonitorStore.subscribe(() => {
      fetchData();
    });
    return unsub;
  }, []);

  return { stats, events, logs, loading };
}

export function useRealtimeAdminMonitor() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<SystemEvent[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [s, e, l] = await Promise.all([
        adminMonitorStore.getStats(),
        adminMonitorStore.getRecentEvents(20),
        adminMonitorStore.getActivityLogs({ limit: 20 }),
      ]);
      setStats(s);
      setEvents(e);
      setLogs(l);
      setLoading(false);
    };
    fetchData();

    const channel: RealtimeChannel = supabase
      .channel('admin-monitor-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'system_events' },
        async () => { await fetchData(); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'activity_logs' },
        async () => {
          const l = await adminMonitorStore.getActivityLogs({ limit: 20 });
          setLogs(l);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests_v2' },
        async () => {
          const s = await adminMonitorStore.getStats();
          setStats(s);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'escrow_transactions' },
        async () => {
          const s = await adminMonitorStore.getStats();
          setStats(s);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { stats, events, logs, loading };
}

export function useAdminDashboard() {
  const [dashboardData, setDashboardData] = useState<Awaited<
    ReturnType<typeof adminMonitorStore.getDashboardData>
  > | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminMonitorStore.getDashboardData().then(setDashboardData).finally(() => setLoading(false));
    const unsub = adminMonitorStore.subscribe(() => {
      adminMonitorStore.getDashboardData().then(setDashboardData);
    });
    return unsub;
  }, []);

  return { dashboard: dashboardData, loading };
}
