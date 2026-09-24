'use client';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Zap } from 'lucide-react';

export function PageLoader() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, [pathname]);

  if (!loading) return null;

  return (
    <div role="status" aria-live="polite" aria-busy="true" aria-label="Loading page" className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-sm flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="bg-blue-600 p-3 rounded-xl animate-pulse">
          <Zap className="h-8 w-8 text-white" />
        </div>
        <div className="flex gap-1" aria-hidden="true">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  );
}
