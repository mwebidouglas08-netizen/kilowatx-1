'use client';
import { Vote, Users, TrendingUp, Plus, DollarSign, Clock, CheckCircle, XCircle, FileText, Shield, History, Wallet, Gavel, Landmark } from 'lucide-react';

import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { DAO_CONTRACT_ADDRESS, daoAbi } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useState, useEffect, useMemo } from 'react';
import { FadeInText } from '@/components/TextAnimation';

type ProposalType = 'treasury' | 'infrastructure' | 'policy' | 'partnership' | 'technical';

interface Proposal {
  id: number;
  title: string;
  description: string;
  type: ProposalType;
  status: 'Active' | 'Passed' | 'Rejected' | 'Pending';
  votesFor: number;
  votesAgainst: number;
  quorum: number;
  totalVoters: number;
  creator: string;
  createdAt: number;
  endsAt: number;
  executionBudget?: number;
  txHash?: string;
}

interface DAOMember {
  id: string;
  name: string;
  address: string;
  votingPower: number;
  joinedAt: number;
  proposalsCreated: number;
  votesCast: number;
  reputation: number;
}

interface TreasuryRecord {
  id: string;
  type: 'income' | 'expense' | 'allocation';
  description: string;
  amount: number;
  date: number;
  category: string;
  status: 'confirmed' | 'pending';
}

interface GovernanceRecord {
  id: string;
  proposalTitle: string;
  action: string;
  executedBy: string;
  date: number;
  result: string;
  txHash?: string;
}

interface VotingHistory {
  proposalId: number;
  proposalTitle: string;
  choice: 'Yes' | 'No' | 'Abstain';
  weight: number;
  timestamp: number;
}

const PROPOSAL_TYPES: Record<ProposalType, { label: string; color: string; icon: any }> = {
  treasury: { label: 'Treasury', color: 'bg-green-100 text-green-700', icon: DollarSign },
  infrastructure: { label: 'Infrastructure', color: 'bg-blue-100 text-blue-700', icon: Landmark },
  policy: { label: 'Policy', color: 'bg-purple-100 text-purple-700', icon: Gavel },
  partnership: { label: 'Partnership', color: 'bg-orange-100 text-orange-700', icon: Users },
  technical: { label: 'Technical', color: 'bg-cyan-100 text-cyan-700', icon: FileText },
};

const MOCK_PROPOSALS: Proposal[] = [
  { id: 1, title: 'Expand Kisumu Micro-Grid by 20kW', description: 'Allocate $15,000 from treasury to expand the Kisumu micro-grid installation to serve 100 additional households.', type: 'infrastructure', status: 'Active', votesFor: 1250, votesAgainst: 300, quorum: 500, totalVoters: 1550, creator: 'Sunspot Energy', createdAt: Date.now() - 86400000 * 5, endsAt: Date.now() + 86400000 * 2, executionBudget: 15000 },
  { id: 2, title: 'Adjust P2P Trading Fee to 0.5%', description: 'Reduce the P2P energy trading fee from 1% to 0.5% to increase marketplace liquidity and attract more prosumers.', type: 'policy', status: 'Active', votesFor: 800, votesAgainst: 950, quorum: 500, totalVoters: 1750, creator: 'Green Energy Africa', createdAt: Date.now() - 86400000 * 3, endsAt: Date.now() + 86400000 * 4 },
  { id: 3, title: 'Partner with Local NGO for Off-Grid Subsidies', description: 'Allocate $5,000 to partner with PowerAfrica NGO for subsidizing off-grid solar installations.', type: 'partnership', status: 'Passed', votesFor: 2100, votesAgainst: 100, quorum: 500, totalVoters: 2200, creator: 'Plexus Energy', createdAt: Date.now() - 86400000 * 10, endsAt: Date.now() - 86400000 * 3, executionBudget: 5000, txHash: '0xaaaa...1111' },
  { id: 4, title: 'Treasury Report Q3 2026', description: 'Approve the quarterly treasury report and authorize disbursement of $8,000 for operational expenses.', type: 'treasury', status: 'Passed', votesFor: 1800, votesAgainst: 50, quorum: 500, totalVoters: 1850, creator: 'DAO Council', createdAt: Date.now() - 86400000 * 15, endsAt: Date.now() - 86400000 * 8, executionBudget: 8000, txHash: '0xbbbb...2222' },
  { id: 5, title: 'Deploy Smart Meter v2 Firmware', description: 'Approve firmware upgrade for 500 smart meters to enable real-time grid balancing and improved data accuracy.', type: 'technical', status: 'Active', votesFor: 600, votesAgainst: 120, quorum: 500, totalVoters: 720, creator: 'KilowattX Team', createdAt: Date.now() - 86400000 * 1, endsAt: Date.now() + 86400000 * 6 },
  { id: 6, title: 'Reject High-Fee Hardware Vendor', description: 'Vote to reject the proposed hardware vendor due to 40% above-market pricing and poor warranty terms.', type: 'partnership', status: 'Rejected', votesFor: 200, votesAgainst: 1900, quorum: 500, totalVoters: 2100, creator: 'Green Energy Africa', createdAt: Date.now() - 86400000 * 20, endsAt: Date.now() - 86400000 * 13 },
];

