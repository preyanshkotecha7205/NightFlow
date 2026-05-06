"use client";

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { ArrowLeft, X, Check, AlertTriangle, Camera, QrCode, Zap as Zapata } from 'lucide-react';
import { buildPublicApiUrl } from '@/lib/api';
import { buildPublicAuthHeaders, readPublicSession } from '@/lib/session';

export default function WebScanner() {
  const session = readPublicSession();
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

    // Strip demo prefix for backend lookup if needed, 
    // but the backend /scan endpoint already handles searching by qrCode field.
    // We just pass it through.
    
    try {
      const res = await fetch(buildPublicApiUrl('/tickets/scan'), {
        method: 'POST',
        headers: buildPublicAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ qrCode: code.trim() }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setResult({ 
          success: false, 
          message: data.error || 'Invalid Code',
          status: data.error?.includes('already') ? 'USED' : 'INVALID'
        });
      } else {
        setResult(data);
      }
      
      // Attempt audio feedback
      if (typeof window !== 'undefined') {
        const isSuccess = res.ok;
        const audio = new Audio(isSuccess ? 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3' : 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3');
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
    const isFastLane = result.type === 'FAST_LANE' || result.passType === 'FAST_LANE' || result.pass?.qrCode?.includes('demo');
    const isUsed = result.status === 'USED' || result.message?.toLowerCase().includes('already used');
    
    const customer = result.ticket?.user?.name || result.pass?.user?.name || result.customerName || 'Demo Guest';
    const venueName = result.ticket?.tier?.event?.venue?.name || result.pass?.venue?.name || 'Monroe SF';
    const eventName = result.ticket?.tier?.event?.name || result.pass?.event?.name || 'Tonight at Monroe';
    
    let bgColor = 'bg-zinc-900';
    let statusText = 'VALID ENTRY';
    let statusSubtext = 'TICKET VALID ✅';
    let Icon = Check;

    if (!isSuccess) {
      if (isUsed) {
        bgColor = 'bg-amber-950 shadow-[inset_0_0_100px_rgba(245,158,11,0.2)]';
        statusText = 'ALREADY USED';
        statusSubtext = 'PASS INVALID ⚠️';
        Icon = AlertTriangle;
      } else {
        bgColor = 'bg-rose-950 shadow-[inset_0_0_100px_rgba(225,29,72,0.2)]';
        statusText = 'DENIED';
        statusSubtext = 'INVALID QR ❌';
        Icon = X;
      }
    } else if (isFastLane) {
      bgColor = 'bg-emerald-950 shadow-[inset_0_0_100px_rgba(16,185,129,0.3)]';
      statusText = 'FAST LANE';
      statusSubtext = 'SKIP THE LINE ✅';
      Icon = Zapata; // Use a Zap icon if available or stick to Check
    }

    return (
      <div className={`min-h-screen ${bgColor} flex flex-col items-center justify-center p-8 transition-all duration-700`}>
        <div className="max-w-md w-full text-center space-y-10 animate-in zoom-in-95 duration-500">
          
          {/* Main Status Indicator */}
          <div className="relative mx-auto w-40 h-40">
            <div className={`absolute inset-0 rounded-full blur-3xl opacity-40 ${isSuccess ? 'bg-emerald-500' : isUsed ? 'bg-amber-500' : 'bg-rose-500'} animate-pulse`} />
            <div className={`relative w-full h-full ${isSuccess ? 'bg-emerald-500' : isUsed ? 'bg-amber-500' : 'bg-rose-600'} rounded-full flex items-center justify-center shadow-2xl border-4 border-white/20`}>
              <Icon size={100} color="white" strokeWidth={4} />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className={`text-6xl font-black uppercase italic tracking-tighter text-white leading-none ${isFastLane && isSuccess ? 'animate-bounce' : ''}`}>
              {statusText}
            </h2>
            <p className={`font-black text-sm uppercase tracking-[0.4em] ${isSuccess ? 'text-emerald-400' : isUsed ? 'text-amber-400' : 'text-rose-400'}`}>
              {statusSubtext}
            </p>
          </div>

          {/* Info Card */}
          <div className="bg-white/5 backdrop-blur-xl rounded-[2.5rem] p-10 text-left space-y-6 border border-white/10 shadow-3xl">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Venue</p>
              <p className="text-2xl font-black text-white italic uppercase tracking-tighter leading-tight">{venueName}</p>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-4 border-t border-white/5">
              <ResultRow label="Customer" value={customer} />
              <ResultRow label="Access" value={isFastLane ? '⚡ FAST LANE' : '🎫 STANDARD'} />
            </div>

            {isFastLane && isSuccess && (
               <div className="pt-4 animate-pulse">
                  <div className="bg-emerald-500 text-black p-5 rounded-2xl text-center shadow-[0_0_30px_rgba(16,185,129,0.4)]">
                     <p className="font-black uppercase italic tracking-widest text-sm">
                        ➟ ADMIT TO FAST LANE
                     </p>
                  </div>
               </div>
            )}
          </div>

          <button 
            onClick={reset}
            className="w-full py-7 rounded-[2rem] bg-white text-black font-black uppercase italic tracking-widest text-xl shadow-2xl active:scale-95 hover:bg-emerald-50 transition-all"
          >
            Ready for Next ➟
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
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-widest text-[var(--accent-cyan)]">
            {session?.user?.role || 'Demo'}
          </p>
        </div>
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
