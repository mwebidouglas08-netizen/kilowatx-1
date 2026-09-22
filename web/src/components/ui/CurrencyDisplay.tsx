'use client';
import { useEffect, useState } from 'react';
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
  const [currency, setCurrency] = useState<CurrencyCode>(fromCurrency);

  useEffect(() => {
    if (showConversion && fromCurrency !== preferredCurrency) {
      currencyStore.convert(amount, fromCurrency as CurrencyCode, preferredCurrency).then(v => { setConverted(v); setCurrency(preferredCurrency); });
    } else {
      setConverted(amount);
      setCurrency(fromCurrency as CurrencyCode);
    }
  }, [amount, fromCurrency, preferredCurrency, showConversion]);

  return <span className={className}>{currencyStore.formatCurrency(converted, currency)}</span>;
}
