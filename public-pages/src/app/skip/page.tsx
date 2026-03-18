"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Zap, Users, ShieldCheck, Clock, Map as MapIcon } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

export default function SkipDiscoveryPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/events`);
        if (res.ok) {
          const data = await res.json();
          // Filter for tonight's/upcoming events
          setEvents(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-4">
        <Zap className="text-[var(--accent-cyan)] animate-pulse" size={48} fill="#00FFCC" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Scanning Nearby Venues...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black pb-24">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl px-6 py-6 flex items-center justify-between border-b border-white/5">
        <Link href="/hub" className="p-2 -ml-2 rounded-full active:bg-white/10 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <div className="text-center flex flex-col items-center">
           <h1 className="text-xl font-black uppercase italic tracking-tighter">Skip the Line</h1>
           <span className="text-[10px] font-black text-[var(--accent-cyan)] uppercase tracking-widest mt-0.5">Live • San Francisco</span>
        </div>
        <Link 
          href="/map"
          className="p-2 -mr-2 bg-white/5 rounded-2xl flex items-center gap-2 border border-white/10 px-4 py-2 hover:bg-white/10 transition-all active:scale-95"
        >
          <MapIcon size={18} className="text-[var(--accent-cyan)]" />
          <span className="text-[10px] font-black uppercase tracking-widest hidden sm:block">Map View</span>
        </Link>
      </header>

      <main className="p-6 space-y-10">
        {/* Urgent Signal */}
        <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border-l-4 border-emerald-500 p-4 rounded-r-2xl">
           <div className="flex items-center gap-3">
             <div className="bg-emerald-500/20 p-2 rounded-lg">
               <ShieldCheck size={20} className="text-emerald-500" />
             </div>
             <p className="text-sm font-bold text-emerald-500">Nightflow Guaranteed Entry at all venues.</p>
           </div>
        </div>

        <section className="space-y-6">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600 px-1">Nearby Venues</h2>
          
          <div className="space-y-4">
            {events.map((event) => (
              <SkipCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      </main>

      {/* Floating Info */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 flex items-center gap-4 shadow-2xl">
         <div className="flex -space-x-2">
           {[1,2,3].map(i => (
             <div key={i} className="w-6 h-6 rounded-full bg-gray-800 border-2 border-black" />
           ))}
         </div>
         <p className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
           <span className="text-[var(--accent-cyan)]">12 people</span> skipped in last 10 min
         </p>
      </div>
    </div>
  );
}

function SkipCard({ event }: any) {
  // Mock live telemetry
  const waitTime = event.waitTimeMinutes || Math.floor(Math.random() * 40) + 15;
  const price = event.fastLanePrice || 20;
  const spotsLeft = Math.floor(Math.random() * 15) + 3;

  return (
    <div className="group bg-zinc-900/50 rounded-[2rem] border border-white/5 overflow-hidden active:scale-[0.98] transition-all duration-200">
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h3 className="text-xl font-black uppercase tracking-tighter italic leading-none group-hover:text-[var(--accent-cyan)] transition-colors">
              {event.venue?.name || "The Grand SF"}
            </h3>
            <p className="text-sm font-bold text-gray-500">{event.name}</p>
          </div>
          <div className="bg-black/40 px-3 py-1.5 rounded-xl border border-white/5 flex items-center gap-2">
             <Clock size={14} className="text-[var(--accent-cyan)]" />
             <span className="text-xs font-black uppercase tracking-widest">{waitTime}m wait</span>
          </div>
        </div>

        <div className="flex items-end justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
               <Zap size={14} className="text-yellow-400" fill="#fbbf24" />
               <span className="text-sm font-black text-yellow-400 uppercase tracking-widest">${price} Fast Lane</span>
            </div>
            {spotsLeft < 10 && (
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-[0.1em] animate-pulse">
                ⚡ Only {spotsLeft} spots left!
              </p>
            )}
          </div>
          
          <Link 
            href={`/events/${event.slug || event.id}`}
            className="bg-[var(--accent-cyan)] text-black px-8 py-3 rounded-2xl font-black uppercase italic tracking-tighter text-sm hover:scale-105 active:scale-95 transition-all shadow-[0_10px_30px_rgba(0,255,204,0.3)]"
          >
            Skip Now
          </Link>
        </div>
      </div>
      
      {/* Progress Bar (Visualizing wait) */}
      <div className="h-1.5 bg-white/5 w-full">
         <div 
           className="h-full bg-gradient-to-r from-[var(--accent-cyan)] to-emerald-500 transition-all duration-1000 ease-out" 
           style={{ width: `${Math.max(20, 100 - waitTime)}%` }}
         />
      </div>
    </div>
  );
}
