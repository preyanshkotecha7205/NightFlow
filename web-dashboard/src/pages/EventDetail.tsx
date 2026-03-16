import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';

const EventDetail = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<any>(null);
  const [lineStatus, setLineStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!eventId) return;
    
    Promise.all([
      fetch(`${API_BASE_URL}/events/${eventId}`).then(r => r.ok ? r.json() : null),
      fetch(`${API_BASE_URL}/line-skip/status/${eventId}`).then(r => r.ok ? r.json() : null),
    ]).then(([ev, ls]) => {
      setEvent(ev);
      setLineStatus(ls);
      setLoading(false);
    }).catch(() => setLoading(false));

    // Refresh line status every 30s
    const interval = setInterval(() => {
      fetch(`${API_BASE_URL}/line-skip/status/${eventId}`)
        .then(r => r.ok ? r.json() : null)
        .then(ls => { if (ls) setLineStatus(ls); });
    }, 30000);

    return () => clearInterval(interval);
  }, [eventId]);

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading event...</div>;
  if (!event) return <div style={{ padding: '2rem', textAlign: 'center' }}>Event not found</div>;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <button onClick={() => navigate('/')} style={{ color: 'var(--accent-cyan)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '1rem', fontSize: '0.9rem' }}>
        ← Back to Dashboard
      </button>

      <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{event.name}</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        {new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • {event.venue?.name}
      </p>

      {/* Line Intelligence Panel */}
      {lineStatus && (
        <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--accent-cyan)' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>⚡ Line Intelligence — Live</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1.25rem' }}>
            <Metric label="Wait Time" value={`${lineStatus.waitTime} min`} color={lineStatus.waitTime > 20 ? '#ef4444' : lineStatus.waitTime > 10 ? '#fbbf24' : '#4ade80'} />
            <Metric label="Line Length" value={lineStatus.lineLength} color="var(--accent-magenta)" />
            <Metric label="Skip Price" value={`$${lineStatus.lineSkipPrice}`} color="var(--accent-cyan)" />
            <Metric label="Check-Ins/Min" value={lineStatus.checkInsPerMinute} color="#818cf8" />
            <Metric label="Active Passes" value={lineStatus.activeLineSkips} color="#38bdf8" />
            <Metric label="Used Passes" value={lineStatus.usedLineSkips} color="#4ade80" />
          </div>
        </div>
      )}

      {/* Event Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card">
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Capacity</h4>
          <p style={{ fontSize: '2rem', fontWeight: 700 }}>{event.capacity}</p>
        </div>
        <div className="card">
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Tickets Sold</h4>
          <p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-magenta)' }}>{lineStatus?.totalTicketsSold || 0}</p>
        </div>
        <div className="card">
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Check-Ins</h4>
          <p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>{lineStatus?.totalCheckIns || 0}</p>
        </div>
        <div className="card">
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Fast Lane Revenue</h4>
          <p style={{ fontSize: '2rem', fontWeight: 700, color: '#4ade80' }}>
            ${(lineStatus?.usedLineSkips || 0) * (lineStatus?.lineSkipPrice || 10)}
          </p>
        </div>
      </div>

      {/* Ticket Tiers */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Ticket Tiers</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
              <th style={th}>Tier</th>
              <th style={th}>Price</th>
              <th style={th}>Available</th>
            </tr>
          </thead>
          <tbody>
            {event.ticketTiers?.map((tier: any) => (
              <tr key={tier.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={td}>{tier.name}</td>
                <td style={td}>${tier.price}</td>
                <td style={td}>{tier.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Venue Settings */}
      {lineStatus?.venue && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Fast Lane Settings</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Max Skip/Hour</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>{lineStatus.venue.maxLineSkipPerHour}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Fast Lane Cap</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>{(lineStatus.venue.maxFastLanePercent * 100)}%</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Dynamic Pricing</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 600, color: lineStatus.venue.dynamicPricingEnabled ? '#4ade80' : '#ef4444' }}>
                {lineStatus.venue.dynamicPricingEnabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Metric = ({ label, value, color }: { label: string; value: string | number; color: string }) => (
  <div>
    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '0.25rem' }}>{label}</p>
    <p style={{ fontSize: '1.75rem', fontWeight: 700, color }}>{value}</p>
  </div>
);

const th: React.CSSProperties = { padding: '0.75rem', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.85rem' };
const td: React.CSSProperties = { padding: '0.75rem' };

export default EventDetail;
