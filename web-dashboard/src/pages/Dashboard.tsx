import { useEffect, useState } from 'react';
import API_BASE_URL from '../config/api';

const Dashboard = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  
  useEffect(() => {
    const venueId = localStorage.getItem('venueId');

    fetch(`${API_BASE_URL}/events`)
      .then(res => res.json())
      .then(data => {
         if (Array.isArray(data)) {
           // If a specific venueId is stored, filter by it. Otherwise show all events.
           if (venueId && venueId !== 'placeholder-venue-id') {
             setEvents(data.filter((e: any) => e.venueId === venueId));
           } else {
             setEvents(data);
           }
         }
      })
      .catch(console.error);

    // Use first venue in the list for analytics if no venueId stored
    const analyticsVenueId = venueId && venueId !== 'placeholder-venue-id' 
      ? venueId 
      : 'seed-venue-sf';
    
    fetch(`${API_BASE_URL}/analytics/venue/${analyticsVenueId}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setAnalytics(data); })
      .catch(console.error);
  }, []);

  return (
    <div>
      <h2 style={{ marginBottom: '2rem', fontSize: '2rem' }}>Venue Overview</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="card" style={{ borderLeft: '4px solid var(--accent-cyan)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Gross Revenue</h3>
          <p style={{ fontSize: '2.5rem', color: 'var(--accent-cyan)', fontWeight: 800 }}>
             ${analytics?.finances?.grossRevenue?.toLocaleString() || '0'}
          </p>
          <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>Total across all channels</p>
        </div>
        
        <div className="card" style={{ borderLeft: '4px solid #fbbf24' }}>
          <h3 style={{ color: '#fbbf24', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>⚡ Fast Lane Revenue</h3>
          <p style={{ fontSize: '2.5rem', color: 'white', fontWeight: 800 }}>
             ${analytics?.finances?.fastLaneRevenue?.toLocaleString() || '0'}
          </p>
          <p style={{ fontSize: '0.75rem', opacity: 0.6, color: '#fbbf24' }}>Primary profit driver</p>
        </div>

        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Tickets Sold</h3>
          <p style={{ fontSize: '2.5rem', color: 'var(--accent-magenta)', fontWeight: 800 }}>
             {analytics?.metrics?.ticketsSold || '0'}
          </p>
          <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>{analytics?.metrics?.fastLaneSold || '0'} Skips included</p>
        </div>

        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Avg Wait Time</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 800, color: '#38bdf8' }}>
             {analytics?.metrics?.avgWaitTime || '35'}m
          </p>
          <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>Real-time line telemetry</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1.5rem' }}>Recent Events</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Event Name</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Date</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Skips Sold</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Wait Time</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Capacity</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No events created yet.
                </td>
              </tr>
            ) : (
              events.map((ev: any) => (
                <tr key={ev.id} onClick={() => window.location.href = `/events/${ev.id}`} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ padding: '1rem 0', fontWeight: 500 }}>{ev.name}</td>
                  <td style={{ padding: '1rem 0' }}>{new Date(ev.date).toLocaleDateString()}</td>
                  <td style={{ padding: '1rem 0' }}>
                     <span style={{ color: '#fbbf24', fontWeight: 600 }}>{ev.fastLaneSold || 0}</span>
                  </td>
                  <td style={{ padding: '1rem 0' }}>{ev.waitTimeMinutes || 0}m</td>
                  <td style={{ padding: '1rem 0' }}>{ev.capacity}</td>
                  <td style={{ padding: '1rem 0' }}>
                    <span style={{ padding: '0.25rem 0.5rem', background: 'rgba(0, 255, 204, 0.1)', color: 'var(--accent-cyan)', borderRadius: '4px', fontSize: '0.875rem' }}>
                      Active
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;
