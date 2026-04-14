import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/claims', label: 'Claims', icon: '📂' },
  { to: '/logs', label: 'Logs', icon: '🧾' },
];

export default function Sidebar() {
  return (
    <aside className="w-[240px] min-h-screen flex flex-col py-6 px-4"
      style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg font-bold"
          style={{ background: 'var(--gradient-accent)' }}>⚡</div>
        <div>
          <h1 className="text-sm font-bold tracking-wide" style={{ color: 'var(--text-primary)' }}>ClaimFlow</h1>
          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Processing Platform</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 flex-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'text-white'
                  : 'hover:opacity-80'
              }`
            }
            style={({ isActive }) => ({
              background: isActive ? 'var(--gradient-accent)' : 'transparent',
              color: isActive ? '#fff' : 'var(--text-secondary)',
            })}
          >
            <span className="text-base">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-3 rounded-lg text-xs"
        style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span style={{ color: 'var(--accent-green)' }}>System Online</span>
        </div>
        <p>5 Workers Active</p>
      </div>
    </aside>
  );
}
