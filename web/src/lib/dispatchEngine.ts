'use client';

import { supabase } from './supabase';

export type AvailabilityStatus = 'online' | 'busy' | 'offline' | 'temporarily_unavailable';
export type DispatchStatus =
  | 'searching'
  | 'offered'
  | 'accepted'
  | 'en_route'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface RankedTechnician {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  certifications: string[];
  experience_years: number;
  rating: number;
  total_jobs: number;
  active_jobs: number;
  availability_status: AvailabilityStatus;
  city: string;
  county: string;
  address: string;
  latitude: number;
  longitude: number;
  service_radius_km: number;
  distanceKm: number;
  etaMinutes: number;
  matchScore: number; // 0 - 100
  skillMatched: boolean;
}

export interface BookingRecord {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service_type: string;
  description: string;
  location: string;
  customer_lat?: number;
  customer_lng?: number;
  distance_km?: number;
  eta_minutes?: number;
  match_score?: number;
  status: string;
  dispatch_status: DispatchStatus;
  technician_id?: string;
  technician_name?: string;
  technician_email?: string;
  technician_phone?: string;
  offered_technician_ids?: string[];
  rejected_technician_ids?: string[];
  created_at: string;
  updated_at?: string;
}

export interface BookingMessage {
  id: string;
  service_request_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: 'client' | 'technician';
  recipient_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export const MATCHING_WEIGHTS = {
  skills: 0.35,
  proximity: 0.25,
  availability: 0.2,
  reputation: 0.2,
};

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function estimateEtaMinutes(distanceKm: number): number {
  // Average urban/peri-urban Kenyan road speed ~32 km/h + 5 min dispatch prep
  return Math.max(8, Math.round((distanceKm / 32) * 60 + 5));
}

function scoreSkillMatch(specialty: string, requestedCategory: string): { score: number; matched: boolean } {
  const spec = (specialty || '').toLowerCase();
  const req = (requestedCategory || '').toLowerCase();
  if (!req || req.includes('all') || req.includes('general')) return { score: 0.9, matched: true };
  if (spec.includes(req) || req.includes(spec)) return { score: 1.0, matched: true };
  if (spec.includes('all systems') || spec.includes('generalist')) return { score: 0.85, matched: true };
  // Partial keyword overlap
  const reqTokens = req.split(/[\s/&_-]+/).filter((t) => t.length > 2);
  const overlap = reqTokens.some((t) => spec.includes(t));
  return overlap ? { score: 0.9, matched: true } : { score: 0.35, matched: false };
}

export async function rankTechniciansForRequest(
  clientLat: number,
  clientLng: number,
  requestedCategory: string,
  excludeTechnicianIds: string[] = []
): Promise<RankedTechnician[]> {
  const [{ data: techs }, { data: locs }] = await Promise.all([
    supabase.from('technicians').select('*').eq('status', 'approved'),
    supabase.from('technician_locations').select('*'),
  ]);

  const locMap = new Map<string, any>();
  (locs || []).forEach((l: any) => locMap.set(l.technician_id, l));

  const ranked: RankedTechnician[] = (techs || [])
    .filter((t: any) => !excludeTechnicianIds.includes(t.id))
    .map((t: any) => {
      const l = locMap.get(t.id);
      const tLat = Number(l?.latitude ?? -1.2921);
      const tLng = Number(l?.longitude ?? 36.8219);
      const radiusKm = Number(l?.service_radius_km ?? 65);
      const distanceKm = haversineKm(clientLat, clientLng, tLat, tLng);
      const etaMinutes = estimateEtaMinutes(distanceKm);

      const rawAvail = (t.availability_status || (l?.is_available === false ? 'offline' : 'online')) as AvailabilityStatus;
      const activeJobs = Number(t.active_jobs ?? 0);
      const rating = Number(t.rating ?? 4.8);
      const totalJobs = Number(t.total_jobs ?? 0);
      const expYears = Number(t.experience_years ?? 4);
      const certs: string[] = Array.isArray(t.certifications) && t.certifications.length > 0
        ? t.certifications
        : ['EPRA Solar Certified'];

      const { score: skillScore, matched: skillMatched } = scoreSkillMatch(t.specialty || '', requestedCategory);
      const proximityScore = Math.max(0.1, 1 - Math.min(distanceKm, 250) / 250);
      const availabilityScore =
        rawAvail === 'online'
          ? Math.max(0.5, 1 - activeJobs * 0.25)
          : rawAvail === 'busy'
          ? 0.3
          : 0.0;
      const reputationScore =
        (Math.min(5, rating) / 5) * 0.7 + Math.min(1, totalJobs / 60) * 0.2 + Math.min(1, expYears / 8) * 0.1;

      const totalScore = Math.round(
        (skillScore * MATCHING_WEIGHTS.skills +
          proximityScore * MATCHING_WEIGHTS.proximity +
          availabilityScore * MATCHING_WEIGHTS.availability +
          reputationScore * MATCHING_WEIGHTS.reputation) *
          100
      );

      return {
        id: t.id,
        name: t.name,
        email: t.email,
        phone: t.phone,
        specialty: t.specialty || 'Solar Specialist',
        certifications: certs,
        experience_years: expYears,
        rating,
        total_jobs: totalJobs,
        active_jobs: activeJobs,
        availability_status: rawAvail,
        city: l?.city || 'Nairobi',
        county: l?.county || 'Nairobi',
        address: l?.address || 'Kenya',
        latitude: tLat,
        longitude: tLng,
        service_radius_km: radiusKm,
        distanceKm,
        etaMinutes,
        matchScore: totalScore,
        skillMatched,
      };
    })
    .filter((t) => t.availability_status !== 'offline' && t.availability_status !== 'temporarily_unavailable')
    .sort((a, b) => b.matchScore - a.matchScore);

  return ranked;
}

export async function dispatchBooking(params: {
  technician: RankedTechnician;
  issueType: string;
  description?: string;
  customerLat: number;
  customerLng: number;
  locationLabel: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}): Promise<{ booking: BookingRecord; clientEmailSent: boolean; technicianEmailSent: boolean; emailError?: string }> {
  const { data: authData } = await supabase.auth.getUser();
  const user = authData?.user;

  const finalId = user?.id || `guest_${Date.now()}`;
  const finalName =
    params.customerName?.trim() ||
    (user?.user_metadata?.name as string) ||
    (params.customerEmail ? params.customerEmail.split('@')[0] : user?.email ? user.email.split('@')[0] : 'KilowattX Client');
  const finalEmail = params.customerEmail?.trim() || user?.email || '';
  const finalPhone = params.customerPhone?.trim() || (user?.user_metadata?.phone as string) || '';

  const bookingId = `bk_${Date.now()}`;
  const now = new Date().toISOString();

  const record: BookingRecord = {
    id: bookingId,
    customer_id: finalId,
    customer_name: finalName,
    customer_email: finalEmail,
    customer_phone: finalPhone,
    service_type: params.issueType,
    description:
      params.description?.trim() ||
      `GIS-dispatched ${params.issueType} request (${params.technician.distanceKm} km away, ETA ~${params.technician.etaMinutes} min).`,
    location: params.locationLabel,
    customer_lat: params.customerLat,
    customer_lng: params.customerLng,
    distance_km: params.technician.distanceKm,
    eta_minutes: params.technician.etaMinutes,
    match_score: params.technician.matchScore,
    status: 'pending',
    dispatch_status: 'offered',
    technician_id: params.technician.id,
    technician_name: params.technician.name,
    technician_email: params.technician.email,
    technician_phone: params.technician.phone,
    offered_technician_ids: [params.technician.id],
    rejected_technician_ids: [],
    created_at: now,
    updated_at: now,
  };

  const { error } = await supabase.from('service_requests').insert(record as any);
  if (error) throw new Error(error.message || 'Failed to create booking.');

  // Trigger real bidirectional emails + attached official receipt + in-app notifications
  let clientEmailSent = false;
  let technicianEmailSent = false;
  let emailError: string | undefined;
  const emailPayload = {
    eventType: 'booking_created',
    bookingId,
    issueType: params.issueType,
    locationAddress: params.locationLabel,
    distanceKm: params.technician.distanceKm,
    etaMinutes: params.technician.etaMinutes,
    technicianId: params.technician.id,
    technicianName: params.technician.name,
    technicianEmail: params.technician.email,
    technicianPhone: params.technician.phone,
    technicianSpecialty: params.technician.specialty,
    technicianRating: params.technician.rating,
    customerId: finalId,
    customerName: finalName,
    customerEmail: finalEmail,
    customerPhone: finalPhone,
    appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowatx-1-nine.vercel.app',
  };

  try {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke('send-booking-lifecycle-email', {
      body: emailPayload,
    });
    clientEmailSent = Boolean(fnData?.clientEmailWithReceiptSent);
    technicianEmailSent = Boolean(fnData?.technicianEmailSent);
    emailError = fnErr?.message || fnData?.clientEmailError || fnData?.technicianEmailError || fnData?.error;
  } catch (e: any) {
    emailError = e?.message || 'Edge function call failed';
  }

  // Automatic fallback to Vercel Node.js SMTP API route if Edge Function didn't deliver
  if (!clientEmailSent && typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/booking-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailPayload),
      });
      if (res.ok) {
        const nodeData = await res.json();
        if (nodeData?.clientEmailWithReceiptSent) {
          clientEmailSent = true;
          emailError = undefined;
        }
        if (nodeData?.technicianEmailSent) {
          technicianEmailSent = true;
        }
      }
    } catch {
      // keep existing emailError
    }
  }

  return { booking: record, clientEmailSent, technicianEmailSent, emailError };
}

