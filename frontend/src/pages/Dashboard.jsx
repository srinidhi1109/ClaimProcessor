import { useState, useEffect, useCallback } from 'react';
import KPICard from '../components/common/KPICard';
import ProcessingChart from '../components/dashboard/ProcessingChart';
import QueueHealth from '../components/dashboard/QueueHealth';
import { getMetrics, createClaim } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';

const sampleClaims = [
  { claimant_name: 'Alice Johnson', policy_number: 'POL-1001', loss_date: '2026-03-12', loss_description: 'Water damage from burst pipe', amount: 12500 },
  { claimant_name: 'Bob Martinez', policy_number: 'POL-1042', loss_date: '2026-03-15', loss_description: 'Vehicle collision at intersection', amount: 8200 },
  { claimant_name: 'Carol Williams', policy_number: 'POL-2015', loss_date: '2026-04-01', loss_description: 'Roof damage from hailstorm', amount: 15000 },
  { claimant_name: 'David Lee', policy_number: 'POL-3022', loss_date: '2026-04-10', loss_description: 'Theft of personal property', amount: 3400 },
  { claimant_name: 'Eva Chen', policy_number: 'POL-4008', loss_date: '2026-04-12', loss_description: 'Fire damage in kitchen', amount: 22000 },
];

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { wsMetrics } = useWebSocket();

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await getMetrics();
      setMetrics(res.data);
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    fetchMetrics();
    const iv = setInterval(fetchMetrics, 10000);
    return () => clearInterval(iv);
  }, [fetchMetrics]);

  // Merge WS metrics when they arrive
  const m = wsMetrics || metrics;

  const handleSubmitBatch = async () => {
    setSubmitting(true);
    for (const claim of sampleClaims) {
      try {
        await createClaim(claim);
      } catch (err) { console.error(err); }
      await new Promise((r) => setTimeout(r, 300));
    }
    setSubmitting(false);
    fetchMetrics();
  };

  const handleSubmitOne = async () => {
    const sample = sampleClaims[Math.floor(Math.random() * sampleClaims.length)];
    const claim = { ...sample, amount: Math.round(Math.random() * 20000 + 1000) };
    try {
      await createClaim(claim);
    } catch (err) { console.error(err); }
    fetchMetrics();
  };

  const kpis = [
    { title: 'Total Transactions', value: m?.total_transactions ?? 0, icon: '📦', color: '#a855f7' },
    { title: 'Processed', value: m?.processed_count ?? 0, icon: '✅', color: '#22c55e' },
    { title: 'Pending', value: m?.pending_count ?? 0, icon: '⏳', color: '#eab308' },
    { title: 'Errors', value: m?.error_count ?? 0, icon: '❌', color: '#ef4444' },
    { title: 'Success Rate', value: `${m?.success_rate ?? 0}%`, icon: '📊', color: '#3b82f6',
      subtitle: `Efficiency: ${m?.processing_efficiency ?? 0}%` },
  ];

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Real-time claims processing overview</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleSubmitOne}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition hover:opacity-90"
            style={{ background: 'var(--gradient-accent)', color: '#fff' }}>
            + Submit Claim
          </button>
          <button onClick={handleSubmitBatch} disabled={submitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
            {submitting ? '⏳ Sending...' : '🚀 Submit Batch (5)'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        {kpis.map((kpi) => (
          <KPICard key={kpi.title} {...kpi} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <ProcessingChart data={m?.transactions_per_hour} />
        </div>
        <div>
          <QueueHealth metrics={m} />
        </div>
      </div>
    </div>
  );
}
