'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { adminMonitorStore } from './adminMonitorStore';
import type { RealtimeChannel } from '@supabase/supabase-js';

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
  const idx = list.findIndex((u) => u.id === user.id);
  if (idx >= 0) list[idx] = user;
  else list.unshift(user);
  saveLocalUsers(list);
}

function removeLocalUser(id: string) {
  saveLocalUsers(loadLocalUsers().filter((u) => u.id !== id));
}

export const authStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  getCurrentUserId(): string | null {
    if (typeof window === 'undefined') return null;
    const session = getSessionFromStorage();
    return session?.user_id || localStorage.getItem(CURRENT_USER_KEY);
  },

  async getCurrentUser(): Promise<UserAccount | null> {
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
    const existing = await this.getUserByEmail(email);
    if (existing) throw new Error('An account with this email already exists.');

    const passwordHash = await hashPassword(password);
    const userId = generateId();
    const now = new Date().toISOString();

    const user: UserAccount = {
      id: userId,
      email,
      name,
      phone,
      role,
      password_hash: passwordHash,
      created_at: now,
    };

    const { error } = await supabase.from('user_accounts').insert(user as any);
    if (error) {
      if (isMissingTableError(error)) {
        console.warn('user_accounts table missing — using local fallback. Run the SQL migration in Supabase.');
        upsertLocalUser(user);
      } else if (error.code === '23505') {
        throw new Error('An account with this email already exists.');
      } else {
        throw error;
      }
    } else {
      upsertLocalUser(user);
    }

    const session = await this.createSession(userId);
    saveSessionToStorage(session);

    const notifId = generateId();
    try {
      await supabase.from('notifications').insert({
        id: notifId,
        user_id: userId,
        title: 'Welcome to KilowattX!',
        message: `Welcome ${name}! Your account is ready.`,
        type: 'success',
        read: false,
        created_at: now,
      } as any);
    } catch {}

    // Fire welcome email (non-blocking)
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://kilowatx-1.onrender.com';
      fetch(`${apiBase}/api/v1/care/email/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to_email: email, name, type: 'household_welcome' }),
      }).catch(() => {});
    } catch {}

    notify();
    adminMonitorStore.logEvent('user_registered', 'info', 'User Registered', `New user ${name} (${email}) has been registered.`, 'user', userId, userId, name).catch(() => {});
    return user;
  },

  async login(email: string, password: string): Promise<UserAccount> {
    const user = await this.getUserByEmail(email);
    if (!user) throw new Error('No account found with this email.');

    const passwordHash = await hashPassword(password);
    if (user.password_hash !== passwordHash) throw new Error('Incorrect password.');

    try {
      await supabase
        .from('user_accounts')
        .update({ last_login: new Date().toISOString() } as any)
        .eq('id', user.id);
    } catch {}

    const session = await this.createSession(user.id);
    saveSessionToStorage(session);
    notify();
    adminMonitorStore.logEvent('admin_action', 'info', 'User Login', `User ${user.name} (${email}) has logged in.`, 'user', user.id, user.id, user.name, { sub_type: 'user_login' }).catch(() => {});
    return user;
  },

  async logout(): Promise<void> {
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

    const { error } = await supabase.from('user_sessions').insert(session as any);
    if (error && !isMissingTableError(error)) {
      console.warn('Session insert failed:', error.message);
    }
    return session;
  },

  async updateProfile(userId: string, patch: Partial<UserAccount>): Promise<void> {
    const { error } = await supabase
      .from('user_accounts')
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq('id', userId);
    if (error) {
      if (isMissingTableError(error)) {
        const user = loadLocalUsers().find((u) => u.id === userId);
        if (user) upsertLocalUser({ ...user, ...patch, updated_at: new Date().toISOString() });
      } else {
        throw error;
      }
    } else {
      const user = loadLocalUsers().find((u) => u.id === userId);
      if (user) upsertLocalUser({ ...user, ...patch, updated_at: new Date().toISOString() });
    }
    notify();
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found.');
    const currentHash = await hashPassword(currentPassword);
    if (user.password_hash !== currentHash) throw new Error('Current password is incorrect.');
    const newHash = await hashPassword(newPassword);
    await this.updateProfile(userId, { password_hash: newHash });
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
    return unsub;
  }, []);

  return { 
    user, 
    loading, 
    login: authStore.login.bind(authStore),
    signup: (params: { name: string; email: string; password: string; phone: string; address?: string }) => {
      return authStore.signup(params.email, params.password, params.name, params.phone);
    },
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
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  return { user, loading };
}
