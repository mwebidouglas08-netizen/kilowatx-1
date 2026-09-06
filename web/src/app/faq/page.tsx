'use client';
import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { Metadata } from 'next';

const faqs = [
  { q: 'What is KilowattX?', a: 'KilowattX is a decentralized energy platform that combines IoT smart metering, blockchain transparency, and community solar collaboration to make clean energy accessible, verifiable, and profitable across Africa.' },
  { q: 'How do I create a household account?', a: 'Visit the Dashboard page and click "Create Your Personal Home". Fill in your name, email, phone, address, meter number, and household size. Your account is created instantly and you receive a welcome email.' },
  { q: 'How does the Carbon Vault work?', a: 'Your smart meter tracks every kilowatt-hour of clean energy you use. This data is verified on-chain and aggregated into tradeable carbon credits. Corporates buy these credits, and you earn Energy Cash rewards.' },
  { q: 'What is KilowattX Care?', a: 'KilowattX Care connects households with verified solar technicians for maintenance and repair. Jobs are backed by escrow — payment is only released after the work is completed and approved.' },
  { q: 'How do I become a technician?', a: 'Click "Become a Technician" in the navigation. You will need to provide your National ID for KYC verification. Our admin team reviews applications within 24-48 hours. Once approved, you can access jobs, submit quotes, and earn via M-Pesa.' },
  { q: 'What are Solar NFTs?', a: 'Solar NFTs are tokenized fractional ownership shares in solar infrastructure. You can own a piece of a solar farm and earn passive income from the energy it generates, recorded transparently on-chain.' },
  { q: 'How does Bulk Buy work?', a: 'Bulk Buy lets solar installers pool their purchasing power to unlock wholesale pricing on panels, inverters, and batteries. The more installers that join a pool, the deeper the discounts.' },
  { q: 'Is KilowattX available outside Kenya?', a: 'Currently, KilowattX operates primarily in East Africa with 91+ verified solar partners across Kenya, Uganda, Tanzania, and Rwanda. We plan to expand across the continent.' },
  { q: 'How is my data protected?', a: 'All personal data is encrypted and stored securely. Blockchain transactions are pseudonymous. We never sell your data to third parties. See our Privacy Policy for full details.' },
  { q: 'What payment methods are supported?', a: 'We support M-Pesa for technician payments, stablecoins (USDC/USDT) for on-platform transactions, and traditional bank transfers for bulk purchases.' },
];

export default function FAQPage() {
  const [open, setOpen] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const filtered = faqs.filter((f) => !search || f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="relative w-full py-24 overflow-hidden bg-slate-900">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-slate-900 to-purple-900/30"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-white">
          <span className="inline-block bg-white/10 text-white text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider border border-white/20">FAQ</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Frequently Asked Questions</h1>
          <p className="text-lg text-slate-300">Everything you need to know about KilowattX.</p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto py-16 px-4 w-full">
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions..." className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white shadow-sm" />
        </div>

        <div className="space-y-3">
          {filtered.map((faq, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between px-6 py-5 text-left hover:bg-gray-50 transition">
                <span className="font-semibold text-gray-900 pr-4">{faq.q}</span>
                <ChevronDown className={`h-5 w-5 text-gray-400 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && (
                <div className="px-6 pb-5 text-gray-600 text-sm leading-relaxed border-t border-gray-100 pt-4">{faq.a}</div>
              )}
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-lg font-medium">No questions match your search.</p>
            <p className="text-sm mt-1">Try different keywords or browse all questions.</p>
          </div>
        )}
      </section>
    </div>
  );
}
