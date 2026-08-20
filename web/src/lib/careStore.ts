// web/src/lib/careStore.ts
'use client';

import { useState, useEffect } from 'react';

export type RequestStatus = 
  | 'pending' 
  | 'quoted' 
  | 'accepted' 
  | 'in_progress' 
  | 'completed' 
  | 'approved' 
  | 'disputed';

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
}

const STORAGE_KEY = 'kilowattx_care_data';

interface CareData {
  requests: ServiceRequest[];
  technicians: Technician[];
  currentUserId: string;
  currentTechnicianId: string;
}

const SEED_TECHNICIANS: Technician[] = [
  { id: 'tech_1', name: 'James Mwangi', rating: 4.9, totalJobs: 127, specialties: ['Inverter Repair', 'Battery Systems'], walletAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb', mpesaNumber: '+254712345678', earnings: 4520 },
  { id: 'tech_2', name: 'Grace Wanjiku', rating: 4.8, totalJobs: 89, specialties: ['Panel Cleaning', 'Wiring'], walletAddress: '0x5B38Da6a701c568545dCfcB03FcB875f56beddC4', mpesaNumber: '+254722333444', earnings: 2890 },
  { id: 'tech_3', name: 'David Ochieng', rating: 5.0, totalJobs: 203, specialties: ['All Systems', 'Emergency'], walletAddress: '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2', mpesaNumber: '+254733444555', earnings: 7150 },
];

function getInitialData(): CareData {
  if (typeof window === 'undefined') {
    return { requests: [], technicians: SEED_TECHNICIANS, currentUserId: 'user_demo', currentTechnicianId: 'tech_1' };
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // ignore parse errors
    }
  }
  return { requests: [], technicians: SEED_TECHNICIANS, currentUserId: 'user_demo', currentTechnicianId: 'tech_1' };
}

let data: CareData = getInitialData();
const listeners = new Set<() => void>();

function save() {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
  listeners.forEach((l) => l());
}

// Explicitly type the return as () => void to satisfy React's EffectCallback
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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
        ? {
            ...r,
            status: 'quoted' as RequestStatus,
            technicianId: tech?.id,
            technicianName: tech?.name,
            quotedPrice: price,
          }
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

  switchTechnician: (techId: string) => {
    data.currentTechnicianId = techId;
    save();
  },

  getTechnician: (id: string) => data.technicians.find((t) => t.id === id),
  getCurrentTechnician: () => data.technicians.find((t) => t.id === data.currentTechnicianId),
};

export function useCareStore() {
  const [state, setState] = useState(() => careStore.getState());
  
  useEffect(() => {
    // Explicitly call the returned unsubscribe function inside a void block
    const unsubscribe = careStore.subscribe(() => setState(careStore.getState()));
    return () => {
      unsubscribe();
    };
  }, []);
  
  return state;
}
