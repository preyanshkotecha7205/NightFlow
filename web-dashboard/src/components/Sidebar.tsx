import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarPlus, QrCode, LogOut } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: 'Overview', icon: LayoutDashboard },
    { path: '/events/new', label: 'Create Event', icon: CalendarPlus },
    { path: '/scan', label: 'Entry Scanner', icon: QrCode },
  ];

  return (
    <aside className="sidebar" style={{ justifyContent: 'space-between' }}>
      <div>
        <h1 style={{ color: 'var(--accent-magenta)', marginBottom: '3rem', fontSize: '1.5rem', display: 'flex', alignItems: 'center' }}>
          <span style={{ color: 'var(--accent-cyan)' }}>NIGHT</span>FLOW
        </h1>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                color: location.pathname === path ? 'var(--text-primary)' : 'var(--text-secondary)',
                backgroundColor: location.pathname === path ? 'rgba(255,255,255,0.05)' : 'transparent',
                fontWeight: location.pathname === path ? 600 : 400,
              }}
            >
              <Icon size={20} color={location.pathname === path ? 'var(--accent-cyan)' : 'currentColor'} />
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <button 
        onClick={handleLogout}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          color: 'var(--text-secondary)',
          padding: '0.75rem 1rem',
        }}
      >
        <LogOut size={20} />
        Log Out
      </button>
    </aside>
  );
};

export default Sidebar;
