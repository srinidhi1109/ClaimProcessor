import { useState, useEffect } from 'react';
import StatusBadge from '../common/StatusBadge';
import { getClaim, retryClaim, completeClaim } from '../../services/api';

export default function ClaimDrawer({ claimId, onClose }) {
  const [claim, setClaim] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!claimId) return;
    setLoading(true);
    getClaim(claimId)
      .then((res) => {
        setClaim(res.data.claim);
        setLogs(res.data.logs || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [claimId]);

  const handleRetry = async () => {
    setActionLoading(true);
    try {
      await retryClaim(claimId);
      const res = await getClaim(claimId);
      setClaim(res.data.claim);
      setLogs(res.data.logs || []);
    } catch (err) { console.error(err); }
    setActionLoading(false);
  };

  const handleComplete = async () => {
    setActionLoading(true);
    try {
      await completeClaim(claimId);
      const res = await getClaim(claimId);
      setClaim(res.data.claim);
      setLogs(res.data.logs || []);
    } catch (err) { console.error(err); }
    setActionLoading(false);
  };

  const filteredLogs = logFilter === 'All' ? logs : logs.filter((l) => l.log_type === logFilter);

  if (!claimId) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-[520px] z-50 overflow-y-auto animate-slide-in"
        style={{ background: 'var(--bg-secondary)', borderLeft: '1px solid var(--border)' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-5"
          style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Claim Details</h2>
            <p className="text-xs font-mono" style={{ color: 'var(--accent-blue)' }}>{claimId}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 transition"
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)' }}>
            ✕
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center" style={{ color: 'var(--text-muted)' }}>Loading...</div>
        ) : claim ? (
          <div className="p-5 space-y-5">
            {/* Status & Actions */}
            <div className="flex items-center gap-3">
              <StatusBadge status={claim.status} />
              {claim.status === 'Error' && (
                <button onClick={handleRetry} disabled={actionLoading}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition hover:opacity-80 disabled:opacity-50"
                  style={{ background: 'var(--accent-yellow-bg)', color: 'var(--accent-yellow)' }}>
                  🔄 Retry
                </button>
              )}
              {claim.status !== 'Completed' && (
                <button onClick={handleComplete} disabled={actionLoading}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition hover:opacity-80 disabled:opacity-50"
                  style={{ background: 'var(--accent-green-bg)', color: 'var(--accent-green)' }}>
                  ✅ Mark Complete
                </button>
              )}
            </div>

            {/* FNOL Details */}
            <div className="rounded-lg p-4 space-y-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                FNOL Details
              </h4>
              {[
                ['Claimant', claim.claimant_name],
                ['Policy #', claim.policy_number],
                ['Loss Date', claim.loss_date],
                ['Amount', `$${claim.amount?.toLocaleString()}`],
                ['Description', claim.loss_description],
              ].map(([k, v]) => (
                <div key={k} className="flex">
                  <span className="w-24 text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Timestamps */}
            <div className="rounded-lg p-4 space-y-3"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Processing Timeline
              </h4>
              {[
                ['Created', claim.created_at],
                ['Processing Started', claim.processing_started_at],
                ['Completed', claim.processing_completed_at],
                ['Processed By', claim.processed_by],
              ].map(([k, v]) => (
                <div key={k} className="flex">
                  <span className="w-32 text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span className="text-xs font-mono" style={{ color: v ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                    {v || '—'}
                  </span>
                </div>
              ))}
              {claim.error_message && (
                <div className="mt-2 p-2 rounded text-xs"
                  style={{ background: 'var(--accent-red-bg)', color: 'var(--accent-red)' }}>
                  ⚠️ {claim.error_message}
                </div>
              )}
            </div>

            {/* Logs */}
            <div className="rounded-lg p-4"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Logs
                </h4>
                <div className="flex gap-1">
                  {['All', 'Inbound', 'Outbound', 'Error'].map((t) => (
                    <button key={t} onClick={() => setLogFilter(t)}
                      className="px-2 py-1 rounded text-[10px] font-semibold transition"
                      style={{
                        background: logFilter === t ? 'var(--accent-blue-bg)' : 'transparent',
                        color: logFilter === t ? 'var(--accent-blue)' : 'var(--text-muted)',
                      }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 max-h-[240px] overflow-y-auto">
                {filteredLogs.length === 0 && (
                  <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>No logs</p>
                )}
                {filteredLogs.map((log) => (
                  <div key={log.log_id} className="p-2 rounded text-xs"
                    style={{
                      background: 'var(--bg-secondary)',
                      borderLeft: `3px solid ${
                        log.log_type === 'Error' ? 'var(--accent-red)' :
                        log.log_type === 'Inbound' ? 'var(--accent-blue)' : 'var(--accent-green)'
                      }`,
                    }}>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {log.service_name}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>{log.message}</p>
                    {log.details && (
                      <pre className="mt-1 text-[10px] p-1 rounded overflow-x-auto"
                        style={{ background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-10 text-center" style={{ color: 'var(--text-muted)' }}>Claim not found</div>
        )}
      </div>
    </>
  );
}
