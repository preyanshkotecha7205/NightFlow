"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, LogOut, ToggleRight, ToggleLeft } from 'lucide-react';

export default function AdminDashboard() {
  const [liveMap, setLiveMap] = useState(true);
  const [surgePricing, setSurgePricing] = useState(false);
  const [autoApproval, setAutoApproval] = useState(true);

  return (
    <div className="min-h-screen bg-black text-white selection:bg-red-500 selection:text-white">
      <nav className="bg-white/5 border-b border-white/5 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 text-red-500">
          <ShieldAlert size={20} />
          <span className="font-black uppercase tracking-widest text-xs">Admin Core</span>
        </div>
        <Link href="/login" className="text-gray-500 hover:text-white transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
           <LogOut size={16} /> Logout
        </Link>
      </nav>

      <main className="p-6 max-w-2xl mx-auto space-y-8 mt-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-black uppercase italic tracking-tighter">System Control</h1>
          <p className="text-gray-400 font-medium text-sm">Toggle global platform settings and master features.</p>
        </div>

        <div className="grid gap-4">
          {/* Toggle 1 */}
          <div className="p-6 rounded-[2rem] bg-white/5 border border-white/5 flex items-center justify-between">
             <div className="pr-4">
               <h3 className="font-black uppercase tracking-widest text-sm">Live Map Subsystem</h3>
               <p className="text-gray-500 text-xs mt-1 leading-relaxed">Enable or disable real-time telemetry on the public map. Disabling hides crowd levels from users.</p>
             </div>
             <button onClick={() => setLiveMap(!liveMap)} className="text-[var(--accent-cyan)] transition-transform active:scale-95 shrink-0">
               {liveMap ? <ToggleRight size={40} /> : <ToggleLeft size={40} className="text-gray-600" />}
             </button>
          </div>

          {/* Toggle 2 */}
          <div className="p-6 rounded-[2rem] bg-white/5 border border-white/5 flex items-center justify-between">
             <div className="pr-4">
               <h3 className="font-black uppercase tracking-widest text-sm text-red-400">Surge Pricing Override</h3>
               <p className="text-gray-500 text-xs mt-1 leading-relaxed">Force dynamic surge pricing across all active venues instantly. Overrides local manager settings.</p>
             </div>
             <button onClick={() => setSurgePricing(!surgePricing)} className="text-red-500 transition-transform active:scale-95 shrink-0">
               {surgePricing ? <ToggleRight size={40} /> : <ToggleLeft size={40} className="text-gray-600" />}
             </button>
          </div>

          {/* Toggle 3 */}
          <div className="p-6 rounded-[2rem] bg-white/5 border border-white/5 flex items-center justify-between">
             <div className="pr-4">
               <h3 className="font-black uppercase tracking-widest text-sm text-yellow-400">Auto-Approve Venues</h3>
               <p className="text-gray-500 text-xs mt-1 leading-relaxed">Automatically approve new venue signups in the system without manual verification.</p>
             </div>
             <button onClick={() => setAutoApproval(!autoApproval)} className="text-yellow-400 transition-transform active:scale-95 shrink-0">
               {autoApproval ? <ToggleRight size={40} /> : <ToggleLeft size={40} className="text-gray-600" />}
             </button>
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-[var(--accent-cyan)]/5 border border-[var(--accent-cyan)]/20 text-center">
           <p className="text-[var(--accent-cyan)] font-black uppercase tracking-widest text-xs">More features rolling out soon for Venue Owners.</p>
        </div>
      </main>
    </div>
  );
}
