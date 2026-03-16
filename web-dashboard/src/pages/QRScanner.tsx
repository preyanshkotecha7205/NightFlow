import { useState } from 'react';
import API_BASE_URL from '../config/api';

const QRScanner = () => {
  const [qrInput, setQrInput] = useState('');
  const [result, setResult] = useState<any>(null);
  const [scanning, setScanning] = useState(false);

  const handleScan = async () => {
    if (!qrInput.trim()) return;
    setScanning(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE_URL}/line-skip/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode: qrInput.trim() }),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setResult({ valid: false, color: 'red', message: 'Network error — try again' });
    }

    setScanning(false);
  };

  const getColor = (color: string) => {
    switch (color) {
      case 'green': return { bg: 'rgba(74, 222, 128, 0.15)', border: '#4ade80', text: '#4ade80', icon: '✅' };
      case 'red': return { bg: 'rgba(239, 68, 68, 0.15)', border: '#ef4444', text: '#ef4444', icon: '❌' };
      case 'yellow': return { bg: 'rgba(251, 191, 36, 0.15)', border: '#fbbf24', text: '#fbbf24', icon: '⚠️' };
      default: return { bg: 'rgba(255,255,255,0.05)', border: 'var(--border-color)', text: 'var(--text-primary)', icon: '🔍' };
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎫 Entry Scanner</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Scan tickets and line skip passes</p>

      {/* QR Input */}
      <div className="card" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <input
            type="text"
            className="input-glass"
            placeholder="Enter or scan QR code..."
            value={qrInput}
            onChange={e => setQrInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleScan()}
            style={{ flex: 1, fontSize: '1.1rem', textAlign: 'center' }}
          />
          <button
            className="btn-neon"
            onClick={handleScan}
            disabled={scanning}
            style={{ minWidth: '120px' }}
          >
            {scanning ? 'Scanning...' : 'Verify'}
          </button>
        </div>
      </div>

      {/* Result Display */}
      {result && (() => {
        const colors = getColor(result.color);
        return (
          <div className="card" style={{
            padding: '2.5rem',
            background: colors.bg,
            border: `2px solid ${colors.border}`,
            animation: 'fadeIn 0.3s ease',
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{colors.icon}</div>
            <h3 style={{ fontSize: '1.5rem', color: colors.text, marginBottom: '0.5rem' }}>
              {result.message}
            </h3>

            {result.customerName && (
              <div style={{ marginTop: '1.5rem', textAlign: 'left', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                <InfoRow label="Customer" value={result.customerName} />
                {result.passType && <InfoRow label="Pass Type" value={result.passType === 'line-skip' ? '⚡ Line Skip' : '🎫 Ticket'} />}
                {result.ticketType && <InfoRow label="Ticket Tier" value={result.ticketType} />}
                {result.eventName && <InfoRow label="Event" value={result.eventName} />}
                {result.venueName && <InfoRow label="Venue" value={result.venueName} />}
                {result.price && <InfoRow label="Price Paid" value={`$${result.price}`} />}
              </div>
            )}

            <button
              onClick={() => { setResult(null); setQrInput(''); }}
              style={{ marginTop: '1.5rem', padding: '0.75rem 2rem', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '1rem' }}
            >
              Scan Next
            </button>
          </div>
        );
      })()}

      {/* Legend */}
      <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '2rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
        <span>🟢 Valid Entry</span>
        <span>🟡 Already Used</span>
        <span>🔴 Invalid</span>
      </div>
    </div>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
    <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
    <span style={{ fontWeight: 600 }}>{value}</span>
  </div>
);

export default QRScanner;
