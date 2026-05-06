"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  ShieldAlert, LogOut, ToggleRight, ToggleLeft, 
  Activity, Map, Users, DollarSign, Database, AlertOctagon, TrendingUp, Key, Zap
} from 'lucide-react';
import { buildPublicApiUrl } from '@/lib/api';

export default function MasterAdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<any>(null);
  const [venues, setVenues] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [fraud, setFraud] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [adminKey, setAdminKey] = useState('');
  const [accessError, setAccessError] = useState('');

  const fetchAdminData = async () => {
    if (!adminKey) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const headers = { 'x-admin-key': adminKey };

      const [statsRes, venuesRes, eventsRes, fraudRes] = await Promise.all([
        fetch(buildPublicApiUrl('/admin/stats'), { headers }),
        fetch(buildPublicApiUrl('/admin/venues'), { headers }),
        fetch(buildPublicApiUrl('/admin/events'), { headers }),
        fetch(buildPublicApiUrl('/admin/fraud'), { headers })
      ]);

      if (!statsRes.ok) {
        setAccessError('Admin access failed. Enter a valid key to continue.');
        setStats(null);
        setVenues([]);
        setEvents([]);
        setFraud(null);
        return;
      }

      setAccessError('');
      setStats(await statsRes.json());
      if (venuesRes.ok) setVenues(await venuesRes.json());
      if (eventsRes.ok) setEvents(await eventsRes.json());
      if (fraudRes.ok) setFraud(await fraudRes.json());

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedKey = window.localStorage.getItem('nightflow.publicAdminKey');
    if (storedKey) {
      setAdminKey(storedKey);
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminKey) return;
    window.localStorage.setItem('nightflow.publicAdminKey', adminKey);
    fetchAdminData();
  }, [adminKey]);

  const handleVenueApprove = async (id: string, currentlyApproved: boolean) => {
    try {
      await fetch(buildPublicApiUrl(`/admin/venues/${id}/approve`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ approved: !currentlyApproved })
      });
      // Refresh
      fetchAdminData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEventPassUpdate = async (id: string, newPrice: number, newCapacity: number) => {
    try {
      await fetch(buildPublicApiUrl(`/admin/events/${id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ fastLanePrice: newPrice, fastLaneCapacity: newCapacity })
      });
      alert('Event successfully overridden!');
      fetchAdminData();
    } catch (e) {
      console.error(e);
      alert('Failed to update event.');
    }
  };

  if (!adminKey) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.04] p-8">
          <div className="flex items-center gap-3 text-red-500 mb-4">
            <ShieldAlert size={28} />
            <h2 className="text-2xl font-black uppercase tracking-tight">Admin Access</h2>
          </div>
          <p className="text-sm text-gray-400 leading-6 mb-5">
            Enter the admin key for this environment. The key stays only in your browser for this workspace.
          </p>
          <input
            type="password"
            value={adminKey}
            onChange={(event) => setAdminKey(event.target.value)}
            placeholder="Enter admin key"
            className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-red-500"
          />
          {accessError ? <p className="mt-3 text-sm text-red-400">{accessError}</p> : null}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center space-y-4 flex-col text-red-500">
        <ShieldAlert size={48} className="animate-pulse" />
        <h2 className="font-black tracking-widest uppercase text-xs">Authenticating Server Clearance...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-red-500 selection:text-white flex flex-col md:flex-row">
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white/5 border-r border-white/5 flex flex-col pt-6 md:min-h-screen shrink-0">
        <div className="px-6 pb-6 border-b border-white/5">
          <div className="flex items-center gap-2 text-red-500 mb-1">
            <ShieldAlert size={24} />
            <span className="font-black uppercase tracking-widest leading-none text-xl">GOD MODE</span>
          </div>
          <p className="text-[9px] font-black tracking-widest uppercase text-gray-500 flex items-center gap-1">
             <Key size={10} /> Authorized Access Only
          </p>
        </div>

        <nav className="flex-1 px-4 py-6 flex flex-row md:flex-col gap-2 overflow-x-auto">
          <button onClick={() => setActiveTab('overview')} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-xs font-black tracking-widest uppercase whitespace-nowrap ${activeTab === 'overview' ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'text-gray-400 hover:bg-white/5'}`}>
             <Activity size={16} /> Overview
          </button>
          <button onClick={() => setActiveTab('venues')} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-xs font-black tracking-widest uppercase whitespace-nowrap ${activeTab === 'venues' ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'text-gray-400 hover:bg-white/5'}`}>
             <Map size={16} /> Venues ({stats?.venues?.total || 0})
          </button>
          <button onClick={() => setActiveTab('events')} className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all text-xs font-black tracking-widest uppercase whitespace-nowrap ${activeTab === 'events' ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'text-gray-400 hover:bg-white/5'}`}>
             <div className="flex items-center gap-3"><Zap size={16} /> Passes</div>
             <span className="bg-white/10 px-2 py-0.5 rounded-full">{stats?.events || 0}</span>
          </button>
          <button onClick={() => setActiveTab('fraud')} className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all text-xs font-black tracking-widest uppercase whitespace-nowrap ${activeTab === 'fraud' ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'text-gray-400 hover:bg-white/5'}`}>
             <div className="flex items-center gap-3"><AlertOctagon size={16} /> Fraud</div>
             {fraud?.totalAlerts > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full animate-pulse">{fraud.totalAlerts}</span>}
          </button>
          <button onClick={() => setActiveTab('system')} className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-xs font-black tracking-widest uppercase whitespace-nowrap ${activeTab === 'system' ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'text-gray-400 hover:bg-white/5'}`}>
             <Database size={16} /> Controls
          </button>
        </nav>

         <div className="p-6 border-t border-white/5">
             <Link href="/login" className="flex items-center gap-2 text-gray-500 hover:text-red-400 transition-colors text-xs font-black tracking-widest uppercase">
               <LogOut size={16} /> Lock Terminal
             </Link>
         </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-12 overflow-y-auto">
         
         {/* TAB: OVERVIEW */}
         {activeTab === 'overview' && (
           <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <header className="space-y-2">
                 <h2 className="text-4xl font-black uppercase italic tracking-tighter">Live Platform Telemetry</h2>
                 <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Global Master Readout</p>
              </header>

              {/* Top Numbers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="p-8 rounded-[2rem] bg-gradient-to-br from-red-500 to-red-900 border border-red-500/30">
                    <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2 flex items-center gap-2"><DollarSign size={14}/> Platform Revenue</p>
                    <p className="text-5xl font-black tracking-tighter">${stats?.revenue?.platformFee?.toLocaleString() || 0}</p>
                    <p className="text-xs font-bold mt-2 opacity-80">(15% Cut from ${stats?.revenue?.gross || 0} Gross)</p>
                 </div>
                 
                 <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2 flex items-center gap-2"><Users size={14}/> Total Users</p>
                    <p className="text-5xl font-black tracking-tighter">{stats?.users || 0}</p>
                 </div>

                 <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2 flex items-center gap-2"><TrendingUp size={14}/> Orders Completed</p>
                    <p className="text-5xl font-black tracking-tighter">{stats?.orders?.completed || 0}</p>
                    <p className="text-[10px] font-bold mt-2 uppercase text-gray-500">{stats?.orders?.total || 0} Total Initiated</p>
                 </div>
              </div>
              
              {/* Intel Web Scraper */}
              <AdminIntelScraper adminKey={adminKey} />
           </div>
         )}


         {/* TAB: VENUES */}
         {activeTab === 'venues' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <header className="space-y-2">
                 <h2 className="text-4xl font-black uppercase italic tracking-tighter">Venue Onboarding</h2>
                 <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Approve or reject venue partners.</p>
               </header>

               <AdminCreateVenue refresh={fetchAdminData} adminKey={adminKey} />

               <div className="grid gap-4">
                  {venues.map((venue: any) => (
                     <div key={venue.id} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div>
                           <h3 className="text-xl font-black uppercase italic">{venue.name}</h3>
                           <p className="text-xs font-bold text-gray-400 mt-1">{venue.city} • {venue.owner?.email || 'No owner'}</p>
                           <div className="flex gap-4 mt-3">
                              <span className="text-[10px] font-black uppercase tracking-widest bg-white/10 px-2 py-1 rounded-md">{venue._count?.events} Events</span>
                              <span className="text-[10px] font-black uppercase tracking-widest bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)] px-2 py-1 rounded-md">{venue._count?.checkIns} Doors Scanned</span>
                           </div>
                        </div>
                        
                        <div className="shrink-0 flex items-center gap-4">
                           {venue.approved ? (
                             <span className="text-xs font-black uppercase tracking-widest text-green-500">Approved ✓</span>
                           ) : (
                             <span className="text-xs font-black uppercase tracking-widest text-yellow-500">Pending Review</span>
                           )}
                           <button onClick={() => handleVenueApprove(venue.id, venue.approved)} className={`text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl border ${venue.approved ? 'border-red-500 text-red-500 hover:bg-red-500/10' : 'bg-white text-black hover:bg-gray-200'}`}>
                              {venue.approved ? 'Revoke Access' : 'Approve Venue'}
                           </button>
                        </div>
                     </div>
                  ))}
               </div>
            </div>
         )}


         {/* TAB: EVENTS & PASSES (MASTER OVERRIDE) */}
         {activeTab === 'events' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <header className="space-y-2">
                 <h2 className="text-4xl font-black uppercase italic tracking-tighter">Pass Override</h2>
                 <p className="text-[var(--accent-cyan)] font-bold text-xs uppercase tracking-widest">Master capacity & surge price adjustment.</p>
               </header>

               <AdminCreateListing refresh={fetchAdminData} venues={venues} adminKey={adminKey} />
               
               <div className="grid gap-6">
                  {events.map((event: any) => (
                     <MasterEventCard key={event.id} event={event} handleOverride={handleEventPassUpdate} />
                  ))}
               </div>
            </div>
         )}

         {/* TAB: FRAUD */}
         {activeTab === 'fraud' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
               <header className="space-y-2">
                 <h2 className="text-4xl font-black uppercase italic tracking-tighter">Threat Detection</h2>
                 <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">AI anomalies & scalper detection.</p>
               </header>
               
               {fraud?.alerts?.length === 0 ? (
                  <div className="p-12 text-center border border-white/5 rounded-[3rem] bg-white/5 text-gray-500 font-bold uppercase tracking-widest text-sm">
                     System Clear. Zero Anomalies Detected.
                  </div>
               ) : (
                  <div className="grid gap-4">
                     {fraud?.alerts?.map((alert: any, idx: number) => (
                        <div key={idx} className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-4">
                           <AlertOctagon className="text-red-500 shrink-0 mt-1" />
                           <div className="space-y-1">
                              <span className="text-[10px] font-black uppercase tracking-widest bg-red-500 text-white px-2 py-0.5 rounded-full inline-block">{alert.type}</span>
                              <p className="text-sm font-bold text-red-100">{alert.message}</p>
                           </div>
                        </div>
                     ))}
                  </div>
               )}
            </div>
         )}

         {/* TAB: SYSTEM */}
         {activeTab === 'system' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-2xl">
               <header className="space-y-2">
                 <h2 className="text-4xl font-black uppercase italic tracking-tighter">System Settings</h2>
                 <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Feature flags and global overrides.</p>
               </header>
               
               <div className="grid gap-4">
                  <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-between">
                     <div className="pr-4">
                        <h3 className="font-black uppercase tracking-widest text-sm">Live Map Subsystem</h3>
                        <p className="text-gray-500 text-xs mt-1 leading-relaxed">Enable or disable real-time telemetry on the public map.</p>
                     </div>
                     <button className="text-[var(--accent-cyan)]"><ToggleRight size={40} /></button>
                  </div>

                  <div className="p-6 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-between">
                     <div className="pr-4">
                        <h3 className="font-black uppercase tracking-widest text-sm text-red-400">Global Surge Limit</h3>
                        <p className="text-gray-500 text-xs mt-1 leading-relaxed">Cap all dynamic pricing to prevent predatory pass hoarding.</p>
                     </div>
                     <button className="text-red-500"><ToggleRight size={40} /></button>
                  </div>
               </div>
            </div>
         )}

      </main>
    </div>
  );
}

