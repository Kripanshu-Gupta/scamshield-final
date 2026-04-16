'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import MetricCard from '@/components/MetricCard';
import LiveFeed from '@/components/LiveFeed';
import { formatDelay, patternLabel } from '@/lib/utils';
import { Shield, RefreshCw } from 'lucide-react';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Tooltip, Legend, Filler
);

type Tab = 'overview' | 'displacement' | 'live';

interface OverviewData {
  totalInterventions: number;
  totalFraudPreventedValue?: number;
  overrideRate: number;
  displacementRate: number;
  avgDelaySeconds: number;
  dailyInterventions: { day: string; count: number }[];
  patternBreakdown: { scam_pattern: string; count: number }[];
  outcomeSplit: { outcome: string; count: number }[];
}

interface DisplacementData {
  baselineRate: number;
  currentRate: number;
  totalFlagged: number;
  displaced: number;
  trend: { label: string; value: number }[];
  byPattern: { pattern: string; total: number; displaced: number; rate: number }[];
}

interface GeoData {
  cities: { city: string; count: number }[];
  retailers: { retailer: string; count: number }[];
}

const CHART_OPTIONS_BASE = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
};

export default function DashboardPage() {
  // Auth placeholder — in production, add auth check here
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [displacement, setDisplacement] = useState<DisplacementData | null>(null);
  const [geo, setGeo] = useState<GeoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/overview');
      if (res.ok) setOverview(await res.json());
    } catch { /* silent */ }
  }, []);

  const fetchDisplacement = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/displacement');
      if (res.ok) setDisplacement(await res.json());
    } catch { /* silent */ }
  }, []);

  const fetchGeo = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/geo');
      if (res.ok) setGeo(await res.json());
    } catch { /* silent */ }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchOverview(), fetchDisplacement(), fetchGeo()]);
    setLoading(false);
    setLastRefresh(new Date());
  }, [fetchOverview, fetchDisplacement, fetchGeo]);

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 60000);
    return () => clearInterval(id);
  }, [fetchAll]);

  const TABS: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'displacement', label: 'Displacement' },
    { key: 'live', label: 'Live Feed' },
  ];

  return (
    <div className="min-h-screen bg-blue-50">
      {/* Header */}
      <div className="bg-[#1e3a5f] text-white px-6 py-5 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white/15 rounded-xl p-2">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Intervention Analytics — ScamShield 2.0</h1>
              <p className="text-blue-200 text-sm">Risk Operations · Last 30 days</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 text-sm">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              {' '}Live · updates every 60s
            </div>
            <button
              onClick={fetchAll}
              className="bg-white/10 hover:bg-white/20 rounded-lg p-2 transition-colors"
              title="Refresh now"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <p className="text-blue-200 text-xs hidden sm:block">
              Last refresh: {lastRefresh.toLocaleTimeString()}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-blue-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-5 py-4 text-sm font-semibold border-b-2 transition-colors ${
                tab === t.key
                  ? 'border-[#1e3a5f] text-[#1e3a5f]'
                  : 'border-transparent text-[#1e3a5f]/40 hover:text-[#1e3a5f]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <LoadingState />
        ) : (
          <>
            {tab === 'overview' && <OverviewTab data={overview} />}
            {tab === 'displacement' && <DisplacementTab data={displacement} />}
            {tab === 'live' && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#1e3a5f]">Live Fraud Feed</h2>
                <LiveFeed />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64 gap-3 text-[#1e3a5f]/50">
      <div className="w-6 h-6 border-4 border-[#1e3a5f] border-t-transparent rounded-full animate-spin" />
      Loading analytics…
    </div>
  );
}

function OverviewTab({ data }: Readonly<{ data: OverviewData | null }>) {
  if (!data) return <NoData />;

  const avgFmt = formatDelay(Math.round(data.avgDelaySeconds));

  // Daily bar chart
  const dailyLabels = data.dailyInterventions.map((d) =>
    new Date(d.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  );
  const dailyCounts = data.dailyInterventions.map((d) => d.count);

  // Pattern breakdown
  const patternLabels = data.patternBreakdown.map((p) => patternLabel(p.scam_pattern));
  const patternCounts = data.patternBreakdown.map((p) => p.count);

  // Outcome doughnut
  const outcomeLabelMap: Record<string, string> = { ABANDONED: 'Abandoned', OVERRIDE: 'Override', ESCALATED: 'Escalated' };
  const outcomeLabels = data.outcomeSplit.map((o) => outcomeLabelMap[o.outcome] ?? o.outcome);
  const outcomeCounts = data.outcomeSplit.map((o) => o.count);

  return (
    <div className="space-y-6">
      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          label="Total Fraud Prevented"
          value={new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
            data.totalFraudPreventedValue || 0
          )}
          sub="Estimated card value recovered"
          accent="teal"
        />
        <MetricCard label="Total Interventions" value={data.totalInterventions} sub="Fraud transactions flagged" accent="teal" />
        <MetricCard label="Override Rate" value={`${data.overrideRate}%`} sub="Customers who overrode the hold" accent="amber" />
        <MetricCard label="Displacement Rate" value={`${data.displacementRate}%`} sub="Went to another store" accent="red" />
        <MetricCard label="Avg Delay Held" value={avgFmt} sub="Average hold time on fraud txns" accent="blue" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Daily bar chart */}
        <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
          <h3 className="font-semibold text-[#1e3a5f] mb-4">Daily Interventions — Last 14 days</h3>
          <div className="h-56">
            {dailyLabels.length > 0 ? (
              <Bar
                data={{
                  labels: dailyLabels,
                  datasets: [{ label: 'Interventions', data: dailyCounts, backgroundColor: '#14b8a6', borderRadius: 4 }],
                }}
                options={{ ...CHART_OPTIONS_BASE, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }}
              />
            ) : <NoData />}
          </div>
        </div>

        {/* Doughnut */}
        <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
          <h3 className="font-semibold text-[#1e3a5f] mb-4">Outcome Split</h3>
          <div className="h-56 flex items-center justify-center">
            {outcomeCounts.length > 0 ? (
              <Doughnut
                data={{
                  labels: outcomeLabels,
                  datasets: [{
                    data: outcomeCounts,
                    backgroundColor: ['#16a34a', '#dc2626', '#7c3aed'],
                    borderWidth: 2,
                  }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            ) : <NoData />}
          </div>
        </div>
      </div>

      {/* Delay config */}
      <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
        <h3 className="font-semibold text-[#1e3a5f] mb-4">Delay Configuration</h3>
        <div className="grid grid-cols-3 gap-4">
          {[
            { level: 'HIGH', time: '2 min', color: 'bg-red-100 text-red-700 border-red-200' },
            { level: 'MEDIUM', time: '1 min 30 sec', color: 'bg-amber-100 text-amber-700 border-amber-200' },
            { level: 'LOW', time: '1 min', color: 'bg-green-100 text-green-700 border-green-200' },
          ].map((d) => (
            <div key={d.level} className={`rounded-xl p-4 border text-center ${d.color}`}>
              <p className="font-bold text-lg">{d.time}</p>
              <p className="text-sm font-medium">{d.level} risk</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DisplacementTab({ data }: Readonly<{ data: DisplacementData | null }>) {
  if (!data) return <NoData />;

  const trendLabels = data.trend.map((t) => t.label);
  const trendValues = data.trend.map((t) => t.value);
  const baseline = new Array(trendLabels.length).fill(data.baselineRate) as number[];

  return (
    <div className="space-y-6">
      {/* Live metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow text-center">
          <p className="text-[#1e3a5f]/50 text-xs uppercase tracking-wide mb-1">Total Flagged</p>
          <p className="text-4xl font-black text-[#1e3a5f]">{data.totalFlagged}</p>
          <p className="text-[#1e3a5f]/40 text-xs mt-1">Fraud transactions recorded</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-amber-200 shadow text-center">
          <p className="text-[#1e3a5f]/50 text-xs uppercase tracking-wide mb-1">Displaced Attempts</p>
          <p className="text-4xl font-black text-amber-500">{data.displaced}</p>
          <p className="text-[#1e3a5f]/40 text-xs mt-1">Same user retried within 24h</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-red-200 shadow text-center">
          <p className="text-[#1e3a5f]/50 text-xs uppercase tracking-wide mb-1">Displacement Rate</p>
          <p className="text-4xl font-black text-red-500">{data.currentRate}%</p>
          <p className="text-[#1e3a5f]/40 text-xs mt-1">Displaced / Total flagged × 100</p>
        </div>
      </div>

      {/* Before / After big stat cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-8 border border-red-200 shadow text-center">
          <p className="text-[#1e3a5f]/50 text-sm uppercase tracking-wide mb-2">Before ScamShield</p>
          <p className="text-6xl font-black text-red-500">67%</p>
          <p className="text-[#1e3a5f]/60 text-sm mt-2">Historical displacement rate</p>
          <p className="text-[#1e3a5f]/40 text-xs mt-1">Victims went to another store within 24h</p>
        </div>
        <div className="bg-white rounded-xl p-8 border border-teal-200 shadow text-center">
          <p className="text-[#1e3a5f]/50 text-sm uppercase tracking-wide mb-2">After ScamShield</p>
          <p className="text-6xl font-black text-teal-500">{data.currentRate}%</p>
          <p className="text-[#1e3a5f]/60 text-sm mt-2">Current displacement rate (live)</p>
          <p className="text-[#1e3a5f]/40 text-xs mt-1">{(data.baselineRate - data.currentRate).toFixed(1)}% reduction achieved</p>
        </div>
      </div>

      {/* Trend line chart */}
      <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
        <h3 className="font-semibold text-[#1e3a5f] mb-4">Displacement Trend — 4 weeks</h3>
        <div className="h-64">
          <Line
            data={{
              labels: trendLabels,
              datasets: [
                {
                  label: 'Displacement Rate %',
                  data: trendValues,
                  borderColor: '#14b8a6',
                  backgroundColor: 'rgba(20,184,166,0.1)',
                  fill: true,
                  tension: 0.4,
                  pointRadius: 5,
                  pointBackgroundColor: '#14b8a6',
                },
                {
                  label: 'Baseline (67%)',
                  data: baseline,
                  borderColor: '#ef4444',
                  borderDash: [6, 3],
                  pointRadius: 0,
                  borderWidth: 2,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } },
              scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
            }}
          />
        </div>
      </div>

      {/* By scam pattern */}
      <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
        <h3 className="font-semibold text-[#1e3a5f] mb-4">Displacement by Scam Type</h3>
        {data.byPattern.length === 0 ? (
          <NoData />
        ) : (
          <div className="h-48">
            <Bar
              data={{
                labels: data.byPattern.map((b) => patternLabel(b.pattern)),
                datasets: [{ data: data.byPattern.map((b) => b.rate), backgroundColor: '#f59e0b', borderRadius: 4 }],
              }}
              options={{
                ...CHART_OPTIONS_BASE,
                indexAxis: 'y' as const,
                scales: { x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function GeoTab({ data }: Readonly<{ data: GeoData | null }>) {
  if (!data) return <NoData />;

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
        <h3 className="font-semibold text-[#1e3a5f] mb-4">Top Cities by Interventions</h3>
        {data.cities.length === 0 ? <NoData /> : (
          <div className="h-64">
            <Bar
              data={{
                labels: data.cities.map((c) => c.city),
                datasets: [{ data: data.cities.map((c) => c.count), backgroundColor: '#14b8a6', borderRadius: 4 }],
              }}
              options={{
                ...CHART_OPTIONS_BASE,
                indexAxis: 'y' as const,
                scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
              }}
            />
          </div>
        )}
      </div>
      <div className="bg-white rounded-xl p-6 shadow border border-slate-200">
        <h3 className="font-semibold text-[#1e3a5f] mb-4">Top Retailers by Interventions</h3>
        {data.retailers.length === 0 ? <NoData /> : (
          <div className="h-64">
            <Bar
              data={{
                labels: data.retailers.map((r) => r.retailer),
                datasets: [{ data: data.retailers.map((r) => r.count), backgroundColor: '#7c3aed', borderRadius: 4 }],
              }}
              options={{
                ...CHART_OPTIONS_BASE,
                indexAxis: 'y' as const,
                scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function NoData() {
  return (
    <div className="flex items-center justify-center h-32 text-slate-400 text-sm">
      No data — run the seed script first
    </div>
  );
}
