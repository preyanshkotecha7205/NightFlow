import { useState } from 'react';
import { Camera } from 'lucide-react';
import API_BASE_URL from '../config/api';

const QRScanner = () => {
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [message, setMessage] = useState('');
  const [scannedTicket, setScannedTicket] = useState<any>(null);

  // Mocking the QR scanner behavior for MVP
  const handleSimulatedScan = async () => {
    setStatus('LOADING');
    try {
      // We simulate scanning the QR string from a customer's phone
      const mockQrCode = 'QR-12345'; // in reality this comes from react-webcam or similar
      
      const res = await fetch(`${API_BASE_URL}/tickets/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode: mockQrCode }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setStatus('SUCCESS');
        setScannedTicket(data.ticket);
      } else {
        setStatus('ERROR');
        setMessage(data.error || 'Invalid Ticket');
        setScannedTicket(null);
      }
    } catch (err) {
      setStatus('ERROR');
      setMessage('Network error scanning ticket');
    }

    setTimeout(() => {
      setStatus('IDLE');
      setMessage('');
      setScannedTicket(null);
    }, 4000);
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <h2 style={{ marginBottom: '1rem', fontSize: '2rem' }}>Entry Scanner</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Point user's QR code at the camera to validate entry.
      </p>

      <div 
        className="card" 
        style={{ 
          aspectRatio: '1', 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center', 
          border: '2px dashed var(--border-color)',
          background: 'rgba(255,255,255,0.02)',
          marginBottom: '2rem'
        }}
      >
        <Camera size={64} color="var(--text-secondary)" style={{ marginBottom: '1rem' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Camera Feed Placeholder</p>
        
        <button className="btn-neon" style={{ marginTop: '2rem' }} onClick={handleSimulatedScan}>
          Simulate Successful Scan
        </button>
      </div>

      {status !== 'IDLE' && (
        <div style={{
          padding: '1.5rem',
          borderRadius: '8px',
          backgroundColor: status === 'SUCCESS' ? 'rgba(0, 255, 204, 0.1)' : 'rgba(255, 0, 0, 0.1)',
          border: `1px solid ${status === 'SUCCESS' ? 'var(--accent-cyan)' : 'red'}`,
          textAlign: 'left'
        }}>
          {status === 'LOADING' ? (
             <div style={{ color: 'var(--text-primary)', textAlign: 'center', fontWeight: 'bold' }}>Scanning...</div>
          ) : status === 'SUCCESS' && scannedTicket ? (
             <div>
               <h3 style={{ color: 'var(--accent-cyan)', marginBottom: '1rem', fontSize: '1.5rem' }}>🎫 VALID ENTRY</h3>
               <p style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                 <strong>Customer:</strong> {scannedTicket.user?.name || scannedTicket.user?.email || 'Guest User'}
               </p>
               <p style={{ color: '#aaa', marginBottom: '0.25rem' }}>
                 <strong>Event:</strong> {scannedTicket.tier?.event?.name || 'Unknown Event'}
               </p>
               <p style={{ color: '#aaa', marginBottom: '0.5rem' }}>
                 <strong>Ticket Type:</strong> {scannedTicket.tier?.name}
               </p>
               <p style={{ marginTop: '1rem', color: '#888', fontSize: '0.9rem', fontStyle: 'italic' }}>
                 Check-in successfully logged to database.
               </p>
             </div>
          ) : (
             <div style={{ color: 'red', textAlign: 'center', fontWeight: 'bold', fontSize: '1.25rem' }}>
               ❌ {message}
             </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QRScanner;
