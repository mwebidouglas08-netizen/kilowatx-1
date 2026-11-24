import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge authorization boundary for the admin dashboard.
 *
 * The admin session cookie is HMAC-signed by /api/admin/login. We validate it
 * here (Web Crypto only — no Node APIs) so /admin/* never renders for an
 * unauthenticated visitor, without relying on the client-side flag.
 */
const ADMIN_COOKIE = 'kwx_admin_session';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [scope, expiresAt, signature] = parts;
  if (scope !== 'admin') return false;

  const expiry = Number(expiresAt);
  if (!Number.isFinite(expiry) || expiry <= Date.now()) return false;

  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return false;

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = /^[0-9a-f]{64}$/i.test(signature)
      ? new Uint8Array((signature.match(/.{2}/g) || []).map((h) => parseInt(h, 16)))
      : base64UrlToBytes(signature);
    return await crypto.subtle.verify(
      'HMAC',
      key,
      toArrayBuffer(sigBytes),
      new TextEncoder().encode(`${scope}.${expiresAt}`)
    );
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith('/admin') || pathname.startsWith('/admin/login')) {
    return NextResponse.next();
  }
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (await isValidSession(token)) {
    return NextResponse.next();
  }
  const loginUrl = new URL('/admin/login', request.url);
  loginUrl.searchParams.set('next', pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/admin/:path*'],
};
