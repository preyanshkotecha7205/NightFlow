"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, Clock, MapPin, ArrowRight, Users, Music, ShieldCheck } from 'lucide-react';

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
      {/* Hero Image */}
      <div className="relative h-[55vh] w-full overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20 z-10" />
        <img 
          src="/monroe-hero.png" 
          alt="Monroe SF Interior" 
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        
        <div className="absolute bottom-8 left-6 right-6 z-20 space-y-3">
           <div className="flex items-center gap-2">
              <span className="bg-[var(--accent-cyan)] text-black px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                Premium Venue
              </span>
              <span className="bg-white/10 backdrop-blur-md text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                North Beach
              </span>
           </div>
           <h1 className="text-5xl font-black uppercase italic tracking-tighter leading-none">Monroe SF</h1>
           <p className="text-gray-400 font-medium tracking-tight flex items-center gap-1.5">
             <MapPin size={14} className="text-[var(--accent-cyan)]" />
             473 Broadway • San Francisco
           </p>
        </div>
      </div>

      <main className="p-6 space-y-6 max-w-lg mx-auto">
        {/* Skip the Line CTA — Primary Action */}
        <button 
          onClick={handleGetPass}
          disabled={loading}
          className="w-full group relative bg-white text-black p-6 rounded-[2rem] font-black uppercase italic tracking-tighter text-xl flex items-center justify-between overflow-hidden active:scale-[0.97] transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)]"
        >
          <div className="relative z-10 space-y-1">
            <span className="block text-2xl">{loading ? 'Generating...' : 'Skip the Line'}</span>
            <span className="block text-xs not-italic font-bold tracking-widest text-black/50 uppercase">Instant QR Pass • Free Demo</span>
          </div>
          <div className="relative z-10 w-12 h-12 bg-black rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform">
             <ArrowRight color="#00FFCC" size={24} />
          </div>
          
          {/* Shimmer */}
          <div className="absolute top-0 -inset-x-full h-full w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 animate-[shimmer_2.5s_infinite]" />
        </button>

        {/* Info Tiles */}
        <div className="grid grid-cols-3 gap-3">
           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 text-center">
             <Clock size={18} className="mx-auto text-gray-500" />
             <p className="text-2xl font-black italic">45<span className="text-gray-600 text-sm not-italic">m</span></p>
             <p className="text-[9px] font-bold uppercase tracking-widest text-gray-600">Wait Time</p>
           </div>
           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 text-center">
             <Users size={18} className="mx-auto text-gray-500" />
             <p className="text-2xl font-black italic text-white">200+</p>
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
