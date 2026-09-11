'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type MeterType = 'smart' | 'manual' | 'estimated';
export type MeterStatus = 'active' | 'inactive' | 'faulty' | 'decommissioned';
export type ReadingSource = 'smart' | 'manual' | 'estimated';

export interface Meter {
  id: string;
  meter_number: string;
  household_id: string;
  household_name: string;
  type: MeterType;
  status: MeterStatus;
  manufacturer: string;
  model: string;
  install_date: string;
  last_reading_date?: string;
  last_reading_kwh?: number;
  total_readings: number;
  average_daily_kwh: number;
  health_score: number;
  location_lat?: number;
  location_lng?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MeterReading {
  id: string;
  meter_id: string;
  reading_kwh: number;
  previous_kwh?: number;
  consumption_kwh?: number;
  source: ReadingSource;
  recorded_at: string;
  recorded_by?: string;
  is_abnormal: boolean;
  abnormal_reason?: string;
  notes?: string;
  created_at: string;
}

export interface ApplianceConsumption {
  id: string;
  meter_id: string;
  household_id: string;
  period_start: string;
  period_end: string;
  appliances: {
    name: string;
    estimated_kwh: number;
    estimated_cost: number;
    percentage: number;
    icon: string;
  }[];
  total_estimated_kwh: number;
  total_estimated_cost: number;
  confidence: number;
  created_at: string;
}

export interface ConsumptionSummary {
  meter_id: string;
  period: string;
  total_kwh: number;
  total_cost: number;
  average_daily: number;
  peak_day: string;
  peak_kwh: number;
  reading_count: number;
  abnormal_count: number;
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
  if (list.length > 1000) list.length = 1000;
  saveLocal(key, list);
}

const METER_KEY = 'kilowattx_meters_local';
const READING_KEY = 'kilowattx_meter_readings_local';
const APPLIANCE_KEY = 'kilowattx_appliance_consumption_local';

const ABNORMAL_THRESHOLDS = {
  dailyConsumptionKwh: { min: 0.5, max: 50 },
  monthOverMonthChangePercent: 100,
  zeroReadingCount: 3,
};

function isReadingAbnormal(
  currentKwh: number,
  previousKwh: number | undefined,
  daysSinceLast: number
): { isAbnormal: boolean; reason?: string } {
  if (currentKwh < 0) return { isAbnormal: true, reason: 'Negative reading detected.' };

  const dailyConsumption = daysSinceLast > 0 ? (currentKwh - (previousKwh || 0)) / daysSinceLast : 0;

  if (dailyConsumption > ABNORMAL_THRESHOLDS.dailyConsumptionKwh.max) {
    return { isAbnormal: true, reason: `Daily consumption (${dailyConsumption.toFixed(1)} kWh) exceeds maximum threshold.` };
  }

  if (previousKwh && previousKwh > 0 && currentKwh > 0) {
    const changePercent = Math.abs(((currentKwh - previousKwh) / previousKwh) * 100);
    if (changePercent > ABNORMAL_THRESHOLDS.monthOverMonthChangePercent) {
      return { isAbnormal: true, reason: `Reading changed by ${changePercent.toFixed(0)}% from previous reading.` };
    }
  }

  if (currentKwh === 0 && previousKwh === 0) {
    return { isAbnormal: true, reason: 'Multiple consecutive zero readings detected.' };
  }

  return { isAbnormal: false };
}

const DEFAULT_APPLIANCES = [
  { name: 'Lighting', icon: '💡', percentage: 12 },
  { name: 'Refrigerator', icon: '🧊', percentage: 18 },
  { name: 'Cooking', icon: '🍳', percentage: 25 },
  { name: 'Water Heating', icon: '🚿', percentage: 15 },
  { name: 'Entertainment', icon: '📺', percentage: 10 },
  { name: 'Washing', icon: '👕', percentage: 8 },
  { name: 'Cooling', icon: '❄️', percentage: 10 },
  { name: 'Other', icon: '🔌', percentage: 2 },
];

export const meterStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async registerMeter(
    meterNumber: string,
    householdId: string,
    householdName: string,
    type: MeterType,
    manufacturer: string,
    model: string,
    locationLat?: number,
    locationLng?: number,
    notes?: string
  ): Promise<Meter> {
    const now = new Date().toISOString();
    const meter: Meter = {
      id: generateId(),
      meter_number: meterNumber,
      household_id: householdId,
      household_name: householdName,
      type,
      status: 'active',
      manufacturer,
      model,
      install_date: now,
      total_readings: 0,
      average_daily_kwh: 0,
      health_score: 100,
      location_lat: locationLat,
      location_lng: locationLng,
      notes,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from('meters').insert(meter as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('meters table missing — using local fallback.');
        upsertLocalItem(METER_KEY, meter);
      } else {
        throw error;
      }
    } else {
      upsertLocalItem(METER_KEY, meter);
    }

    await this.logEvent(
      'meter_registered',
      'success',
      'Meter Registered',
      `Meter ${meterNumber} registered for ${householdName}`,
      'meter',
      meter.id,
      householdId,
      householdName
    );

    notify();
    return meter;
  },

