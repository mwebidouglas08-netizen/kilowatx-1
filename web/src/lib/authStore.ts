'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { adminMonitorStore } from './adminMonitorStore';
import type { RealtimeChannel, User as SupabaseUser } from '@supabase/supabase-js';

export type UserRole = 'household' | 'technician' | 'admin';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  password_hash: string;
  avatar_url?: string;
  preferred_currency?: string;
  created_at: string;
  updated_at?: string;
  last_login?: string;
  emailConfirmationRequired?: boolean;
}

export interface UserSession {
  id: string;
  user_id: string;
  token: string;
  created_at: string;
  expires_at: string;
  user_agent?: string;
}

const SESSION_KEY = 'kilowattx_session';
const CURRENT_USER_KEY = 'kilowattx_current_user_id';
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function generateId(): string {
  return `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateToken(): string {
  const array = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < 32; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function isNetworkFetchError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('fetch failed')
  );
}

function formatAuthError(err: any, fallback: string): Error {
  if (isNetworkFetchError(err)) {
    return new Error(
      'Unable to reach the authentication server right now. Please verify the Supabase project is active and check your internet connection.'
    );
  }
  const msg = String(err?.message || '');
  if (msg.toLowerCase().includes('email not confirmed')) {
    return new Error('Please check your email inbox and click the confirmation link before signing in.');
  }
  if (msg.toLowerCase().includes('invalid login credentials')) {
    return new Error('Invalid email or password. Please check your credentials and try again.');
  }
  if (msg.toLowerCase().includes('user already registered')) {
    return new Error('An account with this email already exists. Please sign in instead.');
  }
  return new Error(msg || fallback);
}

function getAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://kilowatx-1-nine.vercel.app';
}

function mapSupabaseUser(sbUser: SupabaseUser): UserAccount {
  const meta = (sbUser.user_metadata || {}) as Record<string, any>;
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    name: meta.name || meta.full_name || (sbUser.email ? sbUser.email.split('@')[0] : 'User'),
    phone: meta.phone || sbUser.phone || '',
    role: (meta.role as UserRole) || 'household',
    password_hash: '',
    avatar_url: meta.avatar_url,
    created_at: sbUser.created_at || new Date().toISOString(),
    last_login: new Date().toISOString(),
  };
}

function getSessionFromStorage(): UserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: UserSession = JSON.parse(raw);
    if (new Date(session.expires_at) < new Date()) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(CURRENT_USER_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function saveSessionToStorage(session: UserSession) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(CURRENT_USER_KEY, session.user_id);
  } catch {}
}

function clearSessionStorage() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
  } catch {}
}

function isMissingTableError(err: any): boolean {
  const msg = (err?.message || '') + (err?.details || '') + (err?.hint || '');
  return err?.code === '42P01' || msg.includes('Could not find the table') || msg.includes('schema cache');
}

function loadLocalUsers(): UserAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('kilowattx_user_accounts_local');
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {}
  return [];
}

function saveLocalUsers(list: UserAccount[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('kilowattx_user_accounts_local', JSON.stringify(list));
  } catch {}
}

function upsertLocalUser(user: UserAccount) {
  const list = loadLocalUsers();
  const idx = list.findIndex((u) => u.id === user.id || u.email === user.email);
  if (idx >= 0) list[idx] = user;
  else list.unshift(user);
  saveLocalUsers(list);
}

export const authStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getCurrentUserId(): string | null {
    if (typeof window === 'undefined') return null;
    const session = getSessionFromStorage();
    return session?.user_id || localStorage.getItem(CURRENT_USER_KEY);
  },

  async getCurrentUser(): Promise<UserAccount | null> {
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user) {
        const mapped = mapSupabaseUser(authData.user);
        upsertLocalUser(mapped);
        return mapped;
      }
    } catch {}

    const userId = this.getCurrentUserId();
    if (!userId) return null;

    try {
      const { data, error } = await supabase
        .from('user_accounts')
        .select('*')
        .eq('id', userId)
        .single();
      if (!error && data) return data as UserAccount;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocalUsers().find((u) => u.id === userId) || null;
  },

  async getSession(): Promise<UserSession | null> {
    return getSessionFromStorage();
  },

  async signup(
    email: string,
    password: string,
    name: string,
    phone: string,
    role: UserRole = 'household'
  ): Promise<UserAccount> {
    const cleanEmail = email.trim().toLowerCase();
    const now = new Date().toISOString();

    let authData: any;
    try {
      const res = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${getAppOrigin()}/auth/callback`,
          data: {
            name: name.trim(),
            full_name: name.trim(),
            phone: phone.trim(),
            role,
          },
        },
      });
      if (res.error) throw res.error;
      authData = res.data;
    } catch (err: any) {
      throw formatAuthError(err, 'Signup failed. Please try again.');
    }

    const sbUser = authData?.user as SupabaseUser | null;
    // Supabase returns an obfuscated user with empty identities[] when the email is already registered
    if (sbUser && Array.isArray((sbUser as any).identities) && (sbUser as any).identities.length === 0) {
      throw new Error('An account with this email already exists. Please sign in or use Forgot Password.');
    }

    const userId = sbUser?.id || generateId();
    const passwordHash = await hashPassword(password);
    const emailConfirmationRequired = Boolean(sbUser && !authData?.session);

    const user: UserAccount = {
      id: userId,
      email: cleanEmail,
      name: name.trim(),
      phone: phone.trim(),
      role,
      password_hash: passwordHash,
      created_at: sbUser?.created_at || now,
      emailConfirmationRequired,
    };

    // Sync profile to user_accounts table (best-effort; Supabase Auth is source of truth)
    try {
      await supabase.from('user_accounts').upsert(
        {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          password_hash: user.password_hash,
          created_at: user.created_at,
        } as any,
        { onConflict: 'id' }
      );
    } catch {}

    upsertLocalUser(user);

    if (authData?.session) {
      const session: UserSession = {
        id: generateId(),
        user_id: userId,
        token: authData.session.access_token || generateToken(),
        created_at: now,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      };
      saveSessionToStorage(session);
    }

    // Best-effort in-app welcome notification
    try {
      await supabase.from('notifications').insert({
        id: generateId(),
        user_id: userId,
        title: 'Welcome to KilowattX!',
        message: `Welcome ${name.trim()}! Your account is ready.`,
        type: 'success',
        read: false,
        created_at: now,
      } as any);
    } catch {}

    // Send branded KilowattX Welcome Email via Supabase Edge Function immediately on signup
    try {
      const sentKey = `kilowattx_welcome_sent_${userId}`;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(sentKey, '1');
        } catch {}
      }
      supabase.functions
        .invoke('send-welcome-email', {
          body: {
            email: cleanEmail,
            name: name.trim(),
            appUrl: getAppOrigin(),
          },
        })
        .catch(() => {});
    } catch {}

    notify();
    adminMonitorStore
      .logEvent(
        'user_registered',
        'info',
        'User Registered',
        `New user ${name.trim()} (${cleanEmail}) has been registered.`,
        'user',
        userId,
        userId,
        name.trim()
      )
      .catch(() => {});
    return user;
  },

  async login(email: string, password: string): Promise<UserAccount> {
    const cleanEmail = email.trim().toLowerCase();

    let authData: any;
    try {
      const res = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (res.error) throw res.error;
      authData = res.data;
    } catch (err: any) {
      throw formatAuthError(err, 'Invalid email or password. Please try again.');
    }

    const sbUser = authData?.user as SupabaseUser;
    const user = mapSupabaseUser(sbUser);
    upsertLocalUser(user);

    const session: UserSession = {
      id: generateId(),
      user_id: user.id,
      token: authData?.session?.access_token || generateToken(),
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };
    saveSessionToStorage(session);

    try {
      await supabase
        .from('user_accounts')
        .update({ last_login: new Date().toISOString() } as any)
        .eq('id', user.id);
    } catch {}

    notify();
    adminMonitorStore
      .logEvent(
        'admin_action',
        'info',
        'User Login',
        `User ${user.name} (${cleanEmail}) has logged in.`,
        'user',
        user.id,
        user.id,
        user.name,
        { sub_type: 'user_login' }
      )
      .catch(() => {});
    return user;
  },

  async resetPassword(email: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${getAppOrigin()}/reset-password`,
      });
      if (error) throw error;
    } catch (err: any) {
      throw formatAuthError(err, 'Unable to send password reset email.');
    }
  },

  async resendVerificationEmail(email: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: `${getAppOrigin()}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      throw formatAuthError(err, 'Unable to resend verification email.');
    }
  },

  async logout(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch {}
    const session = getSessionFromStorage();
    if (session) {
      try {
        await supabase.from('user_sessions').delete().eq('id', session.id);
      } catch {}
    }
    clearSessionStorage();
    notify();
  },

  async autoLogin(): Promise<UserAccount | null> {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) {
        const user = mapSupabaseUser(data.session.user);
        upsertLocalUser(user);
        saveSessionToStorage({
          id: generateId(),
          user_id: user.id,
          token: data.session.access_token || generateToken(),
          created_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        });
        return user;
      }
    } catch {}

    const session = getSessionFromStorage();
    if (!session) return null;
    const user = await this.getCurrentUser();
    if (!user) {
      clearSessionStorage();
      return null;
    }
    return user;
  },

  async getUserByEmail(email: string): Promise<UserAccount | null> {
    try {
      const { data, error } = await supabase
        .from('user_accounts')
        .select('*')
        .eq('email', email)
        .single();
      if (!error && data) return data as UserAccount;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocalUsers().find((u) => u.email === email) || null;
  },

  async getUserById(id: string): Promise<UserAccount | null> {
    try {
      const { data, error } = await supabase
        .from('user_accounts')
        .select('*')
        .eq('id', id)
        .single();
      if (!error && data) return data as UserAccount;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return loadLocalUsers().find((u) => u.id === id) || null;
  },

  async createSession(userId: string): Promise<UserSession> {
    const session: UserSession = {
      id: generateId(),
      user_id: userId,
      token: generateToken(),
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };

    try {
      const { error } = await supabase.from('user_sessions').insert(session as any);
      if (error && !isMissingTableError(error)) {
        console.warn('Session insert failed:', error.message);
      }
    } catch {}
    return session;
  },

  async updateProfile(userId: string, patch: Partial<UserAccount>): Promise<void> {
    try {
      await supabase.auth.updateUser({
        data: {
          ...(patch.name ? { name: patch.name, full_name: patch.name } : {}),
          ...(patch.phone ? { phone: patch.phone } : {}),
        },
      });
    } catch {}

    try {
      const { error } = await supabase
        .from('user_accounts')
        .update({ ...patch, updated_at: new Date().toISOString() } as any)
        .eq('id', userId);
      if (error && !isMissingTableError(error)) {
        throw error;
      }
    } catch (err) {
      if (!isNetworkFetchError(err)) throw err;
    }

    const existing = loadLocalUsers().find((u) => u.id === userId) || (await this.getCurrentUser());
    if (existing) upsertLocalUser({ ...existing, ...patch, updated_at: new Date().toISOString() });

    // Send account update notification email via Supabase Edge Function (non-blocking)
    const targetEmail = patch.email || existing?.email;
    if (targetEmail) {
      const fieldLabels: Record<string, string> = {
        name: 'Full Name',
        phone: 'Phone Number',
        email: 'Email Address',
        preferred_currency: 'Preferred Currency',
        avatar_url: 'Profile Photo',
      };
      const changedFields = Object.keys(patch)
        .filter((k) => k !== 'updated_at' && k !== 'last_login' && (patch as any)[k] !== undefined)
        .map((k) => fieldLabels[k] || k);

      supabase.functions
        .invoke('send-account-update-email', {
          body: {
            email: targetEmail,
            name: patch.name || existing?.name || targetEmail.split('@')[0],
            changedFields: changedFields.length > 0 ? changedFields : ['Account Profile'],
            updatedAt: new Date().toUTCString(),
            appUrl: getAppOrigin(),
          },
        })
        .catch(() => {});
    }

    notify();
  },

  async changePassword(_userId: string, _currentPassword: string, newPassword: string): Promise<void> {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    } catch (err: any) {
      throw formatAuthError(err, 'Unable to update password.');
    }

    const currentUser = await this.getCurrentUser();
    if (currentUser?.email) {
      supabase.functions
        .invoke('send-account-update-email', {
          body: {
            email: currentUser.email,
            name: currentUser.name || currentUser.email.split('@')[0],
            changedFields: ['Account Password'],
            updatedAt: new Date().toUTCString(),
            appUrl: getAppOrigin(),
          },
        })
        .catch(() => {});
    }
  },

  async hasRole(userId: string, role: UserRole): Promise<boolean> {
    const user = await this.getUserById(userId);
    return user?.role === role;
  },

  async isAdmin(): Promise<boolean> {
    const userId = this.getCurrentUserId();
    if (!userId) return false;
    return this.hasRole(userId, 'admin');
  },

  async isTechnician(): Promise<boolean> {
    const userId = this.getCurrentUserId();
    if (!userId) return false;
    return this.hasRole(userId, 'technician');
  },
};

export function useAuthStore() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authStore.autoLogin().then((u) => {
      setUser(u);
      setLoading(false);
    });
    const unsub = authStore.subscribe(() => {
      authStore.getCurrentUser().then(setUser);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(mapSupabaseUser(session.user));
      } else {
        setUser(null);
      }
    });
    return () => {
      unsub();
      subscription.unsubscribe();
    };
  }, []);

  return {
    user,
    loading,
    login: authStore.login.bind(authStore),
    signup: (params: { name: string; email: string; password: string; phone: string; address?: string }) => {
      return authStore.signup(params.email, params.password, params.name, params.phone);
    },
    resetPassword: authStore.resetPassword.bind(authStore),
    resendVerificationEmail: authStore.resendVerificationEmail.bind(authStore),
    logout: authStore.logout.bind(authStore),
  };
}

export function useRealtimeAuthUser(userId: string | null) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setUser(null);
      setLoading(false);
      return;
    }
    authStore.getUserById(userId).then((u) => {
      setUser(u);
      setLoading(false);
    });
    const channel: RealtimeChannel = supabase
      .channel(`auth-user-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_accounts', filter: `id=eq.${userId}` },
        async () => {
          const updated = await authStore.getUserById(userId);
          setUser(updated);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { user, loading };
}