const MOCK_MEMBERS: DAOMember[] = [
  { id: 'm_1', name: 'Sunspot Energy', address: '0x1234...5678', votingPower: 850, joinedAt: Date.now() - 86400000 * 90, proposalsCreated: 3, votesCast: 28, reputation: 92 },
  { id: 'm_2', name: 'Green Energy Africa', address: '0x9abc...def0', votingPower: 720, joinedAt: Date.now() - 86400000 * 60, proposalsCreated: 5, votesCast: 22, reputation: 88 },
  { id: 'm_3', name: 'Plexus Energy', address: '0x5678...9abc', votingPower: 600, joinedAt: Date.now() - 86400000 * 45, proposalsCreated: 2, votesCast: 18, reputation: 85 },
  { id: 'm_4', name: 'Davis & Shirtliff', address: '0xdef0...1234', votingPower: 450, joinedAt: Date.now() - 86400000 * 30, proposalsCreated: 1, votesCast: 15, reputation: 78 },
  { id: 'm_5', name: 'PowerGen Renewable', address: '0xabcd...ef01', votingPower: 380, joinedAt: Date.now() - 86400000 * 15, proposalsCreated: 0, votesCast: 10, reputation: 72 },
];

const MOCK_TREASURY: TreasuryRecord[] = [
  { id: 'tr_1', type: 'income', description: 'Carbon credit sales revenue', amount: 4500, date: Date.now() - 86400000 * 5, category: 'Carbon Credits', status: 'confirmed' },
  { id: 'tr_2', type: 'income', description: 'P2P trading fees collected', amount: 2800, date: Date.now() - 86400000 * 3, category: 'Trading Fees', status: 'confirmed' },
  { id: 'tr_3', type: 'expense', description: 'Smart meter maintenance', amount: -1200, date: Date.now() - 86400000 * 2, category: 'Operations', status: 'confirmed' },
  { id: 'tr_4', type: 'allocation', description: 'Kisumu expansion fund', amount: -5000, date: Date.now() - 86400000, category: 'Infrastructure', status: 'pending' },
  { id: 'tr_5', type: 'income', description: 'Membership fees', amount: 1500, date: Date.now() - 86400000 * 7, category: 'Memberships', status: 'confirmed' },
];

const MOCK_GOVERNANCE: GovernanceRecord[] = [
  { id: 'g_1', proposalTitle: 'Treasury Report Q3 2026', action: 'Approved treasury report', executedBy: 'DAO Council', date: Date.now() - 86400000 * 8, result: 'Executed', txHash: '0xbbbb...2222' },
  { id: 'g_2', proposalTitle: 'Partner with Local NGO for Off-Grid Subsidies', action: 'Released $5,000 to PowerAfrica', executedBy: 'Sunspot Energy', date: Date.now() - 86400000 * 3, result: 'Executed', txHash: '0xaaaa...1111' },
  { id: 'g_3', proposalTitle: 'Reject High-Fee Hardware Vendor', action: 'Vendor contract terminated', executedBy: 'System', date: Date.now() - 86400000 * 13, result: 'Executed' },
];

const MOCK_VOTING_HISTORY: VotingHistory[] = [
  { proposalId: 1, proposalTitle: 'Expand Kisumu Micro-Grid by 20kW', choice: 'Yes', weight: 850, timestamp: Date.now() - 86400000 * 4 },
  { proposalId: 2, proposalTitle: 'Adjust P2P Trading Fee to 0.5%', choice: 'No', weight: 850, timestamp: Date.now() - 86400000 * 2 },
  { proposalId: 3, proposalTitle: 'Partner with Local NGO for Off-Grid Subsidies', choice: 'Yes', weight: 850, timestamp: Date.now() - 86400000 * 9 },
  { proposalId: 5, proposalTitle: 'Deploy Smart Meter v2 Firmware', choice: 'Yes', weight: 850, timestamp: Date.now() - 86400000 },
];

