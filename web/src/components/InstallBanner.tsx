'use client';
import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      const dismissed = localStorage.getItem('kx-install-dismissed');
      if (!dismissed) setShowBanner(true);
    };

    const installedHandler = () => {
      setIsInstalled(true);
      setShowBanner(false);
      localStorage.setItem('kx-installed', 'true');
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);

    if (localStorage.getItem('kx-installed') === 'true') {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowBanner(false);
      localStorage.setItem('kx-installed', 'true');
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('kx-install-dismissed', 'true');
  };

  if (isInstalled || !showBanner || !deferredPrompt) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[9999] p-4 sm:p-6 pointer-events-none">
      <div className="max-w-lg mx-auto pointer-events-auto bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white rounded-2xl p-5 shadow-2xl shadow-blue-500/30 border border-white/10 backdrop-blur-sm animate-fade-in-up">
        <button onClick={handleDismiss} className="absolute top-3 right-3 text-white/50 hover:text-white transition">
          <X className="h-5 w-5" />
        </button>
        <div className="flex items-start gap-4">
          <div className="bg-emerald-500/20 w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
            <Download className="h-6 w-6 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg">Install KilowattX</h3>
            <p className="text-sm text-slate-300 mt-1">Add to your home screen for instant access to your energy dashboard.</p>
            <div className="flex gap-3 mt-4">
              <button onClick={handleInstall} className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-500/30">
                Install Now
              </button>
              <button onClick={handleDismiss} className="bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition-all">
                Later
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
