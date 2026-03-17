"use client";

import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, ScanLine, Smartphone, Settings } from 'lucide-react';

export default function HubPage() {
  return (
    <div className="min-h-screen bg-black text-white px-6 pt-16 pb-12 selection:bg-[var(--accent-cyan)] selection:text-black">
      <div className="max-w-md mx-auto space-y-10">
        <header className="space-y-2">
          <h1 className="text-4xl font-black tracking-tighter uppercase italic">
            Night<span className="text-[var(--accent-cyan)]">flow</span> Suite
          </h1>
          <p className="text-gray-500 font-medium">Select a platform to continue</p>
        </header>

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
