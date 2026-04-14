import StatusBadge from '../common/StatusBadge';

export default function ClaimCard({ claim, onClick }) {
  const timeAgo = (iso) => {
    if (!iso) return '';
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return `${Math.floor(diff)}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div
      onClick={onClick}
      className="rounded-lg p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border-accent)')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-mono font-bold" style={{ color: 'var(--accent-blue)' }}>
          {claim.claim_id}
        </span>
        <StatusBadge status={claim.status} />
      </div>
      <p className="text-sm font-medium mb-1 truncate" style={{ color: 'var(--text-primary)' }}>
        {claim.claimant_name}
      </p>
      <p className="text-xs mb-2 truncate" style={{ color: 'var(--text-muted)' }}>
        {claim.loss_description}
      </p>
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold" style={{ color: 'var(--accent-green)' }}>
          ${claim.amount?.toLocaleString()}
        </span>
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {timeAgo(claim.created_at)}
        </span>
      </div>
      {claim.retry_count > 0 && (
        <div className="mt-2 text-[10px] px-2 py-0.5 rounded-full inline-block"
          style={{ background: 'var(--accent-yellow-bg)', color: 'var(--accent-yellow)' }}>
          Retry #{claim.retry_count}
        </div>
      )}
    </div>
  );
}
