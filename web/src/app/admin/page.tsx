'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Users, Wrench, DollarSign, CheckCircle, XCircle, FileText, LogOut, AlertTriangle } from 'lucide-react';
import { isAuthenticated, logout } from '@/lib/adminAuth';
import { careStore, useCareStore } from '@/lib/careStore';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

export default function AdminDashboard() {
  const router = useRouter();
  const store = useCareStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'kyc' | 'requests'>('overview');
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  // Auth check
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/admin/login');
    }
  }, [router]);

  const handleLogout = () => {
    logout();
    router.push('/admin/login');
  };

  const handleApprove = (appId: string) => {
    careStore.adminApprove(appId);
    setToast({ isVisible: true, message: 'Technician approved successfully!', type: 'success' });
  };

  const handleReject = () => {
    if (!rejectModal || !rejectReason.trim()) return;
    careStore.adminReject(rejectModal, rejectReason);
    setToast({ isVisible: true, message: 'Technician application rejected.', type: 'info' });
    setRejectModal(null);
    setRejectReason('');
  };

  const pendingApps = store.applications.filter((a) => a.status === 'pending');
  const approvedTechs = store.technicians.filter((t) => t.status === 'approved');
  const totalRevenue = store.technicians.reduce((sum, t) => sum + t.earnings, 0);

  if (!isAuthenticated()) return null; // Prevent flash of content

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 p-1.5 rounded-lg"><Shield className="h-5 w-5 text-white" /></div>
            <span className="text-xl font-bold text-gray-900">KilowattX Admin</span>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 transition">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-gray-200">
          {[
            { id: 'overview', label: 'Platform Overview' },
            { id: 'kyc', label: `Technician KYC (${pendingApps.length} Pending)` },
            { id: 'requests', label: 'Service Requests' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 px-4 font-medium text-sm transition ${
                activeTab === tab.id ? 'text-slate-900 border-b-2 border-slate-900' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-blue-100 p-2 rounded-lg"><Users className="h-6 w-6 text-blue-600" /></div>
                <p className="text-sm text-gray-500">Total Users</p>
              </div>
              <p className="text-3xl font-bold text-gray-900">500+</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-green-100 p-2 rounded-lg"><CheckCircle className="h-6 w-6 text-green-600" /></div>
                <p className="text-sm text-gray-500">Verified Technicians</p>
              </div>
              <p className="text-3xl font-bold text-gray-900">{approvedTechs.length}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-yellow-100 p-2 rounded-lg"><AlertTriangle className="h-6 w-6 text-yellow-600" /></div>
                <p className="text-sm text-gray-500">Pending KYC</p>
              </div>
              <p className="text-3xl font-bold text-gray-900">{pendingApps.length}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-purple-100 p-2 rounded-lg"><DollarSign className="h-6 w-6 text-purple-600" /></div>
                <p className="text-sm text-gray-500">Platform Revenue (Est.)</p>
              </div>
              <p className="text-3xl font-bold text-gray-900">${(totalRevenue * 0.15).toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* KYC TAB */}
        {activeTab === 'kyc' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Pending Technician Applications</h2>
            </div>
            {pendingApps.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="font-medium">All caught up! No pending applications.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingApps.map((app) => (
                  <div key={app.id} className="p-6 hover:bg-gray-50 transition">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-gray-400" />
                          <h3 className="text-lg font-bold text-gray-900">{app.name}</h3>
                          <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-0.5 rounded-full">Pending</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-gray-600">
                          <p><span className="font-medium text-gray-900">Email:</span> {app.email}</p>
                          <p><span className="font-medium text-gray-900">Phone:</span> {app.phone}</p>
                          <p><span className="font-medium text-gray-900">Specialty:</span> {app.specialty}</p>
                          <p><span className="font-medium text-gray-900">M-Pesa:</span> {app.mpesaNumber}</p>
                        </div>
                        <div className="pt-3 border-t border-gray-100">
                          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Submitted Documents</p>
                          <div className="flex flex-wrap gap-3">
                            <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg text-sm text-gray-700">
                              <FileText className="h-4 w-4" /> {app.idDocumentName}
                            </div>
                            <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg text-sm text-gray-700">
                              <FileText className="h-4 w-4" /> {app.certDocumentName}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex lg:flex-col gap-3 min-w-[200px]">
                        <button type="button" onClick={() => handleApprove(app.id)} className="flex-1 bg-green-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center justify-center gap-2">
                          <CheckCircle className="h-4 w-4" /> Approve
                        </button>
                        <button type="button" onClick={() => setRejectModal(app.id)} className="flex-1 bg-red-50 text-red-600 border border-red-200 px-4 py-2.5 rounded-xl font-medium hover:bg-red-100 transition flex items-center justify-center gap-2">
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* REQUESTS TAB */}
        {activeTab === 'requests' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Recent Platform Service Requests</h2>
            </div>
            {store.requests.length === 0 ? (
              <div className="p-12 text-center text-gray-500">No service requests found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-6 py-3 font-medium">User</th>
                      <th className="px-6 py-3 font-medium">Issue</th>
                      <th className="px-6 py-3 font-medium">Technician</th>
                      <th className="px-6 py-3 font-medium">Status</th>
                      <th className="px-6 py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {store.requests.map((req) => (
                      <tr key={req.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{req.userName}</td>
                        <td className="px-6 py-4 text-gray-600">{req.issueType}</td>
                        <td className="px-6 py-4 text-gray-600">{req.technicianName || 'Unassigned'}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                            req.status === 'approved' ? 'bg-green-100 text-green-800' :
                            req.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {req.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-500">{new Date(req.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Reject Modal */}
      {rejectModal && (
        <Modal isOpen={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Application">
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Please provide a reason for rejection. This will be shared with the applicant.</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full rounded-xl border-gray-200 shadow-sm focus:border-red-500 focus:ring-red-500 p-3 border"
              rows={4}
              placeholder="e.g., ID document is blurry, certification expired..."
            />
            <div className="flex gap-3">
              <button type="button" onClick={() => setRejectModal(null)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-200 transition">Cancel</button>
              <button type="button" onClick={handleReject} className="flex-1 bg-red-600 text-white py-3 rounded-xl font-medium hover:bg-red-700 transition">Confirm Rejection</button>
            </div>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
