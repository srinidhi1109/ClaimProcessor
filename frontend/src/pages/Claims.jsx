import { useState, useEffect, useCallback } from 'react';
import ClaimCard from '../components/claims/ClaimCard';
import ClaimDrawer from '../components/claims/ClaimDrawer';
import { getClaims } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';

const columns = [
  { status: 'Pending', color: 'var(--accent-yellow)', bg: 'var(--accent-yellow-bg)' },
  { status: 'Processing', color: 'var(--accent-blue)', bg: 'var(--accent-blue-bg)' },
  { status: 'Completed', color: 'var(--accent-green)', bg: 'var(--accent-green-bg)' },
  { status: 'Error', color: 'var(--accent-red)', bg: 'var(--accent-red-bg)' },
];

export default function Claims() {
  const [claims, setClaims] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const { wsClaims } = useWebSocket();

  const fetchClaims = useCallback(async () => {
    try {
      const res = await getClaims({ search: search || undefined });
      setClaims(res.data.claims);
    } catch (err) { console.error(err); }
  }, [search]);

  useEffect(() => {
    fetchClaims();
    const iv = setInterval(fetchClaims, 5000);
    return () => clearInterval(iv);
  }, [fetchClaims]);

  // Merge WS updates into claims list
  const mergedClaims = claims.map((c) => wsClaims[c.claim_id] || c);
  // Also add any new WS claims not yet in the list
  const wsNewIds = Object.keys(wsClaims).filter((id) => !claims.find((c) => c.claim_id === id));
  const allClaims = [...wsNewIds.map((id) => wsClaims[id]), ...mergedClaims];

  const getColumnClaims = (status) =>
    allClaims.filter((c) => c.status === status);

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Claims</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Kanban board — track claims through processing</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search by ID, name, or policy..."
          className="px-4 py-2 rounded-lg text-sm w-72 outline-none transition"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
          }}
          onFocus={(e) => (e.target.style.borderColor = 'var(--accent-blue)')}
          onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
        />
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-4 gap-4 h-[calc(100vh-140px)]">
        {columns.map((col) => {
          const colClaims = getColumnClaims(col.status);
          return (
            <div key={col.status} className="flex flex-col rounded-xl overflow-hidden"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              {/* Column Header */}
              <div className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: col.color }} />
                  <span className="text-sm font-semibold" style={{ color: col.color }}>{col.status}</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                  style={{ background: col.bg, color: col.color }}>
                  {colClaims.length}
                </span>
              </div>

              {/* Column Body */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {colClaims.length === 0 ? (
                  <p className="text-xs text-center py-8" style={{ color: 'var(--text-muted)' }}>
                    No claims
                  </p>
                ) : (
                  colClaims.map((claim) => (
                    <ClaimCard
                      key={claim.claim_id}
                      claim={claim}
                      onClick={() => setSelectedId(claim.claim_id)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Drawer */}
      {selectedId && (
        <ClaimDrawer
          claimId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
