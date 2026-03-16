import React, { useEffect, useState } from 'react';
import API_BASE_URL from '../config/api';

const Dashboard = () => {
  const [events, setEvents] = useState([]);
  const [analytics, setAnalytics] = useState<any>(null);
  
  useEffect(() => {
    const venueId = localStorage.getItem('venueId') || "placeholder-venue-id";

    fetch(`${API_BASE_URL}/events`)
      .then(res => res.json())
      .then(data => {
         setEvents(data.filter((e: any) => e.venueId === venueId));
      })
      .catch(console.error);

    fetch(`${API_BASE_URL}/analytics/venue/${venueId}`)
      .then(res => res.json())
      .then(data => setAnalytics(data))
      .catch(console.error);
  }, []);

  return (
    <div>
      <h2 style={{ marginBottom: '2rem', fontSize: '2rem' }}>Venue Overview</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>Gross Revenue</h3>
          <p style={{ fontSize: '2.5rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
             ${analytics?.finances?.grossRevenue?.toLocaleString() || '0'}
          </p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>Tickets Sold</h3>
          <p style={{ fontSize: '2.5rem', color: 'var(--accent-magenta)', fontWeight: 700 }}>
             {analytics?.metrics?.ticketsSold || '0'}
          </p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>Total Check-Ins</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 700 }}>
             {analytics?.metrics?.checkIns || '0'}
          </p>
        </div>
        <div className="card">
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>Scan Conversion</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
             {analytics?.metrics?.conversionRate || '0%'}
          </p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1.5rem' }}>Recent Events</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Event Name</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Date</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Capacity</th>
              <th style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '2rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No events created yet.
                </td>
              </tr>
            ) : (
              events.map((ev: any) => (
                <tr key={ev.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem 0', fontWeight: 500 }}>{ev.name}</td>
                  <td style={{ padding: '1rem 0' }}>{new Date(ev.date).toLocaleDateString()}</td>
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
