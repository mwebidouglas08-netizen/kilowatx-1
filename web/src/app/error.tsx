'use client';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="bg-red-50 p-3 rounded-2xl mb-6"><AlertTriangle className="h-10 w-10 text-red-500" /></div>
      <h1 className="text-3xl font-extrabold text-gray-900 mb-3">Something went wrong</h1>
      <p className="text-gray-600 max-w-md mb-8">An unexpected error occurred. Please try again or return to the home page.</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={reset} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition">Try Again</button>
        <Link href="/" className="bg-white text-gray-900 border border-gray-200 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 transition flex items-center gap-2 justify-center">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
      </div>
    </div>
  );
}
