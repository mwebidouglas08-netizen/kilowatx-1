'use client';
import { useState } from 'react';
import { Sun, MapPin, CheckCircle, Mail, Phone, Globe, Users, TrendingUp, Share2 } from 'lucide-react';
import { solarPartners, collaborativeProjects } from '@/lib/solarPartners';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

export default function SolarHubPage() {
  const [activeTab, setActiveTab] = useState<'directory' | 'projects' | 'referrals'>('directory');
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [sharesToBuy, setSharesToBuy] = useState(1);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handleContact = () => {
    setShowContactModal(false);
    setToast({ isVisible: true, message: `Message sent to ${selectedPartner?.name}! They will respond shortly.`, type: 'success' });
  };

  const handleInvest = () => {
    setShowInvestModal(false);
    setToast({ isVisible: true, message: `Successfully purchased ${sharesToBuy} shares in ${selectedProject?.title}!`, type: 'success' });
  };

  const handleReferral = () => {
    setToast({ isVisible: true, message: 'Referral link copied! Share it to earn a 2% commission on closed deals.', type: 'info' });
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8">
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
          <Sun className="text-yellow-500 h-8 w-8" /> Solar Collaboration & Investment Hub
        </h1>
        <p className="text-gray-600 mt-2 text-lg max-w-3xl">
          Connect with verified solar companies, co-invest in high-yield solar projects, and share leads to grow the ecosystem together.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-8 border-b border-gray-200 pb-1">
        {[
          { id: 'directory', label: 'Partner Directory', icon: Users },
          { id: 'projects', label: 'Co-Invest in Projects', icon: TrendingUp },
          { id: 'referrals', label: 'Lead Sharing Network', icon: Share2 },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-medium transition-all ${
              activeTab === tab.id 
                ? 'bg-white text-blue-600 border-t border-l border-r border-gray-200 shadow-sm' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <tab.icon className="h-5 w-5" /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'directory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up">
          {solarPartners.map((partner) => (
            <div key={partner.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-all hover:border-blue-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900">{partner.name}</h3>
                    {partner.verified && <CheckCircle className="h-5 w-5 text-blue-500" />}
                  </div>
                  <span className="inline-block bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full mt-2">
                    {partner.segment}
                  </span>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-600 mb-6">
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gray-400" /> {partner.location}</div>
                {partner.rating && partner.projectsCompleted && (
                  <div className="flex items-center gap-2 text-yellow-600 font-medium">
                    ⭐ {partner.rating} ({partner.projectsCompleted} projects)
                  </div>
                )}
                <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-gray-400" /> {partner.phone}</div>
                <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-gray-400" /> {partner.email}</div>
              </div>
              <p className="text-sm text-gray-500 italic mb-4 border-t border-gray-100 pt-3">"{partner.notes}"</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setSelectedPartner(partner); setShowContactModal(true); }} className="flex-1 bg-slate-900 text-white py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all">
                  Contact
                </button>
                <a href={partner.website} target="_blank" rel="noopener noreferrer" className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-all flex items-center justify-center gap-1">
                  <Globe className="h-4 w-4" /> Website
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up">
          {collaborativeProjects.map((project) => {
            const percentRaised = Math.round((project.raisedAmount / project.targetAmount) * 100);
            return (
              <div key={project.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{project.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">Hosted by: <span className="font-semibold text-blue-600">{project.company}</span></p>
                  </div>
                  <div className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" /> {project.yield} APY
                  </div>
                </div>
                
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Raised: ${project.raisedAmount.toLocaleString()}</span>
                    <span className="font-bold text-gray-900">{percentRaised}% of ${project.targetAmount.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-1000" style={{ width: `${percentRaised}%` }}></div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-xs text-gray-500">Share Price</p>
                    <p className="text-lg font-bold text-gray-900">${project.sharePrice}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-xs text-gray-500">Shares Left</p>
                    <p className="text-lg font-bold text-gray-900">{project.sharesAvailable}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-xs text-gray-500">Deadline</p>
                    <p className="text-lg font-bold text-gray-900">{project.deadline}</p>
                  </div>
                </div>

                <button type="button" onClick={() => { setSelectedProject(project); setSharesToBuy(1); setShowInvestModal(true); }} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
                  Buy Shares & Invest
                </button>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'referrals' && (
        <div className="max-w-3xl mx-auto animate-fade-in-up">
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl border border-blue-100 p-8 text-center">
            <Share2 className="h-16 w-16 text-blue-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Grow the Ecosystem, Earn Rewards</h3>
            <p className="text-gray-600 mb-6 max-w-xl mx-auto">
              Have a client that needs a different type of solar installation? Refer them to a verified partner on KilowattX. 
              When the deal closes, you earn a <span className="font-bold text-blue-600">2% referral commission</span> tracked transparently on-chain.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
              <input type="text" readOnly value="https://kilowatx-1-nine.vercel.app/solar?ref=YOUR_ID" className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="button" onClick={handleReferral} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-slate-800 transition-all">
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}

      {showContactModal && selectedPartner && (
        <Modal isOpen={showContactModal} onClose={() => setShowContactModal(false)} title={`Contact ${selectedPartner.name}`}>
          <div className="space-y-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label><input type="text" className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="John Doe" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Your Email</label><input type="email" className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" placeholder="john@example.com" /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Message</label><textarea className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" rows={4} placeholder={`Hi ${selectedPartner.name}, I am interested in...`}></textarea></div>
            <button type="button" onClick={handleContact} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all">Send Message</button>
          </div>
        </Modal>
      )}

      {showInvestModal && selectedProject && (
        <Modal isOpen={showInvestModal} onClose={() => setShowInvestModal(false)} title={`Invest in ${selectedProject.title}`}>
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">Share Price:</span><span className="font-semibold">${selectedProject.sharePrice}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-600">Expected APY:</span><span className="font-semibold text-green-600">{selectedProject.yield}</span></div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Shares to Buy</label>
              <input type="number" min="1" max={selectedProject.sharesAvailable} value={sharesToBuy} onChange={(e) => setSharesToBuy(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
              <p className="text-xs text-gray-500 mt-1">Total Investment: <span className="font-bold text-gray-900">${(selectedProject.sharePrice * sharesToBuy).toLocaleString()}</span></p>
            </div>
            <button type="button" onClick={handleInvest} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition-all">Confirm Investment</button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
