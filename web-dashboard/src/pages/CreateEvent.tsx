import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';

const CreateEvent = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    time: '',
    capacity: 500,
    description: '',
    city: 'San Francisco',
    slug: '',
  });

  const [tiers, setTiers] = useState([
    { name: 'General Admission', price: 20, quantity: 400 },
    { name: 'Skip-the-Line', price: 50, quantity: 100 },
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Use onboarded venueId or fallback
      const venueId = localStorage.getItem('venueId') || "placeholder-venue-id"; 
      const eventDate = new Date(`${formData.date}T${formData.time}`).toISOString();
      
      const payload = {
        venueId,
        name: formData.name,
        date: eventDate,
        capacity: Number(formData.capacity),
        description: formData.description,
        city: formData.city,
        slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        ticketTiers: tiers
      };

      const res = await fetch(`${API_BASE_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        navigate('/');
      } else {
        alert('Failed to create event');
      }
    } catch (err) {
      console.error(err);
      alert('Error creating event');
    }
  };

  const updateTier = (index: number, field: string, value: string | number) => {
    const newTiers = [...tiers];
    newTiers[index] = { ...newTiers[index], [field]: value };
    setTiers(newTiers);
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '2rem', fontSize: '2rem' }}>Create New Event</h2>
      
      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Event Name</label>
            <input required type="text" className="input-glass" value={formData.name} onChange={e => {
               const val = e.target.value;
               setFormData({...formData, name: val, slug: val.toLowerCase().replace(/[^a-z0-9]+/g, '-')});
            }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Public URL Slug</label>
            <input required type="text" className="input-glass" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>City (Discovery Targeting)</label>
            <select className="input-glass" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})}>
              <option value="San Francisco">San Francisco</option>
              <option value="Oakland">Oakland</option>
              <option value="San Jose">San Jose</option>
              <option value="Palo Alto">Palo Alto</option>
              <option value="Berkeley">Berkeley</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Capacity</label>
            <input required type="number" className="input-glass" value={formData.capacity} onChange={e => setFormData({...formData, capacity: Number(e.target.value)})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Date</label>
            <input required type="date" className="input-glass" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Time</label>
            <input required type="time" className="input-glass" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Description</label>
          <textarea 
            className="input-glass" 
            rows={4} 
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
          />
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', margin: '1rem 0', paddingTop: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Ticket Tiers</h3>
          {tiers.map((tier, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <input type="text" className="input-glass" value={tier.name} onChange={e => updateTier(idx, 'name', e.target.value)} placeholder="Tier Name" />
              <input type="number" className="input-glass" value={tier.price} onChange={e => updateTier(idx, 'price', Number(e.target.value))} placeholder="Price ($)" />
              <input type="number" className="input-glass" value={tier.quantity} onChange={e => updateTier(idx, 'quantity', Number(e.target.value))} placeholder="Qty" />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
          <button type="button" onClick={() => navigate('/')} style={{ color: 'var(--text-secondary)', padding: '0.75rem 1.5rem' }}>Cancel</button>
          <button type="submit" className="btn-neon">Publish Event</button>
        </div>
      </form>
    </div>
  );
};

export default CreateEvent;