export async function acceptBookingAtomic(
  booking: BookingRecord,
  technician: { id: string; name: string; phone?: string }
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('claim_service_request', {
    p_request_id: booking.id,
    p_technician_id: technician.id,
    p_technician_name: technician.name,
  });

  if (error) return { ok: false, error: error.message };
  if (data && data.ok === false) return { ok: false, error: data.error || 'Already claimed' };

  // Persist technician email & phone to the service request for message delivery
  if (typeof window !== 'undefined') {
    const techEmail = booking.technician_email || (technician as any).email;
    const techPhone = technician.phone || booking.technician_phone || '';
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (techEmail) patch.technician_email = techEmail;
    if (techPhone) patch.technician_phone = techPhone;
    if (Object.keys(patch).length > 1) {
      await supabase.from('service_requests').update(patch).eq('id', booking.id);
    }
  }

  // Dual-path email: Edge Function primary, Node.js SMTP fallback for guaranteed delivery
  const acceptEmailPayload = {
    eventType: 'booking_accepted',
    bookingId: booking.id,
    issueType: booking.service_type,
    technicianId: technician.id,
    technicianName: technician.name,
    technicianPhone: technician.phone || '',
    customerId: booking.customer_id,
    customerName: booking.customer_name,
    customerEmail: booking.customer_email,
    newStatus: 'accepted',
    appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowatx-1-nine.vercel.app',
  };

  let emailDelivered = false;
  try {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke('send-booking-lifecycle-email', {
      body: acceptEmailPayload,
    });
    emailDelivered = Boolean(fnData?.clientEmailSent);
    if (!emailDelivered && fnErr) {
      // Edge failed, fall through to Node.js fallback
    }
  } catch {
    // Edge failed, fall through to Node.js fallback
  }

  if (!emailDelivered && typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/booking-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(acceptEmailPayload),
      });
      if (res.ok) {
        const nodeData = await res.json();
        if (nodeData?.clientEmailSent) emailDelivered = true;
      }
    } catch {
      // keep going
    }
  }

  // In-app notification for the client
  await supabase
    .from('notifications')
    .insert({
      id: `notif_${Date.now()}_accept`,
      user_id: booking.customer_id,
      title: `Booking Accepted by ${technician.name}`,
      message: `Your ${booking.service_type} request has been accepted. ${technician.name} will be heading to your location soon.`,
      type: 'success',
      read: false,
      created_at: new Date().toISOString(),
    } as any)
    .then(() => {});

  return { ok: true };
}

