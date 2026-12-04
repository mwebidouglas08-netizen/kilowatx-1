'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, Loader2, User, Phone, Zap, LogIn, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/lib/authStore';

type View = 'signin' | 'signup';

const AUTH_HERO_BG =
  'https://images.pexels.com/photos/1599819/pexels-photo-1599819.jpeg?auto=compress&cs=tinysrgb&w=800';

function CardNav({ view, onSelect }: { view: View; onSelect: (v: View) => void }) {
  return (
    <ul className="card-nav">
      <li>
        <span className="card-logo">
          <Zap className="h-5 w-5" />
        </span>
        <span className="active-bar" aria-hidden="true" />
      </li>
      <li>
        <button
          type="button"
          className={`signin ${view === 'signin' ? 'active' : ''}`}
          onClick={() => onSelect('signin')}
          aria-pressed={view === 'signin'}
        >
          <LogIn className="h-4 w-4" />
          <span>Sign In</span>
        </button>
      </li>
      <li>
        <button
          type="button"
          className={`signup ${view === 'signup' ? 'active' : ''}`}
          onClick={() => onSelect('signup')}
          aria-pressed={view === 'signup'}
        >
          <UserPlus className="h-4 w-4" />
          <span>Sign Up</span>
        </button>
      </li>
    </ul>
  );
}

function Hero({ variant, title, subtitle }: { variant: View; title: string; subtitle: string }) {
  return (
    <div className={`card-hero-content ${variant}`}>
      <h2>{title}</h2>
      <h3>{subtitle}</h3>
      <Link className="terms" href="/terms">
        Terms &amp; Conditions
      </Link>
    </div>
  );
}

function SignInForm({ onSwitch }: { onSwitch: () => void }) {
  const router = useRouter();
  const { login, resetPassword, loading } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Enter your email address first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setNotice(`Password reset email sent to ${email.trim()}. Check your inbox.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="signin" onSubmit={handleSubmit}>
      {error && <p className="form-error">{error}</p>}
      {notice && (
        <p className="mb-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800">
          {notice}
        </p>
      )}
      <label htmlFor="auth-signin-email">Email</label>
      <div className="field">
        <input
          id="auth-signin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="youremail@gmail.com"
          autoComplete="email"
        />
        <Mail className="h-4 w-4" />
      </div>
      <label htmlFor="auth-signin-password">Password</label>
      <div className="field">
        <input
          id="auth-signin-password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••••••••"
          autoComplete="current-password"
        />
        <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <div className="row">
        <label className="remember">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember
        </label>
        <button type="button" className="link" onClick={handleForgotPassword}>
          Forgot password?
        </button>
      </div>
      <button type="submit" className="submit" disabled={submitting || loading}>
        {submitting || loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
          </>
        ) : (
          'Sign In'
        )}
      </button>
      <p className="alt">
        Or sign in with
      </p>
      <div className="social">
        <button type="button" aria-label="Sign in with Google">
          <span className="g">G</span>
        </button>
        <button type="button" aria-label="Sign in with Facebook">
          <span className="fb">f</span>
        </button>
        <button type="button" aria-label="Sign in with Apple">
          <span className="apple"></span>
        </button>
      </div>
      <p>
        Don&apos;t have an account?{' '}
        <button type="button" className="link" onClick={onSwitch}>
          Sign Up
        </button>
      </p>
    </form>
  );
}

function SignUpForm({ onSwitch }: { onSwitch: () => void }) {
  const router = useRouter();
  const { signup, resendVerificationEmail, loading } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email.trim()) return;
    setError('');
    setResending(true);
    try {
      await resendVerificationEmail(email.trim());
      setNotice(`Verification email resent to ${email.trim()}. Please check your inbox and spam folder.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in name, email and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Invalid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await signup({ name: name.trim(), email: email.trim(), password, phone: phone.trim(), address: '' });
      if (created.emailConfirmationRequired) {
        setNotice(`Account created! We sent a verification email to ${email.trim()}. Please check your inbox and click the link to sign in.`);
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err?.message || 'Signup failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="signup" onSubmit={handleSubmit}>
      {error && <p className="form-error">{error}</p>}
      {notice && (
        <div className="mb-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-xs font-medium text-emerald-800 space-y-1.5">
          <p>{notice}</p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="underline font-bold text-emerald-900 hover:text-emerald-700 disabled:opacity-50"
          >
            {resending ? 'Resending...' : 'Resend verification email'}
          </button>
        </div>
      )}
      <label htmlFor="auth-signup-name">Full name</label>
      <div className="field">
        <input
          id="auth-signup-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="John Kamau"
          autoComplete="name"
        />
        <User className="h-4 w-4" />
      </div>
      <label htmlFor="auth-signup-email">Email</label>
      <div className="field">
        <input
          id="auth-signup-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="youremail@gmail.com"
          autoComplete="email"
        />
        <Mail className="h-4 w-4" />
      </div>
      <label htmlFor="auth-signup-phone">Phone <span className="opt">(optional)</span></label>
      <div className="field">
        <input
          id="auth-signup-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+254 700 000 000"
          autoComplete="tel"
        />
        <Phone className="h-4 w-4" />
      </div>
      <label htmlFor="auth-signup-password">Password</label>
      <div className="field">
        <input
          id="auth-signup-password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 8 characters"
          autoComplete="new-password"
        />
        <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <button type="submit" className="submit" disabled={submitting || loading}>
        {submitting || loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
          </>
        ) : (
          'Create Account'
        )}
      </button>
      <p>
        Already have an account?{' '}
        <button type="button" className="link" onClick={onSwitch}>
          Sign In
        </button>
      </p>
    </form>
  );
}

export function AuthCard({ defaultView = 'signin' }: { defaultView?: View }) {
  const [view, setView] = useState<View>(defaultView);

  return (
    <div className="auth-wrap">
      <div className={`card ${view}`}>
        <CardNav view={view} onSelect={setView} />
        <div className="card-hero">
          <div className="card-hero-bg" aria-hidden="true" />
          <div className="card-hero-inner">
            <Hero variant="signin" title="Welcome back" subtitle="Please enter your credentials" />
            <Hero variant="signup" title="Join us today" subtitle="Creating an account is quick" />
          </div>
        </div>
        <div className="card-form">
          <div className="forms">
            <SignInForm onSwitch={() => setView('signup')} />
            <SignUpForm onSwitch={() => setView('signin')} />
          </div>
        </div>
      </div>
      <p className="auth-note">
        <Lock className="h-3 w-3" /> Secured by KilowattX · M-Pesa & escrow protected
      </p>
    </div>
  );
}
