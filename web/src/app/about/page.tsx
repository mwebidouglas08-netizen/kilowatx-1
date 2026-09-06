import type { Metadata } from 'next';
import Link from 'next/link';
import { Zap, Target, Users, Globe, Shield, Leaf, ArrowRight, Heart } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About KilowattX — Our Mission to Decentralize Energy Across Africa',
  description: 'Learn about KilowattX, the blockchain-powered platform decentralizing energy access across Africa through IoT, DeFi, and community solar collaboration.',
  openGraph: { title: 'About KilowattX', description: 'Decentralizing energy access across Africa.' },
};

const team = [
  { name: 'James Mwangi', role: 'CEO & Co-Founder', initials: 'JM', color: 'from-blue-500 to-emerald-500' },
  { name: 'Amina Osei', role: 'CTO & Co-Founder', initials: 'AO', color: 'from-purple-500 to-pink-500' },
  { name: 'David Nkomo', role: 'Head of Partnerships', initials: 'DN', color: 'from-amber-500 to-orange-500' },
  { name: 'Fatima Hassan', role: 'Head of Carbon Programs', initials: 'FH', color: 'from-emerald-500 to-teal-500' },
];

const values = [
  { icon: Shield, title: 'Transparency First', desc: 'Every transaction, every kilowatt, every credit — recorded on-chain for permanent auditability.' },
  { icon: Users, title: 'Community Owned', desc: 'DAOs let communities collectively own and govern energy infrastructure.' },
  { icon: Globe, title: 'Built for Africa', desc: 'Designed from the ground up for East African markets, M-Pesa integration, and local realities.' },
  { icon: Leaf, title: 'Climate Positive', desc: 'Every kWh tracked reduces carbon. Our Carbon Vault turns clean energy into tradeable credits.' },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="relative w-full py-24 sm:py-32 overflow-hidden bg-slate-900">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-slate-900 to-emerald-900/30"></div>
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-white">
          <span className="inline-block bg-white/10 text-white text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider border border-white/20">About KilowattX</span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight">Decentralizing <span className="text-emerald-400">Energy Access</span> Across Africa</h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto">We combine IoT smart metering, blockchain transparency, and community collaboration to turn clean energy into a verifiable, tradeable, and inclusive asset.</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto py-20 px-4 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <span className="inline-block bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">Our Story</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-6">From a Simple Idea to 91+ Solar Partners</h2>
            <div className="space-y-4 text-gray-600 leading-relaxed">
              <p>KilowattX was founded in 2024 with a bold vision: make clean energy accessible, verifiable, and profitable for every African household and business.</p>
              <p>We saw that 600 million Africans lack reliable power, while the $40B annual energy market remains opaque and centralized. Our platform bridges this gap by combining IoT devices, blockchain verification, and DeFi mechanics.</p>
              <p>Today, 91+ verified solar partners across East Africa use KilowattX to track 150MW+ of energy capacity, avoid 45,000 tons of CO₂, and facilitate over $2.1M in clean energy value.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { value: '600M+', label: 'Africans without reliable power' },
              { value: '$40B', label: 'Annual energy market opportunity' },
              { value: '91+', label: 'Verified solar partners' },
              { value: '150MW', label: 'Energy capacity tracked' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center">
                <p className="text-3xl font-extrabold gradient-text">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto py-20 px-4 w-full">
        <div className="text-center mb-16">
          <span className="inline-block bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">Our Values</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">What Drives Us</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v) => (
            <div key={v.title} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition">
              <div className="bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4"><v.icon className="h-6 w-6 text-blue-600" /></div>
              <h3 className="font-bold text-gray-900 mb-2">{v.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto py-20 px-4 w-full">
        <div className="text-center mb-16">
          <span className="inline-block bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">Our Team</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Meet the People Behind KilowattX</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {team.map((t) => (
            <div key={t.name} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center hover:shadow-md transition">
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center text-2xl font-bold text-white mx-auto mb-4`}>{t.initials}</div>
              <h3 className="font-bold text-gray-900">{t.name}</h3>
              <p className="text-sm text-gray-500 mt-1">{t.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="w-full bg-blue-600 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <Heart className="h-10 w-10 mx-auto mb-4 text-pink-300" />
          <h2 className="text-3xl font-extrabold mb-4">Join the Movement</h2>
          <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">Whether you are a household, installer, or institution — there is a place for you in the KilowattX ecosystem.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dashboard" className="bg-white text-blue-600 px-8 py-4 rounded-xl font-bold hover:bg-blue-50 transition flex items-center justify-center gap-2">Get Started <ArrowRight className="h-5 w-5" /></Link>
            <Link href="/contact" className="border-2 border-white text-white px-8 py-4 rounded-xl font-bold hover:bg-white/10 transition">Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
