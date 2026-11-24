'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users, Wrench, FileText, DollarSign, Leaf, Zap, Activity, Search, Filter,
  RefreshCw, BarChart3, Clock, AlertTriangle, CheckCircle, XCircle, Eye,
  Shield, CreditCard, Lock, Nfc, Vote, ShoppingCart, Settings, TrendingUp,
  ChevronDown, ChevronUp, ArrowUpRight, ArrowDownRight, Radio, AlertOctagon,
  Info, Bell, Database, Wifi, WifiOff, ServerCrash
} from 'lucide-react';
import { adminMonitorStore, useAdminMonitor, useRealtimeAdminMonitor, type EventType, type Severity, type SystemEvent, type AdminStats } from '@/lib/adminMonitorStore';
import { isAuthenticated, logout } from '@/lib/adminAuth';
import { useRouter } from 'next/navigation';
import { Toast } from '@/components/ui/Toast';

type AdminTab = 'overview' | 'users' | 'technicians' | 'payments' | 'escrow' | 'meters' | 'carbon' | 'nfts' | 'dao' | 'bulkbuy' | 'logs';

const TAB_CONFIG: { id: AdminTab; label: string; icon: any }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'technicians', label: 'Technicians', icon: Wrench },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'escrow', label: 'Escrow', icon: Lock },
  { id: 'meters', label: 'Meters', icon: Zap },
  { id: 'carbon', label: 'Carbon', icon: Leaf },
  { id: 'nfts', label: 'NFTs', icon: Nfc },
  { id: 'dao', label: 'DAO', icon: Vote },
  { id: 'bulkbuy', label: 'Bulk Buy', icon: ShoppingCart },
  { id: 'logs', label: 'System Logs', icon: ServerCrash },
];

const SEVERITY_CONFIG: Record<Severity, { color: string; bg: string; icon: any }> = {
  info: { color: 'text-blue-500', bg: 'bg-blue-50 border-blue-200', icon: Info },
  success: { color: 'text-green-500', bg: 'bg-green-50 border-green-200', icon: CheckCircle },
  warning: { color: 'text-yellow-500', bg: 'bg-yellow-50 border-yellow-200', icon: AlertTriangle },
  error: { color: 'text-red-500', bg: 'bg-red-50 border-red-200', icon: XCircle },
  critical: { color: 'text-red-700', bg: 'bg-red-100 border-red-300', icon: AlertOctagon },
};

function formatCurrency(amount: number): string {
  return `KES ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function StatCard({ label, value, icon: Icon, color, subtext }: { label: string; value: string | number; icon: any; color: string; subtext?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide truncate">{label}</p>
          <p className={`text-xl sm:text-2xl font-bold mt-1 ${color}`}>{value}</p>
          {subtext && <p className="text-xs text-gray-400 mt-0.5">{subtext}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${color.replace('text-', 'bg-').replace('600', '100').replace('500', '100').replace('700', '100')}`}>
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
      </div>
    </div>
  );
}

