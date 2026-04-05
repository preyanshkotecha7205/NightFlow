"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, Clock, MapPin, ArrowRight, ArrowLeft, Users, Music, ShieldCheck } from 'lucide-react';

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
        if (data.url) {
           window.location.href = data.url;
        } else {
           alert('Error: Checkout session URL not returned.');
        }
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
      {/* Hero Image */}
      <div className="relative h-[55vh] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/30 z-10" />
        <img 
          src="/battle-decades-hero.jpg" 
          alt="Battle of the Decades" 
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />

        {/* Back Button */}
        <button 
          onClick={() => router.back()}
          className="absolute top-6 left-6 z-30 w-10 h-10 bg-black/50 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center hover:bg-white/20 transition-all text-white"
        >
          <ArrowLeft size={20} />
        </button>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20 space-y-4 px-4 text-center mt-12">
           <div className="flex items-center justify-center gap-2">
              <span className="bg-[var(--accent-cyan)] text-black px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                Premium Venue
              </span>
              <span className="bg-white/10 backdrop-blur-md text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                North Beach
              </span>
           </div>
           <h1 className="text-3xl md:text-5xl font-black uppercase italic tracking-tighter leading-tight drop-shadow-xl" style={{ textWrap: 'balance' }}>
             Battle of the Decades :<br/>60s 70s 80s 90s Dance Party
           </h1>
           <p className="text-xl md:text-2xl font-bold tracking-widest uppercase text-[var(--accent-cyan)] drop-shadow-md">
             @ Monroe SF
           </p>
           <p className="text-gray-300 font-medium tracking-tight flex items-center justify-center gap-1.5 drop-shadow-md">
             <MapPin size={14} className="text-[var(--accent-cyan)]" />
             473 Broadway • San Francisco
           </p>
        </div>
      </div>

      <main className="p-6 space-y-6 max-w-lg mx-auto">
        {/* Tiered Passes */}
        <div className="space-y-3">
          <button 
            onClick={handleGetPass}
            disabled={loading}
            className="w-full group relative bg-white text-black p-4 md:p-5 rounded-[2rem] font-black uppercase italic tracking-tighter text-lg flex items-center justify-between overflow-hidden active:scale-[0.97] transition-all shadow-[0_10px_30px_rgba(255,255,255,0.1)]"
          >
            <div className="relative z-10 space-y-0.5 text-left">
              <span className="block text-xl">Just Skip Line</span>
              <span className="block text-[10px] not-italic font-bold tracking-widest text-black/50 uppercase">Instant Access</span>
            </div>
            <div className="relative z-10 flex items-center gap-4">
              <span className="text-xl">$10</span>
              <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                <ArrowRight color="#00FFCC" size={20} />
              </div>
            </div>
          </button>

          <button 
            onClick={handleGetPass}
            disabled={loading}
            className="w-full group relative bg-[var(--accent-cyan)] text-black p-4 md:p-5 rounded-[2rem] font-black uppercase italic tracking-tighter text-lg flex items-center justify-between overflow-hidden active:scale-[0.97] transition-all"
          >
            <div className="relative z-10 space-y-0.5 text-left">
              <span className="block text-xl">Skip Line + Cover</span>
              <span className="block text-[10px] not-italic font-bold tracking-widest text-black/50 uppercase">Entry Included</span>
            </div>
            <div className="relative z-10 flex items-center gap-4">
              <span className="text-xl">$20</span>
              <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                <ArrowRight color="#00FFCC" size={20} />
              </div>
            </div>
          </button>

          <button 
            onClick={handleGetPass}
            disabled={loading}
            className="w-full group relative bg-white/10 text-white p-4 md:p-5 rounded-[2rem] border border-white/20 font-black uppercase italic tracking-tighter text-lg flex items-center justify-between overflow-hidden active:scale-[0.97] transition-all hover:bg-white/20"
          >
            <div className="relative z-10 space-y-0.5 text-left">
              <span className="block text-xl">Skip Line After 12AM</span>
              <span className="block text-[10px] not-italic font-bold tracking-widest text-white/50 uppercase">Late Night Entry</span>
            </div>
            <div className="relative z-10 flex items-center gap-4">
              <span className="text-xl">$15</span>
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-[var(--accent-cyan)] transition-colors">
                <ArrowRight className="text-white group-hover:text-black transition-colors" size={20} />
              </div>
            </div>
          </button>
        </div>

        {/* Info Tiles */}
        <div className="grid grid-cols-3 gap-3">
           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 text-center">
             <Clock size={18} className="mx-auto text-gray-500" />
             <p className="text-2xl font-black italic">45<span className="text-gray-600 text-sm not-italic">m</span></p>
             <p className="text-[9px] font-bold uppercase tracking-widest text-gray-600">Wait Time</p>
           </div>
           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 text-center">
             <Users size={18} className="mx-auto text-gray-500" />
             <p className="text-2xl font-black italic text-white">40</p>
             <p className="text-[9px] font-bold uppercase tracking-widest text-gray-600">In Line</p>
           </div>
           <div className="bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/20 rounded-2xl p-4 space-y-1 text-center">
             <Zap size={18} className="mx-auto text-[var(--accent-cyan)]" fill="currentColor" />
             <p className="text-2xl font-black italic text-[var(--accent-cyan)]">0<span className="text-[var(--accent-cyan)]/60 text-sm not-italic">m</span></p>
             <p className="text-[9px] font-bold uppercase tracking-widest text-[var(--accent-cyan)]/70">Fast Lane</p>
           </div>
        </div>

        {/* Tonight's Info */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
           <h3 className="text-sm font-black uppercase tracking-widest text-gray-500">Tonight at Monroe</h3>
           <div className="space-y-3">
              <div className="flex items-center gap-3">
                 <Music size={16} className="text-[var(--accent-cyan)]" />
                 <p className="text-sm font-medium text-gray-300">Live DJ • Premium Cocktails • VIP Lounge</p>
              </div>
              <div className="flex items-center gap-3">
                 <Clock size={16} className="text-[var(--accent-cyan)]" />
                 <p className="text-sm font-medium text-gray-300">10 PM — 2 AM</p>
              </div>
              <div className="flex items-center gap-3">
                 <MapPin size={16} className="text-[var(--accent-cyan)]" />
                 <p className="text-sm font-medium text-gray-300">473 Broadway, North Beach, SF</p>
              </div>
           </div>
        </div>

        {/* How It Works */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-5 space-y-4">
           <div className="flex items-center gap-3">
              <ShieldCheck size={20} className="text-emerald-400" />
              <h3 className="text-sm font-black uppercase tracking-widest text-emerald-400">How Skip the Line Works</h3>
           </div>
           <div className="space-y-3 pl-1">
              <div className="flex items-start gap-3">
                 <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                 <p className="text-sm font-medium text-gray-400">Tap "Skip the Line" to get your instant QR pass</p>
              </div>
              <div className="flex items-start gap-3">
                 <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                 <p className="text-sm font-medium text-gray-400">Show your pass to door staff at the Fast Lane entrance</p>
              </div>
              <div className="flex items-start gap-3">
                 <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                 <p className="text-sm font-medium text-gray-400">Walk right in — no waiting</p>
              </div>
           </div>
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
