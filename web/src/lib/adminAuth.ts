'use client';

/**
 * Client-side admin session handling.
 *
 * SECURITY: credentials are NEVER checked in the browser. The password is
 * verified server-side by /api/admin/login (constant-time, env-provided
 * ADMIN_USERNAME/ADMIN_PASSWORD with no default), which issues an httpOnly,
 * signed session cookie. This module only tracks whether that cookie-backed
 * session exists, and the server re-validates it on every request.
 */

const SESSION_HINT_KEY = 'kilowattx_admin_session';

export const login = async (username: string, password: string): Promise<boolean> => {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) return false;
    if (typeof window !== 'undefined') {
      localStorage.setItem(SESSION_HINT_KEY, 'authenticated');
    }
    return true;
  } catch {
    return false;
  }
};

export const logout = async (): Promise<void> => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(SESSION_HINT_KEY);
  }
  try {
    await fetch('/api/admin/logout', { method: 'POST' });
  } catch {
    /* cookie is cleared server-side when reachable */
  }
};

/**
 * UI-side hint only. Never use this as the sole authorization gate — the
 * /admin layout performs a server-side cookie check and redirects otherwise.
 */
export const isAuthenticated = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SESSION_HINT_KEY) === 'authenticated';
};
