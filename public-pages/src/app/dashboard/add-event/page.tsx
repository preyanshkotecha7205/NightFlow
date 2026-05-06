"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, DollarSign, Users, Zap } from 'lucide-react';
import { buildPublicApiUrl } from '@/lib/api';
import { buildPublicAuthHeaders, readPublicSession } from '@/lib/session';

export default function AddEventPage() {
  const router = useRouter();
  const session = readPublicSession();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    fastLanePrice: '20',
    fastLaneCapacity: '100',
    waitTimeMinutes: '30',
    description: 'Live performance and premium cocktails.'
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(buildPublicApiUrl('/events'), {
        method: 'POST',
        headers: buildPublicAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          venueId: session?.user?.role === 'ADMIN' ? 'placeholder-venue-id' : undefined,
          name: formData.name,
          date: new Date(formData.date).toISOString(),
          description: formData.description,
          fastLanePrice: formData.fastLanePrice,
          fastLaneCapacity: formData.fastLaneCapacity,
          waitTimeMinutes: formData.waitTimeMinutes
        }),
      });

      if (res.ok) {
        alert('Event successfully created and live!');
        router.push('/dashboard');
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to create event');
      }
    } catch (err) {
      console.error(err);
      alert('Network error. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black pb-24">
      {/* Top Nav */}
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-md px-6 py-5 flex items-center gap-4 border-b border-white/5">
        <Link href="/dashboard" className="p-2 -ml-2 rounded-full active:bg-white/10 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-black uppercase italic tracking-tighter">Initialize Event</h1>
      </nav>

      <main className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-gray-500">Event Name</label>
            <div className="relative">
              <input 
                required 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Neon Nights SF" 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-lg font-bold placeholder:text-gray-600 focus:outline-none focus:border-[var(--accent-cyan)] focus:bg-[var(--accent-cyan)]/5 transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-gray-500">Date & Time</label>
            <div className="relative flex items-center">
              <Calendar className="absolute left-4 text-gray-500" size={20} />
              <input 
                required 
                type="datetime-local" 
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-12 text-lg font-bold placeholder:text-gray-600 focus:outline-none focus:border-[var(--accent-cyan)] focus:bg-[var(--accent-cyan)]/5 transition-all [color-scheme:dark]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2">
               <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-1">
                 <Zap size={12} className="text-[var(--accent-cyan)]" /> Fast Lane Price
               </label>
               <div className="relative flex items-center">
                 <DollarSign className="absolute left-4 text-gray-500" size={16} />
                 <input 
                   required 
                   type="number" 
                   name="fastLanePrice"
                   value={formData.fastLanePrice}
                   onChange={handleChange}
                   className="w-full bg-white/5 border border-white/10 rounded-xl p-3 pl-10 font-bold focus:outline-none focus:border-[var(--accent-cyan)] transition-all"
                 />
               </div>
             </div>
             
             <div className="space-y-2">
               <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-1">
                 <Users size={12} className="text-[var(--accent-cyan)]" /> Skip Capacity
               </label>
               <input 
                 required 
                 type="number" 
                 name="fastLaneCapacity"
                 value={formData.fastLaneCapacity}
                 onChange={handleChange}
                 className="w-full bg-white/5 border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-[var(--accent-cyan)] transition-all"
               />
             </div>
          </div>

          <div className="space-y-2">
             <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-1">
               <Clock size={12} className="text-[var(--accent-cyan)]" /> Expected Door Wait (Minutes)
             </label>
             <input 
               required 
               type="number" 
               name="waitTimeMinutes"
               value={formData.waitTimeMinutes}
               onChange={handleChange}
               className="w-full bg-white/5 border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-[var(--accent-cyan)] transition-all"
             />
          </div>

          <div className="pt-6">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 rounded-xl bg-[var(--accent-cyan)] text-black font-black uppercase italic tracking-widest text-sm hover:scale-[1.02] transition-transform shadow-[0_0_20px_rgba(0,255,204,0.3)] disabled:opacity-50"
            >
              {loading ? 'Initializing Event...' : 'Deploy Event to Live Map'}
            </button>
          </div>
          <p className="text-center text-xs text-gray-500">
            This uses your signed-in owner account. If venue assignment is missing, we keep the demo focused on the live event list instead of forcing this flow.
          </p>
        </form>
      </main>
    </div>
  );
}
