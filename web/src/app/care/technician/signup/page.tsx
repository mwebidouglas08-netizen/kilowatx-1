'use client';
import type { Metadata } from 'next';
import { useState, useRef } from 'react';

export const metadata: Metadata = {
  title: 'Become a Technician — KYC Registration',
  description: 'Join the KilowattX Care network. Complete KYC verification and get approved in 24-48 hours to start accepting solar maintenance jobs.',
};
import { useRouter } from 'next/navigation';
import { User, FileText, AlertTriangle, Upload } from 'lucide-react';
import { careStore } from '@/lib/careStore';
import { Toast } from '@/components/ui/Toast';

export default function TechnicianSignupPage() {
  const router = useRouter();
  const idFileRef = useRef<HTMLInputElement>(null);
  const certFileRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', specialty: 'Inverter Repair', mpesa_number: '',
  });
  const [idFile, setIdFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!idFile) {
      setToast({ isVisible: true, message: 'National ID / Passport is required. Please upload your ID document.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      await careStore.submitApplication({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        specialty: formData.specialty,
        mpesa_number: formData.mpesa_number,
        id_document_name: idFile.name,
        cert_document_name: certFile ? certFile.name : '',
      });

      setToast({ isVisible: true, message: 'Application submitted! Redirecting to your dashboard...', type: 'success' });
      setTimeout(() => router.push('/care/technician/dashboard'), 1500);
    } catch (error: any) {
      console.error('Signup failed:', error);
      let msg = error?.message || 'Unknown error. Please try again.';
      if (msg.includes('Failed to fetch') || msg.includes('Network error') || msg.includes('timed out')) {
        msg = msg;
      } else if (msg.includes('RLS') || msg.includes('Permission denied') || msg.includes('policy')) {
        msg = 'Database permission error. Please run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.';
      } else if (msg.includes('not found') || msg.includes('42P01')) {
        msg = 'Database table not found. Please run the SQL migration in Supabase Dashboard.';
      } else {
        msg = `Error: ${msg}`;
      }
      setToast({ isVisible: true, message: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="mx-auto h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <User className="h-6 w-6 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Technician Registration & KYC</h2>
          <p className="text-gray-600 mt-2">Join the KilowattX Care network. All applications are manually reviewed.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
              <input type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
              <input type="tel" required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="+254..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">M-Pesa Number (for payouts) *</label>
              <input type="tel" required value={formData.mpesa_number} onChange={(e) => setFormData({...formData, mpesa_number: e.target.value})} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="+254..." />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Primary Specialty *</label>
            <select value={formData.specialty} onChange={(e) => setFormData({...formData, specialty: e.target.value})} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border">
              <option>Inverter Repair</option>
              <option>Panel Cleaning & Maintenance</option>
              <option>Battery Systems</option>
              <option>Wiring & Electrical</option>
              <option>All Systems (Generalist)</option>
            </select>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4" /> KYC Document Upload (Required)
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-blue-800 mb-1">
                  National ID / Passport <span className="text-red-500">*</span>
                </label>
                <input
                  ref={idFileRef}
                  type="file"
                  accept="image/*,.pdf"
                  required
                  onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-blue-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200"
                />
                {idFile && (
                  <p className="text-xs text-green-700 mt-1 flex items-center gap-1">
                    <Upload className="h-3 w-3" /> {idFile.name}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-800 mb-1">
                  Relevant Certifications <span className="text-gray-400">(Optional)</span>
                </label>
                <input
                  ref={certFileRef}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-blue-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200"
                />
                {certFile && (
                  <p className="text-xs text-green-700 mt-1 flex items-center gap-1">
                    <Upload className="h-3 w-3" /> {certFile.name}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 bg-yellow-50 border border-yellow-100 rounded-lg p-2.5">
              <AlertTriangle className="h-3.5 w-3.5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-700">Your National ID is required for KYC verification. Without it, your application will be rejected.</p>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50">
            {loading ? 'Submitting...' : 'Submit Application for Review'}
          </button>
        </form>
      </div>
      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
