'use client';

import Link from 'next/link';
import { Wrench } from 'lucide-react';
import { AuthCard } from '@/components/AuthCard';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10" style={{ background: '#eef1f6' }}>
      <AuthCard defaultView="signin" />
      <div className="mt-6">
        <Link
          href="/care/technician/login"
          className="flex items-center gap-3 bg-white px-4 py-3 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
        >
          <span className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
            <Wrench className="w-5 h-5 text-amber-600" />
          </span>
          <span>
            <span className="block text-sm font-semibold text-gray-900">Technician?</span>
            <span className="block text-xs text-gray-500">Login here</span>
          </span>
        </Link>
      </div>
      <p className="text-center text-gray-400 text-xs mt-6">
        © {new Date().getFullYear()} KilowattX. All rights reserved.
      </p>
    </div>
  );
}
