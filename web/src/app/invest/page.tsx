'use client';
import { useState } from 'react';
import Link from 'next/link';
import { InvestorListBanner } from '@/components/InvestorListBanner';
import { TrendingUp, Mail, Phone, MapPin, ArrowRight, CheckCircle2, Users, Zap, Leaf, Building2, Globe, Shield, Sun, XCircle } from 'lucide-react';

const TIERS = [
  { name: 'Seed', min: '$10,000', equity: '0.5–1%', perks: ['Early access to platform data', 'Quarterly impact reports', 'Direct founder calls'], color: 'from-blue-600 to-indigo-600' },
  { name: 'Series A', min: '$50,000', equity: '2–4%', perks: ['Board observer seat', 'Co-development rights', 'Priority on new features'], color: 'from-emerald-600 to-teal-600' },
  { name: 'Strategic', min: '$100,000+', equity: '5%+', perks: ['Board seat', 'Custom integrations', 'Regional exclusivity'], color: 'from-amber-500 to-orange-500' },
];

export default function InvestPage() {
  const [form, setForm] = useState({ name: '', email: '', company: '', phone: '', tier: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('https://formspree.io/f/xjkonbkz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, _subject: 'KilowattX Investment Inquiry', _template: 'table' }),
      });
      setSubmitted(true);
    } catch {
      setError(true);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white py-20 sm:py-28 overflow-hidden">
        <div className="absolute top-10 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="relative max-w-6xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium mb-6">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span>Invest in Africa&apos;s Energy Future</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 tracking-tight">
            Power the <span className="text-emerald-400">Next Billion</span><br />Kilowatt Hours
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed">
            Back a platform that combines IoT smart metering, blockchain transparency, and a verified solar partner network to unlock clean energy for 600M+ Africans.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#contact" className="bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-2">
              Get in Touch <ArrowRight className="h-5 w-5" />
            </a>
            <a href="#tiers" className="bg-white/10 backdrop-blur-sm text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition-all flex items-center justify-center gap-2">
              View Investment Tiers
            </a>
          </div>
        </div>
      </section>

      {/* Traction */}
      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-4">Traction & Metrics</h2>
        <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">Real milestones from the KilowattX platform — built for scale.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: Users, value: '102+', label: 'Verified Solar Partners', color: 'text-blue-600' },
            { icon: Zap, value: '150MW', label: 'Energy Capacity Tracked', color: 'text-yellow-500' },
            { icon: Leaf, value: '45K+', label: 'Tons CO₂ Avoided', color: 'text-green-600' },
            { icon: Globe, value: '4', label: 'Countries Live', color: 'text-indigo-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
              <s.icon className={`h-8 w-8 mx-auto mb-3 ${s.color}`} />
              <p className="text-3xl font-extrabold text-gray-900">{s.value}</p>
              <p className="text-sm text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* InvestorList Featured Directory */}
      <InvestorListBanner variant="dark" />

      {/* Tiers */}
      <section id="tiers" className="bg-white py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-4">Investment Tiers</h2>
          <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">Choose your level of involvement. All tiers include impact reporting and founder access.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TIERS.map((tier) => (
              <div key={tier.name} className={`rounded-2xl p-6 sm:p-8 text-white bg-gradient-to-br ${tier.color} shadow-xl`}>
                <p className="text-sm font-semibold uppercase tracking-wider text-white/70">{tier.name}</p>
                <p className="text-3xl sm:text-4xl font-extrabold mt-2">{tier.min}</p>
                <p className="text-sm text-white/80 mt-1">Equity: {tier.equity}</p>
                <ul className="mt-6 space-y-3">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-white/80" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
                <a href="#contact" className="mt-8 block text-center bg-white/20 backdrop-blur-sm py-3 rounded-xl font-bold hover:bg-white/30 transition-all">
                  Select {tier.name}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real Investment Opportunities */}
      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-4">Real Investment Opportunities</h2>
        <p className="text-gray-600 text-center mb-12 max-w-3xl mx-auto">Active renewable energy projects in Kenya backed by major development finance institutions and international investors.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { name: 'OrPower 22 Geothermal Plant', location: 'Olkaria, Kenya', capacity: '35 MW', value: '$16.5M', funder: 'African Development Bank', status: 'Funded', desc: 'AfDB-approved geothermal power plant. Long-term PPA with KPLC. 25-year revenue certainty.', color: 'bg-red-50 border-red-200' },
            { name: 'Kipeto Wind & Solar Farm', location: 'Kajiado County', capacity: '100 MW', value: '$200M+', funder: 'IFC / Actis', status: 'Operational', desc: 'One of East Africa\'s largest wind farms. 60 turbine GE units. Expanding to solar hybrid.', color: 'bg-blue-50 border-blue-200' },
            { name: 'Garissa Solar Power Station', location: 'Garissa, Kenya', capacity: '40 MW', value: '$68M', funder: 'World Bank / IFC', status: 'Operational', desc: '65,000 solar panels powering 350,000+ homes. Among the largest in East Africa.', color: 'bg-yellow-50 border-yellow-200' },
            { name: 'Lake Turkana Wind Power', location: 'Marsabit County', capacity: '310 MW', value: '$680M', funder: 'Proparco / FMO / EIB', status: 'Operational', desc: 'Africa\'s largest wind farm. 365 Vestas turbines. 17% of Kenya\'s installed capacity.', color: 'bg-green-50 border-green-200' },
            { name: 'Kenya-Tanzania Interconnector', location: 'Border Region', capacity: '400 kV / 96 km', value: '$600M', funder: 'AfDB / Government', status: 'Tendering 2026', desc: 'High-voltage transmission line connecting both grids. EPC tenders opening Q3 2026.', color: 'bg-purple-50 border-purple-200' },
            { name: '500+ Solar Mini-Grids', location: 'Rural Kenya', capacity: '50–200 kW each', value: '$25–100M', funder: 'World Bank / PUE Strategy', status: 'Pipeline', desc: 'National Productive Use Energy Strategy targets 10M households. SME-friendly procurement.', color: 'bg-indigo-50 border-indigo-200' },
          ].map((project) => (
            <div key={project.name} className={`rounded-2xl p-6 border ${project.color} hover:shadow-lg transition-all`}>
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${project.status === 'Operational' ? 'bg-green-100 text-green-700' : project.status === 'Funded' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{project.status}</span>
              </div>
              <h3 className="font-bold text-gray-900 text-lg mb-1">{project.name}</h3>
              <p className="text-sm text-gray-500 mb-3">{project.location}</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-white/60 rounded-lg p-2 text-center">
                  <p className="text-xs text-gray-500">Capacity</p>
                  <p className="font-bold text-gray-900 text-sm">{project.capacity}</p>
                </div>
                <div className="bg-white/60 rounded-lg p-2 text-center">
                  <p className="text-xs text-gray-500">Value</p>
                  <p className="font-bold text-gray-900 text-sm">{project.value}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-3 leading-relaxed">{project.desc}</p>
              <p className="text-xs text-gray-400">Funded by: {project.funder}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Investment Process */}
      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-12">How Investment Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Submit Inquiry', desc: 'Fill out the form below with your investment interest and preferred tier.', icon: Mail },
              { step: '02', title: 'Due Diligence Call', desc: 'Schedule a 30-min call with founders. Review live platform data, financials, and roadmap.', icon: Phone },
              { step: '03', title: 'Term Sheet', desc: 'Receive a term sheet with equity %, governance rights, and vesting schedule.', icon: Building2 },
              { step: '04', title: 'Close & Onboard', desc: 'Wire funds via M-Pesa, bank transfer, or crypto. Get dashboard access within 48 hours.', icon: CheckCircle2 },
            ].map((item) => (
              <div key={item.step} className="relative bg-gray-50 rounded-2xl p-6 border border-gray-100 text-center">
                <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3">
                  <item.icon className="h-5 w-5 text-blue-600" />
                </div>
                <p className="text-xs font-bold text-blue-600 mb-1">Step {item.step}</p>
                <h3 className="font-bold text-gray-900">{item.title}</h3>
                <p className="text-sm text-gray-600 mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Invest */}
      <section className="max-w-6xl mx-auto px-4 py-16 sm:py-20">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-12">Why KilowattX</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Building2, title: 'Massive Market', desc: '600M+ Africans lack reliable power. Off-grid solar is the fastest-growing energy segment on the continent.' },
            { icon: Shield, title: 'Blockchain Trust', desc: 'Every kWh is verifiable on-chain. No greenwashing — transparent carbon credits and tamper-proof audit trails.' },
            { icon: Sun, title: 'Proven Traction', desc: '102+ verified solar partners, 150MW tracked, live M-Pesa payments, and a working technician marketplace.' },
          ].map((item) => (
            <div key={item.title} className="bg-gray-50 rounded-2xl p-6 sm:p-8 border border-gray-100">
              <div className="bg-blue-100 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                <item.icon className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-bold text-gray-900 text-lg">{item.title}</h3>
              <p className="text-gray-600 text-sm mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact" className="bg-slate-900 text-white py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-center mb-4">Get in Touch</h2>
          <p className="text-slate-300 text-center mb-10 max-w-xl mx-auto">Tell us about yourself and we&apos;ll schedule a call with the founding team within 48 hours.</p>

          {submitted ? (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-10 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold mb-2">Thank You!</h3>
              <p className="text-slate-300">Your inquiry has been received. Our team will reach out within 48 hours.</p>
              <Link href="/" className="mt-6 inline-block bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-100">Back to Home</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-300">Full Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Jane Doe" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300">Email *</label>
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="jane@company.com" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300">Company / Fund</label>
                  <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Acme Ventures" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300">Phone</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="+1 (555) 123-4567" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-300">Interested Tier</label>
                <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400">
                  <option value="" className="bg-slate-900">Select a tier</option>
                  <option value="Seed" className="bg-slate-900">Seed ($10K+)</option>
                  <option value="Series A" className="bg-slate-900">Series A ($50K+)</option>
                  <option value="Strategic" className="bg-slate-900">Strategic ($100K+)</option>
                  <option value="Other" className="bg-slate-900">Other / Undecided</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-300">Message</label>
                <textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full mt-1 rounded-xl bg-white/10 border border-white/20 p-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Tell us about your interest in KilowattX..." />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-emerald-500 text-white py-4 rounded-xl font-bold hover:bg-emerald-600 disabled:opacity-50 transition-all flex items-center justify-center gap-2">
                {loading ? 'Sending...' : 'Submit Inquiry'} <ArrowRight className="h-5 w-5" />
              </button>
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700 flex items-start gap-2">
                  <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">Something went wrong.</p>
                    <p className="mt-1">Please try again or email us directly at <a href="mailto:invest@kilowattx.com" className="underline font-medium">invest@kilowattx.com</a></p>
                  </div>
                </div>
              )}
              <p className="text-xs text-slate-400 text-center">We respect your privacy. No spam, ever.</p>
            </form>
          )}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="bg-gray-50 py-16 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-4">Ready to Power Africa&apos;s Clean Energy Transition?</h2>
          <p className="text-gray-600 mb-8">Join 102+ verified solar partners already on the platform.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/" className="bg-slate-900 text-white px-8 py-4 rounded-xl font-bold hover:bg-slate-800">Back to Home</Link>
            <a href="mailto:invest@kilowattx.com" className="border border-gray-300 px-8 py-4 rounded-xl font-bold hover:bg-gray-100 flex items-center justify-center gap-2">
              <Mail className="h-5 w-5" /> invest@kilowattx.com
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
