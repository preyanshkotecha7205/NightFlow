"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Check, X, ShieldAlert, Smartphone, Clock, Zap } from 'lucide-react';
import Link from 'next/link';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

export default function FastLanePassPage() {
  const { id } = useParams();
  const [pass, setPass] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let attempts = 0;

    const fetchPass = async () => {
      try {
        // Fetch the ticket/pass by the Checkout Session ID
        const res = await fetch(`${API_BASE_URL}/tickets/${id}`);
        if (res.ok) {
          const data = await res.json();
          setPass(data);
          setLoading(false); // Stop loading since we found the real pass!
        } else {
          // The webhook might take a few seconds to write to the DB. Polling...
          attempts++;
          if (attempts < 10) {
             timeoutId = setTimeout(fetchPass, 2000); // Try again in 2 seconds
          } else {
             setLoading(false); // Give up after 20 seconds
          }
        }
      } catch (e) {
        console.error(e);
        attempts++;
        if (attempts < 10) {
             timeoutId = setTimeout(fetchPass, 2000); 
        } else {
             setLoading(false);
        }
      }
    };
    fetchPass();

    return () => clearTimeout(timeoutId);
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--accent-cyan)]"></div>
    </div>
  );

  const isValid = pass?.status === 'VALID' || pass?.status === 'ACTIVE';

  return (
    <div className={`min-h-screen flex flex-col bg-black transition-colors duration-500`}>
      {/* Visual Feedback Bar */}
      <div className={`h-2 w-full ${isValid ? 'bg-[var(--accent-cyan)] shadow-[0_0_20px_rgba(0,255,204,0.5)]' : 'bg-rose-500'} animate-pulse`} />

      <main className="flex-1 p-8 flex flex-col items-center justify-center space-y-10">
        {/* Pass Header */}
        <div className="text-center space-y-3">
           <div className={`inline-flex items-center gap-2 px-5 py-2 rounded-full ${isValid ? 'bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)] border-[var(--accent-cyan)]/30' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'} border mb-6`}>
             <Zap size={14} fill="currentColor" />
             <span className="text-[10px] font-black uppercase tracking-[0.3em]">FAST LANE PASS</span>
           </div>
           <h1 className="text-6xl font-black uppercase italic tracking-tighter text-white leading-[0.8]">
             {pass?.venueName || "Monroe SF"}
           </h1>
           <p className="text-[var(--accent-cyan)] font-black text-xs tracking-[0.4em] uppercase opacity-80 pt-2">
             {pass?.eventName || "TONIGHT AT MONROE"}
           </p>
        </div>

        {/* The QR Container - ULTRA HIGH CONTRAST */}
        <div className="relative group">
           <div className={`absolute -inset-10 rounded-full blur-[100px] opacity-20 ${isValid ? 'bg-[var(--accent-cyan)]' : 'bg-rose-500'}`} />
           <div className="relative bg-white p-10 rounded-[3rem] shadow-[0_0_80px_rgba(0,255,204,0.15)] scale-105">
              <QRCodeSVG 
                value={pass?.qrCode || pass?.id || "NIGHTFLOW-PASS"} 
                size={240}
                level="H"
                includeMargin={false}
              />
           </div>
        </div>

        {/* Status Indicator */}
        <div className="text-center space-y-6 w-full max-w-xs">
           <div className="space-y-1">
             <h2 className={`text-5xl font-black uppercase tracking-tighter italic ${isValid ? 'text-white' : 'text-rose-500'}`}>
               {isValid ? 'ENTRY VALID' : 'ALREADY USED'}
             </h2>
             <div className="h-1 w-20 bg-[var(--accent-cyan)] mx-auto rounded-full opacity-50" />
           </div>
           
           <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
              <div className="text-left">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Guest</p>
                <p className="font-bold text-sm text-white truncate">{pass?.customerName || "DEMO GUEST"}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Tier</p>
                <p className="font-bold text-sm text-[var(--accent-cyan)]">FAST LANE</p>
              </div>
           </div>
        </div>
      </main>

      {/* Footer Instructions */}
      <footer className="p-8 bg-black/40 backdrop-blur-md border-t border-white/5 space-y-6">
         <div className="flex items-start gap-4">
            <div className="bg-white/10 p-3 rounded-2xl">
               <Smartphone size={20} className="text-white" />
            </div>
            <div className="space-y-1">
               <p className="text-sm font-bold text-white">Full Screen Brightness</p>
               <p className="text-xs text-white/40">Keep this screen open for immediate scanning at the fast lane.</p>
            </div>
         </div>
         
         <Link 
            href="/hub"
            className="block text-center py-4 rounded-2xl bg-white/5 border border-white/10 text-white/60 font-black uppercase tracking-widest text-xs hover:text-[var(--accent-cyan)] transition-colors"
         >
           Close Pass
         </Link>
      </footer>
    </div>
  );
}
