const statusConfig = {
  Pending: { bg: 'var(--accent-yellow-bg)', color: 'var(--accent-yellow)', dot: 'bg-yellow-500' },
  Processing: { bg: 'var(--accent-blue-bg)', color: 'var(--accent-blue)', dot: 'bg-blue-500' },
  Completed: { bg: 'var(--accent-green-bg)', color: 'var(--accent-green)', dot: 'bg-green-500' },
  Error: { bg: 'var(--accent-red-bg)', color: 'var(--accent-red)', dot: 'bg-red-500' },
};

export default function StatusBadge({ status }) {
  const cfg = statusConfig[status] || statusConfig.Pending;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: cfg.bg, color: cfg.color }}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === 'Processing' ? 'animate-pulse' : ''}`} />
      {status}
    </span>
  );
}
