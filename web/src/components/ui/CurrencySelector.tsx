'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { currencyStore, useCurrencyStore, type CurrencyCode } from '@/lib/currencyStore';

export function CurrencySelector({ compact = false }: { compact?: boolean }) {
  const { preferredCurrency } = useCurrencyStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const currencies = currencyStore.getSupportedCurrencies();
  const current = currencyStore.getCurrencyInfo(preferredCurrency);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Select currency"
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'} font-medium text-gray-700`}
      >
        <Globe className="h-3.5 w-3.5 text-gray-400" />
        <span>{current?.symbol} {preferredCurrency}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="listbox" className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 max-h-72 overflow-auto">
          {currencies.map((c) => (
            <button
              key={c.code}
              type="button"
              role="option"
              aria-selected={preferredCurrency === c.code}
              onClick={() => { currencyStore.setPreferredCurrency(c.code as CurrencyCode); setOpen(false); }}
              className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-gray-50 transition-colors ${preferredCurrency === c.code ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-gray-700'}`}
            >
              <span>{c.symbol} {c.code}</span>
              <span className="text-xs text-gray-400">{c.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
