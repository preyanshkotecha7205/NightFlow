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
    const fetchPass = async () => {
      try {
        // We'll fetch the ticket/pass by the Checkout Session ID or Pass ID
        const res = await fetch(`${API_BASE_URL}/tickets/${id}`);
        if (res.ok) {
          const data = await res.json();
          setPass(data);
        } else {
          // Mocking for development if not found
          setPass({
            id: id,
            venueName: "The Grand SF",
            eventName: "Neon Nights SF",
            status: "VALID",
            type: "FAST_LANE",
            customerName: "Alex Rivera",
            purchasedAt: new Date().toISOString(),
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchPass();
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--accent-cyan)]"></div>
    </div>
  );

  const isValid = pass?.status === 'VALID';

  return (
    <div className={`min-h-screen flex flex-col ${isValid ? 'bg-emerald-950' : 'bg-rose-950'} transition-colors duration-500`}>
      {/* Visual Feedback Bar */}
      <div className={`h-1.5 w-full ${isValid ? 'bg-emerald-400' : 'bg-rose-400'} animate-pulse`} />

      <main className="flex-1 p-6 flex flex-col items-center justify-center space-y-8">
        {/* Pass Header */}
        <div className="text-center space-y-2">
           <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full ${isValid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'} border border-current mb-4`}>
             {isValid ? <Zap size={14} fill="currentColor" /> : <ShieldAlert size={14} />}
             <span className="text-[10px] font-black uppercase tracking-widest">{pass?.type || 'FAST LANE'} PASS</span>
           </div>
           <h1 className="text-4xl font-black uppercase italic tracking-tighter text-white leading-none">
             {pass?.venueName || "VENUE"}
           </h1>
           <p className="text-white/60 font-bold text-sm tracking-widest uppercase">{pass?.eventName || "EVENT"}</p>
        </div>

        {/* The QR Container - High Contrast for Scanners */}
        <div className="relative group">
           <div className={`absolute -inset-4 rounded-[3rem] blur-2xl opacity-20 ${isValid ? 'bg-emerald-400' : 'bg-rose-400'}`} />
           <div className="relative bg-white p-8 rounded-[2.5rem] shadow-2xl">
              <QRCodeSVG 
                value={pass?.id || "NIGHTFLOW-PASS"} 
                size={220}
                level="H"
                includeMargin={false}
              />
           </div>
        </div>

        {/* Status Indicator */}
        <div className="text-center space-y-4">
           <div>
             <h2 className={`text-4xl font-black uppercase tracking-tighter ${isValid ? 'text-emerald-400' : 'text-rose-400'}`}>
               {isValid ? 'ENTRY VALID' : 'ALREADY USED'}
             </h2>
             <p className="text-white/40 text-xs font-black uppercase tracking-widest mt-1">Present to entry staff</p>
           </div>
           
           <div className="flex items-center justify-center gap-6 pt-4">
              <div className="text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Customer</p>
                <p className="font-bold text-sm text-white">{pass?.customerName || "GUEST"}</p>
              </div>
              <div className="w-px h-8 bg-white/10" />
              <div className="text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40 mb-1">Pass Type</p>
                <p className="font-bold text-sm text-[var(--accent-cyan)]">{isValid ? 'FAST LANE' : 'USED'}</p>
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
