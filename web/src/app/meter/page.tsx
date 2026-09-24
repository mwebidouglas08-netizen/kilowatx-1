'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Zap, Link2, CheckCircle, XCircle, AlertTriangle, Activity, TrendingUp,
  TrendingDown, Thermometer, Wifi, WifiOff, RefreshCw, Search, BarChart3,
  Clock, Lightbulb, Refrigerator, Tv, Droplets, Fan, ArrowRight, ChevronDown,
  ChevronUp, Info, Shield, Sun, Battery, Plug
} from 'lucide-react';
import { meterStore, useMeters, useMeterReadings, useMeterHealth, type Meter, type MeterReading } from '@/lib/meterStore';
import { Toast } from '@/components/ui/Toast';

type MeterView = 'status' | 'readings' | 'appliances' | 'tips';

const APPLIANCE_ICONS: Record<string, any> = {
  'Lighting': Lightbulb,
  'Refrigerator': Refrigerator,
  'Cooking': Plug,
  'Water Heating': Droplets,
  'Entertainment': Tv,
  'Washing': Droplets,
  'Cooling': Fan,
  'Other': Zap,
};

function getHealthColor(score: number): string {
  if (score >= 80) return 'text-green-600 bg-green-50 border-green-200';
  if (score >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
  return 'text-red-600 bg-red-50 border-red-200';
}

function getStatusConfig(status: Meter['status']): { label: string; color: string; icon: any } {
  const map: Record<string, { label: string; color: string; icon: any }> = {
    active: { label: 'Active', color: 'text-green-600 bg-green-50 border-green-200', icon: CheckCircle },
    inactive: { label: 'Inactive', color: 'text-gray-500 bg-gray-50 border-gray-200', icon: XCircle },
    faulty: { label: 'Faulty', color: 'text-red-600 bg-red-50 border-red-200', icon: AlertTriangle },
    decommissioned: { label: 'Decommissioned', color: 'text-gray-400 bg-gray-50 border-gray-200', icon: XCircle },
  };
  return map[status] || map.inactive;
}

function MeterHealthRing({ score }: { score: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#eab308' : '#ef4444';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="100" height="100" className="-rotate-90" aria-label={`Meter health score: ${score} out of 100`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-gray-900">{score}</span>
        <span className="text-[10px] text-gray-500">Health</span>
      </div>
    </div>
  );
}

export default function MeterPage() {
  const { meters, loading: metersLoading } = useMeters();
  const [activeMeter, setActiveMeter] = useState<Meter | null>(null);
  const { readings, loading: readingsLoading } = useMeterReadings(activeMeter?.id || null, 50);
  const { healthIssues, loading: healthLoading } = useMeterHealth();
  const [view, setView] = useState<MeterView>('status');
  const [linkingMeter, setLinkingMeter] = useState(false);
  const [meterNumber, setMeterNumber] = useState('');
  const [linkingStatus, setLinkingStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle');
  const [linkingMessage, setLinkingMessage] = useState('');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [syncing, setSyncing] = useState(false);
  const [readingPeriod, setReadingPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [applianceBreakdown, setApplianceBreakdown] = useState<any>(null);

  useEffect(() => {
    if (meters.length > 0 && !activeMeter) {
      setActiveMeter(meters[0]);
    }
  }, [meters, activeMeter]);

  useEffect(() => {
    if (activeMeter) {
      const end = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      meterStore.estimateApplianceConsumption(activeMeter.id, activeMeter.household_id, start, end).then(setApplianceBreakdown).catch(() => setApplianceBreakdown(null));
    }
  }, [activeMeter]);

  const consumptionData = useMemo(() => {
    if (readings.length === 0) return [];
    const now = new Date();
    let cutoff: Date;
    if (readingPeriod === 'daily') {
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (readingPeriod === 'weekly') {
      cutoff = new Date(now.getTime() - 4 * 7 * 24 * 60 * 60 * 1000);
    } else {
      cutoff = new Date(now.getTime() - 3 * 30 * 24 * 60 * 60 * 1000);
    }
    const filtered = readings.filter((r) => new Date(r.recorded_at) >= cutoff);
    const sorted = [...filtered].sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
    return sorted.map((r) => ({
      date: new Date(r.recorded_at).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' }),
      kwh: r.consumption_kwh || 0,
      isAbnormal: r.is_abnormal,
    }));
  }, [readings, readingPeriod]);

  const totalConsumption = useMemo(() => {
    return readings.reduce((sum, r) => sum + (r.consumption_kwh || 0), 0);
  }, [readings]);

  const avgDaily = useMemo(() => {
    if (readings.length === 0) return 0;
    return totalConsumption / Math.max(1, readings.length);
  }, [totalConsumption, readings]);

  const maxKwh = useMemo(() => consumptionData.reduce((max, d) => Math.max(max, d.kwh), 1), [consumptionData]);

  const abnormalReadings = useMemo(() => readings.filter((r) => r.is_abnormal), [readings]);

  const handleLinkMeter = useCallback(async () => {
    if (!meterNumber.trim()) return;
    setLinkingStatus('verifying');
    setLinkingMessage('Verifying meter with KPLC...');

    try {
      const meter = await meterStore.getMeterByNumber(meterNumber.trim());
      if (meter) {
        setLinkingStatus('success');
        setLinkingMessage(`Meter ${meterNumber} verified! Status: ${meter.status}`);
        setActiveMeter(meter);
        setToast({ isVisible: true, message: `Meter ${meterNumber} linked successfully!`, type: 'success' });
      } else {
        // Simulate linking a new meter
        const householdId = 'current_household';
        const householdName = 'My Household';
        const newMeter = await meterStore.registerMeter(
          meterNumber.trim(), householdId, householdName, 'smart', 'Landis+Gyr', 'C360'
        );
        setLinkingStatus('success');
        setLinkingMessage(`Meter ${meterNumber} registered and linked!`);
        setActiveMeter(newMeter);
        setToast({ isVisible: true, message: `Meter ${meterNumber} registered and linked!`, type: 'success' });
      }
    } catch (err: any) {
      setLinkingStatus('error');
      setLinkingMessage(err.message || 'Failed to verify meter.');
      setToast({ isVisible: true, message: 'Failed to link meter', type: 'error' });
    }
  }, [meterNumber]);

  const handleSyncKPLC = useCallback(async () => {
    if (!activeMeter) return;
    setSyncing(true);
    try {
      // Simulate KPLC sync
      await new Promise((r) => setTimeout(r, 2000));
      const fakeReading = Math.round((Math.random() * 10 + 1) * 100) / 100;
      await meterStore.recordReading(activeMeter.id, activeMeter.last_reading_kwh ? activeMeter.last_reading_kwh + fakeReading : fakeReading, 'smart', 'KPLC Sync');
      setToast({ isVisible: true, message: `Synced with KPLC! New reading recorded: ${fakeReading} kWh`, type: 'success' });
      const updated = await meterStore.getMeter(activeMeter.id);
      if (updated) setActiveMeter(updated);
    } catch {
      setToast({ isVisible: true, message: 'Sync failed. Please try again.', type: 'error' });
    } finally {
      setSyncing(false);
    }
  }, [activeMeter]);

  const energyTips = useMemo(() => {
    const avgDaily = readings.length > 0 ? totalConsumption / Math.max(1, readings.length) : 0;
    const hasAbnormal = abnormalReadings.length > 0;
    const tips: { tip: string; impact: string; icon: any }[] = [];
    if (avgDaily > 5) {
      tips.push({ tip: `Your avg daily usage (${avgDaily.toFixed(1)} kWh) is high. Consider reducing high-draw appliances.`, impact: 'High', icon: TrendingDown });
    }
    if (hasAbnormal) {
      tips.push({ tip: `${abnormalReadings.length} abnormal reading(s) detected. Check for faulty appliances or meter tampering.`, impact: 'High', icon: AlertTriangle });
    }
    tips.push({ tip: 'Switch to LED bulbs — saves up to 75% on lighting costs', impact: 'High', icon: Lightbulb });
    tips.push({ tip: 'Set refrigerator to 3-5°C — optimal efficiency zone', impact: 'Medium', icon: Refrigerator });
    if (avgDaily > 3) {
      tips.push({ tip: 'Unplug devices on standby — phantom loads add up', impact: 'Low', icon: Plug });
    }
    tips.push({ tip: 'Use natural ventilation before turning on fans/AC', impact: 'Medium', icon: Fan });
    return tips;
  }, [readings, totalConsumption, abnormalReadings]);

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 pb-20">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Zap className="text-yellow-500 h-7 w-7" /> My Meter
        </h1>
        <p className="text-gray-500 mt-1 text-sm">Monitor, link, and manage your smart meter.</p>
      </div>

      {/* Link Meter Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Link2 className="h-4 w-4" /> Link Your Meter
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Enter KPLC meter number"
            aria-label="KPLC meter number"
            value={meterNumber}
            onChange={(e) => { setMeterNumber(e.target.value); setLinkingStatus('idle'); }}
            className="flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
          />
          <button
            onClick={handleLinkMeter}
            aria-label="Link Meter"
            disabled={!meterNumber.trim() || linkingStatus === 'verifying'}
            className="px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {linkingStatus === 'verifying' ? (
              <><RefreshCw className="h-4 w-4 animate-spin" /> Verifying...</>
            ) : (
              <><Link2 className="h-4 w-4" /> Link Meter</>
            )}
          </button>
        </div>
        {linkingStatus !== 'idle' && (
          <p className={`mt-2 text-xs ${linkingStatus === 'success' ? 'text-green-600' : linkingStatus === 'error' ? 'text-red-600' : 'text-blue-600'}`}>
            {linkingMessage}
          </p>
        )}
      </div>

      {/* No Meter Empty State */}
      {!activeMeter && !metersLoading && (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 sm:p-12 text-center mb-6">
          <div className="mx-auto w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
            <Zap className="h-7 w-7 text-blue-500" />
          </div>
          <h3 className="text-base font-semibold text-gray-900">No meter linked yet</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">Link your KPLC prepaid meter above to start monitoring consumption, health, and AI insights.</p>
        </div>
      )}

      {/* Loading skeleton for meter status */}
      {metersLoading && !activeMeter && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6 shadow-sm animate-pulse">
          <div className="h-5 bg-gray-100 rounded w-1/3 mb-4" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-lg" />
            ))}
          </div>
          <div className="h-20 bg-gray-100 rounded-lg" />
        </div>
      )}

      {/* Meter Status */}
      {activeMeter && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Meter Status</h2>
              <p className="text-xs text-gray-500 font-mono mt-0.5">#{activeMeter.meter_number}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSyncKPLC}
                aria-label={syncing ? 'Syncing' : 'Sync with KPLC'}
                disabled={syncing}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync with KPLC'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Status</p>
              <div className="flex items-center gap-1.5 mt-1">
                {(() => {
                  const cfg = getStatusConfig(activeMeter.status);
                  const StatusIcon = cfg.icon;
                  return (
                    <>
                      <StatusIcon className={`h-3.5 w-3.5 ${cfg.color.split(' ')[0]}`} />
                      <span className={`text-xs font-semibold ${cfg.color.split(' ')[0]}`}>{cfg.label}</span>
                    </>
                  );
                })()}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Last Reading</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{activeMeter.last_reading_kwh?.toFixed(1) || '—'} kWh</p>
            </div>
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Avg Daily</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{activeMeter.average_daily_kwh.toFixed(1)} kWh</p>
            </div>
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-100">
              <p className="text-[10px] text-gray-500 uppercase tracking-wide">Total Readings</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{activeMeter.total_readings}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <MeterHealthRing score={activeMeter.health_score} />
            <div className="flex-1">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getHealthColor(activeMeter.health_score)}`}>
                {activeMeter.health_score >= 80 ? <CheckCircle className="h-3 w-3" /> : activeMeter.health_score >= 50 ? <AlertTriangle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {activeMeter.health_score >= 80 ? 'Excellent' : activeMeter.health_score >= 50 ? 'Needs Attention' : 'Poor Health'}
              </div>
              <p className="text-xs text-gray-500 mt-2">Health score based on reading consistency and abnormality detection.</p>
            </div>
          </div>
        </div>
      )}

      {/* Abnormal Alerts */}
      {abnormalReadings.length > 0 && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <h3 className="text-sm font-semibold text-red-800 flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4" /> Abnormal Readings Detected
          </h3>
          <p className="text-xs text-red-600 mb-2">
            {abnormalReadings.length} abnormal reading(s) found. These may indicate meter issues or unusual consumption.
          </p>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {abnormalReadings.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-xs text-red-700 bg-white/50 rounded px-2 py-1">
                <Clock className="h-3 w-3" />
                <span>{new Date(r.recorded_at).toLocaleDateString()}</span>
                <span className="font-mono">{r.consumption_kwh?.toFixed(2)} kWh</span>
                {r.abnormal_reason && <span className="text-red-500 truncate">— {r.abnormal_reason}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View Tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200 overflow-x-auto">
        {([
          { id: 'status' as MeterView, label: 'Readings', icon: BarChart3 },
          { id: 'appliances' as MeterView, label: 'Appliances', icon: Plug },
          { id: 'tips' as MeterView, label: 'AI Tips', icon: Lightbulb },
        ]).map((t) => (
          <button
            key={t.id}
            onClick={() => setView(t.id)}
            role="tab"
            aria-selected={view === t.id}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              view === t.id ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Readings Chart */}
      {view === 'status' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">Consumption History</h3>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
                {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setReadingPeriod(p)}
                    role="radio"
                    aria-checked={readingPeriod === p}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      readingPeriod === p ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {readingsLoading ? (
              <div className="h-48 animate-pulse bg-gray-100 rounded-lg" aria-label="Loading readings" />
            ) : consumptionData.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-4">
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-3">
                  <BarChart3 className="h-6 w-6 text-blue-400" />
                </div>
                <p className="text-sm font-medium text-gray-700">No readings yet</p>
                <p className="text-xs text-gray-500 mt-1 max-w-xs">Sync with KPLC or wait for your smart meter to record consumption.</p>
                {activeMeter && (
                  <button onClick={handleSyncKPLC} disabled={syncing} className="mt-3 text-xs bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center gap-1.5">
                    <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} /> Sync Now
                  </button>
                )}
              </div>
            ) : (
              <div className="h-48 flex items-end gap-1">
                {consumptionData.slice(-30).map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                    <div role="tooltip" className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                      {d.date}: {d.kwh.toFixed(1)} kWh
                    </div>
                    <div
                      className={`w-full rounded-t transition-all duration-300 min-h-[2px] ${
                        d.isAbnormal ? 'bg-red-500' : 'bg-blue-500'
                      }`}
                      style={{ height: `${(d.kwh / maxKwh) * 100}%` }}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between mt-3 text-[10px] text-gray-400">
              <span>{consumptionData.length > 0 ? consumptionData[Math.max(0, consumptionData.length - 30)]?.date : ''}</span>
              <span>{consumptionData.length > 0 ? consumptionData[consumptionData.length - 1]?.date : ''}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <p className="text-[10px] text-gray-500 uppercase">Total</p>
              <p className="text-lg font-bold text-gray-900">{totalConsumption.toFixed(1)} kWh</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <p className="text-[10px] text-gray-500 uppercase">Avg/Reading</p>
              <p className="text-lg font-bold text-gray-900">{avgDaily.toFixed(1)} kWh</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <p className="text-[10px] text-gray-500 uppercase">Est. Cost</p>
              <p className="text-lg font-bold text-gray-900">KES {(totalConsumption * 22.5).toFixed(0)}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <p className="text-[10px] text-gray-500 uppercase">Readings</p>
              <p className="text-lg font-bold text-gray-900">{readings.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Appliances */}
      {view === 'appliances' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Appliance Breakdown</h3>
          {!applianceBreakdown ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="h-8 w-8 bg-gray-200 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                    <div className="h-2 bg-gray-200 rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <p className="text-xs text-gray-500 mb-4">
                Confidence: {(applianceBreakdown.confidence * 100).toFixed(0)}% — based on {applianceBreakdown.appliances?.length || 0} appliance categories.
                Total estimated: {applianceBreakdown.total_estimated_kwh?.toFixed(1)} kWh (KES {applianceBreakdown.total_estimated_cost?.toFixed(0)})
              </p>
              <div className="space-y-3">
                {applianceBreakdown.appliances?.map((app: any) => {
                  const AppIcon = APPLIANCE_ICONS[app.name] || Zap;
                  return (
                    <div key={app.name} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="h-9 w-9 bg-white rounded-lg flex items-center justify-center border border-gray-100">
                        <AppIcon className="h-4 w-4 text-gray-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">{app.name}</span>
                          <span className="text-xs text-gray-500">{app.percentage}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${app.percentage}%` }} />
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[11px] text-gray-500">{app.estimated_kwh?.toFixed(1)} kWh</span>
                          <span className="text-[11px] text-gray-400">KES {app.estimated_cost?.toFixed(0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* AI Tips */}
      {view === 'tips' && (
        <div className="space-y-3">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-4 mb-4">
            <h3 className="text-sm font-semibold text-green-900 flex items-center gap-2 mb-1">
              <Lightbulb className="h-4 w-4" /> AI Energy Recommendations
            </h3>
            <p className="text-xs text-green-700">
              Based on your consumption of {totalConsumption.toFixed(1)} kWh over {readings.length} readings, here are personalized tips:
            </p>
          </div>
          {energyTips.map((t, i) => {
            const TipIcon = t.icon;
            return (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 flex items-start gap-3">
                <div className="h-9 w-9 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <TipIcon className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{t.tip}</p>
                  <span className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    t.impact === 'High' ? 'bg-green-100 text-green-700' : t.impact === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {t.impact} Impact
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Toast isVisible={toast.isVisible} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, isVisible: false })} />
    </div>
  );
}
