'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { adminMonitorStore } from './adminMonitorStore';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type RequestStatus = 'pending' | 'quoted' | 'accepted' | 'in_progress' | 'completed' | 'approved' | 'disputed' | 'cancelled';
export type TechnicianStatus = 'pending' | 'approved' | 'rejected';

export interface ServiceRequest {
  id: string;
  user_id: string;
  user_name: string;
  technician_id?: string;
  technician_name?: string;
  issue_type: string;
  issue_icon: string;
  description: string;
  estimated_min: number;
  estimated_max: number;
  quoted_price?: number;
  status: RequestStatus;
  before_photo?: string;
  after_photo?: string;
  created_at: string;
  completed_at?: string;
  approved_at?: string;
}

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  mpesa_number: string;
  rating: number;
  total_jobs: number;
  earnings: number;
  status: TechnicianStatus;
  rejection_reason?: string;
  created_at: string;
}

export interface TechnicianApplication {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  mpesa_number: string;
  id_document_name: string;
  cert_document_name: string;
  status: TechnicianStatus;
  rejection_reason?: string;
  submitted_at: string;
  reviewed_at?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  read: boolean;
  created_at: string;
}

const CURRENT_TECH_KEY = 'kilowattx_current_tech_id';
const TECH_IDS_KEY = 'kilowattx_tech_ids';
const TECH_NAME_KEY = 'kilowattx_tech_name';
const CURRENT_USER_KEY = 'kilowattx_current_user_id';
const _rawBase = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
const API_BASE = !_rawBase || _rawBase.includes('kilowattx-backend') ? 'https://kilowatx-1.onrender.com' : _rawBase;

function fireAndForgetEmail(body: Record<string, any>) {
  const base = API_BASE;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    fetch(`${base}/api/v1/care/email/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const txt = await res.text().catch(() => '');
          console.warn('Email notify HTTP', res.status, txt.slice(0, 200));
        } else {
          const j = await res.json().catch(() => ({}));
          if (j.email_sent === false) console.warn('Email not sent:', j.reason || j.detail || JSON.stringify(j).slice(0, 300));
          else console.log('Email queued:', j);
        }
      })
      .catch((e) => console.warn('Email notify failed (non-critical):', e?.message))
      .finally(() => clearTimeout(t));
  } catch {}
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: any;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s. Please check your connection and try again.`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer)) as Promise<T>;
}

