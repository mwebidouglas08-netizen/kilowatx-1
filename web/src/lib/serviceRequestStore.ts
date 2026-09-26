'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { adminMonitorStore } from './adminMonitorStore';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type ServiceRequestStatus =
  | 'open'
  | 'quoted'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'approved'
  | 'cancelled'
  | 'disputed';

export type Priority = 'low' | 'medium' | 'high' | 'emergency';

export type QuotationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface ServiceRequestV2 {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  location_lat: number;
  location_lng: number;
  location_address: string;
  issue_type: string;
  issue_description: string;
  priority: Priority;
  status: ServiceRequestStatus;
  assigned_technician_id?: string;
  assigned_technician_name?: string;
  accepted_quotation_id?: string;
  final_amount?: number;
  before_photo?: string;
  after_photo?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  quoted_at?: string;
  accepted_at?: string;
  started_at?: string;
  completed_at?: string;
  approved_at?: string;
}

export interface Quotation {
  id: string;
  service_request_id: string;
  technician_id: string;
  technician_name: string;
  amount: number;
  breakdown: { label: string; cost: number }[];
  estimated_duration: string;
  notes: string;
  skills_used: string[];
  status: QuotationStatus;
  rating?: number;
  completion_rate?: number;
  distance_km?: number;
  created_at: string;
  updated_at: string;
  responded_at?: string;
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

function upsertLocalItem(key: string, item: any) {
  const list = loadLocal(key);
  const idx = list.findIndex((i: any) => i.id === item.id);
  if (idx >= 0) list[idx] = item;
  else list.unshift(item);
  saveLocal(key, list);
}

function removeLocalItem(key: string, id: string) {
  saveLocal(key, loadLocal(key).filter((i: any) => i.id !== id));
}

const REQ_KEY = 'kilowattx_service_requests_v2_local';
const QUOT_KEY = 'kilowattx_quotations_v2_local';

const VALID_TRANSITIONS: Record<ServiceRequestStatus, ServiceRequestStatus[]> = {
  open: ['quoted', 'cancelled'],
  quoted: ['accepted', 'cancelled'],
  accepted: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'disputed'],
  completed: ['approved', 'disputed'],
  approved: [],
  cancelled: [],
  disputed: ['in_progress', 'completed', 'cancelled'],
};

