'use client';
import { useState } from 'react';
import { Sun, Battery, Zap, MapPin, Star, CheckCircle, Mail, Phone, FileText, X } from 'lucide-react';
import { solarPartners, SolarPartner } from '@/lib/solarPartners';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

export default function SolarHubPage() {
  // Calculator State
  const [dailyLoad, setDailyLoad] = useState<number>(5);
  const [sunHours, setSunHours] = useState<number>(4.5);
  const [autonomyDays, setAutonomyDays] = useState<number>(1);
  const [dod, setDod] = useState<number>(50); // Depth of Discharge %

  // UI State
  const [selectedPartner, setSelectedPartner] = useState<SolarPartner | null>(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  // Sizing Calculations
  const systemLosses = 0.20; // 20% standard loss
  const pvSizeKw = (dailyLoad / (sunHours * (1 - systemLosses))).toFixed(2);
  const batterySizeKwh = ((dailyLoad * autonomyDays) / (dod / 100)).toFixed(2);
  const inverterSizeKw = (dailyLoad / 24 * 1.5).toFixed(2); // Simplified peak load estimate

  const handleRequestQuote = () => {
    setShowQuoteModal(false);
    setSelectedPartner(null);
    setToast({ 
      isVisible: true, 
      message: `Quote request sent successfully to ${selectedPartner?.name}! They will contact you shortly.`, 
      type: 'success' 
    });
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8">
      {/* Header */}
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
          <Sun className="text-yellow-500 h-8 w-8" /> Solar Solutions & Sizing Hub
        </h1>
        <p className="text-gray-600 mt-2 text-lg max-w-3xl">
          Calculate your exact solar system requirements and instantly connect with verified, top-rated solar installation companies for a formal quote.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Sizing Calculator */}
        <div className="lg:col-span-5 space-y-6 animate-fade-in-up-delay-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-500" /> System Sizing Calculator
            </h2>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Daily Energy Load (kWh/day)</label>
                <input type="number" value={dailyLoad} onChange={(e) => setDailyLoad(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Peak Sun Hours</label>
                  <input type="number" step="0.1" value={sunHours} onChange={(e) => setSunHours(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Days of Autonomy</label>
                  <input type="number" value={autonomyDays} onChange={(e) => setAutonomyDays(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Battery Depth of Discharge (%)</label>
                <input type="number" value={dod} onChange={(e) => setDod(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
              </div>
            </div>

            {/* Results */}
            <div className="mt-8 pt-6 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Recommended System Size</h3>
              <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center justify-between bg-blue-50 p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Sun className="h-6 w-6 text-blue-600" />
                    <span className="font-medium text-gray-900">Solar PV Array</span>
                  </div>
                  <span className="text-xl font-bold text-blue-700">{pvSizeKw} kW</span>
                </div>
                <div className="flex items-center justify-between bg-green-50 p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Battery className="h-6 w-6 text-green-600" />
                    <span className="font-medium text-gray-900">Battery Storage</span>
                  </div>
                  <span className="text-xl font-bold text-green-700">{batterySizeKwh} kWh</span>
                </div>
                <div className="flex items-center justify-between bg-purple-50 p-4 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Zap className="h-6 w-6 text-purple-600" />
                    <span className="font-medium text-gray-900">Inverter</span>
                  </div>
                  <span className="text-xl font-bold text-purple-700">{inverterSizeKw} kW</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Verified Partners Directory */}
        <div className="lg:col-span-7 animate-fade-in-up-delay-2">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" /> Verified Solar Partners
            </h2>
            
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {solarPartners.map((partner) => (
                <div key={partner.id} className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition-all hover:border-blue-200 group">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-gray-900">{partner.name}</h3>
                        {partner.verified && <CheckCircle className="h-4 w-4 text-blue-500" />}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {partner.location}</span>
                        <span className="flex items-center gap-1"><Star className="h-4 w-4 text-yellow-500 fill-yellow-500" /> {partner.rating} ({partner.projectsCompleted} projects)</span>
                      </div>
                      <div className="mt-3">
                        <span className="inline-block bg-gray-100 text-gray-700 text-xs font-semibold px-3 py-1 rounded-full">
                          {partner.specialization}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={() => { setSelectedPartner(partner); setShowQuoteModal(true); }}
                      className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all shadow-sm flex items-center gap-2"
                    >
                      <FileText className="h-4 w-4" /> Request Quote
                    </button>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-50 flex gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1"><Mail className="h-4 w-4" /> {partner.contactEmail}</span>
                    <span className="flex items-center gap-1"><Phone className="h-4 w-4" /> {partner.phone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quote Request Modal */}
      {showQuoteModal && selectedPartner && (
        <Modal isOpen={showQuoteModal} onClose={() => setShowQuoteModal(false)} title="Request Formal Quote">
          <div className="space-y-4">
            <p className="text-gray-600 text-sm">You are requesting a quote for the following system from <span className="font-bold text-gray-900">{selectedPartner.name}</span>:</p>
            
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Daily Load:</span><span className="font-semibold">{dailyLoad} kWh/day</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Recommended PV:</span><span className="font-semibold">{pvSizeKw} kW</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Recommended Battery:</span><span className="font-semibold">{batterySizeKwh} kWh</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Recommended Inverter:</span><span className="font-semibold">{inverterSizeKw} kW</span></div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
              <input type="text" className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="John Doe" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Phone / Email</label>
              <input type="text" className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="+254 7XX XXX XXX" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes (Optional)</label>
              <textarea className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" rows={3} placeholder="e.g., I need installation by next month..."></textarea>
            </div>

            <button onClick={handleRequestQuote} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
              Send Quote Request
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
