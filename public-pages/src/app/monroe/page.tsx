"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, Clock, ShieldCheck, ArrowRight, Star } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export default function MonroeDemoPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleGetPass = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/demo/create-pass`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (res.ok) {
        const data = await res.json();
        // Redirect instantly to the pass page
        router.push(`/pass/${data.passId}`);
      } else {
        alert('Demo service currently unavailable. Please try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Connection error. Check your API status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black">
      {/* Hero Visual */}
      <div className="relative h-[40vh] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1514525253344-f252ea939943?q=80&w=1200&auto=format&fit=crop')] bg-cover bg-center scale-110 blur-[2px]" />
        
        <div className="absolute bottom-8 left-8 z-20 space-y-2">
           <div className="flex items-center gap-2 bg-[var(--accent-cyan)] text-black px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest w-fit">
             <Star size={10} fill="black" />
             Premium Venue
           </div>
           <h1 className="text-5xl font-black uppercase italic tracking-tighter leading-none">Monroe SF</h1>
           <p className="text-gray-400 font-medium tracking-tight">473 Broadway • North Beach</p>
        </div>
      </div>

      <main className="p-8 space-y-12">
        {/* Real-time Telemetry Section */}
        <div className="grid grid-cols-2 gap-4">
           <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-1">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Clock size={16} />
                <span className="text-[10px] font-black uppercase tracking-widest">Wait Time</span>
              </div>
              <p className="text-3xl font-black italic">45<span className="text-gray-600 text-lg not-italic ml-1">min</span></p>
           </div>
           <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-1">
              <div className="flex items-center gap-2 text-[var(--accent-cyan)] mb-2">
                <Zap size={16} fill="currentColor" />
                <span className="text-[10px] font-black uppercase tracking-widest text-[var(--accent-cyan)]">Fast Lane</span>
              </div>
              <p className="text-3xl font-black italic text-[var(--accent-cyan)]">INSTANT</p>
           </div>
        </div>

        {/* Demo Pitch */}
        <div className="space-y-6">
           <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-[2.5rem] p-8 space-y-6">
              <div className="flex items-center gap-4">
                 <div className="bg-emerald-500/20 p-4 rounded-2xl">
                    <ShieldCheck size={32} className="text-emerald-400" />
                 </div>
                 <div>
                    <h3 className="text-xl font-black uppercase italic tracking-tighter">Fast Lane Access</h3>
                    <p className="text-emerald-400/60 text-xs font-bold uppercase tracking-widest">Demo Environment Active</p>
                 </div>
              </div>
              
              <ul className="space-y-4">
                 <li className="flex items-center gap-3 text-sm font-bold text-gray-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Bypass general admission lines
                 </li>
                 <li className="flex items-center gap-3 text-sm font-bold text-gray-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Guaranteed entry for demo guests
                 </li>
                 <li className="flex items-center gap-3 text-sm font-bold text-gray-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Instant QR pass generation
                 </li>
              </ul>
           </div>
        </div>

        {/* The Frictionless Button */}
        <div className="pt-4">
           <button 
             onClick={handleGetPass}
             disabled={loading}
             className="w-full group relative bg-white text-black p-8 rounded-[2rem] font-black uppercase italic tracking-tighter text-2xl flex items-center justify-between overflow-hidden active:scale-95 transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)]"
           >
             <span className="relative z-10">{loading ? 'Generating...' : 'Get Fast Lane Pass'}</span>
             <div className="relative z-10 w-12 h-12 bg-black rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                <ArrowRight color="#00FFCC" size={24} />
             </div>
             
             {/* Glossy Effect */}
             <div className="absolute top-0 -inset-x-full h-full w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 animate-[shimmer_2s_infinite]" />
           </button>
           
           <p className="text-center mt-6 text-[10px] font-black uppercase tracking-[0.3em] text-gray-700">
             No payment or registration required for this demo
           </p>
        </div>
      </main>

      <style jsx>{`
        @keyframes shimmer {
          0% { left: -100%; }
          100% { left: 200%; }
        }
      `}</style>
    </div>
  );
}