export default function DAOPage() {
  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [voteChoice, setVoteChoice] = useState<'Yes' | 'No'>('Yes');
  const [activeTab, setActiveTab] = useState<'proposals' | 'members' | 'treasury' | 'governance' | 'voting-history'>('proposals');
  const [createModal, setCreateModal] = useState(false);
  const [newProposal, setNewProposal] = useState({ title: '', description: '', type: 'infrastructure' as ProposalType, budget: '' });
  const [proposalFilter, setProposalFilter] = useState<string>('all');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const treasuryBalance = useMemo(() => {
    return MOCK_TREASURY.reduce((sum, r) => sum + r.amount, 0);
  }, []);

  useEffect(() => {
    if (isSuccess) {
      setToast({ isVisible: true, message: `Vote "${voteChoice}" recorded on-chain! Tx: ${hash?.slice(0, 15)}...`, type: 'success' });
      setSelectedProposal(null);
    }
  }, [isSuccess, hash, voteChoice]);

  const handleVote = () => {
    if (!DAO_CONTRACT_ADDRESS) {
      setToast({ isVisible: true, message: `Vote "${voteChoice}" recorded (demo mode — no wallet required). Your voting power (850 VP) has been applied.`, type: 'success' });
      setSelectedProposal(null);
      return;
    }
    try {
      writeContract({
        address: DAO_CONTRACT_ADDRESS,
        abi: daoAbi,
        functionName: 'castVote',
        args: [BigInt(selectedProposal!.id), voteChoice === 'Yes' ? 1 : 0],
      });
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Wallet not connected. Please connect your wallet to vote on-chain.', type: 'error' });
    }
  };

  const handleCreateProposal = () => {
    if (!newProposal.title || !newProposal.description) return;
    setToast({ isVisible: true, message: `Proposal "${newProposal.title}" submitted to DAO! It will appear after blockchain confirmation.`, type: 'success' });
    setCreateModal(false);
    setNewProposal({ title: '', description: '', type: 'infrastructure', budget: '' });
  };

  const filteredProposals = useMemo(() => {
    if (proposalFilter === 'all') return MOCK_PROPOSALS;
    return MOCK_PROPOSALS.filter((p) => p.status.toLowerCase() === proposalFilter);
  }, [proposalFilter]);

  const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDateTime = (ts: number) => new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getDaysRemaining = (endsAt: number) => {
    const diff = endsAt - Date.now();
    if (diff <= 0) return 'Ended';
    return `${Math.ceil(diff / 86400000)}d left`;
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800" alt="DAO" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <FadeInText as="h1" className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Vote className="text-purple-400" /> Community Energy DAO</FadeInText>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Pool resources, collectively own solar infrastructure, and govern its usage through decentralized voting.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8 -mt-12 relative z-10">
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
            <DollarSign className="h-5 w-5 text-green-500 mb-2" />
            <p className="text-gray-500 text-sm">DAO Treasury</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">${treasuryBalance.toLocaleString()}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
            <Landmark className="h-5 w-5 text-blue-500 mb-2" />
            <p className="text-gray-500 text-sm">Infrastructure Owned</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">150 kW</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
            <Users className="h-5 w-5 text-purple-500 mb-2" />
            <p className="text-gray-500 text-sm">Active Members</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{MOCK_MEMBERS.length}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
            <FileText className="h-5 w-5 text-orange-500 mb-2" />
            <p className="text-gray-500 text-sm">Total Proposals</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{MOCK_PROPOSALS.length}</p>
          </div>
        </div>

        {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto scrollbar-thin" role="tablist">
          {[
            { id: 'proposals', label: 'Proposals' },
            { id: 'members', label: 'Members' },
            { id: 'treasury', label: 'Treasury' },
            { id: 'governance', label: 'Governance' },
            { id: 'voting-history', label: 'My Voting' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-1 rounded-t ${activeTab === tab.id ? 'text-purple-600 border-b-2 border-purple-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PROPOSALS TAB */}
        {activeTab === 'proposals' && (
          <div role="tabpanel">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div className="flex gap-1 flex-wrap">
                {['all', 'active', 'passed', 'rejected'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setProposalFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition capitalize ${proposalFilter === f ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setCreateModal(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-purple-700 transition flex items-center gap-1"
              >
                <Plus className="h-4 w-4" /> New Proposal
              </button>
            </div>

            <div className="space-y-4">
              {filteredProposals.map((prop) => {
                const typeConfig = PROPOSAL_TYPES[prop.type];
                const TypeIcon = typeConfig.icon;
                const totalVotes = prop.votesFor + prop.votesAgainst;
                const forPercent = totalVotes > 0 ? (prop.votesFor / totalVotes) * 100 : 0;
                const quorumMet = prop.totalVoters >= prop.quorum;

                return (
                  <div key={prop.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-3">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className={`${typeConfig.color} text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1`}>
                            <TypeIcon className="h-3 w-3" /> {typeConfig.label}
                          </span>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${prop.status === 'Active' ? 'bg-blue-50 text-blue-700' : prop.status === 'Passed' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            {prop.status}
                          </span>
                          {prop.executionBudget && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                              Budget: ${prop.executionBudget.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-gray-900 text-lg">{prop.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">{prop.description}</p>
                        <p className="text-xs text-gray-400 mt-2">By {prop.creator} • {formatDate(prop.createdAt)} • {getDaysRemaining(prop.endsAt)}</p>
                      </div>
                      {prop.status === 'Active' && (
                        <div className="flex gap-2 w-full sm:w-auto shrink-0">
                          <button onClick={() => { setSelectedProposal(prop); setVoteChoice('Yes'); }} className="flex-1 sm:flex-none bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors shadow-sm">Vote Yes</button>
                          <button onClick={() => { setSelectedProposal(prop); setVoteChoice('No'); }} className="flex-1 sm:flex-none bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-red-700 transition-colors shadow-sm">Vote No</button>
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3 text-green-500" /> {prop.votesFor} For ({forPercent.toFixed(0)}%)</span>
                        <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3 text-red-500 rotate-180" /> {prop.votesAgainst} Against ({(100 - forPercent).toFixed(0)}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-gradient-to-r from-green-500 to-green-400 h-2 rounded-full transition-all" style={{ width: `${forPercent}%` }} />
                      </div>
                      <div className="flex justify-between mt-2 text-xs text-gray-500">
                        <span>{prop.totalVoters} voters</span>
                        <span className={quorumMet ? 'text-green-600 font-medium' : 'text-red-500'}>
                          Quorum: {prop.totalVoters}/{prop.quorum} {quorumMet ? 'Met' : 'Not Met'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MEMBERS TAB */}
        {activeTab === 'members' && (
          <div role="tabpanel" className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Voting Power</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Proposals</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Votes Cast</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Reputation</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {MOCK_MEMBERS.slice().sort((a, b) => b.votingPower - a.votingPower).map((member) => (
                    <tr key={member.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{member.name}</div>
                        <div className="text-xs text-gray-500 font-mono">{member.address}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">{member.votingPower} VP</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{member.proposalsCreated}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{member.votesCast}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1">
                          <div className="w-12 bg-gray-200 rounded-full h-1.5">
                            <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${member.reputation}%` }} />
                          </div>
                          <span className="text-xs font-bold text-gray-700">{member.reputation}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{formatDate(member.joinedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TREASURY TAB */}
        {activeTab === 'treasury' && (
          <div role="tabpanel" className="space-y-4">
            <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl p-6 text-white mb-6">
              <p className="text-sm opacity-80">Total Treasury Balance</p>
              <p className="text-4xl font-extrabold mt-1">${treasuryBalance.toLocaleString()}</p>
              <p className="text-sm opacity-70 mt-1">Across {MOCK_TREASURY.length} transactions</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-100">
                {MOCK_TREASURY.map((record) => (
                  <div key={record.id} className="p-5 hover:bg-gray-50 transition flex items-center gap-4">
                    <div className={`p-2.5 rounded-xl shrink-0 ${record.type === 'income' ? 'bg-green-100' : record.type === 'expense' ? 'bg-red-100' : 'bg-blue-100'}`}>
                      {record.type === 'income' ? <TrendingUp className="h-4 w-4 text-green-600" /> : record.type === 'expense' ? <XCircle className="h-4 w-4 text-red-600" /> : <Wallet className="h-4 w-4 text-blue-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{record.description}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{record.category} • {formatDate(record.date)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`font-bold ${record.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {record.amount >= 0 ? '+' : ''}${Math.abs(record.amount).toLocaleString()}
                      </p>
                      <span className={`text-xs font-medium ${record.status === 'confirmed' ? 'text-green-600' : 'text-yellow-600'}`}>
                        {record.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* GOVERNANCE TAB */}
        {activeTab === 'governance' && (
          <div role="tabpanel" className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-600" /> Governance Records
              </h2>
              <p className="text-sm text-gray-500 mt-1">History of all executed governance decisions and their outcomes.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-100">
                {MOCK_GOVERNANCE.map((record) => (
                  <div key={record.id} className="p-5 hover:bg-gray-50 transition">
                    <div className="flex items-start gap-3">
                      <div className="bg-green-100 p-2 rounded-xl shrink-0">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900">{record.proposalTitle}</h3>
                        <p className="text-sm text-gray-600 mt-1">{record.action}</p>
                        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                          <span>By {record.executedBy}</span>
                          <span>{formatDateTime(record.date)}</span>
                          <span className="text-green-600 font-medium">{record.result}</span>
                          {record.txHash && <span className="font-mono">Tx: {record.txHash}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* VOTING HISTORY TAB */}
        {activeTab === 'voting-history' && (
          <div role="tabpanel" className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <History className="h-5 w-5 text-indigo-600" /> Your Voting History
              </h2>
              <p className="text-sm text-gray-500 mt-1">Transparent record of all your votes cast in the DAO.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-100">
                {MOCK_VOTING_HISTORY.map((vote, idx) => (
                  <div key={idx} className="p-5 hover:bg-gray-50 transition flex items-center gap-4">
                    <div className={`p-2.5 rounded-xl shrink-0 ${vote.choice === 'Yes' ? 'bg-green-100' : 'bg-red-100'}`}>
                      {vote.choice === 'Yes' ? <CheckCircle className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{vote.proposalTitle}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{formatDateTime(vote.timestamp)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${vote.choice === 'Yes' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {vote.choice}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">{vote.weight} VP</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Vote Modal */}
      {selectedProposal && (
        <Modal isOpen={!!selectedProposal} onClose={() => !(isPending || isConfirming) && setSelectedProposal(null)} title="Confirm Vote">
          <div className="space-y-4">
            <p className="text-gray-600">You are about to cast a <span className={`font-bold ${voteChoice === 'Yes' ? 'text-green-600' : 'text-red-600'}`}>{voteChoice}</span> vote on:</p>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="font-medium text-gray-900">&quot;{selectedProposal.title}&quot;</p>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                <span>Your weight: 850 VP</span>
                <span>Quorum: {selectedProposal.quorum}</span>
              </div>
            </div>
            <button onClick={handleVote} disabled={isPending || isConfirming} className={`w-full text-white py-3 rounded-xl font-medium transition-all disabled:opacity-50 ${voteChoice === 'Yes' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {isPending || isConfirming ? 'Submitting to Blockchain...' : `Confirm ${voteChoice} Vote`}
            </button>
          </div>
        </Modal>
      )}

      {/* Create Proposal Modal */}
      {createModal && (
        <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="Create New Proposal">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Proposal Title</label>
              <input
                type="text"
                value={newProposal.title}
                onChange={(e) => setNewProposal((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-purple-500 focus:ring-purple-500 p-3 border"
                placeholder="e.g., Expand solar capacity in Mombasa"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={newProposal.description}
                onChange={(e) => setNewProposal((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-purple-500 focus:ring-purple-500 p-3 border"
                rows={4}
                placeholder="Describe the proposal in detail..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Proposal Type</label>
              <select
                value={newProposal.type}
                onChange={(e) => setNewProposal((p) => ({ ...p, type: e.target.value as ProposalType }))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-purple-500 focus:ring-purple-500 p-3 border"
              >
                {Object.entries(PROPOSAL_TYPES).map(([key, config]) => (
                  <option key={key} value={key}>{config.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Execution Budget (optional)</label>
              <input
                type="number"
                value={newProposal.budget}
                onChange={(e) => setNewProposal((p) => ({ ...p, budget: e.target.value }))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-purple-500 focus:ring-purple-500 p-3 border"
                placeholder="$0"
              />
            </div>
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-xs text-purple-800 flex items-start gap-2">
              <Shield className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Proposals require a quorum of 500 voting power to pass. Voting period is 7 days.</span>
            </div>
            <button
              type="button"
              onClick={handleCreateProposal}
              disabled={!newProposal.title || !newProposal.description}
              className="w-full bg-purple-600 text-white py-3 rounded-xl font-medium hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Submit Proposal
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
