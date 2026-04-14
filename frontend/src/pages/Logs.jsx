import { useState, useEffect, useCallback } from 'react';
import { getLogs } from '../services/api';

const typeColors = {
  Inbound: { color: 'var(--accent-blue)', bg: 'var(--accent-blue-bg)', border: 'var(--accent-blue)' },
  Outbound: { color: 'var(--accent-green)', bg: 'var(--accent-green-bg)', border: 'var(--accent-green)' },
  Error: { color: 'var(--accent-red)', bg: 'var(--accent-red-bg)', border: 'var(--accent-red)' },
};

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    try {
      const params = {};
      if (filter) params.log_type = filter;
      if (search) params.claim_id = search;
      const res = await getLogs(params);
      setLogs(res.data.logs);
    } catch (err) { console.error(err); }
  }, [filter, search]);

  useEffect(() => {
    fetchLogs();
    const iv = setInterval(fetchLogs, 5000);
    return () => clearInterval(iv);
  }, [fetchLogs]);

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Logs</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>System event logs — 15-day retention</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex rounded-lg overflow-hidden"
          style={{ border: '1px solid var(--border)' }}>
          {['', 'Inbound', 'Outbound', 'Error'].map((t) => (
            <button key={t} onClick={() => setFilter(t)}
              className="px-4 py-2 text-xs font-semibold transition"
              style={{
                background: filter === t ? 'var(--accent-blue-bg)' : 'var(--bg-card)',
                color: filter === t ? 'var(--accent-blue)' : 'var(--text-secondary)',
              }}>
              {t || 'All'}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search by Claim ID..."
          className="px-4 py-2 rounded-lg text-sm w-64 outline-none"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
          }}
        />
        <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>
          {logs.length} entries
        </span>
      </div>

      {/* Content: Log List + JSON Viewer */}
      <div className="grid grid-cols-2 gap-4 h-[calc(100vh-200px)]">
        {/* Log List */}
        <div className="rounded-xl overflow-hidden"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-4 py-3 text-xs font-semibold"
            style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
            EVENT LOG
          </div>
          <div className="overflow-y-auto h-full pb-12">
            {logs.length === 0 && (
              <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
                <p className="text-3xl mb-2">📭</p>
                <p className="text-sm">No logs yet — submit some claims!</p>
              </div>
            )}
            {logs.map((log) => {
              const tc = typeColors[log.log_type] || typeColors.Inbound;
              const isSelected = selectedLog?.log_id === log.log_id;
              return (
                <div
                  key={log.log_id}
                  onClick={() => setSelectedLog(log)}
                  className="px-4 py-3 cursor-pointer transition-colors"
                  style={{
                    borderLeft: `3px solid ${tc.border}`,
                    background: isSelected ? 'var(--bg-secondary)' : 'transparent',
                    borderBottom: '1px solid var(--border)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'var(--bg-secondary)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-1.5 py-0.5 rounded font-semibold"
                        style={{ background: tc.bg, color: tc.color }}>
                        {log.log_type}
                      </span>
                      <span className="text-xs font-mono font-bold" style={{ color: 'var(--accent-blue)' }}>
                        {log.claim_id}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {log.message}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {log.service_name}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* JSON Viewer */}
        <div className="rounded-xl overflow-hidden"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-4 py-3 text-xs font-semibold"
            style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
            JSON DETAIL VIEWER
          </div>
          <div className="p-4 overflow-y-auto h-full pb-12">
            {selectedLog ? (
              <div className="animate-fade-in">
                {/* Log meta */}
                <div className="mb-4 space-y-1">
                  <p className="text-xs font-mono" style={{ color: 'var(--accent-blue)' }}>
                    {selectedLog.log_id}
                  </p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {selectedLog.message}
                  </p>
                </div>

                {/* Full log JSON */}
                <div className="rounded-lg p-4 overflow-auto"
                  style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)' }}>
                  <pre className="text-xs font-mono whitespace-pre-wrap"
                    style={{ color: 'var(--text-secondary)' }}>
                    {JSON.stringify(selectedLog, null, 2)}
                  </pre>
                </div>

                {/* Details section */}
                {selectedLog.details && (
                  <div className="mt-4">
                    <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                      DETAILS PAYLOAD
                    </h4>
                    <div className="rounded-lg p-4"
                      style={{
                        background: selectedLog.log_type === 'Error' ? 'var(--accent-red-bg)' : 'var(--bg-primary)',
                        border: `1px solid ${selectedLog.log_type === 'Error' ? 'var(--accent-red)' : 'var(--border)'}`,
                      }}>
                      <pre className="text-xs font-mono whitespace-pre-wrap"
                        style={{ color: selectedLog.log_type === 'Error' ? 'var(--accent-red)' : 'var(--text-primary)' }}>
                        {JSON.stringify(selectedLog.details, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-16" style={{ color: 'var(--text-muted)' }}>
                <p className="text-3xl mb-2">👈</p>
                <p className="text-sm">Select a log entry to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