export async function rejectAndReassignBooking(
  booking: BookingRecord,
  technicianId: string
): Promise<{ reassignedTo?: string }> {
  const rejected = Array.from(new Set([...(booking.rejected_technician_ids || []), technicianId]));

  // Find next highest-ranked eligible technician
  const candidates = await rankTechniciansForRequest(
    booking.customer_lat ?? -1.2921,
    booking.customer_lng ?? 36.8219,
    booking.service_type,
    rejected
  );

  if (candidates.length > 0) {
    const nextTech = candidates[0];
    await supabase
      .from('service_requests')
      .update({
        technician_id: nextTech.id,
        technician_name: nextTech.name,
        distance_km: nextTech.distanceKm,
        eta_minutes: nextTech.etaMinutes,
        match_score: nextTech.matchScore,
        dispatch_status: 'offered',
        offered_technician_ids: Array.from(new Set([...(booking.offered_technician_ids || []), nextTech.id])),
        rejected_technician_ids: rejected,
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', booking.id);

    await supabase.functions
      .invoke('send-booking-lifecycle-email', {
        body: {
          eventType: 'booking_created',
          bookingId: booking.id,
          issueType: booking.service_type,
          locationAddress: booking.location,
          distanceKm: nextTech.distanceKm,
          etaMinutes: nextTech.etaMinutes,
          technicianId: nextTech.id,
          technicianName: nextTech.name,
          technicianEmail: nextTech.email,
          technicianPhone: nextTech.phone,
          technicianSpecialty: nextTech.specialty,
          technicianRating: nextTech.rating,
          customerId: booking.customer_id,
          customerName: booking.customer_name,
          customerEmail: booking.customer_email,
          customerPhone: booking.customer_phone,
          appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowatx-1-nine.vercel.app',
        },
      })
      .catch(() => {});

    return { reassignedTo: nextTech.name };
  }

  await supabase
    .from('service_requests')
    .update({
      status: 'rejected',
      dispatch_status: 'rejected',
      rejected_technician_ids: rejected,
      updated_at: new Date().toISOString(),
    } as any)
    .eq('id', booking.id);

  return {};
}

export async function updateBookingLifecycle(
  booking: BookingRecord,
  nextStatus: 'en_route' | 'arrived' | 'in_progress' | 'completed',
  technicianPhone?: string
): Promise<void> {
  const now = new Date().toISOString();
  const patch: Record<string, any> = {
    dispatch_status: nextStatus,
    status: nextStatus === 'completed' ? 'completed' : 'in_progress',
    updated_at: now,
  };
  if (nextStatus === 'arrived') patch.arrived_at = now;
  if (nextStatus === 'in_progress') patch.started_at = now;
  if (nextStatus === 'completed') patch.completed_at = now;

  await supabase.from('service_requests').update(patch).eq('id', booking.id);

  if (nextStatus === 'completed' && booking.technician_id) {
    await supabase
      .from('technicians')
      .update({ availability_status: 'online', active_jobs: 0 } as any)
      .eq('id', booking.technician_id);
  }

  await supabase.functions
    .invoke('send-booking-lifecycle-email', {
      body: {
        eventType: 'status_updated',
        bookingId: booking.id,
        issueType: booking.service_type,
        technicianId: booking.technician_id,
        technicianName: booking.technician_name,
        technicianPhone: technicianPhone || '',
        customerId: booking.customer_id,
        customerName: booking.customer_name,
        customerEmail: booking.customer_email,
        newStatus: nextStatus,
        appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowatx-1-nine.vercel.app',
      },
    })
    .catch(() => {});
}

export async function sendBookingMessage(params: {
  serviceRequestId: string;
  senderId: string;
  senderName: string;
  senderRole: 'client' | 'technician' | 'admin';
  recipientId: string;
  recipientEmail?: string;
  recipientName?: string;
  content: string;
}): Promise<BookingMessage> {
  const msg: BookingMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    service_request_id: params.serviceRequestId,
    sender_id: params.senderId,
    sender_name: params.senderName,
    sender_role: params.senderRole === 'admin' ? 'technician' : params.senderRole,
    recipient_id: params.recipientId,
    content: params.content.trim(),
    read: false,
    created_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('booking_messages').insert(msg as any);
  if (error) throw new Error(error.message || 'Failed to send message.');

  // Real-time in-app notification for the recipient
  await supabase
    .from('notifications')
    .insert({
      id: `notif_${Date.now()}_m`,
      user_id: params.recipientId,
      title: `New message from ${params.senderName}`,
      message: params.content.trim().slice(0, 140),
      type: 'info',
      read: false,
      created_at: new Date().toISOString(),
    } as any)
    .then(() => {});

  // Send email to recipient via Node.js SMTP fallback
  if (params.recipientEmail && params.recipientEmail !== 'placeholder.local') {
    try {
      await fetch('/api/booking-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'booking_message',
          toEmail: params.recipientEmail,
          customerName: params.recipientName || params.recipientEmail.split('@')[0],
          senderName: params.senderName,
          message: params.content.trim(),
          serviceRequestId: params.serviceRequestId,
        }),
      });
    } catch {
      // email delivery is non-blocking
    }
  }

  return msg;
}