export const careStore = {
  getState() {
    return {
      currentUserId: typeof window !== 'undefined' ? localStorage.getItem(CURRENT_USER_KEY) || 'user_1' : 'user_1',
    };
  },

  async getCurrentTechnician(): Promise<Technician | null> {
    if (typeof window === 'undefined') return null;
    const id = localStorage.getItem(CURRENT_TECH_KEY);
    if (!id) return null;
    return this.getTechnician(id);
  },

  switchTechnician(id: string | null): void {
    if (typeof window === 'undefined') return;
    if (id) localStorage.setItem(CURRENT_TECH_KEY, id);
    else localStorage.removeItem(CURRENT_TECH_KEY);
  },

  async acceptQuote(requestId: string): Promise<void> {
    await this.updateRequestStatus(requestId, 'accepted');
  },

  async approveCompletion(requestId: string): Promise<void> {
    await this.updateRequestStatus(requestId, 'approved');
  },

  async submitQuote(requestId: string, quotedPrice: number): Promise<void> {
    await this.updateRequestStatus(requestId, 'quoted', { quoted_price: quotedPrice });
  },

  async startJob(requestId: string, beforePhoto: string): Promise<void> {
    await this.updateRequestStatus(requestId, 'in_progress', { before_photo: beforePhoto });
  },

  async completeJob(requestId: string, afterPhoto: string): Promise<void> {
    await this.updateRequestStatus(requestId, 'completed', { after_photo: afterPhoto });
  },

  async getApplications(): Promise<TechnicianApplication[]> {
    try {
      const { data, error } = await supabase.from('technician_applications').select('*').order('submitted_at', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async getApplication(id: string): Promise<TechnicianApplication | null> {
    try {
      const { data, error } = await supabase.from('technician_applications').select('*').eq('id', id).single();
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  },

  // Resolve the technician identity from the logged-in user's email.
  // This is critical: call_sessions.callee_id stores the technician application
  // ID (e.g. "app_1796456530695"), NOT the Supabase auth user ID. Without this,
  // the GlobalCallAndPushListener cannot match incoming calls to the technician.
  //
  // A technician may have MULTIPLE ids: several technician_applications rows
  // (re-applications) and/or a technicians-table row (admin-created "tech_*"
  // ids). Bookings can be assigned to ANY of these ids, so we resolve and store
  // the FULL SET and match incoming calls against any of them.
  async resolveTechnicianIdByEmail(email: string): Promise<string | null> {
    if (!email || typeof window === 'undefined') return null;
    try {
      const cleanEmail = email.trim().toLowerCase();
      const ids: string[] = [];
      let techName = '';

      // 1. All technician applications for this email (newest first)
      const { data: apps, error: appErr } = await supabase
        .from('technician_applications')
        .select('id, name, status')
        .eq('email', cleanEmail)
        .order('submitted_at', { ascending: false });
      if (!appErr && apps) {
        for (const app of apps) {
          if (app?.id && !ids.includes(app.id)) ids.push(app.id);
          if (app?.name && !techName) techName = app.name;
        }
      }

      // 2. Technicians table (admin-created "tech_*" ids)
      const { data: techs, error: techErr } = await supabase
        .from('technicians')
        .select('id, name')
        .eq('email', cleanEmail);
      if (!techErr && techs) {
        for (const tech of techs) {
          if (tech?.id && !ids.includes(tech.id)) ids.push(tech.id);
          if (tech?.name && !techName) techName = tech.name;
        }
      }

      if (ids.length === 0) return null;

      // Primary id = newest application (first in the ordered list), else first
      this.setTechnicianIds(ids, techName);
      return ids[0];
    } catch {
      return null;
    }
  },

  // All technician ids this browser is associated with (applications + techs).
  getTechnicianIds(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(TECH_IDS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
    } catch {}
    const primary = localStorage.getItem(CURRENT_TECH_KEY);
    return primary ? [primary] : [];
  },

  getTechnicianName(): string {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(TECH_NAME_KEY) || '';
  },

  setTechnicianIds(ids: string[], name?: string): void {
    if (typeof window === 'undefined') return;
    try {
      if (ids && ids.length > 0) {
        localStorage.setItem(TECH_IDS_KEY, JSON.stringify(ids));
        localStorage.setItem(CURRENT_TECH_KEY, ids[0]);
      }
      if (name) localStorage.setItem(TECH_NAME_KEY, name);
    } catch {}
  },

  async submitApplication(app: Omit<TechnicianApplication, 'id' | 'status' | 'submitted_at'>): Promise<string> {
    const id = `app_${Date.now()}`;
    const insertData = {
      id, name: app.name, email: app.email, phone: app.phone, specialty: app.specialty,
      mpesa_number: app.mpesa_number, id_document_name: app.id_document_name,
      cert_document_name: app.cert_document_name, status: 'pending', submitted_at: new Date().toISOString(),
    };

    let data: any, error: any;
    try {
      const result: any = await withTimeout(
        supabase.from('technician_applications').insert(insertData).select() as any,
        15000,
        'Submitting application'
      );
      data = result.data;
      error = result.error;
    } catch (e: any) {
      console.error('Submit application exception:', e);
      if (e?.message?.includes('timed out')) throw e;
      if (e?.message === 'Failed to fetch' || e?.name === 'TypeError') {
        throw new Error('Network error: Could not reach database. Please check your internet connection and try again.');
      }
      throw new Error(e?.message || 'Failed to submit application. Please try again.');
    }

    if (error) {
      console.error('Supabase insert error:', error.message, error.code, error.details, error.hint);
      if (error.code === '42501' || error.message?.includes('row-level security') || error.message?.includes('policy')) {
        throw new Error('Database permission denied. Please run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.');
      }
      if (error.code === '42P01') {
        throw new Error('Database table not found. Please run the SQL migration in Supabase Dashboard.');
      }
      throw new Error(error.message || 'Failed to submit application.');
    }

    if (typeof window !== 'undefined') {
      try { localStorage.setItem(CURRENT_TECH_KEY, id); } catch {}
    }

    fireAndForgetEmail({
      to_email: app.email,
      name: app.name,
      type: 'application_received',
    });

    return id;
  },

  async adminApprove(appId: string): Promise<void> {
    const { data: app, error: appError } = await supabase.from('technician_applications').select('*').eq('id', appId).single();
    if (appError || !app) throw appError;

    const { error: updErr } = await supabase.from('technician_applications').update({ status: 'approved', reviewed_at: new Date().toISOString() }).eq('id', appId);
    if (updErr) throw updErr;
    
    const { error: techErr } = await supabase.from('technicians').insert({
      id: appId, name: app.name, email: app.email, phone: app.phone, specialty: app.specialty,
      mpesa_number: app.mpesa_number, rating: 0, total_jobs: 0, earnings: 0, status: 'approved', created_at: new Date().toISOString(),
    });
    if (techErr) {
      // If technician already exists (retry), ignore duplicate key
      if (!techErr.message?.includes('duplicate')) throw techErr;
    }

    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const { error: notifErr } = await supabase.from('notifications').insert({
      id: notifId, user_id: appId, title: 'Application Approved!',
      message: `Congratulations ${app.name}! Your technician application has been approved. You can now access job postings.`,
      type: 'success', read: false, created_at: new Date().toISOString(),
    });
    if (notifErr) console.error('Notification insert failed (approve):', notifErr.message, notifErr.details);

    fireAndForgetEmail({
      to_email: app.email,
      name: app.name,
      type: 'application_approved',
    });

    adminMonitorStore.logEvent('technician_approved', 'success', 'Technician Approved', `${app.name}'s technician application has been approved.`, 'technician', appId, appId, app.name).catch(() => {});
  },

  async adminReject(appId: string, reason: string): Promise<void> {
    const { data: app } = await supabase.from('technician_applications').select('email, name').eq('id', appId).single();

    const { error: updErr } = await supabase.from('technician_applications').update({ status: 'rejected', rejection_reason: reason, reviewed_at: new Date().toISOString() }).eq('id', appId);
    if (updErr) throw updErr;
    
    const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const { error: notifErr } = await supabase.from('notifications').insert({
      id: notifId, user_id: appId, title: 'Application Update',
      message: `Your technician application has been reviewed. Reason: ${reason}`,
      type: 'warning', read: false, created_at: new Date().toISOString(),
    });
    if (notifErr) console.error('Notification insert failed (reject):', notifErr.message, notifErr.details);

    if (app?.email) {
      fireAndForgetEmail({
        to_email: app.email,
        name: app.name,
        type: 'application_rejected',
        reason: reason,
      });
    }

    adminMonitorStore.logEvent('technician_rejected', 'warning', 'Technician Rejected', `${app?.name || appId}'s technician application has been rejected. Reason: ${reason}`, 'technician', appId, appId, app?.name).catch(() => {});
  },

  async getTechnician(id: string): Promise<Technician | null> {
    try {
      const { data, error } = await supabase.from('technicians').select('*').eq('id', id).single();
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  },

  async getAllTechnicians(): Promise<Technician[]> {
    try {
      const { data, error } = await supabase.from('technicians').select('*').order('created_at', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async adminCreateTechnician(data: {
    name: string;
    email: string;
    phone: string;
    specialty: string;
    mpesa_number: string;
    rating?: number;
    city?: string;
    location_lat?: number;
    location_lng?: number;
    location_address?: string;
  }): Promise<string> {
    const id = `tech_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    // Insert into technicians as approved
    const { error: techErr } = await supabase.from('technicians').insert({
      id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      specialty: data.specialty,
      mpesa_number: data.mpesa_number,
      rating: data.rating ?? 5.0,
      total_jobs: 0,
      earnings: 0,
      status: 'approved',
      created_at: now,
    });
    if (techErr) throw techErr;

    // Also create an application record for audit trail
    try {
      await supabase.from('technician_applications').insert({
        id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        specialty: data.specialty,
        mpesa_number: data.mpesa_number,
        id_document_name: 'admin-onboarded',
        cert_document_name: 'admin-onboarded',
        status: 'approved',
        submitted_at: now,
        reviewed_at: now,
      });
    } catch {}

    // Store location if provided
    if (data.location_lat != null && data.location_lng != null) {
      try {
        const { error: locErr } = await supabase.from('technician_locations').insert({
          id: `loc_${id}`,
          technician_id: id,
          lat: data.location_lat,
          lng: data.location_lng,
          address: data.location_address || data.city || '',
          city: data.city || '',
          country: 'Kenya',
          is_active: true,
          last_updated: now,
        });
        if (locErr && locErr.code !== '42P01') console.warn('Location insert:', locErr.message);
      } catch {}
    }

    adminMonitorStore.logEvent('technician_approved', 'success', 'Technician Onboarded', `Admin manually onboarded technician ${data.name} (${data.specialty})`, 'technician', id, id, data.name).catch(() => {});

    return id;
  },

  async deleteTechnician(id: string): Promise<void> {
    const { error } = await supabase.from('technicians').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteApplication(id: string): Promise<void> {
    const { error } = await supabase.from('technician_applications').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteServiceRequest(id: string): Promise<void> {
    const { error } = await supabase.from('service_requests').delete().eq('id', id);
    if (error) throw error;
  },

  async deleteNotification(id: string): Promise<void> {
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) throw error;
  },

  async getServiceRequests(): Promise<ServiceRequest[]> {
    try {
      const { data, error } = await supabase.from('service_requests').select('*').order('created_at', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async createRequest(
    requestOrLabel: Omit<ServiceRequest, 'id' | 'created_at'> | string,
    issueIcon?: string,
    description?: string,
    estimatedMin?: number,
    estimatedMax?: number,
  ): Promise<string> {
    const id = `req_${Date.now()}`;
    const currentUserId = this.getState().currentUserId;

    let data: any;
    if (typeof requestOrLabel === 'string') {
      data = {
        id,
        user_id: currentUserId,
        user_name: 'Current User',
        issue_type: requestOrLabel,
        issue_icon: issueIcon || '❓',
        description: description || '',
        estimated_min: estimatedMin || 0,
        estimated_max: estimatedMax || 0,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
    } else {
      data = {
        id,
        user_id: requestOrLabel.user_id,
        user_name: requestOrLabel.user_name,
        issue_type: requestOrLabel.issue_type,
        issue_icon: requestOrLabel.issue_icon,
        description: requestOrLabel.description,
        estimated_min: requestOrLabel.estimated_min,
        estimated_max: requestOrLabel.estimated_max,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
    }

    const { error } = await supabase.from('service_requests').insert(data);
    if (error) {
      console.error('Service request insert error:', error.message, error.code);
      throw error;
    }
    return id;
  },

  async updateRequestStatus(id: string, status: RequestStatus, updates: Partial<ServiceRequest> = {}): Promise<void> {
    const updateData: any = { status, ...updates };
    if (status === 'completed') updateData.completed_at = new Date().toISOString();
    if (status === 'approved') updateData.approved_at = new Date().toISOString();
    
    const { error } = await supabase.from('service_requests').update(updateData).eq('id', id);
    if (error) throw error;

    if (status === 'accepted') {
      try {
        const { data: req } = await supabase.from('service_requests').select('*').eq('id', id).single();
        if (req?.technician_id) {
          const { data: tech } = await supabase.from('technicians').select('email, name').eq('id', req.technician_id).single();
          if (tech?.email) {
            fireAndForgetEmail({
              to_email: tech.email,
              name: tech.name,
              type: 'job_assigned',
              job_type: req.issue_type,
              customer_name: req.user_name,
            });
          }
        }
      } catch {}
    }

    if (status === 'completed') {
      try {
        const { data: req } = await supabase.from('service_requests').select('*').eq('id', id).single();
        if (req?.user_id) {
          const { data: tech } = await supabase.from('technicians').select('name').eq('id', req.technician_id).single();
          try {
            // Try to resolve customer email from multiple sources
            let customerEmail: string | null = null;
            // Try household_profiles by user_id
            const { data: household } = await supabase.from('household_profiles').select('email').eq('id', req.user_id).single();
            if (household?.email) customerEmail = household.email;
            if (!customerEmail) {
              const { data: userAcc } = await supabase.from('user_accounts').select('email').eq('id', req.user_id).single();
              if (userAcc?.email) customerEmail = userAcc.email;
            }
            if (customerEmail) {
              fireAndForgetEmail({
                to_email: customerEmail,
                name: req.user_name,
                type: 'job_completed',
                job_type: req.issue_type,
                tech_name: tech?.name || 'Technician',
                amount: String(req.quoted_price || 0),
              });
            }
          } catch {}
        }
      } catch {}
    }
  },

  async getNotifications(userId: string): Promise<Notification[]> {
    try {
      const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  // Notifications for ANY of the technician's known ids (a technician may have
  // several application/tech ids; call notifications target the id assigned on
  // the booking, which may differ from the primary id).
  async getNotificationsForIds(ids: string[]): Promise<Notification[]> {
    if (!ids || ids.length === 0) return [];
    try {
      const { data, error } = await supabase.from('notifications').select('*').in('user_id', ids).order('created_at', { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async getAllNotifications(): Promise<Notification[]> {
    try {
      const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },

  async markNotificationRead(id: string): Promise<void> {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  },

  getCurrentTechnicianId(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(CURRENT_TECH_KEY);
  },

  setCurrentTechnicianId(id: string | null): void {
    if (typeof window === 'undefined') return;
    if (id) localStorage.setItem(CURRENT_TECH_KEY, id);
    else localStorage.removeItem(CURRENT_TECH_KEY);
  },

  logout(): void {
    this.setCurrentTechnicianId(null);
    try {
      localStorage.removeItem(TECH_IDS_KEY);
      localStorage.removeItem(TECH_NAME_KEY);
    } catch {}
  },
};

// ========== REAL-TIME HOOKS ==========

export function useRealtimeApplications() {
  const [applications, setApplications] = useState<TechnicianApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    careStore.getApplications().then(setApplications).finally(() => setLoading(false));
    const channel: RealtimeChannel = supabase.channel('applications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technician_applications' }, async () => {
        setApplications(await careStore.getApplications());
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { applications, loading };
}

export function useRealtimeRequests() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    careStore.getServiceRequests().then(setRequests).finally(() => setLoading(false));
    const channel: RealtimeChannel = supabase.channel('requests-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, async () => {
        setRequests(await careStore.getServiceRequests());
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { requests, loading };
}

export function useRealtimeTechnicians() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  useEffect(() => {
    careStore.getAllTechnicians().then(setTechnicians);
    const channel: RealtimeChannel = supabase.channel('technicians-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technicians' }, async () => {
        setTechnicians(await careStore.getAllTechnicians());
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return technicians;
}

export function useRealtimeNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!userId) { setNotifications([]); return; }
    careStore.getNotifications(userId).then(setNotifications);
    const channel: RealtimeChannel = supabase.channel(`notifications-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, async () => {
        setNotifications(await careStore.getNotifications(userId));
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  return notifications;
}

export function useCareStore() {
  const { applications, loading: appsLoading } = useRealtimeApplications();
  const { requests, loading: reqsLoading } = useRealtimeRequests();
  const technicians = useRealtimeTechnicians();

  return {
    applications,
    requests,
    technicians,
    loading: appsLoading || reqsLoading,
  };
}

export function useTechnicianStatus(technicianId: string | null) {
  const [technician, setTechnician] = useState<Technician | null>(null);
  const [application, setApplication] = useState<TechnicianApplication | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!technicianId) {
      setTechnician(null);
      setApplication(null);
      setLoading(false);
      return;
    }

    const fetchAll = async () => {
      const [tech, app] = await Promise.all([
        careStore.getTechnician(technicianId),
        careStore.getApplication(technicianId),
      ]);
      if (tech) {
        setTechnician(tech);
        setApplication(app);
      } else if (app) {
        // Pending / rejected technicians live in applications table only
        const mapped: Technician = {
          id: app.id,
          name: app.name,
          email: app.email,
          phone: app.phone,
          specialty: app.specialty,
          mpesa_number: app.mpesa_number,
          rating: 0,
          total_jobs: 0,
          earnings: 0,
          status: app.status,
          rejection_reason: app.rejection_reason,
          created_at: app.submitted_at,
        };
        setTechnician(mapped);
        setApplication(app);
      } else {
        setTechnician(null);
        setApplication(null);
      }
      setLoading(false);
    };

    fetchAll();

    const channel: RealtimeChannel = supabase.channel('technician-status')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technicians', filter: `id=eq.${technicianId}` }, async () => {
        await fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technician_applications', filter: `id=eq.${technicianId}` }, async () => {
        await fetchAll();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [technicianId]);

  return { technician, application, loading };
}

export function useTechnicianNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    // A technician may have multiple ids (applications + techs); call
    // notifications target the id assigned on the booking, so read across all.
    const ids = Array.from(new Set([userId, ...careStore.getTechnicianIds()]));
    const filter = `user_id=in.(${ids.join(',')})`;

    careStore.getNotificationsForIds(ids).then(setNotifications).finally(() => setLoading(false));

    const channel: RealtimeChannel = supabase.channel(`tech-notifications-${ids.join('-')}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter }, async () => {
        const updated = await careStore.getNotificationsForIds(ids);
        setNotifications(updated);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  return { notifications, loading };
}
