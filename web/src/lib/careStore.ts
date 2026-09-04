// web/src/lib/careStore.ts
'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type RequestStatus = 'pending' | 'quoted' | 'accepted' | 'in_progress' | 'completed' | 'approved' | 'disputed';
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

// Current logged-in technician (stored in localStorage for session persistence)
const CURRENT_TECH_KEY = 'kilowattx_current_tech_id';

export const careStore = {
  // Applications
  async getApplications(): Promise<TechnicianApplication[]> {
    const { data, error } = await supabase
      .from('technician_applications')
      .select('*')
      .order('submitted_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async submitApplication(app: Omit<TechnicianApplication, 'id' | 'status' | 'submitted_at'>): Promise<string> {
    const id = `app_${Date.now()}`;
    const { error } = await supabase
      .from('technician_applications')
      .insert({
        id,
        ...app,
        status: 'pending',
        submitted_at: new Date().toISOString(),
      });
    
    if (error) throw error;
    
    // Set current technician session
    if (typeof window !== 'undefined') {
      localStorage.setItem(CURRENT_TECH_KEY, id);
    }
    
    return id;
  },

  async approveApplication(appId: string): Promise<void> {
    // Get application details
    const { data: app, error: appError } = await supabase
      .from('technician_applications')
      .select('*')
      .eq('id', appId)
      .single();
    
    if (appError || !app) throw appError;
    
    // Update application status
    await supabase
      .from('technician_applications')
      .update({ 
        status: 'approved',
        reviewed_at: new Date().toISOString()
      })
      .eq('id', appId);
    
    // Create technician record
    await supabase
      .from('technicians')
      .insert({
        id: appId,
        name: app.name,
        email: app.email,
        phone: app.phone,
        specialty: app.specialty,
        mpesa_number: app.mpesa_number,
        rating: 0,
        total_jobs: 0,
        earnings: 0,
        status: 'approved',
      });
    
    // Create notification
    await supabase
      .from('notifications')
      .insert({
        user_id: appId,
        title: 'Application Approved! 🎉',
        message: `Congratulations ${app.name}! Your technician application has been approved. You now have full access to the technician portal.`,
        type: 'success',
      });
  },

  async rejectApplication(appId: string, reason: string): Promise<void> {
    // Update application status
    await supabase
      .from('technician_applications')
      .update({ 
        status: 'rejected',
        rejection_reason: reason,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', appId);
    
    // Create notification
    await supabase
      .from('notifications')
      .insert({
        user_id: appId,
        title: 'Application Update',
        message: `Your technician application has been reviewed. Reason: ${reason}`,
        type: 'warning',
      });
  },

  // Technicians
  async getTechnician(id: string): Promise<Technician | null> {
    const { data, error } = await supabase
      .from('technicians')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) return null;
    return data;
  },

  async updateTechnicianEarnings(id: string, amount: number): Promise<void> {
    await supabase
      .rpc('increment_earnings', { tech_id: id, amount });
  },

  // Service Requests
  async getServiceRequests(): Promise<ServiceRequest[]> {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createRequest(request: Omit<ServiceRequest, 'id' | 'created_at'>): Promise<string> {
    const id = `req_${Date.now()}`;
    const { error } = await supabase
      .from('service_requests')
      .insert({
        id,
        ...request,
        created_at: new Date().toISOString(),
      });
    
    if (error) throw error;
    return id;
  },

  async updateRequestStatus(id: string, status: RequestStatus, updates: Partial<ServiceRequest> = {}): Promise<void> {
    await supabase
      .from('service_requests')
      .update({ 
        status,
        ...updates,
        ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
        ...(status === 'approved' ? { approved_at: new Date().toISOString() } : {}),
      })
      .eq('id', id);
  },

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async markNotificationRead(id: string): Promise<void> {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);
  },

  // Session management
  getCurrentTechnicianId(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(CURRENT_TECH_KEY);
  },

  setCurrentTechnicianId(id: string | null): void {
    if (typeof window === 'undefined') return;
    if (id) {
      localStorage.setItem(CURRENT_TECH_KEY, id);
    } else {
      localStorage.removeItem(CURRENT_TECH_KEY);
    }
  },

  logout(): void {
    this.setCurrentTechnicianId(null);
  },
};

// Real-time subscription hook
export function useRealtimeApplications() {
  const [applications, setApplications] = useState<TechnicianApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial fetch
    careStore.getApplications().then(setApplications).finally(() => setLoading(false));

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel('applications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'technician_applications' }, async () => {
        const apps = await careStore.getApplications();
        setApplications(apps);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { applications, loading };
}

export function useRealtimeNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!userId) return;

    // Initial fetch
    careStore.getNotifications(userId).then(setNotifications);

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel(`notifications-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, async () => {
        const notifs = await careStore.getNotifications(userId);
        setNotifications(notifs);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return notifications;
}
