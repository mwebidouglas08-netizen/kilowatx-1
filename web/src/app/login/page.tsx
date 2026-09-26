'use client';

import Link from 'next/link';
import { Wrench } from 'lucide-react';
import { AuthCard } from '@/components/AuthCard';

const AUTH_BG =
  'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=1920&h=1080&dpr=1';

export default function LoginPage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10 overflow-hidden bg-[#07152f]">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${AUTH_BG}")` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07152f]/85 via-[#07152f]/70 to-[#07152f]/90" aria-hidden="true" />
      <div className="relative w-full flex flex-col items-center">
        <AuthCard defaultView="signin" />
        <div className="mt-6 w-full max-w-[680px]">
          <Link
            href="/care/technician/login"
            className="flex items-center gap-3 bg-white/95 backdrop-blur px-4 py-3 rounded-2xl border border-white/20 shadow-lg hover:shadow-xl transition-shadow"
          >
            <span className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-amber-600" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-gray-900">Technician?</span>
              <span className="block text-xs text-gray-500">Login here</span>
            </span>
          </Link>
        </div>
        <p className="text-center text-white/40 text-xs mt-6">
          © {new Date().getFullYear()} KilowattX. All rights reserved.
        </p>
      </div>
    </div>
  );
}