// Sub-component for editing pass capacities inline
function MasterEventCard({ event, handleOverride }: { event: any, handleOverride: any }) {
   const [price, setPrice] = useState(event.fastLanePrice);
   const [cap, setCap] = useState(event.fastLaneCapacity);
   const isDirty = price !== event.fastLanePrice || cap !== event.fastLaneCapacity;

   return (
      <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-6 isolate">
         <div className="flex justify-between items-start">
            <div>
               <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">{event.venue?.name || 'Local Venue'}</p>
               <h3 className="text-2xl font-black uppercase italic">{event.name}</h3>
               <p className="text-xs font-bold text-gray-400 mt-1">{new Date(event.date).toLocaleDateString()} • {event.fastLaneSold} Passes Sold</p>
            </div>
            <div className="text-right flex items-center gap-2">
               <Zap size={16} className="text-[var(--accent-cyan)]" />
               <span className="text-xl font-black text-white">{event.fastLaneCapacity - event.fastLaneSold}</span>
               <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 block mt-1">Available</span>
            </div>
         </div>

         <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
            <div className="space-y-2">
               <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Fast Lane Price Override</label>
               <div className="relative">
                  <DollarSign size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                     type="number" 
                     value={price} 
                     onChange={e => setPrice(Number(e.target.value))}
                     className="w-full bg-black border border-white/10 rounded-xl p-3 pl-10 font-bold focus:outline-none focus:border-[var(--accent-cyan)] transition-colors"
                  />
               </div>
            </div>
            <div className="space-y-2">
               <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Total Pass Capacity</label>
               <input 
                  type="number" 
                  value={cap} 
                  onChange={e => setCap(Number(e.target.value))}
                  className="w-full bg-black border border-white/10 rounded-xl p-3 px-4 font-bold focus:outline-none focus:border-[var(--accent-cyan)] transition-colors"
               />
            </div>
         </div>

         {isDirty && (
            <button 
               onClick={() => handleOverride(event.id, price, cap)}
               className="w-full py-3 mt-4 rounded-xl bg-red-500 text-white font-black uppercase tracking-widest text-xs tracking-widest hover:scale-[1.02] transition-transform animate-in zoom-in-95"
            >
               Execute Master Force Override
            </button>
         )}
      </div>
   );
}