/* ===================== LIVE TECHNICIAN LOCATION TRACKING ===================== */

export interface TechLocationRecord {
  id: string;
  service_request_id: string;
  technician_id: string;
  technician_name: string;
  latitude: number;
  longitude: number;
  location_label: string;
  eta_minutes: number;
  accuracy?: number;
  source?: string;
  updated_at: string;
}

export async function updateTechnicianLocation(params: {
  serviceRequestId: string;
  technicianId: string;
  technicianName: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
  etaMinutes: number;
  accuracy?: number;
  source?: string;
}): Promise<void> {
  const record: TechLocationRecord = {
    id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    service_request_id: params.serviceRequestId,
    technician_id: params.technicianId,
    technician_name: params.technicianName,
    latitude: params.latitude,
    longitude: params.longitude,
    location_label: params.locationLabel,
    eta_minutes: params.etaMinutes,
    accuracy: params.accuracy,
    source: params.source || 'gps',
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('technician_live_locations').insert(record as any);
  if (error) {
    // Fallback: upsert into service_requests if the live_locations table doesn't exist yet
    await supabase
      .from('service_requests')
      .update({
        tech_current_lat: params.latitude,
        tech_current_lng: params.longitude,
        tech_location_label: params.locationLabel,
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', params.serviceRequestId)
      .then(() => {});
  }
}

export async function notifyClientTechEnRoute(booking: BookingRecord, technicianName: string): Promise<void> {
  const now = new Date().toISOString();
  // In-app notification
  await supabase
    .from('notifications')
    .insert({
      id: `notif_${Date.now()}_enroute`,
      user_id: booking.customer_id,
      title: `${technicianName} is now en route!`,
      message: `Your technician has started traveling to your location. Track their live position in the app now.`,
      type: 'info',
      read: false,
      created_at: now,
    } as any)
    .then(() => {});

  // Email notification with live tracking link
  const emailPayload = {
    eventType: 'technician_en_route',
    bookingId: booking.id,
    issueType: booking.service_type,
    technicianName,
    customerName: booking.customer_name,
    customerEmail: booking.customer_email,
    appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowattx-1-nine.vercel.app',
  };

  let emailSent = false;
  try {
    const { data: fnData } = await supabase.functions.invoke('send-booking-lifecycle-email', { body: emailPayload });
    emailSent = Boolean(fnData?.clientEmailSent);
  } catch {
    // fall through
  }

  if (!emailSent && typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/booking-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailPayload),
      });
      if (res.ok) {
        const nodeData = await res.json();
        if (nodeData?.clientEmailSent) emailSent = true;
      }
    } catch {
      // keep going
    }
  }
}

