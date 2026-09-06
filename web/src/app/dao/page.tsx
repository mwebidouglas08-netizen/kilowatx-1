'use client';
import type { Metadata } from 'next';
import { Vote, Users, TrendingUp } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Community Energy DAOs — Decentralized Governance',
  description: 'Collectively own solar infrastructure, govern micro-grids, and participate in decentralized energy decision-making through DAO governance.',
};
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { DAO_CONTRACT_ADDRESS, daoAbi } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useState, useEffect } from 'react';

export default function DAOPage() {
  const proposals = [
    { id: 1, title: 'Expand Kisumu Micro-Grid by 20kW', status: 'Active', votesFor: 1250, votesAgainst: 300 },
    { id: 2, title: 'Adjust P2P Trading Fee to 0.5%', status: 'Active', votesFor: 800, votesAgainst: 950 },
    { id: 3, title: 'Partner with Local NGO for Off-Grid Subsidies', status: 'Passed', votesFor: 2100, votesAgainst: 100 },
  ];

  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  
  const [selectedProposal, setSelectedProposal] = useState<any>(null);
  const [voteChoice, setVoteChoice] = useState<'Yes' | 'No'>('Yes');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  useEffect(() => {
    if (isSuccess) {
      setToast({ isVisible: true, message: `Vote "${voteChoice}" recorded on-chain! Tx: ${hash?.slice(0, 15)}...`, type: 'success' });
      setSelectedProposal(null);
    }
  }, [isSuccess, hash, voteChoice]);

  const handleVote = () => {
    if (!DAO_CONTRACT_ADDRESS) {
      setToast({ isVisible: true, message: 'DAO contract not configured!', type: 'error' });
      return;
    }
    writeContract({
      address: DAO_CONTRACT_ADDRESS,
      abi: daoAbi,
      functionName: 'castVote',
      args: [BigInt(selectedProposal.id), voteChoice === 'Yes' ? 1 : 0],
    });
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=2072" alt="DAO" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Vote className="text-purple-400" /> Community Energy DAO</h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Pool resources, collectively own solar infrastructure, and govern its usage through decentralized voting.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8 -mt-12 relative z-10">
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1"><p className="text-gray-500 text-sm">DAO Treasury</p><p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">$124,500</p></div>
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1"><p className="text-gray-500 text-sm">Infrastructure Owned</p><p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">150 kW</p></div>
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1"><p className="text-gray-500 text-sm">Active Members</p><p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">1,240</p></div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 animate-fade-in-up-delay-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Users className="h-5 w-5 text-purple-500" /> Governance Proposals</h2>
          <div className="space-y-4">
            {proposals.map((prop) => (
              <div key={prop.id} className="border border-gray-100 rounded-xl p-5 hover:bg-gray-50/50 transition-all hover:shadow-md">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{prop.title}</h3>
                    <span className={`text-xs px-2.5 py-1 rounded-full mt-2 inline-block font-medium ${prop.status === 'Active' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>{prop.status}</span>
                  </div>
                  {prop.status === 'Active' && (
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button onClick={() => { setSelectedProposal(prop); setVoteChoice('Yes'); }} className="flex-1 sm:flex-none bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors shadow-sm">Vote Yes</button>
                      <button onClick={() => { setSelectedProposal(prop); setVoteChoice('No'); }} className="flex-1 sm:flex-none bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-red-700 transition-colors shadow-sm">Vote No</button>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1"><TrendingUp className="h-4 w-4 text-green-500" /> {prop.votesFor} For</span>
                  <span className="flex items-center gap-1"><TrendingUp className="h-4 w-4 text-red-500 rotate-180" /> {prop.votesAgainst} Against</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedProposal && (
        <Modal isOpen={!!selectedProposal} onClose={() => !(isPending || isConfirming) && setSelectedProposal(null)} title="Confirm Vote">
          <div className="space-y-4">
            <p className="text-gray-600">You are about to cast a <span className={`font-bold ${voteChoice === 'Yes' ? 'text-green-600' : 'text-red-600'}`}>{voteChoice}</span> vote on:</p>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 font-medium text-gray-900">"{selectedProposal.title}"</div>
            <button onClick={handleVote} disabled={isPending || isConfirming} className={`w-full text-white py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${voteChoice === 'Yes' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {isPending || isConfirming ? 'Submitting to Blockchain...' : `Confirm ${voteChoice} Vote`}
            </button>
          </div>
        </Modal>
      )}
      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