export const serviceRequestStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  canTransition(current: ServiceRequestStatus, next: ServiceRequestStatus): boolean {
    return VALID_TRANSITIONS[current]?.includes(next) ?? false;
  },

  getValidTransitions(current: ServiceRequestStatus): ServiceRequestStatus[] {
    return VALID_TRANSITIONS[current] || [];
  },

  async createRequest(
    customerId: string,
    customerName: string,
    customerPhone: string,
    locationLat: number,
    locationLng: number,
    locationAddress: string,
    issueType: string,
    issueDescription: string,
    priority: Priority,
    notes?: string
  ): Promise<ServiceRequestV2> {
    const now = new Date().toISOString();
    const req: ServiceRequestV2 = {
      id: generateId(),
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customerPhone,
      location_lat: locationLat,
      location_lng: locationLng,
      location_address: locationAddress,
      issue_type: issueType,
      issue_description: issueDescription,
      priority,
      status: 'open',
      notes,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from('service_requests_v2').insert(req as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('service_requests_v2 table missing — using local fallback.');
        upsertLocalItem(REQ_KEY, req);
      } else {
        throw error;
      }
    } else {
      upsertLocalItem(REQ_KEY, req);
    }

    const notifPayloads = [
      {
        id: generateId(),
        user_id: customerId,
        title: 'Service Request Created',
        message: `Your ${issueType} request has been created. Priority: ${priority}. Technicians will submit quotations shortly.`,
        type: 'info',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: 'admin',
        title: 'New Service Request',
        message: `New ${priority} priority request: ${issueType} from ${customerName}.`,
        type: 'info',
        read: false,
        created_at: now,
      },
    ];

    for (const notif of notifPayloads) {
      void Promise.resolve(
        supabase.from('notifications').insert(notif as any).select() as unknown as Promise<any>
      ).catch(() => {});
    }

    // Trigger local push for approved technicians (via broadcast channel / SW message if app open)
    try {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator && Notification.permission === 'granted') {
        const reg = await navigator.serviceWorker.ready;
        reg.active?.postMessage({ type: 'KWX_NOTIFY', title: 'New service request nearby', body: `${issueType} — ${locationAddress.slice(0,60)}` });
      }
    } catch {}

    adminMonitorStore.logEvent('service_request_created', 'info', 'Service Request Created', `New ${priority} priority ${issueType} request from ${customerName}.`, 'service_request', req.id, customerId, customerName).catch(() => {});

    notify();
    return req;
  },

  async submitQuotation(
    serviceRequestId: string,
    technicianId: string,
    technicianName: string,
    amount: number,
    breakdown: { label: string; cost: number }[],
    estimatedDuration: string,
    notes: string,
    skillsUsed: string[],
    distanceKm?: number
  ): Promise<Quotation> {
    const now = new Date().toISOString();
    const quotation: Quotation = {
      id: generateId(),
      service_request_id: serviceRequestId,
      technician_id: technicianId,
      technician_name: technicianName,
      amount,
      breakdown,
      estimated_duration: estimatedDuration,
      notes,
      skills_used: skillsUsed,
      status: 'pending',
      distance_km: distanceKm,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from('quotations').insert(quotation as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('quotations table missing — using local fallback.');
        upsertLocalItem(QUOT_KEY, quotation);
      } else {
        throw error;
      }
    } else {
      upsertLocalItem(QUOT_KEY, quotation);
    }

    const req = await this.getRequest(serviceRequestId);
    const notifPayloads = [
      {
        id: generateId(),
        user_id: req?.customer_id || '',
        title: 'Quotation Received',
        message: `${technicianName} submitted a quotation of KES ${amount.toFixed(2)} for your ${req?.issue_type || 'service'} request.`,
        type: 'info',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: technicianId,
        title: 'Quotation Submitted',
        message: `Your quotation of KES ${amount.toFixed(2)} for ${req?.issue_type || 'service'} has been submitted.`,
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

    adminMonitorStore.logEvent('quotation_submitted', 'info', 'Quotation Submitted', `${technicianName} submitted a quotation of KES ${amount.toFixed(2)} for service request ${serviceRequestId}.`, 'quotation', quotation.id, technicianId, technicianName).catch(() => {});

    notify();
    return quotation;
  },

  async acceptQuotation(quotationId: string, customerId: string): Promise<Quotation> {
    const quot = await this.getQuotation(quotationId);
    if (!quot) throw new Error('Quotation not found.');
    if (quot.status !== 'pending') throw new Error(`Cannot accept quotation in '${quot.status}' status.`);

    const now = new Date().toISOString();

    const { error: quotErr } = await supabase
      .from('quotations')
      .update({ status: 'accepted', responded_at: now, updated_at: now } as any)
      .eq('id', quotationId);
    if (quotErr && !isMissingTableError(quotErr)) throw quotErr;

    const allQuots = await this.getQuotationsForRequest(quot.service_request_id);
    for (const q of allQuots) {
      if (q.id !== quotationId && q.status === 'pending') {
        void Promise.resolve(
          supabase
            .from('quotations')
            .update({ status: 'rejected', responded_at: now, updated_at: now } as any)
            .eq('id', q.id).select() as unknown as Promise<any>
        ).catch(() => {});
      }
    }

    const req = await this.getRequest(quot.service_request_id);
    const reqUpdate: Partial<ServiceRequestV2> = {
      status: 'accepted',
      assigned_technician_id: quot.technician_id,
      assigned_technician_name: quot.technician_name,
      accepted_quotation_id: quotationId,
      final_amount: quot.amount,
      accepted_at: now,
      updated_at: now,
    };

    const { error: reqErr } = await supabase
      .from('service_requests_v2')
      .update(reqUpdate as any)
      .eq('id', quot.service_request_id);
    if (reqErr && !isMissingTableError(reqErr)) throw reqErr;

    upsertLocalItem(REQ_KEY, { ...req, ...reqUpdate });
    upsertLocalItem(QUOT_KEY, { ...quot, status: 'accepted', responded_at: now, updated_at: now });

    const notifPayloads = [
      {
        id: generateId(),
        user_id: quot.technician_id,
        title: 'Quotation Accepted!',
        message: `Your quotation of KES ${quot.amount.toFixed(2)} has been accepted. You can now start the job.`,
        type: 'success',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: customerId,
        title: 'Quotation Accepted',
        message: `You accepted ${quot.technician_name}'s quotation of KES ${quot.amount.toFixed(2)}.`,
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

    adminMonitorStore.logEvent('quotation_accepted', 'success', 'Quotation Accepted', `Quotation from ${quot.technician_name} (KES ${quot.amount.toFixed(2)}) accepted for service request ${quot.service_request_id}.`, 'quotation', quotationId, customerId).catch(() => {});

    notify();
    return { ...quot, status: 'accepted', responded_at: now, updated_at: now };
  },

  async rejectQuotation(quotationId: string): Promise<Quotation> {
    const quot = await this.getQuotation(quotationId);
    if (!quot) throw new Error('Quotation not found.');
    if (quot.status !== 'pending') throw new Error(`Cannot reject quotation in '${quot.status}' status.`);

    const now = new Date().toISOString();
    const updates = { status: 'rejected' as const, responded_at: now, updated_at: now };

    const { error } = await supabase
      .from('quotations')
      .update(updates as any)
      .eq('id', quotationId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(QUOT_KEY, { ...quot, ...updates });

    const notifId = generateId();
    void Promise.resolve(
      supabase.from('notifications').insert({
        id: notifId,
        user_id: quot.technician_id,
        title: 'Quotation Declined',
        message: `Your quotation of KES ${quot.amount.toFixed(2)} for ${quot.service_request_id} has been declined.`,
        type: 'warning',
        read: false,
        created_at: now,
      } as any).select() as unknown as Promise<any>
    ).catch(() => {});

    notify();
    return { ...quot, ...updates };
  },

  async startJob(serviceRequestId: string, technicianId: string, beforePhoto?: string): Promise<void> {
    const req = await this.getRequest(serviceRequestId);
    if (!req) throw new Error('Service request not found.');
    if (req.status !== 'accepted') throw new Error(`Cannot start job in '${req.status}' status.`);
    if (req.assigned_technician_id !== technicianId) throw new Error('Only the assigned technician can start this job.');

    const now = new Date().toISOString();
    const updates: Partial<ServiceRequestV2> = {
      status: 'in_progress',
      started_at: now,
      updated_at: now,
    };
    if (beforePhoto) updates.before_photo = beforePhoto;

    const { error } = await supabase
      .from('service_requests_v2')
      .update(updates as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(REQ_KEY, { ...req, ...updates });

    void Promise.resolve(
      supabase.from('notifications').insert({
        id: generateId(),
        user_id: req.customer_id,
        title: 'Job Started',
        message: `${req.assigned_technician_name || 'Technician'} has started working on your ${req.issue_type} request.`,
        type: 'info',
        read: false,
        created_at: now,
      } as any).select() as unknown as Promise<any>
    ).catch(() => {});

    notify();
  },

  async completeJob(serviceRequestId: string, technicianId: string, afterPhoto?: string): Promise<void> {
    const req = await this.getRequest(serviceRequestId);
    if (!req) throw new Error('Service request not found.');
    if (req.status !== 'in_progress') throw new Error(`Cannot complete job in '${req.status}' status.`);
    if (req.assigned_technician_id !== technicianId) throw new Error('Only the assigned technician can complete this job.');

    const now = new Date().toISOString();
    const updates: Partial<ServiceRequestV2> = {
      status: 'completed',
      completed_at: now,
      updated_at: now,
    };
    if (afterPhoto) updates.after_photo = afterPhoto;

    const { error } = await supabase
      .from('service_requests_v2')
      .update(updates as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(REQ_KEY, { ...req, ...updates });

    const notifPayloads = [
      {
        id: generateId(),
        user_id: req.customer_id,
        title: 'Job Completed',
        message: `Your ${req.issue_type} job has been completed. Please review and approve.`,
        type: 'success',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: 'admin',
        title: 'Job Completed',
        message: `Job ${serviceRequestId} completed by ${req.assigned_technician_name || 'Technician'}. Awaiting customer approval.`,
        type: 'info',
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
  },

  async approveJob(serviceRequestId: string, customerId: string): Promise<void> {
    const req = await this.getRequest(serviceRequestId);
    if (!req) throw new Error('Service request not found.');
    if (req.status !== 'completed') throw new Error(`Cannot approve job in '${req.status}' status.`);
    if (req.customer_id !== customerId) throw new Error('Only the customer can approve this job.');

    const now = new Date().toISOString();
    const updates: Partial<ServiceRequestV2> = {
      status: 'approved',
      approved_at: now,
      updated_at: now,
    };

    const { error } = await supabase
      .from('service_requests_v2')
      .update(updates as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(REQ_KEY, { ...req, ...updates });

    const notifPayloads = [
      {
        id: generateId(),
        user_id: req.assigned_technician_id || '',
        title: 'Job Approved',
        message: `Your ${req.issue_type} job has been approved by ${req.customer_name}. Payment will be released.`,
        type: 'success',
        read: false,
        created_at: now,
      },
      {
        id: generateId(),
        user_id: 'admin',
        title: 'Job Approved',
        message: `Job ${serviceRequestId} approved. Payment of KES ${(req.final_amount || 0).toFixed(2)} ready for release.`,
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

    notify();
  },

  async cancelRequest(serviceRequestId: string, userId: string, reason?: string): Promise<void> {
    const req = await this.getRequest(serviceRequestId);
    if (!req) throw new Error('Service request not found.');
    if (req.customer_id !== userId) throw new Error('Only the customer can cancel a request.');
    if (!this.canTransition(req.status, 'cancelled')) throw new Error(`Cannot cancel request in '${req.status}' status.`);

    const now = new Date().toISOString();
    const notes = reason ? `${req.notes ? req.notes + ' | ' : ''}Cancelled: ${reason}` : req.notes;

    const { error } = await supabase
      .from('service_requests_v2')
      .update({ status: 'cancelled', notes, updated_at: now } as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(REQ_KEY, { ...req, status: 'cancelled', notes, updated_at: now });

    if (req.assigned_technician_id) {
      void Promise.resolve(
        supabase.from('notifications').insert({
          id: generateId(),
          user_id: req.assigned_technician_id,
          title: 'Request Cancelled',
          message: `Service request for ${req.issue_type} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`,
          type: 'warning',
          read: false,
          created_at: now,
        } as any).select() as unknown as Promise<any>
      ).catch(() => {});
    }

    notify();
  },

  async updateRequest(serviceRequestId: string, updates: Partial<ServiceRequestV2>): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('service_requests_v2')
      .update({ ...updates, updated_at: now } as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;
    const existing = await this.getRequest(serviceRequestId);
    if (existing) upsertLocalItem(REQ_KEY, { ...existing, ...updates, updated_at: now } as any);
  },

  async updateStatus(
    serviceRequestId: string,
    newStatus: ServiceRequestStatus,
    userId: string,
    updates: Partial<ServiceRequestV2> = {}
  ): Promise<void> {
    const req = await this.getRequest(serviceRequestId);
    if (!req) throw new Error('Service request not found.');
    if (!this.canTransition(req.status, newStatus)) {
      throw new Error(`Cannot transition from '${req.status}' to '${newStatus}'.`);
    }

    const now = new Date().toISOString();
    const updateData: Partial<ServiceRequestV2> = {
      status: newStatus,
      updated_at: now,
      ...updates,
    };

    const { error } = await supabase
      .from('service_requests_v2')
      .update(updateData as any)
      .eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;

    upsertLocalItem(REQ_KEY, { ...req, ...updateData });
    notify();
  },

  async getRequest(serviceRequestId: string): Promise<ServiceRequestV2 | null> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .eq('id', serviceRequestId)
        .single();
      if (!error && data) return data as ServiceRequestV2;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocal(REQ_KEY).find((r: any) => r.id === serviceRequestId) || null;
  },

  async getOpenRequests(): Promise<ServiceRequestV2[]> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (!error && data) return data as ServiceRequestV2[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(REQ_KEY).filter((r: any) => r.status === 'open');
  },

  async getQuotedRequests(): Promise<ServiceRequestV2[]> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .eq('status', 'quoted')
        .order('created_at', { ascending: false });
      if (!error && data) return data as ServiceRequestV2[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(REQ_KEY).filter((r: any) => r.status === 'quoted');
  },

  async getAllRequests(): Promise<ServiceRequestV2[]> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) return data as ServiceRequestV2[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(REQ_KEY);
  },

  async getCustomerRequests(customerId: string): Promise<ServiceRequestV2[]> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as ServiceRequestV2[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(REQ_KEY).filter((r: any) => r.customer_id === customerId);
  },

  async getTechnicianRequests(technicianId: string): Promise<ServiceRequestV2[]> {
    try {
      const { data, error } = await supabase
        .from('service_requests_v2')
        .select('*')
        .eq('assigned_technician_id', technicianId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as ServiceRequestV2[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(REQ_KEY).filter((r: any) => r.assigned_technician_id === technicianId);
  },

  async getQuotation(quotationId: string): Promise<Quotation | null> {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .eq('id', quotationId)
        .single();
      if (!error && data) return data as Quotation;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocal(QUOT_KEY).find((q: any) => q.id === quotationId) || null;
  },

  async getQuotationsForRequest(serviceRequestId: string): Promise<Quotation[]> {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .eq('service_request_id', serviceRequestId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Quotation[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(QUOT_KEY).filter((q: any) => q.service_request_id === serviceRequestId);
  },

  async getPendingQuotations(serviceRequestId: string): Promise<Quotation[]> {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .eq('service_request_id', serviceRequestId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (!error && data) return data as Quotation[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(QUOT_KEY).filter(
      (q: any) => q.service_request_id === serviceRequestId && q.status === 'pending'
    );
  },

  async getTechnicianQuotations(technicianId: string): Promise<Quotation[]> {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .eq('technician_id', technicianId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Quotation[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return loadLocal(QUOT_KEY).filter((q: any) => q.technician_id === technicianId);
  },

  async getCustomerHistory(customerId: string): Promise<{
    requests: ServiceRequestV2[];
    quotations: Quotation[];
    completedCount: number;
    totalSpent: number;
  }> {
    const requests = await this.getCustomerRequests(customerId);
    const allQuotations: Quotation[] = [];
    for (const req of requests) {
      const quots = await this.getQuotationsForRequest(req.id);
      allQuotations.push(...quots);
    }
    const completedCount = requests.filter((r) => r.status === 'approved').length;
    const totalSpent = requests
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + (r.final_amount || 0), 0);

    return { requests, quotations: allQuotations, completedCount, totalSpent };
  },

  async getTechnicianPerformance(technicianId: string): Promise<{
    totalQuotations: number;
    acceptedQuotations: number;
    completedJobs: number;
    totalEarnings: number;
    avgRating: number;
    acceptanceRate: number;
  }> {
    const quotations = await this.getTechnicianQuotations(technicianId);
    const requests = await this.getTechnicianRequests(technicianId);

    const acceptedQuotations = quotations.filter((q) => q.status === 'accepted').length;
    const completedJobs = requests.filter((r) => r.status === 'approved').length;
    const totalEarnings = requests
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + (r.final_amount || 0), 0);
    const ratings = quotations.filter((q) => q.rating != null).map((q) => q.rating!);
    const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
    const acceptanceRate = quotations.length > 0 ? (acceptedQuotations / quotations.length) * 100 : 0;

    return {
      totalQuotations: quotations.length,
      acceptedQuotations,
      completedJobs,
      totalEarnings,
      avgRating: Math.round(avgRating * 10) / 10,
      acceptanceRate: Math.round(acceptanceRate * 10) / 10,
    };
  },

  async deleteRequest(serviceRequestId: string): Promise<void> {
    const { error } = await supabase.from('service_requests_v2').delete().eq('id', serviceRequestId);
    if (error && !isMissingTableError(error)) throw error;
    removeLocalItem(REQ_KEY, serviceRequestId);
    notify();
  },

  async deleteQuotation(quotationId: string): Promise<void> {
    const { error } = await supabase.from('quotations').delete().eq('id', quotationId);
    if (error && !isMissingTableError(error)) throw error;
    removeLocalItem(QUOT_KEY, quotationId);
    notify();
  },

  async getRequestStats(): Promise<{
    total: number;
    open: number;
    inProgress: number;
    completed: number;
    totalRevenue: number;
  }> {
    const all = await this.getAllRequests();
    return {
      total: all.length,
      open: all.filter((r) => r.status === 'open').length,
      inProgress: all.filter((r) => r.status === 'in_progress' || r.status === 'accepted').length,
      completed: all.filter((r) => r.status === 'approved').length,
      totalRevenue: all
        .filter((r) => r.status === 'approved')
        .reduce((sum, r) => sum + (r.final_amount || 0), 0),
    };
  },
};

export function useServiceRequests(customerId?: string) {
  const [requests, setRequests] = useState<ServiceRequestV2[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = customerId
        ? await serviceRequestStore.getCustomerRequests(customerId)
        : await serviceRequestStore.getAllRequests();
      setRequests(data);
      setLoading(false);
    };
    fetchData();
    const unsub = serviceRequestStore.subscribe(() => {
      fetchData();
    });
    return unsub;
  }, [customerId]);

  return { requests, loading };
}

export function useOpenServiceRequests() {
  const [requests, setRequests] = useState<ServiceRequestV2[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    serviceRequestStore.getOpenRequests().then(setRequests).finally(() => setLoading(false));
    const unsub = serviceRequestStore.subscribe(() => {
      serviceRequestStore.getOpenRequests().then(setRequests);
    });
    return unsub;
  }, []);

  return { requests, loading };
}

export function useServiceRequest(requestId: string | null) {
  const [request, setRequest] = useState<ServiceRequestV2 | null>(null);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requestId) {
      setRequest(null);
      setQuotations([]);
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      const [req, quots] = await Promise.all([
        serviceRequestStore.getRequest(requestId),
        serviceRequestStore.getQuotationsForRequest(requestId),
      ]);
      setRequest(req);
      setQuotations(quots);
      setLoading(false);
    };
    fetchData();

    const channel: RealtimeChannel = supabase
      .channel(`sr-${requestId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests_v2', filter: `id=eq.${requestId}` },
        async () => { await fetchData(); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'quotations', filter: `service_request_id=eq.${requestId}` },
        async () => { await fetchData(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [requestId]);

  return { request, quotations, loading };
}

export function useRealtimeServiceRequests(customerId?: string) {
  const [requests, setRequests] = useState<ServiceRequestV2[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const data = customerId
        ? await serviceRequestStore.getCustomerRequests(customerId)
        : await serviceRequestStore.getAllRequests();
      setRequests(data);
      setLoading(false);
    };
    fetchData();

    const channel: RealtimeChannel = supabase
      .channel('sr-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests_v2' },
        async () => { await fetchData(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [customerId]);

  return { requests, loading };
}

export function useTechnicianQuotations(technicianId: string | null) {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!technicianId) {
      setQuotations([]);
      setLoading(false);
      return;
    }

    serviceRequestStore.getTechnicianQuotations(technicianId).then(setQuotations).finally(() => setLoading(false));

    const channel: RealtimeChannel = supabase
      .channel(`tech-quot-${technicianId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'quotations', filter: `technician_id=eq.${technicianId}` },
        async () => {
          const data = await serviceRequestStore.getTechnicianQuotations(technicianId);
          setQuotations(data);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [technicianId]);

  return { quotations, loading };
}