/* ===================== ADMIN BROADCAST ===================== */

export async function broadcastToAllUsers(message: string, subject?: string): Promise<{
  total: number;
  emailsSent: number;
  notificationsCreated: number;
  errors: string[];
}> {
  const { data: users } = await supabase.from('user_accounts').select('id, name, email');
  const userList = (users || []) as any[];

  let emailsSent = 0;
  let notificationsCreated = 0;
  const errors: string[] = [];

  for (const user of userList) {
    // Create in-app notification
    try {
      const { error: notifErr } = await supabase.from('notifications').insert({
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        user_id: user.id,
        title: subject || 'Announcement from KilowattX',
        message: message.slice(0, 500),
        type: 'info',
        read: false,
        created_at: new Date().toISOString(),
      } as any);
      if (!notifErr) notificationsCreated++;
    } catch {
      errors.push(`Notification failed for ${user.email}`);
    }

    // Send email via Node.js SMTP fallback route
    if (user.email && user.email !== 'placeholder.local') {
      try {
        const res = await fetch('/api/booking-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType: 'admin_broadcast',
            toEmail: user.email,
            customerName: user.name || user.email.split('@')[0],
            message,
            subject: subject || 'Announcement from KilowattX',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.clientEmailSent) emailsSent++;
        }
      } catch {
        errors.push(`Email failed for ${user.email}`);
      }
    }
  }

  return {
    total: userList.length,
    emailsSent,
    notificationsCreated,
    errors,
  };
}
