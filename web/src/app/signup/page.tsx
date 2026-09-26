'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';

const AUTH_BG =
  'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=1920&h=1080&dpr=1';

export default function SignupPage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10 overflow-hidden bg-[#07152f]">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${AUTH_BG}")` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07152f]/85 via-[#07152f]/70 to-[#07152f]/90" aria-hidden="true" />
      <div className="relative w-full flex flex-col items-center">
        <AuthCard defaultView="signup" />
        <p className="mt-6 text-center text-sm text-white/70">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-white hover:underline">
            Sign in
          </Link>
        </p>
        <p className="text-center text-white/40 text-xs mt-4">
          © {new Date().getFullYear()} KilowattX. All rights reserved.
        </p>
      </div>
    </div>
  );
}