  async linkMeter(meterId: string, householdId: string, householdName: string): Promise<void> {
    const meter = await this.getMeter(meterId);
    if (!meter) throw new Error('Meter not found.');

    const updates = {
      household_id: householdId,
      household_name: householdName,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('meters').update(updates as any).eq('id', meterId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(METER_KEY, { ...meter, ...updates } as { id: string });
    notify();
  },

  async unlinkMeter(meterId: string): Promise<void> {
    const meter = await this.getMeter(meterId);
    if (!meter) throw new Error('Meter not found.');

    const updates = {
      household_id: '',
      household_name: 'Unlinked',
      status: 'inactive' as const,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('meters').update(updates as any).eq('id', meterId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(METER_KEY, { ...meter, ...updates } as { id: string });
    notify();
  },

  async recordReading(
    meterId: string,
    readingKwh: number,
    source: ReadingSource,
    recordedBy?: string,
    notes?: string
  ): Promise<MeterReading> {
    const meter = await this.getMeter(meterId);
    if (!meter) throw new Error('Meter not found.');
    if (meter.status !== 'active') throw new Error('Cannot record reading for inactive meter.');

    const previousReading = meter.last_reading_kwh;
    const consumption = previousReading != null ? Math.max(0, readingKwh - previousReading) : readingKwh;
    const daysSinceLast = meter.last_reading_date
      ? Math.max(1, (Date.now() - new Date(meter.last_reading_date).getTime()) / (1000 * 60 * 60 * 24))
      : 1;

    const abnormalCheck = isReadingAbnormal(readingKwh, previousReading, Math.round(daysSinceLast));

    const now = new Date().toISOString();
    const reading: MeterReading = {
      id: generateId(),
      meter_id: meterId,
      reading_kwh: readingKwh,
      previous_kwh: previousReading,
      consumption_kwh: consumption,
      source,
      recorded_at: now,
      recorded_by: recordedBy,
      is_abnormal: abnormalCheck.isAbnormal,
      abnormal_reason: abnormalCheck.reason,
      notes,
      created_at: now,
    };

    const { error: readingErr } = await supabase.from('meter_readings').insert(reading as any);
    if (readingErr) {
      if (isMissingTableError(readingErr)) {
        upsertLocalItem(READING_KEY, reading);
      } else {
        throw readingErr;
      }
    } else {
      upsertLocalItem(READING_KEY, reading);
    }

    const allReadings = await this.getReadingsForMeter(meterId);
    const totalConsumption = allReadings.reduce((sum, r) => sum + (r.consumption_kwh || 0), 0);
    const totalDays = Math.max(1, allReadings.length);
    const avgDaily = totalConsumption / totalDays;

    const meterUpdates: Partial<Meter> = {
      last_reading_date: now,
      last_reading_kwh: readingKwh,
      total_readings: allReadings.length + 1,
      average_daily_kwh: Math.round(avgDaily * 100) / 100,
      updated_at: now,
    };

    if (abnormalCheck.isAbnormal) {
      const currentHealth = meter.health_score;
      meterUpdates.health_score = Math.max(0, currentHealth - 10);
      if (meterUpdates.health_score <= 20) {
        meterUpdates.status = 'faulty';
      }
    } else {
      const currentHealth = meter.health_score;
      meterUpdates.health_score = Math.min(100, currentHealth + 2);
    }

    const { error: meterErr } = await supabase.from('meters').update(meterUpdates as any).eq('id', meterId);
    if (meterErr && !isMissingTableError(meterErr)) {
      console.warn('Failed to update meter after reading:', meterErr.message);
    }
    upsertLocalItem(METER_KEY, { ...meter, ...meterUpdates } as { id: string });

    if (abnormalCheck.isAbnormal) {
      await this.logEvent(
        'meter_reading',
        'warning',
        'Abnormal Meter Reading',
        `Abnormal reading detected for meter ${meter.meter_number}: ${abnormalCheck.reason}`,
        'meter',
        meterId,
        meter.household_id,
        meter.household_name
      );
    }

    notify();
    return reading;
  },

  async getMeter(meterId: string): Promise<Meter | null> {
    try {
      const { data, error } = await supabase.from('meters').select('*').eq('id', meterId).single();
      if (!error && data) return data as Meter;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocal(METER_KEY).find((m: any) => m.id === meterId) || null;
  },

  async getMeterByNumber(meterNumber: string): Promise<Meter | null> {
    try {
      const { data, error } = await supabase.from('meters').select('*').eq('meter_number', meterNumber).single();
      if (!error && data) return data as Meter;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocal(METER_KEY).find((m: any) => m.meter_number === meterNumber) || null;
  },

  async getHouseholdMeters(householdId: string): Promise<Meter[]> {
    try {
      const { data, error } = await supabase
        .from('meters')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Meter[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(METER_KEY).filter((m: any) => m.household_id === householdId);
  },

  async getAllMeters(): Promise<Meter[]> {
    try {
      const { data, error } = await supabase
        .from('meters')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) return data as Meter[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(METER_KEY);
  },

  async getActiveMeters(): Promise<Meter[]> {
    try {
      const { data, error } = await supabase
        .from('meters')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (!error && data) return data as Meter[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(METER_KEY).filter((m: any) => m.status === 'active');
  },

  async getFaultyMeters(): Promise<Meter[]> {
    try {
      const { data, error } = await supabase
        .from('meters')
        .select('*')
        .eq('status', 'faulty')
        .order('health_score', { ascending: true });
      if (!error && data) return data as Meter[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(METER_KEY).filter((m: any) => m.status === 'faulty');
  },

  async updateMeterHealth(meterId: string, healthScore: number, status?: MeterStatus): Promise<void> {
    const meter = await this.getMeter(meterId);
    if (!meter) throw new Error('Meter not found.');

    const updates: Partial<Meter> = {
      health_score: clamp(healthScore, 0, 100),
      updated_at: new Date().toISOString(),
    };
    if (status) updates.status = status;

    const { error } = await supabase.from('meters').update(updates as any).eq('id', meterId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(METER_KEY, { ...meter, ...updates } as { id: string });
    notify();
  },

  async updateMeterStatus(meterId: string, status: MeterStatus): Promise<void> {
    const meter = await this.getMeter(meterId);
    if (!meter) throw new Error('Meter not found.');

    const updates = { status, updated_at: new Date().toISOString() };
    const { error } = await supabase.from('meters').update(updates as any).eq('id', meterId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(METER_KEY, { ...meter, ...updates } as { id: string });
    notify();
  },

  async getReadingsForMeter(meterId: string, limit: number = 100): Promise<MeterReading[]> {
    try {
      const { data, error } = await supabase
        .from('meter_readings')
        .select('*')
        .eq('meter_id', meterId)
        .order('recorded_at', { ascending: false })
        .limit(limit);
      if (!error && data) return data as MeterReading[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(READING_KEY).filter((r: any) => r.meter_id === meterId).slice(0, limit);
  },

  async getAbnormalReadings(meterId?: string): Promise<MeterReading[]> {
    try {
      let query = supabase
        .from('meter_readings')
        .select('*')
        .eq('is_abnormal', true)
        .order('recorded_at', { ascending: false });
      if (meterId) query = query.eq('meter_id', meterId);
      const { data, error } = await query;
      if (!error && data) return data as MeterReading[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    let readings = loadLocal(READING_KEY).filter((r: any) => r.is_abnormal);
    if (meterId) readings = readings.filter((r: any) => r.meter_id === meterId);
    return readings;
  },

  async getConsumptionSummary(
    meterId: string,
    startDate: string,
    endDate: string
  ): Promise<ConsumptionSummary> {
    const readings = await this.getReadingsForMeter(meterId, 500);
    const filtered = readings.filter(
      (r) => r.recorded_at >= startDate && r.recorded_at <= endDate
    );

    const totalKwh = filtered.reduce((sum, r) => sum + (r.consumption_kwh || 0), 0);
    const days = Math.max(1, Math.round(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)
    ));
    const averageDaily = totalKwh / days;

    const dailyMap = new Map<string, number>();
    for (const r of filtered) {
      const day = r.recorded_at.split('T')[0];
      dailyMap.set(day, (dailyMap.get(day) || 0) + (r.consumption_kwh || 0));
    }

    let peakDay = startDate;
    let peakKwh = 0;
    for (const [day, kwh] of Array.from(dailyMap.entries())) {
      if (kwh > peakKwh) {
        peakKwh = kwh;
        peakDay = day;
      }
    }

    const costPerKwh = 22.5;
    return {
      meter_id: meterId,
      period: `${startDate} to ${endDate}`,
      total_kwh: Math.round(totalKwh * 100) / 100,
      total_cost: Math.round(totalKwh * costPerKwh * 100) / 100,
      average_daily: Math.round(averageDaily * 100) / 100,
      peak_day: peakDay,
      peak_kwh: Math.round(peakKwh * 100) / 100,
      reading_count: filtered.length,
      abnormal_count: filtered.filter((r) => r.is_abnormal).length,
    };
  },

  async getMonthlyConsumption(meterId: string, months: number = 12): Promise<ConsumptionSummary[]> {
    const summaries: ConsumptionSummary[] = [];
    const now = new Date();

    for (let i = 0; i < months; i++) {
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);

      summaries.push(
        await this.getConsumptionSummary(
          meterId,
          monthStart.toISOString().split('T')[0],
          monthEnd.toISOString().split('T')[0]
        )
      );
    }

    return summaries;
  },

  async estimateApplianceConsumption(
    meterId: string,
    householdId: string,
    periodStart: string,
    periodEnd: string,
    appliances?: { name: string; percentage: number; icon: string }[]
  ): Promise<ApplianceConsumption> {
    const summary = await this.getConsumptionSummary(meterId, periodStart, periodEnd);
    const applianceList = appliances || DEFAULT_APPLIANCES;

    const totalKwh = summary.total_kwh;
    const costPerKwh = 22.5;

    const estimatedAppliances = applianceList.map((app) => {
      const estimatedKwh = Math.round((totalKwh * app.percentage / 100) * 100) / 100;
      const estimatedCost = Math.round(estimatedKwh * costPerKwh * 100) / 100;
      return {
        name: app.name,
        estimated_kwh: estimatedKwh,
        estimated_cost: estimatedCost,
        percentage: app.percentage,
        icon: app.icon,
      };
    });

    const confidence = summary.reading_count >= 30 ? 0.85 :
      summary.reading_count >= 15 ? 0.70 :
      summary.reading_count >= 5 ? 0.50 : 0.30;

    const breakdown: ApplianceConsumption = {
      id: generateId(),
      meter_id: meterId,
      household_id: householdId,
      period_start: periodStart,
      period_end: periodEnd,
      appliances: estimatedAppliances,
      total_estimated_kwh: totalKwh,
      total_estimated_cost: Math.round(totalKwh * costPerKwh * 100) / 100,
      confidence,
      created_at: new Date().toISOString(),
    };

    upsertLocalItem(APPLIANCE_KEY, breakdown);
    return breakdown;
  },

  async getApplianceBreakdown(householdId: string): Promise<ApplianceConsumption[]> {
    try {
      const { data, error } = await supabase
        .from('appliance_consumption')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as ApplianceConsumption[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(APPLIANCE_KEY).filter((a: any) => a.household_id === householdId);
  },

  async detectHealthIssues(): Promise<{
    faultyMeters: Meter[];
    lowHealthMeters: Meter[];
    noRecentReading: Meter[];
    abnormalReadingMeters: Meter[];
  }> {
    const allMeters = await this.getActiveMeters();
    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

    const faultyMeters = allMeters.filter((m) => m.status === 'faulty');
    const lowHealthMeters = allMeters.filter((m) => m.health_score <= 50 && m.status !== 'faulty');

    const noRecentReading: Meter[] = [];
    for (const meter of allMeters) {
      if (!meter.last_reading_date || meter.last_reading_date < thirtyDaysAgo) {
        noRecentReading.push(meter);
      }
    }

    const abnormalReadings = await this.getAbnormalReadings();
    const abnormalMeterIds = new Set(abnormalReadings.filter((r) => r.recorded_at >= sevenDaysAgo).map((r) => r.meter_id));
    const abnormalReadingMeters = allMeters.filter((m) => abnormalMeterIds.has(m.id));

    return { faultyMeters, lowHealthMeters, noRecentReading, abnormalReadingMeters };
  },

  async getMeterStats(): Promise<{
    totalMeters: number;
    activeMeters: number;
    faultyMeters: number;
    totalReadings: number;
    abnormalReadings: number;
    avgHealthScore: number;
    totalConsumptionKwh: number;
  }> {
    const allMeters = await this.getAllMeters();
    const activeMeters = allMeters.filter((m) => m.status === 'active');
    const faultyMeters = allMeters.filter((m) => m.status === 'faulty');

    let totalReadings = 0;
    let abnormalReadings = 0;
    let totalConsumption = 0;

    for (const meter of allMeters) {
      totalReadings += meter.total_readings;
    }

    const abnormal = await this.getAbnormalReadings();
    abnormalReadings = abnormal.length;

    const healthScores = allMeters.map((m) => m.health_score);
    const avgHealth = healthScores.length > 0
      ? healthScores.reduce((a, b) => a + b, 0) / healthScores.length
      : 100;

    return {
      totalMeters: allMeters.length,
      activeMeters: activeMeters.length,
      faultyMeters: faultyMeters.length,
      totalReadings,
      abnormalReadings,
      avgHealthScore: Math.round(avgHealth * 10) / 10,
      totalConsumptionKwh: Math.round(totalConsumption * 100) / 100,
    };
  },

  async deleteMeter(meterId: string): Promise<void> {
    const { error } = await supabase.from('meters').delete().eq('id', meterId);
    if (error && !isMissingTableError(error)) throw error;
    notify();
  },

  async deleteReading(readingId: string): Promise<void> {
    const { error } = await supabase.from('meter_readings').delete().eq('id', readingId);
    if (error && !isMissingTableError(error)) throw error;
    notify();
  },

  async logEvent(
    type: string,
    severity: string,
    title: string,
    message: string,
    entityType?: string,
    entityId?: string,
    userId?: string,
    userName?: string
  ): Promise<void> {
    const now = new Date().toISOString();
    const event = {
      id: generateId(),
      type,
      severity,
      title,
      message,
      entity_type: entityType,
      entity_id: entityId,
      user_id: userId,
      user_name: userName,
      created_at: now,
    };

    void Promise.resolve(
      supabase.from('system_events').insert(event as any).select() as unknown as Promise<any>
    ).catch(() => {});
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function useMeters(householdId?: string) {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = householdId
        ? await meterStore.getHouseholdMeters(householdId)
        : await meterStore.getAllMeters();
      setMeters(data);
      setLoading(false);
    };
    fetchData();
    const unsub = meterStore.subscribe(() => {
      fetchData();
    });
    return unsub;
  }, [householdId]);

  return { meters, loading };
}

export function useRealtimeMeters(householdId?: string) {
  const [meters, setMeters] = useState<Meter[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = householdId
        ? await meterStore.getHouseholdMeters(householdId)
        : await meterStore.getAllMeters();
      setMeters(data);
      setLoading(false);
    };
    fetchData();

    const channel: RealtimeChannel = supabase
      .channel('meters-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meters' },
        async () => { await fetchData(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [householdId]);

  return { meters, loading };
}

export function useMeterReadings(meterId: string | null, limit: number = 50) {
  const [readings, setReadings] = useState<MeterReading[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!meterId) {
      setReadings([]);
      setLoading(false);
      return;
    }

    meterStore.getReadingsForMeter(meterId, limit).then(setReadings).finally(() => setLoading(false));

    const channel: RealtimeChannel = supabase
      .channel(`meter-readings-${meterId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'meter_readings', filter: `meter_id=eq.${meterId}` },
        async () => {
          const data = await meterStore.getReadingsForMeter(meterId, limit);
          setReadings(data);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [meterId, limit]);

  return { readings, loading };
}

export function useMeterHealth() {
  const [healthIssues, setHealthIssues] = useState<{
    faultyMeters: Meter[];
    lowHealthMeters: Meter[];
    noRecentReading: Meter[];
    abnormalReadingMeters: Meter[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    meterStore.detectHealthIssues().then(setHealthIssues).finally(() => setLoading(false));
    const unsub = meterStore.subscribe(() => {
      meterStore.detectHealthIssues().then(setHealthIssues);
    });
    return unsub;
  }, []);

  return { healthIssues, loading };
}
