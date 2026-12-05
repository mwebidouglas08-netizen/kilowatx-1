'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, Zap, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function initRecovery() {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session) {
          setReady(true);
        }
      } catch {}
    }

    initRecovery();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (mounted && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || session)) {
        setReady(true);
      }
    });

    // Allow form after short hydration window even if event fired early
    const timer = setTimeout(() => {
      if (mounted) setReady(true);
    }, 800);

    return () => {
      mounted = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
      setTimeout(() => {
        router.replace('/dashboard');
      }, 1800);
    } catch (err: any) {
      setError(
        err?.message ||
          'Unable to reset password. Your reset link may have expired — please request a new one from the login page.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#f6f8f3] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#e5e7eb] shadow-sm p-8 sm:p-10">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-olive text-white mb-4 shadow-sm">
            <Zap className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-heading font-bold text-2xl sm:text-3xl text-ink">
            {done ? 'Password Updated!' : 'Set a New Password'}
          </h1>
          <p className="mt-2 text-sm text-[#525252]">
            {done
              ? 'Your KilowattX password has been reset. Redirecting you to your dashboard...'
              : 'Choose a strong password of at least 8 characters for your KilowattX account.'}
          </p>
        </div>

        {done ? (
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 mb-5">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 w-full px-6 py-3.5 rounded-full bg-olive text-white font-bold text-sm hover:bg-olive-deep transition-colors"
            >
              <span>Continue to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="new-password" className="block text-sm font-semibold text-ink mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#d9dfd2] bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-olive focus:border-olive"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-sm font-semibold text-ink mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#d9dfd2] bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-olive focus:border-olive"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !ready}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-olive text-white font-bold text-sm hover:bg-olive-deep transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>

            <p className="text-center text-xs text-[#525252]">
              Remembered your password?{' '}
              <Link href="/login" className="font-bold text-olive hover:underline">
                Back to Sign In
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
