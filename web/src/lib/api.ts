/**
 * Single source of truth for backend URLs.
 * Set NEXT_PUBLIC_API_BASE_URL in .env.local; defaults to the Render deployment.
 */
const FALLBACK_API_BASE = 'https://kilowatx-1.onrender.com';

function resolveBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
  return raw || FALLBACK_API_BASE;
}

export const API_BASE_URL = resolveBase();
export const API_V1 = '/api/v1';
export const apiUrl = (path: string): string =>
  `${API_BASE_URL}${path.startsWith('/api/') ? '' : API_V1}${path.startsWith('/') ? path : `/${path}`}`;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Fetch JSON and throw ApiError with the backend's detail message. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      detail = body.detail || body.error || detail;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(response.status, detail);
  }
  return response.json() as Promise<T>;
}
