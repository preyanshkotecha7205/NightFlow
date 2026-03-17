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
      // Using seed-venue-sf for demo
      const res = await fetch(`${API_BASE_URL}/analytics/venue/seed-venue-sf`);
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
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black">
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
          <h2 className="text-3xl font-black uppercase tracking-tighter italic">The Grand SF</h2>
          <p className="text-gray-500 font-bold text-xs uppercase tracking-widest">Live Performance • Mar 17</p>
        </header>

        {/* Big Metric */}
        <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-[var(--accent-cyan)] to-[#00CCAA] text-black">
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-60 mb-2">Total Gross Revenue</p>
          <div className="flex items-baseline gap-1">
             <span className="text-5xl font-black tracking-tighter">${analytics?.totalRevenue || 0}</span>
          </div>
          <div className="mt-6 flex items-center gap-2">
             <div className="bg-black/10 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
               ⚡ +12% vs last week
             </div>
          </div>
        </div>

        {/* Metric Grid */}
        <div className="grid grid-cols-2 gap-4">
          <MobileMetricCard 
            label="Tickets" 
            value={analytics?.ticketsSold || 0} 
            icon={<Ticket size={18} color="#FF00FF" />} 
          />
          <MobileMetricCard 
            label="Line Skips" 
            value={analytics?.lineSkipsSold || 0} 
            icon={<Zap size={18} color="#fbbf24" />} 
          />
          <MobileMetricCard 
            label="Check-ins" 
            value={analytics?.checkIns || 0} 
            icon={<Users size={18} color="#38bdf8" />} 
          />
          <MobileMetricCard 
            label="Est. Wait" 
            value={`${analytics?.avgWaitTime || 35}m`} 
            icon={<TrendingUp size={18} color="#00FFCC" />} 
          />
        </div>

        {/* Live Status Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-end">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600">Tonight's Event</h3>
            <span className="text-[10px] font-black text-[var(--accent-cyan)] uppercase animate-pulse">● Live</span>
          </div>
          
          <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h4 className="text-xl font-black uppercase italic">Neon Nights SF</h4>
                <p className="text-xs font-bold text-gray-500">Starts 10:00 PM</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-[var(--accent-cyan)]">84%</p>
                <p className="text-[10px] font-black uppercase text-gray-600">Occupancy</p>
              </div>
            </div>

            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div className="h-full bg-[var(--accent-cyan)] w-[84%]" />
            </div>
          </div>
        </section>
      </main>

      <footer className="px-6 py-12 text-center space-y-6">
         <button className="w-full py-4 rounded-2xl bg-white/5 text-gray-400 font-black uppercase italic tracking-widest text-sm border border-white/5">
           Full Analytics Dashboard
         </button>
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
