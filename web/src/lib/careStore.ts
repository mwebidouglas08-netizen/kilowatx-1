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

// Session key for current technician (stored locally for session persistence)
const CURRENT_TECH_KEY = 'kilowattx_current_tech_id';

export const careStore = {
  // ========== APPLICATIONS ==========
  async getApplications(): Promise<TechnicianApplication[]> {
    const { data, error } = await supabase
      .from('technician_applications')
      .select('*')
      .order('submitted_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching applications:', error);
      return [];
    }
    return data || [];
  },

  async submitApplication(app: Omit<TechnicianApplication, 'id' | 'status' | 'submitted_at'>): Promise<string> {
    const id = `app_${Date.now()}`;
    const { error } = await supabase
      .from('technician_applications')
      .insert({
        id,
        name: app.name,
        email: app.email,
        phone: app.phone,
        specialty: app.specialty,
        mpesa_number: app.mpesa_number,
        id_document_name: app.id_document_name,
        cert_document_name: app.cert_document_name,
        status: 'pending',
        submitted_at: new Date().toISOString(),
      });
    
    if (error) {
      console.error('Error submitting application:', error);
      throw error;
    }
    
    // Set current technician session locally
    if (typeof window !== 'undefined') {
      localStorage.setItem(CURRENT_TECH_KEY, id);
    }
    
    return id;
  },

  async approveApplication(appId: string): Promise<void> {
    // Get application details first
    const { data: app, error: appError } = await supabase
      .from('technician_applications')
      .select('*')
      .eq('id', appId)
      .single();
    
    if (appError || !app) {
      console.error('Error fetching application:', appError);
      throw appError;
    }
    
    // Update application status
    const { error: updateError } = await supabase
      .from('technician_applications')
      .update({ 
        status: 'approved',
        reviewed_at: new Date().toISOString()
      })
      .eq('id', appId);
    
    if (updateError) {
      console.error('Error updating application:', updateError);
      throw updateError;
    }
    
    // Create technician record
    const { error: techError } = await supabase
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
    
    if (techError) {
      console.error('Error creating technician:', techError);
      throw techError;
    }
    
    // Create notification for technician
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: appId,
        title: 'Application Approved! 🎉',
        message: `Congratulations ${app.name}! Your technician application has been approved. You now have full access to the technician portal.`,
        type: 'success',
        read: false,
      });
    
    if (notifError) {
      console.error('Error creating notification:', notifError);
    }
  },

  async rejectApplication(appId: string, reason: string): Promise<void> {
    // Update application status
    const { error: updateError } = await supabase
      .from('technician_applications')
      .update({ 
        status: 'rejected',
        rejection_reason: reason,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', appId);
    
    if (updateError) {
      console.error('Error rejecting application:', updateError);
      throw updateError;
    }
    
    // Create notification for technician
    const { error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: appId,
        title: 'Application Update',
        message: `Your technician application has been reviewed. Reason: ${reason}`,
        type: 'warning',
        read: false,
      });
    
    if (notifError) {
      console.error('Error creating notification:', notifError);
    }
  },

  // ========== TECHNICIANS ==========
  async getTechnician(id: string): Promise<Technician | null> {
    const { data, error } = await supabase
      .from('technicians')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('Error fetching technician:', error);
      return null;
    }
    return data;
  },

  async getAllTechnicians(): Promise<Technician[]> {
    const { data, error } = await supabase
      .from('technicians')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching technicians:', error);
      return [];
    }
    return data || [];
  },

  // ========== SERVICE REQUESTS ==========
  async getServiceRequests(): Promise<ServiceRequest[]> {
    const { data, error } = await supabase
      .from('service_requests')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching requests:', error);
      return [];
    }
    return data || [];
  },

  async createRequest(request: Omit<ServiceRequest, 'id' | 'created_at'>): Promise<string> {
    const id = `req_${Date.now()}`;
    const { error } = await supabase
      .from('service_requests')
      .insert({
        id,
        user_id: request.user_id,
        user_name: request.user_name,
        issue_type: request.issue_type,
        issue_icon: request.issue_icon,
        description: request.description,
        estimated_min: request.estimated_min,
        estimated_max: request.estimated_max,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    
    if (error) {
      console.error('Error creating request:', error);
      throw error;
    }
    return id;
  },

  async updateRequestStatus(
    id: string, 
    status: RequestStatus, 
    updates: Partial<ServiceRequest> = {}
  ): Promise<void> {
    const updateData: any = { 
      status,
      ...updates,
    };
    
    if (status === 'completed') {
      updateData.completed_at = new Date().toISOString();
    }
    if (status === 'approved') {
      updateData.approved_at = new Date().toISOString();
    }
    
    const { error } = await supabase
      .from('service_requests')
      .update(updateData)
      .eq('id', id);
    
    if (error) {
      console.error('Error updating request:', error);
      throw error;
    }
  },

  // ========== NOTIFICATIONS ==========
  async getNotifications(userId: string): Promise<Notification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
    return data || [];
  },

  async markNotificationRead(id: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);
    
    if (error) {
      console.error('Error marking notification read:', error);
    }
  },

  // ========== SESSION MANAGEMENT ==========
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

// ========== REAL-TIME HOOKS ==========

// Hook to subscribe to applications in real-time
export function useRealtimeApplications() {
  const [applications, setApplications] = useState<TechnicianApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial fetch
    careStore.getApplications()
      .then(setApplications)
      .finally(() => setLoading(false));

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel('applications-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'technician_applications' 
      }, async () => {
        // Refetch when any change occurs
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

// Hook to subscribe to service requests in real-time
export function useRealtimeRequests() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial fetch
    careStore.getServiceRequests()
      .then(setRequests)
      .finally(() => setLoading(false));

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel('requests-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'service_requests' 
      }, async () => {
        const reqs = await careStore.getServiceRequests();
        setRequests(reqs);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { requests, loading };
}

// Hook to subscribe to notifications for a specific user
export function useRealtimeNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    // Initial fetch
    careStore.getNotifications(userId).then(setNotifications);

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel(`notifications-${userId}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'notifications', 
        filter: `user_id=eq.${userId}` 
      }, async () => {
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

// Legacy hook for backward compatibility with existing pages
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

// Hook to subscribe to technicians in real-time
export function useRealtimeTechnicians() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  useEffect(() => {
    // Initial fetch
    careStore.getAllTechnicians().then(setTechnicians);

    // Subscribe to realtime changes
    const channel: RealtimeChannel = supabase
      .channel('technicians-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'technicians' 
      }, async () => {
        const techs = await careStore.getAllTechnicians();
        setTechnicians(techs);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return technicians;
}
