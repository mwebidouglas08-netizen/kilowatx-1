'use client';
import { useEffect, useState, useRef } from 'react';
import { currencyStore, useCurrencyStore, type CurrencyCode } from '@/lib/currencyStore';

interface CurrencyDisplayProps {
  amount: number;
  fromCurrency?: CurrencyCode;
  className?: string;
  showConversion?: boolean;
}

export function CurrencyDisplay({ amount, fromCurrency = 'KES', className = '', showConversion = true }: CurrencyDisplayProps) {
  const { preferredCurrency } = useCurrencyStore();
  const [converted, setConverted] = useState(amount);
  const [currency, setCurrency] = useState<CurrencyCode>(fromCurrency as CurrencyCode);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (showConversion && fromCurrency !== preferredCurrency) {
      setLoading(true);
      currencyStore.convert(amount, fromCurrency as CurrencyCode, preferredCurrency)
        .then((v) => {
          if (!mountedRef.current) return;
          setConverted(v);
          setCurrency(preferredCurrency as CurrencyCode);
        })
        .catch(() => {
          if (!mountedRef.current) return;
          setConverted(amount);
          setCurrency(fromCurrency as CurrencyCode);
        })
        .finally(() => {
          if (mountedRef.current) setLoading(false);
        });
    } else {
      setConverted(amount);
      setCurrency(fromCurrency as CurrencyCode);
      setLoading(false);
    }
  }, [amount, fromCurrency, preferredCurrency, showConversion]);

  if (loading) {
    return <span className={className} aria-busy="true">{currencyStore.formatCurrency(amount, fromCurrency as CurrencyCode)}</span>;
  }

  return <span className={className}>{currencyStore.formatCurrency(converted, currency)}</span>;
}