// Sub-component for adding a new venue as Admin
function AdminCreateVenue({ refresh, adminKey }: { refresh: () => void; adminKey: string }) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(buildPublicApiUrl('/venues'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ name, city, location: city, ownerId: 'demo-admin' })
      });
      if (!res.ok) throw new Error(await res.text());
      setName('');
      setCity('');
      alert('Venue created successfully!');
      refresh();
    } catch (e: any) {
      alert(`Failed to create venue: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 bg-red-500/10 border border-red-500/30 rounded-[2rem] flex flex-col md:flex-row items-center gap-4">
      <input 
         required
         placeholder="Venue Name" 
         value={name} onChange={e => setName(e.target.value)}
         className="w-full bg-black border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-red-500"
      />
      <input 
         required
         placeholder="City / Region" 
         value={city} onChange={e => setCity(e.target.value)}
         className="w-full bg-black border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-red-500"
      />
      <button 
         type="submit" disabled={loading}
         className="shrink-0 w-full md:w-auto px-8 py-3 rounded-xl bg-red-500 text-white font-black uppercase tracking-widest text-xs disabled:opacity-50 hover:bg-red-600 transition-colors"
      >
         {loading ? 'Processing...' : 'Register Venue'}
      </button>
    </form>
  );
}

// Sub-component for adding a new Master Event
function AdminCreateListing({ refresh, venues, adminKey }: { refresh: () => void, venues: any[]; adminKey: string }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
     venueId: '', name: '', date: '', fastLanePrice: 20, fastLaneCapacity: 100
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.venueId) return alert('Select an approved venue first.');
    setLoading(true);
    try {
      const res = await fetch(buildPublicApiUrl('/events'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminKey },
        body: JSON.stringify({ 
           ...formData, 
           date: new Date(formData.date).toISOString(),
           description: 'Created by Master Admin' 
        })
      });
      if (!res.ok) throw new Error(await res.text());
      
      setFormData({ venueId: '', name: '', date: '', fastLanePrice: 20, fastLaneCapacity: 100 });
      alert('Master Event successfully provisioned!');
      refresh();
    } catch (e: any) {
      alert(`Failed to add event: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 bg-[var(--accent-cyan)]/5 border border-[var(--accent-cyan)]/20 rounded-[2rem] flex flex-col items-center gap-4">
      <div className="flex flex-col md:flex-row w-full gap-4">
         <select 
            required
            value={formData.venueId} onChange={e => setFormData({...formData, venueId: e.target.value})}
            className="w-full bg-black border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-[var(--accent-cyan)]"
         >
            <option value="">Select Venue...</option>
            {venues.filter(v => v.approved).map(v => (
               <option key={v.id} value={v.id}>{v.name} ({v.city})</option>
            ))}
         </select>
         <input 
            required placeholder="Event Name" type="text"
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
            className="w-full bg-black border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-[var(--accent-cyan)]"
         />
         <input 
            required type="datetime-local" 
            value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})}
            className="w-full bg-black border border-white/10 rounded-xl p-3 font-bold focus:outline-none focus:border-[var(--accent-cyan)] [color-scheme:dark]"
         />
      </div>
      <div className="flex flex-col md:flex-row w-full gap-4 items-center">
         <div className="flex items-center gap-2 w-full">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 shrink-0">Pass Price $</label>
            <input 
               required type="number" 
               value={formData.fastLanePrice} onChange={e => setFormData({...formData, fastLanePrice: Number(e.target.value)})}
               className="w-full bg-black border border-white/10 rounded-xl p-2 font-bold focus:outline-none focus:border-[var(--accent-cyan)]"
            />
         </div>
         <div className="flex items-center gap-2 w-full">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 shrink-0">Capacity</label>
            <input 
               required type="number" 
               value={formData.fastLaneCapacity} onChange={e => setFormData({...formData, fastLaneCapacity: Number(e.target.value)})}
               className="w-full bg-black border border-white/10 rounded-xl p-2 font-bold focus:outline-none focus:border-[var(--accent-cyan)]"
            />
         </div>
         <button 
            type="submit" disabled={loading}
            className="shrink-0 w-full md:w-auto px-8 py-3 rounded-xl bg-[var(--accent-cyan)] text-black font-black uppercase tracking-widest text-xs hover:bg-white transition-colors disabled:opacity-50"
         >
            {loading ? 'Processing...' : 'Direct Deploy Event'}
         </button>
      </div>
    </form>
  );
}

