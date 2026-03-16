import { useEffect, useState } from 'react';
import API_BASE_URL from '../config/api';

const ADMIN_KEY = 'nightflow-admin-2026';

const AdminPanel = () => {
  const [stats, setStats] = useState<any>(null);
  const [venues, setVenues] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [fraud, setFraud] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'venues' | 'transactions' | 'fraud'>('overview');
  const [loading, setLoading] = useState(true);

  const headers = { 'x-admin-key': ADMIN_KEY };

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE_URL}/admin/stats`, { headers }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`${API_BASE_URL}/admin/venues`, { headers }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API_BASE_URL}/admin/transactions`, { headers }).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`${API_BASE_URL}/admin/fraud`, { headers }).then(r => r.ok ? r.json() : { totalAlerts: 0, alerts: [] }).catch(() => ({ totalAlerts: 0, alerts: [] })),
    ]).then(([s, v, t, f]) => {
      setStats(s);
      setVenues(v);
      setTransactions(t);
      setFraud(f);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleApprove = async (venueId: string, approved: boolean) => {
    await fetch(`${API_BASE_URL}/admin/venues/${venueId}/approve`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    });
    setVenues(venues.map(v => v.id === venueId ? { ...v, approved } : v));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)' }}>Loading admin panel...</p>
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: '📊 Overview' },
    { key: 'venues', label: '🏢 Venues' },
    { key: 'transactions', label: '💳 Transactions' },
    { key: 'fraud', label: '🚨 Fraud' },
  ] as const;

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          <span style={{ color: 'var(--accent-magenta)' }}>NIGHT</span>
          <span style={{ color: 'var(--accent-cyan)' }}>FLOW</span>
          <span style={{ opacity: 0.5, fontWeight: 400, fontSize: '1rem', marginLeft: '1rem' }}>Admin Panel</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>Platform operations & monitoring</p>
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              background: activeTab === tab.key ? 'rgba(0, 255, 204, 0.1)' : 'transparent',
              color: activeTab === tab.key ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              border: activeTab === tab.key ? '1px solid var(--accent-cyan)' : '1px solid transparent',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: 500,
              transition: 'all 0.2s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
            <StatCard title="Total Revenue" value={`$${stats.revenue.gross.toLocaleString()}`} color="var(--accent-cyan)" />
            <StatCard title="Platform Fee (12%)" value={`$${stats.revenue.platformFee.toLocaleString()}`} color="#4ade80" />
            <StatCard title="Tickets Sold" value={stats.tickets} color="var(--accent-magenta)" />
            <StatCard title="Check-Ins" value={stats.checkIns} color="#fbbf24" />
            <StatCard title="Total Users" value={stats.users} color="#818cf8" />
            <StatCard title="Active Venues" value={stats.venues.total} color="#f472b6" />
            <StatCard title="Pending Approval" value={stats.venues.pending} color={stats.venues.pending > 0 ? '#ef4444' : '#4ade80'} />
            <StatCard title="Total Events" value={stats.events} color="#38bdf8" />
          </div>
        </div>
      )}

      {/* Venues Tab */}
      {activeTab === 'venues' && (
        <div className="card" style={{ overflow: 'auto' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>All Venues</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th style={thStyle}>Venue</th>
                <th style={thStyle}>Owner</th>
                <th style={thStyle}>City</th>
                <th style={thStyle}>Events</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {venues.map((v: any) => (
                <tr key={v.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={tdStyle}><strong>{v.name}</strong></td>
                  <td style={tdStyle}>{v.owner?.email}</td>
                  <td style={tdStyle}>{v.city || '—'}</td>
                  <td style={tdStyle}>{v._count?.events || 0}</td>
                  <td style={tdStyle}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      background: v.approved ? 'rgba(74,222,128,0.15)' : 'rgba(239,68,68,0.15)',
                      color: v.approved ? '#4ade80' : '#ef4444',
                    }}>
                      {v.approved ? 'Approved' : 'Pending'}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    {!v.approved ? (
                      <button onClick={() => handleApprove(v.id, true)} style={approveBtn}>✓ Approve</button>
                    ) : (
                      <button onClick={() => handleApprove(v.id, false)} style={rejectBtn}>✕ Revoke</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Transactions Tab */}
      {activeTab === 'transactions' && (
        <div className="card" style={{ overflow: 'auto' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>Recent Transactions</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Customer</th>
                <th style={thStyle}>Event</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Tickets</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Promoter</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((o: any) => (
                <tr key={o.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={tdStyle}>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td style={tdStyle}>{o.user?.email || '—'}</td>
                  <td style={tdStyle}>{o.event?.name || '—'}</td>
                  <td style={{ ...tdStyle, fontWeight: 600, color: 'var(--accent-cyan)' }}>${o.totalAmount}</td>
                  <td style={tdStyle}>{o.tickets?.length || 0}</td>
                  <td style={tdStyle}>
                    <span style={{
                      padding: '0.2rem 0.6rem',
                      borderRadius: '15px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      background: o.paymentStatus === 'COMPLETED' ? 'rgba(74,222,128,0.15)' :
                                  o.paymentStatus === 'FAILED' ? 'rgba(239,68,68,0.15)' : 'rgba(251,191,36,0.15)',
                      color: o.paymentStatus === 'COMPLETED' ? '#4ade80' :
                             o.paymentStatus === 'FAILED' ? '#ef4444' : '#fbbf24',
                    }}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td style={tdStyle}>{o.promoterSale ? `$${o.promoterSale.commissionAmount}` : '—'}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={7} style={{ ...tdStyle, textAlign: 'center', color: 'var(--text-secondary)' }}>No transactions yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Fraud Tab */}
      {activeTab === 'fraud' && fraud && (
        <div>
          <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '2rem' }}>{fraud.totalAlerts > 0 ? '⚠️' : '✅'}</span>
            <div>
              <h3 style={{ margin: 0 }}>{fraud.totalAlerts} Alert{fraud.totalAlerts !== 1 ? 's' : ''} Detected</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                {fraud.totalAlerts === 0 ? 'No suspicious activity detected' : 'Review the alerts below'}
              </p>
            </div>
          </div>

          {fraud.alerts.map((alert: any, i: number) => (
            <div key={i} className="card" style={{
              marginBottom: '1rem',
              borderLeft: `4px solid ${alert.severity === 'high' ? '#ef4444' : '#fbbf24'}`,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '10px',
                    background: alert.severity === 'high' ? 'rgba(239,68,68,0.15)' : 'rgba(251,191,36,0.15)',
                    color: alert.severity === 'high' ? '#ef4444' : '#fbbf24',
                    fontWeight: 600,
                    marginRight: '0.75rem',
                  }}>
                    {alert.severity.toUpperCase()}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{alert.type}</span>
                </div>
              </div>
              <p style={{ marginTop: '0.75rem', fontSize: '0.95rem' }}>{alert.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Reusable components
const StatCard = ({ title, value, color }: { title: string; value: string | number; color: string }) => (
  <div className="card">
    <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 400 }}>{title}</h4>
    <p style={{ fontSize: '2rem', fontWeight: 700, color, margin: 0 }}>{value}</p>
  </div>
);

const thStyle: React.CSSProperties = { padding: '1rem 0.75rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500 };
const tdStyle: React.CSSProperties = { padding: '1rem 0.75rem' };
const approveBtn: React.CSSProperties = { padding: '0.4rem 1rem', borderRadius: '6px', background: 'rgba(74,222,128,0.15)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.3)', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' };
const rejectBtn: React.CSSProperties = { padding: '0.4rem 1rem', borderRadius: '6px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' };

export default AdminPanel;
