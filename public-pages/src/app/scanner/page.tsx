"use client";

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, X, Check, AlertTriangle, Camera, QrCode } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

export default function WebScanner() {
  const [qrInput, setQrInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const startScanner = async () => {
    try {
      const html5QrCode = new Html5Qrcode("reader");
      scannerRef.current = html5QrCode;
      setScanning(true);
      
      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          handleVerify(decodedText);
          stopScanner();
        },
        (errorMessage) => {
          // ignore scan errors
        }
      );
    } catch (err) {
      console.error("Camera error:", err);
      alert("Could not start camera. Please check permissions.");
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        setScanning(false);
      } catch (err) {
        console.error("Stop error:", err);
      }
    }
  };

  const handleVerify = async (code = qrInput) => {
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE_URL}/tickets/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode: code.trim() }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setResult({ success: false, message: data.error || 'Invalid Code' });
      } else {
        setResult(data);
      }
      
      // Attempt audio feedback
      if (typeof window !== 'undefined') {
        const audio = new Audio(!res.ok ? '/error.mp3' : '/success.mp3');
        audio.play().catch(() => {});
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to scanner service');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setQrInput('');
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  if (result) {
    const isSuccess = result.success !== false;
    const isFastLane = result.type === 'FAST_LANE' || result.passType === 'FAST_LANE';
    const customer = result.ticket?.user?.name || result.pass?.user?.name || 'Guest';
    const eventName = result.ticket?.tier?.event?.name || result.pass?.event?.name || '';
    
    const bgColor = !isSuccess ? 'bg-rose-950' : 
                    isFastLane ? 'bg-emerald-950 shadow-[inset_0_0_100px_rgba(16,185,129,0.3)]' : 
                    'bg-zinc-900';

    return (
      <div className={`min-h-screen ${bgColor} flex flex-col items-center justify-center p-8 transition-colors duration-500`}>
        <div className="max-w-md w-full text-center space-y-8">
          <div className={`w-32 h-32 ${isSuccess ? 'bg-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.5)]' : 'bg-rose-600'} rounded-full mx-auto flex items-center justify-center shadow-2xl animate-in zoom-in-50 duration-300`}>
            {isSuccess ? <Check size={80} color="white" strokeWidth={4} /> : <X size={80} color="white" strokeWidth={4} />}
          </div>

          <div className="space-y-2">
            <h2 className={`text-5xl font-black uppercase italic tracking-tighter text-white leading-none ${isFastLane ? 'animate-pulse' : ''}`}>
              {isFastLane ? 'FAST LANE' : !isSuccess ? 'DENIED' : 'VALID ENTRY'}
            </h2>
            {isSuccess && <p className="text-emerald-400 font-black text-xs uppercase tracking-[0.3em]">{isFastLane ? 'SKIP THE LINE ✅' : 'TICKET VALID ✅'}</p>}
            {!isSuccess && <p className="text-rose-400 font-black text-xs uppercase tracking-[0.3em]">{result.message || 'INVALID QR'}</p>}
          </div>

          {isSuccess && (
            <div className="bg-black/30 backdrop-blur-md rounded-3xl p-8 text-left space-y-4 border border-white/5 shadow-2xl">
              <ResultRow label="Customer" value={customer} />
              <ResultRow label="Access Type" value={isFastLane ? '⚡ FAST LANE ENTRY' : '🎫 STANDARD'} />
              {eventName && <ResultRow label="Event" value={eventName} />}
              
              {isFastLane && (
                <div className="pt-4 border-t border-white/10">
                   <div className="bg-emerald-500/20 p-4 rounded-2xl border border-emerald-500/30 text-center">
                      <p className="text-emerald-400 font-black uppercase italic tracking-widest text-sm">
                         ➟ Send to Fast Lane
                      </p>
                   </div>
                </div>
              )}
            </div>
          )}

          <button 
            onClick={reset}
            className="w-full py-6 rounded-full bg-white text-black font-black uppercase italic tracking-widest text-lg shadow-xl active:scale-95 transition-all"
          >
            Scan Next
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black">
      {/* Top Nav */}
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-md px-6 py-5 flex items-center justify-between border-b border-white/5">
        <Link href="/hub" className="p-2 -ml-2 rounded-full active:bg-white/10 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-black uppercase italic tracking-tighter">Nightflow Scanner</h1>
        <div className="w-8" />
      </nav>

      <main className="flex flex-col h-[calc(100vh-70px)]">
        {/* Scanner Viewport */}
        <div className="flex-1 relative bg-zinc-900 flex flex-col items-center justify-center">
          <div id="reader" className={`w-full max-w-sm ${scanning ? 'opacity-100' : 'hidden'}`}></div>
          
          {!scanning && (
            <div className="flex flex-col items-center space-y-6">
              <div className="w-64 h-64 border-2 border-white/10 border-dashed rounded-[3rem] flex items-center justify-center">
                <QrCode size={120} className="text-white/10" />
              </div>
              <button 
                onClick={startScanner}
                className="btn-neon px-12 py-4 flex items-center gap-3"
              >
                <Camera size={20} />
                Activate Camera
              </button>
            </div>
          )}
          
          {scanning && (
            <button 
              onClick={stopScanner}
              className="absolute bottom-10 px-8 py-3 rounded-full bg-white/10 border border-white/10 text-xs font-black uppercase tracking-widest"
            >
              Cancel Scanning
            </button>
          )}
        </div>

        {/* Manual Entry Footer */}
        <div className="p-8 bg-black border-t border-white/5 space-y-4">
           <input 
             type="text" 
             placeholder="Manual Entry / Pass ID..."
             className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-center text-xl font-bold uppercase placeholder:text-gray-700 focus:border-[var(--accent-cyan)] outline-none transition-all"
             value={qrInput}
             onChange={(e) => setQrInput(e.target.value.toUpperCase())}
           />
           <button 
             onClick={() => handleVerify()}
             disabled={loading || !qrInput}
             className="w-full py-5 rounded-2xl bg-[var(--accent-cyan)] text-black font-black uppercase italic tracking-widest shadow-lg active:scale-95 transition-all disabled:opacity-50"
           >
             {loading ? 'Verifying...' : 'Manual Verify'}
           </button>
        </div>
      </main>
    </div>
  );
}

function ResultRow({ label, value }: any) {
  return (
    <div className="flex justify-between items-center border-b border-white/5 last:border-0 pb-3 last:pb-0">
      <span className="text-xs font-black uppercase text-white/40">{label}</span>
      <span className="text-sm font-bold">{value}</span>
    </div>
  );
}