function ActivityFeed({ events, loading }: { events: SystemEvent[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse flex gap-3 p-3 rounded-lg bg-gray-50">
            <div className="h-8 w-8 rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
      {events.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">No activity recorded yet.</p>
      )}
      {events.map((event) => {
        const cfg = SEVERITY_CONFIG[event.severity];
        const SevIcon = cfg.icon;
        return (
          <div key={event.id} className={`flex items-start gap-3 p-3 rounded-lg border ${cfg.bg} transition-colors`}>
            <div className="mt-0.5">
              <SevIcon className={`h-4 w-4 ${cfg.color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{event.title}</p>
              <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{event.message}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-gray-400">{timeAgo(event.created_at)}</span>
                {event.user_name && (
                  <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full">
                    {event.user_name}
                  </span>
                )}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${cfg.color} bg-white border ${cfg.bg}`}>
                  {event.severity}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function HourlyChart({ data }: { data: { hour: string; events: number; severity: Severity }[] }) {
  const maxEvents = Math.max(...data.map((d) => d.events), 1);
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">Hourly Activity (24h)</h3>
      <div className="flex items-end gap-1 h-32">
        {data.map((d, i) => {
          const height = (d.events / maxEvents) * 100;
          const color = SEVERITY_CONFIG[d.severity].color.replace('text-', 'bg-');
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                {d.events} events
              </div>
              <div
                className={`w-full rounded-t ${color} transition-all duration-300 min-h-[2px]`}
                style={{ height: `${Math.max(height, 2)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between mt-2">
        <span className="text-[10px] text-gray-400">{data[0]?.hour?.slice(11, 13) || '00'}:00</span>
        <span className="text-[10px] text-gray-400">Now</span>
      </div>
    </div>
  );
}

function LogsTab({ events, loading }: { events: SystemEvent[]; loading: boolean }) {
  const [filterSeverity, setFilterSeverity] = useState<Severity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = events;
    if (filterSeverity !== 'all') result = result.filter((e) => e.severity === filterSeverity);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) => e.title.toLowerCase().includes(q) || e.message.toLowerCase().includes(q) || e.user_name?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [events, filterSeverity, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search logs"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['all', 'info', 'success', 'warning', 'error', 'critical'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setFilterSeverity(sev)}
              aria-label={`Filter by ${sev} severity`}
              aria-pressed={filterSeverity === sev}
              className={`px-3 py-1.5 text-xs rounded-full border transition-colors ${
                filterSeverity === sev
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {sev === 'all' ? 'All' : sev.charAt(0).toUpperCase() + sev.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse h-16 bg-gray-100 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-12">No logs match your filters.</p>
      ) : (
        <div className="space-y-1.5 max-h-[600px] overflow-y-auto">
          {filtered.map((event) => {
            const cfg = SEVERITY_CONFIG[event.severity];
            const SevIcon = cfg.icon;
            const isExpanded = expandedLog === event.id;
            return (
              <div key={event.id} className={`rounded-lg border ${cfg.bg} overflow-hidden`}>
                <button
                  onClick={() => setExpandedLog(isExpanded ? null : event.id)}
                  className="w-full flex items-center gap-3 p-3 text-left hover:bg-black/5 transition-colors"
                  aria-expanded={isExpanded}
                  aria-label={`${event.title} - ${event.severity} severity`}
                >
                  <SevIcon className={`h-4 w-4 flex-shrink-0 ${cfg.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900 truncate">{event.title}</span>
                      <span className="text-[10px] text-gray-400">{timeAgo(event.created_at)}</span>
                    </div>
                    <p className="text-xs text-gray-600 truncate">{event.message}</p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-black/10 space-y-2">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div><span className="text-gray-500">Type:</span> <span className="font-mono">{event.type}</span></div>
                      <div><span className="text-gray-500">Severity:</span> <span className={`font-semibold ${cfg.color}`}>{event.severity}</span></div>
                      {event.user_name && <div><span className="text-gray-500">User:</span> {event.user_name}</div>}
                      {event.entity_type && <div><span className="text-gray-500">Entity:</span> {event.entity_type}</div>}
                    </div>
                    <p className="text-xs text-gray-700 bg-white/50 p-2 rounded">{event.message}</p>
                    <p className="text-[10px] text-gray-400">{new Date(event.created_at).toLocaleString()}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminMonitorPage() {
  const router = useRouter();
  const { stats, events, logs, loading } = useRealtimeAdminMonitor();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [hourlyData, setHourlyData] = useState<{ hour: string; events: number; severity: Severity }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) router.push('/admin/login');
  }, [router]);

  useEffect(() => {
    adminMonitorStore.getHourlyActivity(24).then(setHourlyData);
  }, [events]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await adminMonitorStore.getHourlyActivity(24).then(setHourlyData);
    setRefreshing(false);
    setToast({ isVisible: true, message: 'Dashboard refreshed', type: 'success' });
  }, []);

  const statCards = useMemo(() => {
    if (!stats) return [];
    return [
      { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-600', subtext: `+${stats.todayRegistrations} today` },
      { label: 'Technicians', value: stats.totalTechnicians, icon: Wrench, color: 'text-purple-600', subtext: `${stats.activeTechnicians} active` },
      { label: 'Service Requests', value: stats.totalServiceRequests, icon: FileText, color: 'text-orange-600', subtext: `${stats.openServiceRequests} open` },
      { label: 'Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'text-green-600', subtext: `${formatCurrency(stats.todayRevenue)} today` },
      { label: 'Carbon Credits', value: stats.totalCarbonCredits, icon: Leaf, color: 'text-emerald-600', subtext: 'Credits earned' },
      { label: 'Active Meters', value: stats.totalMeters, icon: Zap, color: 'text-yellow-600', subtext: 'Connected devices' },
    ];
  }, [stats]);

  const overviewAdditionalStats = useMemo(() => {
    if (!stats) return [];
    return [
      { label: 'Escrow Held', value: formatCurrency(stats.totalEscrowHeld), icon: Lock, color: 'text-indigo-600' },
      { label: 'Escrow Released', value: formatCurrency(stats.totalEscrowReleased), icon: CheckCircle, color: 'text-green-600' },
      { label: 'Platform Fees', value: formatCurrency(stats.totalPlatformFees), icon: CreditCard, color: 'text-cyan-600' },
      { label: 'In Progress', value: stats.inProgressServiceRequests, icon: Activity, color: 'text-amber-600' },
      { label: 'Pending KYC', value: stats.pendingKYC, icon: Shield, color: 'text-rose-600' },
      { label: 'Investments', value: stats.totalInvestments, icon: TrendingUp, color: 'text-violet-600' },
    ];
  }, [stats]);

  if (loading || !stats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-slate-900" />
              <h1 className="text-lg font-bold text-gray-900 hidden sm:block">Admin Monitor</h1>
              <span className="sm:hidden text-lg font-bold text-gray-900">Monitor</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Refresh dashboard"
              >
                <RefreshCw className={`h-4 w-4 text-gray-500 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={async () => { await logout(); router.push('/admin/login'); }}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Log out of admin monitor"
              >
                <XCircle className="h-4 w-4 text-gray-500" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex gap-1 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-hide">
          {TAB_CONFIG.map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-label={tab.label}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {statCards.map((card) => (
                <StatCard key={card.label} {...card} />
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
              {overviewAdditionalStats.map((card) => (
                <StatCard key={card.label} {...card} />
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <HourlyChart data={hourlyData} />
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Severity Breakdown</h3>
                <div className="space-y-3">
                  {(['info', 'success', 'warning', 'error', 'critical'] as Severity[]).map((sev) => {
                    const cfg = SEVERITY_CONFIG[sev];
                    const SevIcon = cfg.icon;
                    const count = events.filter((e) => e.severity === sev).length;
                    const pct = events.length > 0 ? (count / events.length) * 100 : 0;
                    return (
                      <div key={sev} className="flex items-center gap-3">
                        <SevIcon className={`h-4 w-4 ${cfg.color}`} />
                        <span className="text-xs text-gray-600 w-16 capitalize">{sev}</span>
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${cfg.color.replace('text-', 'bg-')}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-gray-500 w-8 text-right">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Recent Activity</h3>
              <ActivityFeed events={events.slice(0, 10)} loading={loading} />
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <LogsTab events={events} loading={loading} />
        )}

        {activeTab === 'users' && (
          <DataTab
            title="Users"
            icon={Users}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Users', value: stats.totalUsers },
              { label: 'Today Registrations', value: stats.todayRegistrations },
              { label: 'Pending KYC', value: stats.pendingKYC },
              { label: 'Approved KYC', value: stats.approvedKYC },
            ]}
            columns={['Name', 'Status', 'Registered', 'Actions']}
            emptyMessage="No user data available yet."
          />
        )}

        {activeTab === 'technicians' && (
          <DataTab
            title="Technicians"
            icon={Wrench}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Technicians', value: stats.totalTechnicians },
              { label: 'Active', value: stats.activeTechnicians },
              { label: 'Rejected KYC', value: stats.rejectedKYC },
              { label: 'Service Requests', value: stats.totalServiceRequests },
            ]}
            columns={['Name', 'Status', 'Jobs Completed', 'Actions']}
            emptyMessage="No technician data available yet."
          />
        )}

        {activeTab === 'payments' && (
          <DataTab
            title="Payments"
            icon={CreditCard}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue) },
              { label: 'Today Revenue', value: formatCurrency(stats.todayRevenue) },
              { label: 'Platform Fees', value: formatCurrency(stats.totalPlatformFees) },
              { label: 'Today Payments', value: stats.todayPayments },
            ]}
            columns={['Transaction', 'Amount', 'Status', 'Date']}
            emptyMessage="No payment data available yet."
          />
        )}

        {activeTab === 'escrow' && (
          <DataTab
            title="Escrow"
            icon={Lock}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Escrow Held', value: formatCurrency(stats.totalEscrowHeld) },
              { label: 'Total Released', value: formatCurrency(stats.totalEscrowReleased) },
              { label: 'Platform Fees Earned', value: formatCurrency(stats.totalPlatformFees) },
              { label: 'Open Requests', value: stats.openServiceRequests },
            ]}
            columns={['Escrow ID', 'Amount', 'Status', 'Actions']}
            emptyMessage="No escrow data available yet."
          />
        )}

        {activeTab === 'meters' && (
          <DataTab
            title="Meters"
            icon={Zap}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Meters', value: stats.totalMeters },
              { label: 'Total Households', value: stats.totalHouseholds },
              { label: 'Investments', value: stats.totalInvestments },
              { label: 'Bulk Buys', value: stats.totalBulkBuys },
            ]}
            columns={['Meter No.', 'Household', 'Status', 'Actions']}
            emptyMessage="No meter data available yet."
          />
        )}

        {activeTab === 'carbon' && (
          <DataTab
            title="Carbon Credits"
            icon={Leaf}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Carbon Credits', value: stats.totalCarbonCredits },
              { label: 'Investments', value: stats.totalInvestments },
              { label: 'Active Meters', value: stats.totalMeters },
              { label: 'Revenue', value: formatCurrency(stats.totalRevenue) },
            ]}
            columns={['Credit ID', 'Amount', 'Earned', 'Status']}
            emptyMessage="No carbon credit data available yet."
          />
        )}

        {activeTab === 'nfts' && (
          <DataTab
            title="NFTs"
            icon={Nfc}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total NFTs', value: stats.totalCarbonCredits },
              { label: 'Carbon Credits', value: stats.totalCarbonCredits },
              { label: 'Minted', value: 0 },
              { label: 'Traded', value: 0 },
            ]}
            columns={['NFT ID', 'Type', 'Status', 'Actions']}
            emptyMessage="No NFT data available yet."
          />
        )}

        {activeTab === 'dao' && (
          <DataTab
            title="DAO Governance"
            icon={Vote}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Proposals', value: 0 },
              { label: 'Active Proposals', value: 0 },
              { label: 'Total Voters', value: stats.totalUsers },
              { label: 'Quorum', value: '0%' },
            ]}
            columns={['Proposal', 'Votes', 'Status', 'Actions']}
            emptyMessage="No DAO data available yet."
          />
        )}

        {activeTab === 'bulkbuy' && (
          <DataTab
            title="Bulk Buy"
            icon={ShoppingCart}
            loading={loading}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            stats={[
              { label: 'Total Bulk Buys', value: stats.totalBulkBuys },
              { label: 'Active Campaigns', value: 0 },
              { label: 'Participants', value: stats.totalUsers },
              { label: 'Total Savings', value: formatCurrency(0) },
            ]}
            columns={['Campaign', 'Participants', 'Status', 'Actions']}
            emptyMessage="No bulk buy data available yet."
          />
        )}
      </div>

      <Toast isVisible={toast.isVisible} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, isVisible: false })} />
    </div>
  );
}

function DataTab({
  title,
  icon: Icon,
  loading,
  searchQuery,
  setSearchQuery,
  stats,
  columns,
  emptyMessage,
}: {
  title: string;
  icon: any;
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  stats: { label: string; value: string | number }[];
  columns: string[];
  emptyMessage: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-5 w-5 text-slate-900" />
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-lg border border-gray-200 p-3">
            <p className="text-[11px] text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder={`Search ${title.toLowerCase()}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label={`Search ${title.toLowerCase()}`}
          className="w-full sm:w-96 pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {columns.map((col) => (
                  <th key={col} className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    {columns.map((col) => (
                      <td key={col} className="px-4 py-3">
                        <div className="animate-pulse h-4 bg-gray-200 rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center text-gray-400 text-sm">
                    {emptyMessage}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
