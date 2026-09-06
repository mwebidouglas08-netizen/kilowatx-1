'use client';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Phone, Mail, MapPin, MessageCircle, Send, Clock } from 'lucide-react';
import { useState } from 'react';

const WHATSAPP_URL = 'https://chat.whatsapp.com/JVrrEvCHCSG1cWlg7VX7Fd?s=cl&p=a&mlu=4&ilr=4';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="relative w-full py-24 overflow-hidden bg-slate-900">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-slate-900 to-indigo-900/30"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-white">
          <span className="inline-block bg-white/10 text-white text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider border border-white/20">Contact Us</span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Get in Touch</h1>
          <p className="text-lg text-slate-300">We would love to hear from you. Reach out with questions, partnerships, or support.</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto py-20 px-4 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          {[
            { icon: Phone, title: 'Phone', details: ['+254 796 820 013'], desc: 'Mon–Fri, 8am–6pm EAT' },
            { icon: Mail, title: 'Email', details: ['info@kilowattx.com', 'support@kilowattx.com'], desc: 'We reply within 24 hours' },
            { icon: MessageCircle, title: 'WhatsApp Community', details: ['Join our group'], desc: 'Instant community support', href: WHATSAPP_URL },
          ].map((c) => (
            <div key={c.title} className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center hover:shadow-md transition">
              <div className="bg-blue-50 w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4"><c.icon className="h-7 w-7 text-blue-600" /></div>
              <h3 className="font-bold text-gray-900 text-lg mb-2">{c.title}</h3>
              {c.details.map((d) => (
                c.href ? <a key={d} href={c.href} target="_blank" rel="noopener noreferrer" className="block text-blue-600 font-medium hover:underline">{d}</a> : <p key={d} className="text-gray-700 font-medium">{d}</p>
              ))}
              <p className="text-sm text-gray-500 mt-1">{c.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
            <h2 className="text-2xl font-extrabold text-gray-900 mb-6">Send Us a Message</h2>
            {submitted ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4"><Send className="h-8 w-8 text-emerald-600" /></div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Message Sent!</h3>
                <p className="text-gray-600">Thank you for reaching out. We will get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Name *</label>
                    <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="Your name" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Email *</label>
                    <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="you@email.com" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Subject</label>
                  <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="How can we help?" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Message *</label>
                  <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none" placeholder="Tell us more..." />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2"><Send className="h-4 w-4" /> Send Message</button>
              </form>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
              <h3 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2"><Clock className="h-5 w-5 text-blue-600" /> Office Hours</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <p><strong>Monday – Friday:</strong> 8:00 AM – 6:00 PM EAT</p>
                <p><strong>Saturday:</strong> 9:00 AM – 1:00 PM EAT</p>
                <p><strong>Sunday:</strong> Closed</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
              <h3 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2"><MapPin className="h-5 w-5 text-blue-600" /> Location</h3>
              <p className="text-gray-600 text-sm leading-relaxed">Nairobi, Kenya<br />Serving solar partners across East Africa</p>
            </div>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="block bg-green-500 text-white rounded-2xl p-6 text-center hover:bg-green-600 transition shadow-lg shadow-green-500/20">
              <MessageCircle className="h-8 w-8 mx-auto mb-2" />
              <p className="font-bold text-lg">Join Our WhatsApp Community</p>
              <p className="text-green-100 text-sm mt-1">Instant answers from 500+ members</p>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
