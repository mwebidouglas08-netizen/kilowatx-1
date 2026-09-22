'use client';
import { useEffect, useState } from 'react';
import { currencyStore, useCurrencyStore } from '@/lib/currencyStore';

interface CurrencyDisplayProps {
  amount: number;
  fromCurrency?: string;
  className?: string;
  showConversion?: boolean;
}

export function CurrencyDisplay({ amount, fromCurrency = 'KES', className = '', showConversion = true }: CurrencyDisplayProps) {
  const { preferredCurrency } = useCurrencyStore();
  const [converted, setConverted] = useState(amount);
  const [currency, setCurrency] = useState(fromCurrency);

  useEffect(() => {
    if (showConversion && fromCurrency !== preferredCurrency) {
      currencyStore.convert(amount, fromCurrency, preferredCurrency).then(v => { setConverted(v); setCurrency(preferredCurrency); });
    } else {
      setConverted(amount);
      setCurrency(fromCurrency);
    }
  }, [amount, fromCurrency, preferredCurrency, showConversion]);

  return <span className={className}>{currencyStore.formatCurrency(converted, currency)}</span>;
}
