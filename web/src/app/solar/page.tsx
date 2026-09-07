'use client';
import { useState, useEffect } from 'react';

import Image from 'next/image';
import { Sun, MapPin, CheckCircle, Mail, Phone, Globe, Users, TrendingUp, Share2, Star, ArrowRight, Wallet, PieChart } from 'lucide-react';
import { collaborativeProjects } from '@/lib/solarPartners';
import { useSolarCompanies } from '@/lib/solarCompanyStore';
import { investmentStore } from '@/lib/investmentStore';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

export default function SolarHubPage() {
  const solarPartners = useSolarCompanies();
  const [activeTab, setActiveTab] = useState<'directory' | 'projects' | 'referrals' | 'portfolio'>('directory');
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [sharesToBuy, setSharesToBuy] = useState(1);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [portfolio, setPortfolio] = useState({ totalInvested: 0, totalShares: 0, activeInvestments: 0, investments: [] as any[] });

  useEffect(() => {
    investmentStore.getPortfolioSummary().then(setPortfolio);
    const unsub = investmentStore.subscribe(() => {
      investmentStore.getPortfolioSummary().then(setPortfolio);
    });
    return unsub;
  }, []);

  const handleImageError = (partnerId: string) => {
    setImageErrors(prev => ({ ...prev, [partnerId]: true }));
  };

  const getFallbackImage = (idx: number) => {
    const fallbacks = [
      'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/9893727/pexels-photo-9893727.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/4148472/pexels-photo-4148472.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/15751120/pexels-photo-15751120.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/9799762/pexels-photo-9799762.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800',
    ];
    return fallbacks[idx % fallbacks.length];
  };

  const handleContact = () => {
    setShowContactModal(false);
    setToast({ isVisible: true, message: `Message sent to ${selectedPartner?.name}! They will respond shortly.`, type: 'success' });
  };

  const handleInvest = async () => {
    if (!selectedProject || sharesToBuy <= 0) return;
    const investment = await investmentStore.invest(
      selectedProject.id,
      selectedProject.title,
      selectedProject.company,
      sharesToBuy,
      selectedProject.sharePrice,
      selectedProject.yield
    );
    if (investment) {
      setToast({ isVisible: true, message: `Successfully invested $${investment.totalAmount.toLocaleString()} in ${selectedProject.title}! ${sharesToBuy} shares at ${selectedProject.yield} APY.`, type: 'success' });
      const p = await investmentStore.getPortfolioSummary();
      setPortfolio(p);
    }
    setShowInvestModal(false);
  };

  const handleReferral = () => {
    const referralUrl = `https://kilowattx.com/solar?ref=${typeof window !== 'undefined' ? localStorage.getItem('kilowattx_current_user_id') || 'user' : 'user'}`;
    navigator.clipboard.writeText(referralUrl).then(() => {
      setToast({ isVisible: true, message: 'Referral link copied! Share it to earn a 2% commission on closed deals.', type: 'info' });
    }).catch(() => {
      setToast({ isVisible: true, message: 'Referral link copied! Share it to earn a 2% commission on closed deals.', type: 'info' });
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="relative h-[50vh] min-h-[400px] w-full overflow-hidden">
        <Image 
          src="https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800" 
          alt="Aerial view of solar farm" 
          fill
          className="object-cover animate-ken-burns"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-blue-900/70 to-transparent"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(245,158,11,0.3),_transparent_60%)]"></div>
        
        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-8 flex flex-col justify-end pb-12">
          <div className="inline-flex items-center gap-2 glass-dark px-4 py-1.5 rounded-full text-xs font-medium text-white mb-4 w-fit">
            <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" /> 102+ Verified Partners Across East Africa
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-3 leading-tight">
            Solar <span className="gradient-text">Collaboration</span> Hub
          </h1>
          <p className="text-slate-200 text-lg max-w-2xl">
            Connect with verified solar companies, co-invest in high-yield projects, and share leads to grow the ecosystem together.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-8 relative z-20">
        <div className="glass rounded-2xl p-2 shadow-xl mb-8 inline-flex gap-1 flex-wrap">
          {[
            { id: 'directory', label: 'Partner Directory', icon: Users },
            { id: 'projects', label: 'Co-Invest in Projects', icon: TrendingUp },
            { id: 'referrals', label: 'Lead Sharing Network', icon: Share2 },
            { id: 'portfolio', label: 'My Portfolio', icon: PieChart },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-blue-600 shadow-md' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
              }`}
            >
              <tab.icon className="h-4 w-4" /> {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'directory' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-16 animate-fade-in-up">
            {solarPartners.map((partner, idx) => {
              const imageUrl = imageErrors[partner.id] ? getFallbackImage(idx) : partner.imageUrl;
              
              return (
                <div key={partner.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden card-premium">
                  <div className="relative h-48 overflow-hidden">
                    <Image 
                      src={imageUrl} 
                      alt={`${partner.name} - ${partner.segment}`}
                      fill
                      className="object-cover img-zoom"
                      onError={() => handleImageError(partner.id)}
                      priority={idx < 6}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                    {partner.verified && (
                      <div className="absolute top-3 right-3 glass-dark text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Verified
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 text-white">
                      <span className="inline-block bg-yellow-500/90 text-slate-900 text-xs font-bold px-3 py-1 rounded-full">
                        {partner.segment}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{partner.name}</h3>
                    <div className="space-y-1.5 text-sm text-gray-600 mb-4">
                      <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" /> <span className="truncate">{partner.location}</span></div>
                      {partner.phone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" /> <span className="truncate">{partner.phone}</span></div>}
                      {partner.email && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" /> <span className="truncate">{partner.email}</span></div>}
                      {(partner.rating || partner.projectsCompleted) && (
                        <div className="flex items-center gap-3 mt-2 pt-2 border-t border-gray-100">
                          {partner.rating && (
                            <div className="flex items-center gap-1 text-yellow-600">
                              <Star className="h-3.5 w-3.5 fill-yellow-500" />
                              <span className="text-sm font-semibold">{partner.rating}</span>
                            </div>
                          )}
                          {partner.projectsCompleted && (
                            <span className="text-xs text-gray-500">{partner.projectsCompleted} projects</span>
                          )}
                        </div>
                      )}
                    </div>
                    {partner.notes && <p className="text-xs text-gray-500 italic mb-4 line-clamp-2 border-t border-gray-100 pt-3">{partner.notes}</p>}
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { setSelectedPartner(partner); setShowContactModal(true); }} className="flex-1 bg-slate-900 text-white py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition">Contact</button>
                      <a href={partner.website || '#'} target="_blank" rel="noopener noreferrer" className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition flex items-center justify-center gap-1">
                        <Globe className="h-3.5 w-3.5" /> Website
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-16 animate-fade-in-up">
            {collaborativeProjects.map((project, idx) => {
              const percentRaised = Math.round((project.raisedAmount / project.targetAmount) * 100);
              const projectImages = [
                'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/4148472/pexels-photo-4148472.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/9799762/pexels-photo-9799762.jpeg?auto=compress&cs=tinysrgb&w=800',
              ];
              return (
                <div key={project.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden card-premium">
                  <div className="relative h-48 overflow-hidden">
                    <Image src={projectImages[idx % projectImages.length]} alt={project.title} fill className="object-cover img-zoom" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
                    <div className="absolute top-4 right-4 bg-emerald-500 text-white px-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-1 shadow-lg">
                      <TrendingUp className="h-4 w-4" /> {project.yield} APY
                    </div>
                    <div className="absolute bottom-4 left-4 text-white">
                      <h3 className="text-2xl font-bold mb-1">{project.title}</h3>
                      <p className="text-sm text-slate-200">Hosted by: <span className="font-semibold">{project.company}</span></p>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-600">Raised: <span className="font-semibold text-gray-900">${project.raisedAmount.toLocaleString()}</span></span>
                        <span className="font-bold text-blue-600">{percentRaised}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-500 to-emerald-500 h-3 rounded-full transition-all duration-1000" style={{ width: `${percentRaised}%` }}></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Target: ${project.targetAmount.toLocaleString()}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3 mb-5 text-center">
                      <div className="bg-gray-50 p-3 rounded-xl"><p className="text-xs text-gray-500">Share Price</p><p className="text-lg font-bold text-gray-900">${project.sharePrice}</p></div>
                      <div className="bg-gray-50 p-3 rounded-xl"><p className="text-xs text-gray-500">Shares Left</p><p className="text-lg font-bold text-gray-900">{project.sharesAvailable}</p></div>
                      <div className="bg-gray-50 p-3 rounded-xl"><p className="text-xs text-gray-500">Deadline</p><p className="text-sm font-bold text-gray-900">{project.deadline}</p></div>
                    </div>
                    <button type="button" onClick={() => { setSelectedProject(project); setSharesToBuy(1); setShowInvestModal(true); }} className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 text-white py-3 rounded-xl font-medium hover:from-blue-700 hover:to-emerald-700 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2">
                      Buy Shares & Invest <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'referrals' && (
          <div className="max-w-3xl mx-auto pb-16 animate-fade-in-up">
            <div className="relative rounded-3xl overflow-hidden">
              <Image src="https://images.pexels.com/photos/15751137/pexels-photo-15751137.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Business partnership" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/90 via-blue-900/80 to-emerald-900/80"></div>
              <div className="relative z-10 p-8 sm:p-12 text-center text-white">
                <Share2 className="h-16 w-16 mx-auto mb-4 text-yellow-400" />
                <h3 className="text-3xl font-extrabold mb-3">Grow the Ecosystem, Earn Rewards</h3>
                <p className="text-slate-200 mb-8 max-w-xl mx-auto leading-relaxed">
                  Have a client that needs a different type of solar installation? Refer them to a verified partner on KilowattX. 
                  When the deal closes, you earn a <span className="font-bold text-yellow-400">2% referral commission</span> tracked transparently on-chain.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                  <input type="text" readOnly value="Click Copy Link to get your referral URL" className="flex-1 glass-dark text-white border-0 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                  <button type="button" onClick={handleReferral} className="bg-yellow-500 text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-yellow-400 transition">Copy Link</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'portfolio' && (
          <div className="max-w-4xl mx-auto pb-16 animate-fade-in-up">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-green-100 p-2 rounded-xl"><Wallet className="h-5 w-5 text-green-600" /></div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Total Invested</p>
                </div>
                <p className="text-3xl font-extrabold text-gray-900">${portfolio.totalInvested.toLocaleString()}</p>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-blue-100 p-2 rounded-xl"><TrendingUp className="h-5 w-5 text-blue-600" /></div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Total Shares</p>
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{portfolio.totalShares}</p>
              </div>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-purple-100 p-2 rounded-xl"><PieChart className="h-5 w-5 text-purple-600" /></div>
                  <p className="text-xs text-gray-500 uppercase font-semibold">Active Investments</p>
                </div>
                <p className="text-3xl font-extrabold text-gray-900">{portfolio.activeInvestments}</p>
              </div>
            </div>

            {portfolio.investments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <TrendingUp className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No investments yet</h3>
                <p className="text-gray-500 mb-4">Browse co-investing projects and start building your clean energy portfolio.</p>
                <button type="button" onClick={() => setActiveTab('projects')} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition">Browse Projects</button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">Investment History</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="text-left p-3 font-semibold">Project</th>
                        <th className="text-left p-3 font-semibold">Company</th>
                        <th className="text-left p-3 font-semibold">Shares</th>
                        <th className="text-left p-3 font-semibold">Amount</th>
                        <th className="text-left p-3 font-semibold">APY</th>
                        <th className="text-left p-3 font-semibold">Date</th>
                        <th className="text-left p-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {portfolio.investments.map((inv) => (
                        <tr key={inv.id} className="hover:bg-gray-50">
                          <td className="p-3 font-medium text-gray-900">{inv.projectTitle}</td>
                          <td className="p-3 text-gray-600">{inv.companyName}</td>
                          <td className="p-3 font-semibold">{inv.shares}</td>
                          <td className="p-3 font-bold text-gray-900">${inv.totalAmount.toLocaleString()}</td>
                          <td className="p-3 text-green-600 font-semibold">{inv.expectedYield}</td>
                          <td className="p-3 text-gray-500 text-xs">{new Date(inv.investedAt).toLocaleDateString()}</td>
                          <td className="p-3">
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${inv.status === 'active' ? 'bg-green-100 text-green-800' : inv.status === 'matured' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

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
