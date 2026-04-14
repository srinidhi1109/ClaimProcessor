export default function QueueHealth({ metrics }) {
  const queues = [
    {
      name: 'Input Queue',
      size: metrics?.input_queue_size ?? 0,
      color: 'var(--accent-blue)',
      bg: 'var(--accent-blue-bg)',
      icon: '📥',
    },
    {
      name: 'Output Queue',
      size: metrics?.output_queue_size ?? 0,
      color: 'var(--accent-green)',
      bg: 'var(--accent-green-bg)',
      icon: '📤',
    },
    {
      name: 'Dead Letter Queue',
      size: metrics?.dlq_size ?? 0,
      color: 'var(--accent-red)',
      bg: 'var(--accent-red-bg)',
      icon: '💀',
    },
  ];

  return (
    <div className="rounded-xl p-5 animate-fade-in"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
        🏥 Queue Health
      </h3>
      <div className="space-y-3">
        {queues.map((q) => (
          <div key={q.name} className="flex items-center gap-3 p-3 rounded-lg transition-colors"
            style={{ background: 'var(--bg-secondary)' }}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-base"
              style={{ background: q.bg }}>
              {q.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{q.name}</p>
              <p className="text-lg font-bold" style={{ color: q.color }}>{q.size}</p>
            </div>
            <div className="w-12 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(q.size * 10, 100)}%`,
                  background: q.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Extra metrics */}
      <div className="mt-4 pt-4 grid grid-cols-2 gap-3"
        style={{ borderTop: '1px solid var(--border)' }}>
        <div className="text-center">
          <p className="text-lg font-bold" style={{ color: 'var(--accent-purple)' }}>
            {metrics?.throughput?.toFixed(3) ?? '0.000'}
          </p>
          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>msg/sec</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold" style={{ color: 'var(--accent-yellow)' }}>
            {metrics?.avg_processing_latency?.toFixed(1) ?? '0.0'}s
          </p>
          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>avg latency</p>
        </div>
      </div>
    </div>
  );
}
