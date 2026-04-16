'use client';
import { useEffect, useState, useCallback } from 'react';
import { timeAgo, patternLabel, riskBadge, outcomeBadge } from '../lib/utils';

interface Transaction {
  id: string;
  transaction_id: string;
  created_at: string;
  retailer_name: string;
  retailer_city: string;
  scam_pattern: string;
  risk_level: string;
  outcome: string;
  is_fraud: boolean;
  card_value: number;
}

type Filter = 'all' | 'fraud' | 'normal' | 'high' | 'abandoned' | 'overrides';

export default function LiveFeed() {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/transactions?limit=100');
      if (!res.ok) return;
      const json = await res.json();
      setRows(json.data || []);
    } catch {
      // silently handle fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const id = setInterval(fetchData, 30000);
    return () => clearInterval(id);
  }, [fetchData]);

  const filtered = rows.filter((r) => {
    if (filter === 'fraud')     return r.is_fraud;
    if (filter === 'normal')    return !r.is_fraud;
    if (filter === 'high')      return r.risk_level === 'HIGH';
    if (filter === 'abandoned') return r.outcome === 'ABANDONED';
    if (filter === 'overrides') return r.outcome === 'OVERRIDE';
    return true;
  });

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all',       label: 'All' },
    { key: 'fraud',     label: 'Fraud' },
    { key: 'normal',    label: 'Normal' },
    { key: 'high',      label: 'HIGH Risk' },
    { key: 'abandoned', label: 'Abandoned' },
    { key: 'overrides', label: 'Overrides' },
  ];

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              filter === f.key
                ? 'bg-teal-600 text-white shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center h-40 text-slate-400">Loading…</div>
      )}
      {!loading && filtered.length === 0 && (
        <div className="flex items-center justify-center h-40 text-slate-400">No records</div>
      )}
      {!loading && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-left">
                <th className="px-4 py-3 font-semibold">Location</th>
                <th className="px-4 py-3 font-semibold">Pattern</th>
                <th className="px-4 py-3 font-semibold">Risk</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
                <th className="px-4 py-3 font-semibold">Value</th>
                <th className="px-4 py-3 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr
                  key={r.id}
                  className={`border-t border-slate-100 hover:bg-slate-50 transition-colors ${
                    i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {r.retailer_name}
                    <span className="block text-xs text-slate-400">{r.retailer_city}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {patternLabel(r.scam_pattern)}
                    <span className={`block text-xs font-semibold mt-0.5 ${r.is_fraud ? 'text-red-500' : 'text-green-600'}`}>
                      {r.is_fraud ? 'FRAUD' : 'NORMAL'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${riskBadge(r.risk_level)}`}>
                      {r.risk_level}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${outcomeBadge(r.outcome)}`}>
                      {r.outcome}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">${r.card_value ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{timeAgo(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