// Sub-component for External Web Scraping
function AdminIntelScraper({ adminKey }: { adminKey: string }) {
   const [query, setQuery] = useState('');
   const [intel, setIntel] = useState<string[] | null>(null);
   const [loading, setLoading] = useState(false);
 
   const handleScrape = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!query) return;
     setLoading(true);
     try {
       const res = await fetch(buildPublicApiUrl(`/admin/intel?q=${encodeURIComponent(query)}`), {
          headers: { 'x-admin-key': adminKey }
       });
       if (!res.ok) throw new Error(await res.text());
       const data = await res.json();
       setIntel(data.intel);
     } catch (e: any) {
       alert(`Scraper error: ${e.message}`);
     } finally {
       setLoading(false);
     }
   };
 
   return (
     <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10 space-y-6">
       <div className="flex items-center gap-3">
          <Activity className="text-red-500" size={24} />
          <div>
             <h3 className="text-xl font-black uppercase tracking-widest">External Web Scraper</h3>
             <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Lead generation tool. Spy on unregistered venues.</p>
          </div>
       </div>
 
       <form onSubmit={handleScrape} className="flex flex-col md:flex-row gap-4">
          <input 
             placeholder="Search a venue (e.g., '1015 Folsom SF')" 
             value={query} onChange={e => setQuery(e.target.value)}
             className="w-full bg-black border border-white/10 rounded-xl p-4 font-bold focus:outline-none focus:border-red-500"
          />
          <button 
             type="submit" disabled={loading}
             className="shrink-0 px-8 py-4 rounded-xl bg-red-500 text-white font-black uppercase tracking-widest text-xs disabled:opacity-50 hover:bg-red-600 transition-colors"
          >
             {loading ? 'Scraping Web...' : 'Run Scraper'}
          </button>
       </form>
 
       {intel && (
          <div className="space-y-3 pt-4 border-t border-white/5">
             <h4 className="text-[10px] font-black tracking-widest uppercase text-red-500 mb-2">RAW INTERCEPTED INTEL</h4>
             {intel.map((snippet, idx) => (
                <div key={idx} className="p-4 bg-black rounded-xl border border-white/5 text-sm leading-relaxed text-gray-300">
                   {snippet}
                </div>
             ))}
          </div>
       )}
     </div>
   );
 }
