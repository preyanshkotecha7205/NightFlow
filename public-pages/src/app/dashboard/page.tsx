"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, Users, Ticket, Zap, ArrowLeft, RefreshCw } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

export default function MobileDashboard() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      // Fetch dynamic venue analytics
      const res = await fetch(`${API_BASE_URL}/analytics/my-venue`);
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <p className="text-[var(--accent-cyan)] font-black uppercase tracking-widest animate-pulse">Syncing Metrics...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black pb-24">
      {/* Top Nav */}
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-md px-6 py-5 flex items-center justify-between border-b border-white/5">
        <Link href="/hub" className="p-2 -ml-2 rounded-full active:bg-white/10 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-black uppercase italic tracking-tighter">Venue Intel</h1>
        <button onClick={handleRefresh} className={`p-2 rounded-full active:bg-white/10 ${refreshing ? 'animate-spin' : ''}`}>
          <RefreshCw size={20} color="#00FFCC" />
        </button>
      </nav>

      <main className="p-6 space-y-8">
        <header className="space-y-1">
          <h2 className="text-3xl font-black uppercase tracking-tighter italic">{analytics?.venue?.name || 'My Venue'}</h2>
          <p className="text-[var(--accent-cyan)] font-bold text-xs uppercase tracking-widest">Live Performance • Status OK</p>
        </header>

        {/* Big Metric */}
        <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-[var(--accent-cyan)] to-[#00CCAA] text-black">
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-60 mb-2">Total Gross Revenue</p>
          <div className="flex items-baseline gap-1">
             <span className="text-5xl font-black tracking-tighter">${analytics?.finances?.grossRevenue || 0}</span>
          </div>
          <div className="mt-6 flex items-center gap-2">
             <div className="bg-black/10 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
               ⚡ Powered by Nightflow
             </div>
          </div>
        </div>

        {/* Metric Grid */}
        <div className="grid grid-cols-2 gap-4">
          <MobileMetricCard 
            label="Tickets" 
            value={analytics?.metrics?.ticketsSold || 0} 
            icon={<Ticket size={18} color="#FF00FF" />} 
          />
          <MobileMetricCard 
            label="Line Skips" 
            value={analytics?.metrics?.fastLaneSold || 0} 
            icon={<Zap size={18} color="#fbbf24" />} 
          />
          <MobileMetricCard 
            label="Check-ins" 
            value={analytics?.metrics?.checkIns || 0} 
            icon={<Users size={18} color="#38bdf8" />} 
          />
          <MobileMetricCard 
            label="Est. Wait" 
            value={`${analytics?.metrics?.avgWaitTime || 0}m`} 
            icon={<TrendingUp size={18} color="#00FFCC" />} 
          />
        </div>

        {/* Live Status Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-end">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600">Active Event</h3>
            <span className="text-[10px] font-black text-[var(--accent-cyan)] uppercase animate-pulse">● Live</span>
          </div>
          
          <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h4 className="text-xl font-black uppercase italic">{analytics?.venue?.currentEventName || 'No Event'}</h4>
                <p className="text-xs font-bold text-gray-500">Fast Lane Pass Access</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-[var(--accent-cyan)]">{analytics?.metrics?.conversionRate || '0%'}</p>
                <p className="text-[10px] font-black uppercase text-gray-600">Conversion</p>
              </div>
            </div>

            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div className="h-full bg-[var(--accent-cyan)] w-[84%]" style={{ width: analytics?.metrics?.conversionRate || '0%' }} />
            </div>
          </div>
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 p-6 bg-black/80 backdrop-blur-md border-t border-white/5 shadow-[0_-20px_40px_rgba(0,0,0,0.8)] z-50">
         <Link href="/dashboard/add-event" className="flex items-center justify-center w-full py-4 rounded-2xl bg-[var(--accent-cyan)] text-black font-black uppercase italic tracking-widest text-sm hover:scale-[1.02] transition-transform shadow-[0_0_20px_rgba(0,255,204,0.3)]">
           Create New Event
         </Link>
      </footer>
    </div>
  );
}

function MobileMetricCard({ label, value, icon }: any) {
  return (
    <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-4">
      <div className="flex justify-between items-center">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-black tracking-tighter">{value}</p>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">{label}</p>
      </div>
    </div>
  );
}
