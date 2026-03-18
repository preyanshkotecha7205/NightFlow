"use client";

import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, ScanLine, Smartphone, Settings, Zap, Navigation } from 'lucide-react';

export default function HubPage() {
  const [isTonight, setIsTonight] = React.useState(false);

  React.useEffect(() => {
    // Tonight Mode: After 8PM
    const hour = new Date().getHours();
    if (hour >= 20 || hour < 4) {
      setIsTonight(true);
    }

    // Auto-Routing based on role
    const role = localStorage.getItem('userRole'); // e.g., 'STAFF', 'VENUE', 'CUSTOMER'
    const lastVisit = localStorage.getItem('lastHubVisit');
    const now = Date.now();
    
    // Only auto-route if they haven't been to the hub in the last 10 minutes (to avoid loops)
    if (role && (!lastVisit || now - parseInt(lastVisit) > 600000)) {
      localStorage.setItem('lastHubVisit', now.toString());
      if (role === 'STAFF') window.location.href = '/scanner';
      if (role === 'VENUE') window.location.href = '/dashboard';
      if (role === 'CUSTOMER') window.location.href = '/skip';
    }
  }, []);

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-16 pb-12 selection:bg-[var(--accent-cyan)] selection:text-black">
      <div className="max-md mx-auto space-y-10">
        <header className="space-y-2">
          <h1 className="text-4xl font-black tracking-tighter uppercase italic leading-none">
            {isTonight ? '🔥 Tonight' : 'Night'}<span className="text-[var(--accent-cyan)]">{isTonight ? ' in SF' : 'flow'}</span>
          </h1>
          <p className="text-gray-500 font-medium tracking-tight">
            {isTonight ? 'Peak hours active. Priority access enabled.' : 'Select a platform to continue'}
          </p>
        </header>

        <section className="space-y-4">
          <Link 
            href="/skip"
            className="block w-full p-8 rounded-[2.5rem] bg-gradient-to-br from-[#00FFCC] to-[#00CCAA] text-black shadow-[0_20px_50px_rgba(0,255,204,0.3)] active:scale-95 transition-all duration-200 group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform">
              <Zap size={120} fill="black" />
            </div>
            <div className="relative z-10 flex flex-col gap-4">
              <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center shadow-xl group-hover:rotate-12 transition-transform">
                <Zap color="#00FFCC" size={32} fill="#00FFCC" />
              </div>
              <div>
                <h2 className="text-3xl font-black uppercase tracking-tighter italic leading-none mb-1">Skip the Line</h2>
                <p className="text-sm font-bold opacity-70 uppercase tracking-widest">See wait times & enter instantly</p>
              </div>
            </div>
          </Link>

          <Link 
            href="/map"
            className="block w-full p-8 rounded-[2.5rem] bg-white text-black shadow-2xl active:scale-95 transition-all duration-200 group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform">
              <Navigation size={120} fill="black" />
            </div>
            <div className="relative z-10 flex flex-col gap-4">
              <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center shadow-xl group-hover:-rotate-12 transition-transform">
                <Navigation color="#00FFCC" size={32} fill="#00FFCC" />
              </div>
              <div>
                <h2 className="text-3xl font-black uppercase tracking-tighter italic leading-none mb-1">Live Map</h2>
                <p className="text-sm font-bold opacity-60 uppercase tracking-widest">See where the crowd is right now</p>
              </div>
            </div>
          </Link>
        </section>

        <section className="space-y-6">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600 ml-1">Business Ops</h2>
          
          <div className="space-y-2">
            <HubCard 
              title="Venue Dashboard" 
              desc="Grow your venue's revenue" 
              href="/dashboard"
              icon={<LayoutDashboard color="#00FFCC" size={28} />}
              bgColor="bg-white/5"
              borderColor="border-white/10"
            />
            <HubCard 
              title="Staff Scanner" 
              desc="Scan Nightflow Passes" 
              href="/scanner"
              icon={<ScanLine color="#818cf8" size={28} />}
              bgColor="bg-white/5"
              borderColor="border-white/10"
            />
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600 ml-1">Customer Experience</h2>
          
          <div className="space-y-2">
            <HubCard 
              title="Discovery Home" 
              desc="Browse live events around you" 
              href="/"
              icon={<Smartphone color="#000" size={28} />}
              bgColor="bg-[var(--accent-cyan)]"
              borderColor="border-[var(--accent-cyan)]"
              darkText
            />
          </div>
        </section>

        <footer className="pt-12 text-center">
          <p className="text-xs font-bold text-gray-700 uppercase tracking-widest">
            v1.0.4 • PWA Ready ⚡
          </p>
        </footer>
      </div>
    </div>
  );
}

function HubCard({ title, desc, href, icon, bgColor, borderColor, darkText = false }: any) {
  return (
    <Link 
      href={href}
      className={`flex items-center gap-5 p-5 rounded-3xl border ${borderColor} ${bgColor} active:scale-95 transition-all duration-200 group`}
    >
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl`}>
        {icon}
      </div>
      <div className="flex-1">
        <h3 className={`text-lg font-bold ${darkText ? 'text-black' : 'text-white'} group-hover:italic transition-all`}>
          {title}
        </h3>
        <p className={`text-sm ${darkText ? 'text-black/60' : 'text-gray-500'} font-medium`}>
          {desc}
        </p>
      </div>
      <div className={`px-4 py-1.5 rounded-full ${darkText ? 'bg-black/10 text-black' : 'bg-white/10 text-[var(--accent-cyan)]'} text-xs font-black uppercase tracking-widest`}>
        Open
      </div>
    </Link>
  );
}
