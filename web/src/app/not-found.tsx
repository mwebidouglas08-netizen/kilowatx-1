import Link from 'next/link';
import { Zap, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="bg-blue-600 p-3 rounded-2xl mb-6"><Zap className="h-10 w-10 text-white" /></div>
      <h1 className="text-6xl sm:text-8xl font-extrabold text-gray-900 mb-4">404</h1>
      <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">Page Not Found</h2>
      <p className="text-gray-600 max-w-md mb-8">The page you are looking for does not exist or has been moved. Let&apos;s get you back on track.</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/" className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
        <Link href="/dashboard" className="bg-white text-gray-900 border border-gray-200 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 transition">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
