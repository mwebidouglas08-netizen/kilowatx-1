'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, ShieldCheck, Loader2, Wifi } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export interface CallSessionRecord {
  id: string;
  service_request_id: string;
  caller_id: string;
  caller_name: string;
  caller_role: 'client' | 'technician';
  callee_id: string;
  callee_name: string;
  callee_phone?: string;
  caller_phone?: string;
  status: 'ringing' | 'active' | 'ended' | 'declined' | 'missed';
  offer_sdp?: RTCSessionDescriptionInit | null;
  answer_sdp?: RTCSessionDescriptionInit | null;
  caller_candidates?: RTCIceCandidateInit[];
  callee_candidates?: RTCIceCandidateInit[];
  created_at?: string;
}

interface LiveVoiceCallModalProps {
  mode: 'caller' | 'callee';
  session: CallSessionRecord;
  onClose: () => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceCandidatePoolSize: 10,
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
};

export function LiveVoiceCallModal({ mode, session, onClose }: LiveVoiceCallModalProps) {
  const [callState, setCallState] = useState<'initializing' | 'ringing' | 'connecting' | 'active' | 'ended' | 'error'>('initializing');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const appliedCandidatesRef = useRef<Set<string>>(new Set());
  const localCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const remoteDescSetRef = useRef<boolean>(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const endedRef = useRef<boolean>(false);
  const candidateFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const candidateFlushIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptsRef = useRef<number>(0);
  const sessionStatusRef = useRef<string>(session.status);
  const sessionIdRef = useRef<string>(session.id);
  const keepaliveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stabilize onClose — inline arrow functions create new references each render
  // which would tear down the WebRTC connection.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Keep session data in a ref — we must NOT depend on the session object
  // in the WebRTC useEffect, because any new object reference from the parent
  // would tear down and recreate the RTCPeerConnection, ending the call.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
    sessionIdRef.current = session.id;
  }, [session]);

  const peerName = mode === 'caller' ? session.callee_name : session.caller_name;

  const cleanupMedia = useCallback(() => {
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      pcRef.current?.close();
      pcRef.current = null;
    } catch {
      // ignore
    }
  }, []);

  const endCall = useCallback(async () => {
    if (endedRef.current) {
      onCloseRef.current();
      return;
    }
    endedRef.current = true;
    setCallState('ended');
    cleanupMedia();
    // Stop keepalive
    if (keepaliveIntervalRef.current) {
      clearInterval(keepaliveIntervalRef.current);
      keepaliveIntervalRef.current = null;
    }
    // Update status to 'ended' — do NOT delete the row.
    // Deleting the row causes the other participant's realtime DELETE listener
    // and polling to fire, creating a cascading end that can prematurely
    // tear down the call. Keeping the row with status 'ended' is cleaner.
    await supabase
      .from('call_sessions')
      .update({
        status: 'ended',
        ended_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', sessionIdRef.current);
    setTimeout(() => onCloseRef.current(), 500);
  }, [cleanupMedia]);

  // Call duration timer when active
  useEffect(() => {
    if (callState !== 'active') return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [callState]);

  const applyRemoteCandidates = useCallback(async (candidates: RTCIceCandidateInit[] | undefined) => {
    if (!candidates || !Array.isArray(candidates) || !pcRef.current) return;
    for (const cand of candidates) {
      if (!cand || !cand.candidate) continue;
      const key = `${cand.candidate}|${cand.sdpMid}|${cand.sdpMLineIndex}`;
      if (appliedCandidatesRef.current.has(key)) continue;
      appliedCandidatesRef.current.add(key);
      if (remoteDescSetRef.current) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // ignore duplicate/stale candidate
        }
      } else {
        pendingCandidatesRef.current.push(cand);
      }
    }
  }, []);

  const flushPendingCandidates = useCallback(async () => {
    if (!pcRef.current) return;
    while (pendingCandidatesRef.current.length > 0) {
      const c = pendingCandidatesRef.current.shift()!;
      try {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // ignore
      }
    }
  }, []);

  // Persist local ICE candidates to DB (batched)
  const flushLocalCandidates = useCallback(async () => {
    if (localCandidatesRef.current.length === 0) return;
    const field = mode === 'caller' ? 'caller_candidates' : 'callee_candidates';
    await supabase
      .from('call_sessions')
      .update({
        [field]: localCandidatesRef.current,
        updated_at: new Date().toISOString(),
      } as any)
      .eq('id', sessionIdRef.current);
  }, [mode]);

  // Keepalive — periodically touch the call_sessions row so the call stays
  // alive even if ICE candidate exchange pauses. Prevents the other side's
  // polling from thinking the call is dead.
  const startKeepalive = useCallback(() => {
    if (keepaliveIntervalRef.current) return;
    keepaliveIntervalRef.current = setInterval(async () => {
      if (endedRef.current) return;
      if (sessionStatusRef.current !== 'active') return;
      try {
        await supabase
          .from('call_sessions')
          .update({ updated_at: new Date().toISOString() } as any)
          .eq('id', sessionIdRef.current);
      } catch {
        // ignore
      }
    }, 10000); // every 10 seconds
  }, []);

  useEffect(() => {
    let active = true;

    const startWebRTC = async () => {
      try {
        if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
          throw new Error('Your browser does not support live microphone calling. Please use Chrome, Safari, or Edge over HTTPS.');
        }

        const s = sessionRef.current;

        // For the caller, check if the call is already active before creating a new offer.
        if (mode === 'caller') {
          const { data: existingCall } = await supabase
            .from('call_sessions')
            .select('status, answer_sdp, callee_candidates')
            .eq('id', s.id)
            .single();

          if (existingCall && (existingCall.status === 'active' || existingCall.status === 'ringing')) {
            if (existingCall.answer_sdp && pcRef.current && !remoteDescSetRef.current) {
              setCallState('connecting');
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(existingCall.answer_sdp));
              remoteDescSetRef.current = true;
              await flushPendingCandidates();
            }
            if (existingCall.callee_candidates) {
              await applyRemoteCandidates(existingCall.callee_candidates);
            }
            return;
          }
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;

        const pc = new RTCPeerConnection(RTC_CONFIG);
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          const [remoteStream] = event.streams;
          if (remoteAudioRef.current && remoteStream) {
            remoteAudioRef.current.srcObject = remoteStream;
            remoteAudioRef.current.muted = false;
            remoteAudioRef.current.volume = 1.0;
            remoteAudioRef.current.play().then(() => {
              setAudioBlocked(false);
            }).catch(() => {
              setAudioBlocked(true);
              setTimeout(() => {
                if (remoteAudioRef.current) {
                  remoteAudioRef.current.play().then(() => setAudioBlocked(false)).catch(() => {});
                }
              }, 1500);
            });
          }
          setCallState('active');
          startKeepalive();
        };

        pc.oniceconnectionstatechange = () => {
          if (!active) return;
          const st = pc.iceConnectionState;
          if (st === 'connected' || st === 'completed') {
            setCallState('active');
            reconnectAttemptsRef.current = 0;
            startKeepalive();
          } else if (st === 'failed' || st === 'disconnected') {
            if (reconnectAttemptsRef.current < 3) {
              reconnectAttemptsRef.current++;
            } else {
              setErrorMsg('Connection interrupted. Check your internet connection.');
            }
          }
        };

        pc.onicecandidate = async (event) => {
          if (!event.candidate) return;
          localCandidatesRef.current.push(event.candidate.toJSON());
          if (candidateFlushTimerRef.current) {
            clearTimeout(candidateFlushTimerRef.current);
          }
          candidateFlushTimerRef.current = setTimeout(async () => {
            await flushLocalCandidates();
          }, 500);
        };

        if (mode === 'caller') {
          setCallState('ringing');
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);

          // INSERT only if the call doesn't exist yet — do NOT upsert with status: 'ringing'
          const { data: existingRow } = await supabase
            .from('call_sessions')
            .select('id')
            .eq('id', s.id)
            .single();

          if (existingRow) {
            await supabase
              .from('call_sessions')
              .update({
                offer_sdp: offer,
                caller_candidates: localCandidatesRef.current,
                updated_at: new Date().toISOString(),
              } as any)
              .eq('id', s.id);
          } else {
            await supabase.from('call_sessions').insert({
              id: s.id,
              service_request_id: s.service_request_id,
              caller_id: s.caller_id,
              caller_name: s.caller_name,
              caller_role: s.caller_role,
              caller_phone: s.caller_phone || null,
              callee_id: s.callee_id,
              callee_name: s.callee_name,
              callee_phone: s.callee_phone || null,
              status: 'ringing',
              offer_sdp: offer,
              caller_candidates: localCandidatesRef.current,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as any);
          }

          // Notify technician in-app immediately
          await supabase.from('notifications').insert({
            id: `notif_${Date.now()}_call`,
            user_id: s.callee_id,
            title: `Incoming Online Voice Call from ${s.caller_name}`,
            message: `Open your Technician Dashboard now to answer the live voice call.`,
            type: 'info',
            read: false,
            created_at: new Date().toISOString(),
          } as any);

          // Send Web Push notification to wake the callee's device in the background
          const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://azyycklgfzmyxpztqugw.supabase.co');
          await fetch(`${supabaseUrl}/functions/send-call-push-notification`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callId: s.id,
              callerName: s.caller_name,
              calleeId: s.callee_id,
              calleeName: s.callee_name,
              serviceRequestId: s.service_request_id,
            }),
          }).catch((err) => console.warn('Call push notification failed:', err));
        } else {
          // Callee (Technician answering)
          setCallState('connecting');
          const { data: latest } = await supabase
            .from('call_sessions')
            .select('*')
            .eq('id', s.id)
            .single();

          const offerSdp = (latest?.offer_sdp || s.offer_sdp) as RTCSessionDescriptionInit | null;
          if (!offerSdp) {
            throw new Error('Call offer is no longer available.');
          }

          await pc.setRemoteDescription(new RTCSessionDescription(offerSdp));
          remoteDescSetRef.current = true;
          await flushPendingCandidates();

          if (latest?.caller_candidates) {
            await applyRemoteCandidates(latest.caller_candidates);
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          await supabase
            .from('call_sessions')
            .update({
              status: 'active',
              answer_sdp: answer,
              callee_candidates: localCandidatesRef.current,
              started_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as any)
            .eq('id', s.id);
        }

        // Periodic candidate flush
        candidateFlushIntervalRef.current = setInterval(async () => {
          await flushLocalCandidates();
        }, 1000);
      } catch (err: any) {
        if (!active) return;
        setCallState('error');
        setErrorMsg(err?.message || 'Unable to start live voice call. Please allow microphone access.');
      }
    };

    startWebRTC();

    const syncFromSessionRow = async (updated: CallSessionRecord) => {
      if (!updated) return;
      sessionStatusRef.current = updated.status;

      if (updated.status === 'ended' || updated.status === 'declined' || updated.status === 'missed') {
        endedRef.current = true;
        setCallState('ended');
        cleanupMedia();
        if (keepaliveIntervalRef.current) {
          clearInterval(keepaliveIntervalRef.current);
          keepaliveIntervalRef.current = null;
        }
        setTimeout(() => onCloseRef.current(), 800);
        return;
      }

      if (mode === 'caller' && updated.answer_sdp && pcRef.current && !remoteDescSetRef.current) {
        setCallState('connecting');
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(updated.answer_sdp));
        remoteDescSetRef.current = true;
        await flushPendingCandidates();
      }

      if (mode === 'caller' && updated.callee_candidates) {
        await applyRemoteCandidates(updated.callee_candidates);
      } else if (mode === 'callee' && updated.caller_candidates) {
        await applyRemoteCandidates(updated.caller_candidates);
      }
    };

    // Realtime signaling listener on call_sessions
    const channel = supabase
      .channel(`webrtc-call-${sessionIdRef.current}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'call_sessions', filter: `id=eq.${sessionIdRef.current}` },
        async (payload) => {
          await syncFromSessionRow(payload.new as CallSessionRecord);
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'call_sessions', filter: `id=eq.${sessionIdRef.current}` },
        () => {
          endedRef.current = true;
          setCallState('ended');
          cleanupMedia();
          if (keepaliveIntervalRef.current) {
            clearInterval(keepaliveIntervalRef.current);
            keepaliveIntervalRef.current = null;
          }
          setTimeout(() => onCloseRef.current(), 500);
        }
      )
      .subscribe();

    // 1.5-second polling fallback for mobile & laptop network reliability
    const pollSignaling = setInterval(async () => {
      if (endedRef.current) return;
      const { data } = await supabase.from('call_sessions').select('*').eq('id', sessionIdRef.current).single();
      if (data) {
        await syncFromSessionRow(data as CallSessionRecord);
      } else {
        // Call session was deleted — end the call
        endedRef.current = true;
        setCallState('ended');
        cleanupMedia();
        if (keepaliveIntervalRef.current) {
          clearInterval(keepaliveIntervalRef.current);
          keepaliveIntervalRef.current = null;
        }
        setTimeout(() => onCloseRef.current(), 500);
      }
    }, 1500);

    return () => {
      active = false;
      if (candidateFlushTimerRef.current) clearTimeout(candidateFlushTimerRef.current);
      if (candidateFlushIntervalRef.current) clearInterval(candidateFlushIntervalRef.current);
      clearInterval(pollSignaling);
      if (keepaliveIntervalRef.current) clearInterval(keepaliveIntervalRef.current);
      supabase.removeChannel(channel);
      // Do NOT tear down media on cleanup if the call is still active.
      // The cleanup runs on every effect re-run and unmount. If the call is
      // active and the user didn't end it, we should keep the connection alive.
      // Only clean up media if the call was ended or errored.
      if (endedRef.current || callState === 'error') {
        cleanupMedia();
      }
    };
    // Dependencies: only stable values. session is accessed via sessionRef.
  }, [applyRemoteCandidates, cleanupMedia, flushPendingCandidates, flushLocalCandidates, mode, startKeepalive]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Live Online Voice Call with ${peerName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#141e11] via-[#1f2d18] to-[#2b3b22] text-white border border-white/15 shadow-2xl overflow-hidden">
        <div className="p-7 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-bold uppercase tracking-wider text-[#c8e2a8] mb-5">
            <ShieldCheck className="w-3.5 h-3.5" />
            KilowattX Live Encrypted Voice Call
          </div>

          <div className="mx-auto w-20 h-20 rounded-full bg-[#3d4b2e] border-2 border-[#c8e2a8]/60 flex items-center justify-center mb-4 shadow-lg">
            {callState === 'ringing' || callState === 'initializing' || callState === 'connecting' ? (
              <Phone className="w-9 h-9 text-[#c8e2a8] animate-pulse" />
            ) : callState === 'active' ? (
              <Wifi className="w-9 h-9 text-emerald-300" />
            ) : (
              <Volume2 className="w-9 h-9 text-emerald-300" />
            )}
          </div>

          <h3 className="text-2xl font-bold tracking-tight">{peerName}</h3>
          <p className="text-sm text-white/75 mt-1">
            {callState === 'initializing' && 'Requesting microphone access...'}
            {callState === 'ringing' && 'Ringing — waiting for answer...'}
            {callState === 'connecting' && 'Connecting live peer-to-peer audio...'}
            {callState === 'active' && `Connected · ${formatDuration(elapsedSec)}`}
            {callState === 'ended' && 'Call ended'}
            {callState === 'error' && 'Could not connect call'}
          </p>

          {(callState === 'initializing' || callState === 'connecting') && (
            <div className="mt-3 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#c8e2a8]" />
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-xs text-red-100">
              {errorMsg}
            </div>
          )}

          {audioBlocked && (
            <button
              type="button"
              onClick={() => {
                if (remoteAudioRef.current) {
                  remoteAudioRef.current.muted = false;
                  remoteAudioRef.current.volume = 1.0;
                  remoteAudioRef.current.play().then(() => setAudioBlocked(false)).catch(() => {});
                }
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md"
            >
              Tap to Enable Speaker Audio
            </button>
          )}

          {/* Remote audio element — in the DOM but visually hidden with CSS.
              IMPORTANT: Do NOT use left:-9999 — browsers may not play audio for elements
              positioned outside the viewport. Use opacity:0 and pointer-events:none instead. */}
          <audio
            ref={remoteAudioRef}
            autoPlay
            playsInline
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              opacity: 0,
              pointerEvents: 'none',
              border: 0,
              padding: 0,
              margin: 0,
            }}
          />

          {/* NO phone link — calls are ONLY online WebRTC as required. */}

          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={toggleMute}
              disabled={callState !== 'active' && callState !== 'ringing'}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                muted ? 'bg-amber-500 text-white' : 'bg-white/15 hover:bg-white/25 text-white'
              } disabled:opacity-40`}
              title={muted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            <button
              type="button"
              onClick={endCall}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition-all"
              title="End call"
            >
              <PhoneOff className="w-7 h-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LiveVoiceCallModal;
