// web/src/lib/careStore.ts
'use client';

import { useState, useEffect } from 'react';

export type RequestStatus = 'pending' | 'quoted' | 'accepted' | 'in_progress' | 'completed' | 'approved' | 'disputed';
export type TechnicianStatus = 'pending' | 'approved' | 'rejected';

export interface ServiceRequest {
  id: string;
  userId: string;
  userName: string;
  technicianId?: string;
  technicianName?: string;
  issueType: string;
  issueIcon: string;
  description: string;
  estimatedMin: number;
  estimatedMax: number;
  quotedPrice?: number;
  status: RequestStatus;
  beforePhoto?: string;
  afterPhoto?: string;
  createdAt: number;
  completedAt?: number;
  approvedAt?: number;
}

export interface Technician {
  id: string;
  name: string;
  rating: number;
  totalJobs: number;
  specialties: string[];
  walletAddress: string;
  mpesaNumber: string;
  earnings: number;
  status: TechnicianStatus;
  rejectionReason?: string;
}

export interface TechnicianApplication {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  mpesaNumber: string;
  idDocumentName: string;
  certDocumentName: string;
  status: TechnicianStatus;
  rejectionReason?: string;
  submittedAt: number;
}

const STORAGE_KEY = 'kilowattx_care_data';

interface CareData {
  requests: ServiceRequest[];
  technicians: Technician[];
  applications: TechnicianApplication[];
  currentUserId: string;
  currentTechnicianId: string | null;
}

const SEED_TECHNICIANS: Technician[] = [
  { id: 'tech_1', name: 'James Mwangi', rating: 4.9, totalJobs: 127, specialties: ['Inverter Repair', 'Battery Systems'], walletAddress: '0x742d...', mpesaNumber: '+254712345678', earnings: 4520, status: 'approved' },
  { id: 'tech_2', name: 'Grace Wanjiku', rating: 4.8, totalJobs: 89, specialties: ['Panel Cleaning', 'Wiring'], walletAddress: '0x5B38...', mpesaNumber: '+254722333444', earnings: 2890, status: 'approved' },
];

const DEFAULT_DATA: CareData = {
  requests: [],
  technicians: SEED_TECHNICIANS,
  applications: [],
  currentUserId: 'user_demo',
  currentTechnicianId: null,
};

function getInitialData(): CareData {
  if (typeof window === 'undefined') {
    return DEFAULT_DATA;
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      
      // CRITICAL FIX: Reset any lingering demo/seed technician sessions 
      // to force the user to go through the actual signup flow.
      // Real signup IDs start with 'app_', seed IDs start with 'tech_'.
      let safeCurrentTechId = parsed.currentTechnicianId;
      if (safeCurrentTechId && safeCurrentTechId.startsWith('tech_')) {
        safeCurrentTechId = null;
      }

      return {
        ...DEFAULT_DATA,
        ...parsed,
        currentTechnicianId: safeCurrentTechId,
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        technicians: Array.isArray(parsed.technicians) ? parsed.technicians : SEED_TECHNICIANS,
        requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      };
    } catch {
      // ignore parse errors
    }
  }
  return DEFAULT_DATA;
}

let data: CareData = getInitialData();
const listeners = new Set<() => void>();

function save() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const careStore = {
  getState: () => data,
  subscribe,

  createRequest: (issueType: string, issueIcon: string, description: string, estimatedMin: number, estimatedMax: number) => {
    const newRequest: ServiceRequest = {
      id: `req_${Date.now()}`,
      userId: data.currentUserId,
      userName: 'You (Demo User)',
      issueType,
      issueIcon,
      description,
      estimatedMin,
      estimatedMax,
      status: 'pending',
      createdAt: Date.now(),
    };
    data.requests = [newRequest, ...data.requests];
    save();
    return newRequest.id;
  },

  acceptQuote: (requestId: string) => {
    data.requests = data.requests.map((r) =>
      r.id === requestId ? { ...r, status: 'accepted' as RequestStatus } : r
    );
    save();
  },

  approveCompletion: (requestId: string) => {
    data.requests = data.requests.map((r) => {
      if (r.id === requestId && r.status === 'completed' && r.technicianId && r.quotedPrice) {
        const tech = data.technicians.find((t) => t.id === r.technicianId);
        if (tech) {
          tech.earnings += r.quotedPrice * 0.85;
          tech.totalJobs += 1;
        }
        return { ...r, status: 'approved' as RequestStatus, approvedAt: Date.now() };
      }
      return r;
    });
    save();
  },

  submitQuote: (requestId: string, price: number) => {
    const tech = data.technicians.find((t) => t.id === data.currentTechnicianId);
    data.requests = data.requests.map((r) =>
      r.id === requestId
        ? { ...r, status: 'quoted' as RequestStatus, technicianId: tech?.id, technicianName: tech?.name, quotedPrice: price }
        : r
    );
    save();
  },

  startJob: (requestId: string, beforePhoto: string) => {
    data.requests = data.requests.map((r) =>
      r.id === requestId ? { ...r, status: 'in_progress' as RequestStatus, beforePhoto } : r
    );
    save();
  },

  completeJob: (requestId: string, afterPhoto: string) => {
    data.requests = data.requests.map((r) =>
      r.id === requestId ? { ...r, status: 'completed' as RequestStatus, afterPhoto, completedAt: Date.now() } : r
    );
    save();
  },

  switchTechnician: (techId: string | null) => {
    data.currentTechnicianId = techId;
    save();
  },

  getTechnician: (id: string) => data.technicians.find((t) => t.id === id),
  getCurrentTechnician: () => data.currentTechnicianId ? data.technicians.find((t) => t.id === data.currentTechnicianId) : null,

  submitApplication: (app: Omit<TechnicianApplication, 'id' | 'status' | 'submittedAt'>) => {
    const newApp: TechnicianApplication = {
      ...app,
      id: `app_${Date.now()}`,
      status: 'pending',
      submittedAt: Date.now(),
    };
    data.applications = [newApp, ...data.applications];
    
    const newTech: Technician = {
      id: newApp.id,
      name: newApp.name,
      rating: 0,
      totalJobs: 0,
      specialties: [newApp.specialty],
      walletAddress: '0x0000000000000000000000000000000000000000',
      mpesaNumber: newApp.mpesaNumber,
      earnings: 0,
      status: 'pending',
    };
    data.technicians.push(newTech);
    data.currentTechnicianId = newTech.id;
    save();
    return newApp.id;
  },

  adminApprove: (appId: string) => {
    data.applications = data.applications.map((a) =>
      a.id === appId ? { ...a, status: 'approved' as TechnicianStatus } : a
    );
    data.technicians = data.technicians.map((t) =>
      t.id === appId ? { ...t, status: 'approved' as TechnicianStatus } : t
    );
    save();
  },

  adminReject: (appId: string, reason: string) => {
    data.applications = data.applications.map((a) =>
      a.id === appId ? { ...a, status: 'rejected' as TechnicianStatus, rejectionReason: reason } : a
    );
    data.technicians = data.technicians.map((t) =>
      t.id === appId ? { ...t, status: 'rejected' as TechnicianStatus, rejectionReason: reason } : t
    );
    save();
  },
};

export function useCareStore() {
  const [state, setState] = useState(() => careStore.getState());
  useEffect(() => {
    const unsubscribe = careStore.subscribe(() => setState(careStore.getState()));
    return () => { unsubscribe(); };
  }, []);
  return state;
}
