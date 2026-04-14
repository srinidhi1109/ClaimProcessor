export default function KPICard({ title, value, icon, color, subtitle }) {
  return (
    <div
      className="rounded-xl p-5 transition-all duration-300 hover:-translate-y-1 animate-fade-in"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-glow)',
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-lg"
          style={{ background: color + '18', color }}
        >
          {icon}
        </div>
      </div>
      <p className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
        {value ?? '—'}
      </p>
      <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
        {title}
      </p>
      {subtitle && (
        <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
