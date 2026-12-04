'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, AlertCircle, Zap, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email address...');
  const [targetPath, setTargetPath] = useState('/dashboard');

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const type = url.searchParams.get('type');
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const hashType = hashParams.get('type');
        const errorDesc = url.searchParams.get('error_description') || hashParams.get('error_description');

        if (errorDesc) {
          throw new Error(decodeURIComponent(errorDesc.replace(/\+/g, ' ')));
        }

        // If this is a password recovery link, route directly to /reset-password
        if (type === 'recovery' || hashType === 'recovery') {
          if (code) {
            await supabase.auth.exchangeCodeForSession(code);
          }
          router.replace('/reset-password');
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }

        // Wait briefly for Supabase client to hydrate session from URL hash if implicit flow
        let { data } = await supabase.auth.getSession();
        if (!data.session) {
          await new Promise((r) => setTimeout(r, 600));
          const retry = await supabase.auth.getSession();
          data = retry.data;
        }

        if (!data.session?.user) {
          throw new Error('Verification link expired or already used. Please sign in with your email and password.');
        }

        const verifiedUser = data.session.user;
        const role = (verifiedUser.user_metadata?.role as string) || 'household';
        const displayName =
          (verifiedUser.user_metadata?.name as string) ||
          (verifiedUser.user_metadata?.full_name as string) ||
          (verifiedUser.email ? verifiedUser.email.split('@')[0] : 'there');
        const destination =
          role === 'admin' ? '/admin' : role === 'technician' ? '/care/technician' : '/dashboard';

        // Trigger the branded KilowattX Welcome Email immediately after verification (once per user)
        if (verifiedUser.email) {
          const sentKey = `kilowattx_welcome_sent_${verifiedUser.id}`;
          const alreadySent = typeof window !== 'undefined' && localStorage.getItem(sentKey) === '1';
          if (!alreadySent) {
            try {
              localStorage.setItem(sentKey, '1');
            } catch {}
            const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://kilowatx-1.onrender.com';
            fetch(`${apiBase}/api/v1/care/email/notify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to_email: verifiedUser.email,
                name: displayName,
                type: 'household_welcome',
              }),
            }).catch(() => {});
          }
        }

        if (!active) return;
        setTargetPath(destination);
        setStatus('success');
        setMessage('Your email is verified! A welcome email is on its way — taking you to your KilowattX dashboard...');

        setTimeout(() => {
          if (active) router.replace(destination);
        }, 1200);
      } catch (err: any) {
        if (!active) return;
        setStatus('error');
        setMessage(err?.message || 'We could not complete email verification. Please try signing in.');
      }
    }

    handleCallback();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f6f8f3] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#e5e7eb] shadow-sm p-8 sm:p-10 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-olive/10 text-olive mb-6">
          {status === 'verifying' && <Loader2 className="h-7 w-7 animate-spin" />}
          {status === 'success' && <CheckCircle2 className="h-7 w-7 text-emerald-600" />}
          {status === 'error' && <AlertCircle className="h-7 w-7 text-red-600" />}
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1px] text-olive mb-2">
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          <span>KilowattX Account</span>
        </div>

        <h1 className="font-heading font-bold text-2xl text-ink">
          {status === 'verifying' && 'Verifying Your Email'}
          {status === 'success' && 'Welcome to KilowattX!'}
          {status === 'error' && 'Verification Issue'}
        </h1>

        <p className="mt-3 text-sm sm:text-base text-[#525252] leading-relaxed">{message}</p>

        {status === 'success' && (
          <Link
            href={targetPath}
            className="mt-7 inline-flex items-center justify-center gap-2 w-full px-6 py-3.5 rounded-full bg-olive text-white font-bold text-sm hover:bg-olive-deep transition-colors"
          >
            <span>Go to Dashboard Now</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}

        {status === 'error' && (
          <div className="mt-7 flex flex-col gap-3">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 w-full px-6 py-3.5 rounded-full bg-olive text-white font-bold text-sm hover:bg-olive-deep transition-colors"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="text-sm font-semibold text-[#525252] hover:text-ink transition-colors"
            >
              Return to Home
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
