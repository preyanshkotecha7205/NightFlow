import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';

const Onboarding = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    city: 'San Francisco', // Default target market
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // In a real app the ownerId is extracted from JWT token
      const ownerId = 'placeholder-owner-id'; 
      
      const res = await fetch(`${API_BASE_URL}/venues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, ownerId })
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        // Save the new venueId so the dashboard can use it
        localStorage.setItem('venueId', data.id);
        navigate('/');
      } else {
        setError(data.error || 'Failed to create venue');
      }
    } catch (err) {
      setLoading(false);
      setError('Network error');
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', padding: '2rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: '#fff' }}>Welcome to Nightflow</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Let's get your venue set up so you can start selling tickets.</p>
      </div>

      <div className="card">
        {error && (
          <div style={{ marginBottom: '1.5rem', color: 'red', textAlign: 'center' }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Venue Name</label>
            <input 
              className="input-field" 
              type="text" 
              placeholder="e.g. The Grand SF" 
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>City</label>
            <select 
              className="input-field" 
              value={formData.city}
              onChange={e => setFormData({ ...formData, city: e.target.value })}
            >
              <option value="San Francisco">San Francisco</option>
              <option value="Oakland">Oakland</option>
              <option value="San Jose">San Jose</option>
              <option value="Palo Alto">Palo Alto</option>
              <option value="Berkeley">Berkeley</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Street Address</label>
            <input 
              className="input-field" 
              type="text" 
              placeholder="e.g. 520 4th St" 
              required
              value={formData.location}
              onChange={e => setFormData({ ...formData, location: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Description</label>
            <textarea 
              className="input-field" 
              placeholder="Tell customers about your venue..." 
              style={{ minHeight: '100px', resize: 'vertical' }}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <button type="submit" className="btn-neon" disabled={loading} style={{ marginTop: '1rem' }}>
            {loading ? 'Creating...' : 'Create Venue'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Onboarding;
