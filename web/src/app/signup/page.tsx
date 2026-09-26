'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';

export default function SignupPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: '#eef1f6' }}>
      <AuthCard defaultView="signup" />
      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold" style={{ color: '#3cafd1' }}>
          Sign in
        </Link>
      </p>
      <p className="text-center text-gray-400 text-xs mt-4">
        © {new Date().getFullYear()} KilowattX. All rights reserved.
      </p>
    </div>
  );
}
