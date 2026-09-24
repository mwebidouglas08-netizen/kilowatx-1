'use client';
import { useState, useEffect } from 'react';
import { ArrowLeftRight, Coins } from 'lucide-react';
import { currencyStore, type CurrencyCode } from '@/lib/currencyStore';

const CURRENCIES: CurrencyCode[] = ['KES', 'USD', 'NGN', 'UGX', 'TZS', 'GHS', 'ZAR', 'EUR', 'GBP'];

export function CurrencyConverter({ defaultAmount = 1000, defaultFrom = 'KES' as CurrencyCode, defaultTo = 'USD' as CurrencyCode }: { defaultAmount?: number; defaultFrom?: CurrencyCode; defaultTo?: CurrencyCode }) {
  const [amount, setAmount] = useState<number>(defaultAmount);
  const [from, setFrom] = useState<CurrencyCode>(defaultFrom);
  const [to, setTo] = useState<CurrencyCode>(defaultTo);
  const [result, setResult] = useState<number | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const doConvert = async () => {
    if (!amount || amount <= 0) { setResult(null); setRate(null); return; }
    setLoading(true);
    try {
      const r = await currencyStore.getRate(from, to);
      const v = await currencyStore.convert(amount, from, to);
      setRate(r);
      setResult(v);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { doConvert(); }, [amount, from, to]);

  const swap = () => {
    const tmp = from;
    setFrom(to);
    setTo(tmp);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-blue-600 p-2 rounded-xl"><Coins className="h-5 w-5 text-white" /></div>
        <div>
          <h3 className="font-bold text-gray-900 text-sm">Currency Converter</h3>
          <p className="text-xs text-gray-500">Live rates via KilowattX exchange</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="cc-amount" className="block text-xs font-semibold text-gray-600 mb-1">Amount</label>
          <input
            id="cc-amount"
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-medium"
            placeholder="Enter amount"
          />
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
          <div>
            <label htmlFor="cc-from" className="block text-xs font-semibold text-gray-600 mb-1">From</label>
            <select
              id="cc-from"
              value={from}
              onChange={(e) => setFrom(e.target.value as CurrencyCode)}
              className="w-full px-3 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium bg-white"
            >
              {CURRENCIES.map((c) => {
                const info = currencyStore.getCurrencyInfo(c);
                return <option key={c} value={c}>{info?.symbol} {c} — {info?.name}</option>;
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={swap}
            aria-label="Swap currencies"
            className="mb-1 p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div>
            <label htmlFor="cc-to" className="block text-xs font-semibold text-gray-600 mb-1">To</label>
            <select
              id="cc-to"
              value={to}
              onChange={(e) => setTo(e.target.value as CurrencyCode)}
              className="w-full px-3 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium bg-white"
            >
              {CURRENCIES.map((c) => {
                const info = currencyStore.getCurrencyInfo(c);
                return <option key={c} value={c}>{info?.symbol} {c} — {info?.name}</option>;
              })}
            </select>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 text-center border border-gray-100">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-2">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-500">Converting...</span>
            </div>
          ) : result !== null ? (
            <>
              <p className="text-2xl font-extrabold text-gray-900">
                {currencyStore.formatCurrency(result, to)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {currencyStore.formatCurrency(amount, from)} = {currencyStore.formatCurrency(result, to)}
                {rate !== null && <span className="ml-1">· Rate: {rate.toFixed(4)}</span>}
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-400">Enter an amount to convert</p>
          )}
        </div>
      </div>
    </div>
  );
}
