"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TrendingUp, Users, Ticket, Zap, ArrowLeft, RefreshCw, CalendarDays, ShieldCheck } from 'lucide-react';
import { buildPublicApiUrl } from '@/lib/api';
import { buildPublicAuthHeaders, isPublicStaffUser, readPublicSession } from '@/lib/session';

type VenuePayload = {
  id: string;
  name: string;
  city?: string | null;
};

type EventPayload = {
  id: string;
  venueId: string;
  name: string;
  date: string;
  neighborhood?: string | null;
  city?: string | null;
  fastLanePrice?: number;
  fastLaneSold?: number;
  fastLaneCapacity?: number;
};

export default function MobileDashboard() {
  const router = useRouter();
  const session = readPublicSession();
  const [analytics, setAnalytics] = useState<any>(null);
  const [venues, setVenues] = useState<VenuePayload[]>([]);
  const [events, setEvents] = useState<EventPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session?.token) {
      router.replace('/login');
      return;
    }

    if (!isPublicStaffUser(session.user.role)) {
      router.replace('/hub');
    }
  }, [router, session?.token, session?.user.role]);

  const fetchData = async () => {
    try {
      setError('');

      const headers = buildPublicAuthHeaders();
      const [analyticsRes, venuesRes, eventsRes] = await Promise.all([
        fetch(buildPublicApiUrl('/analytics/my-venue'), { headers }),
        fetch(buildPublicApiUrl('/venues/mine'), { headers }),
        fetch(buildPublicApiUrl('/events/mine'), { headers }),
      ]);

      if (!analyticsRes.ok || !venuesRes.ok || !eventsRes.ok) {
        throw new Error('Unable to load venue dashboard data right now.');
      }

      const [analyticsData, venuesData, eventsData] = await Promise.all([
        analyticsRes.json(),
        venuesRes.json(),
        eventsRes.json(),
      ]);

      setAnalytics(analyticsData);
      setVenues(Array.isArray(venuesData) ? venuesData : []);
      setEvents(Array.isArray(eventsData) ? eventsData : []);
    } catch (nextError: any) {
      console.error(nextError);
      setError(nextError?.message || 'Unable to load venue dashboard data right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (session?.token && isPublicStaffUser(session.user.role)) {
      fetchData();
    }
  }, [session?.token, session?.user.role]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(0, 4),
    [events]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <p className="text-[var(--accent-cyan)] font-black uppercase tracking-widest animate-pulse">Syncing Venue Workspace...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--accent-cyan)] selection:text-black pb-24">
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-md px-6 py-5 flex items-center justify-between border-b border-white/5">
        <Link href="/hub" className="p-2 -ml-2 rounded-full active:bg-white/10 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-xl font-black uppercase italic tracking-tighter">Venue Dashboard</h1>
        <button onClick={handleRefresh} className={`p-2 rounded-full active:bg-white/10 ${refreshing ? 'animate-spin' : ''}`}>
          <RefreshCw size={20} color="#00FFCC" />
        </button>
      </nav>

      <main className="p-6 space-y-8">
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <ShieldCheck size={14} className="text-[var(--accent-cyan)]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
              {session?.user.role === 'ADMIN' ? 'Admin View' : 'Owner View'}
            </span>
          </div>
          <div className="space-y-1">
            <h2 className="text-3xl font-black uppercase tracking-tighter italic">
              {analytics?.venue?.name || venues[0]?.name || 'Venue Workspace'}
            </h2>
            <p className="text-[var(--accent-cyan)] font-bold text-xs uppercase tracking-widest">
              {session?.user.email}
            </p>
          </div>
        </header>

        {error ? (
          <div className="rounded-[2rem] border border-rose-500/20 bg-rose-500/10 p-5 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-[var(--accent-cyan)] to-[#00CCAA] text-black">
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-60 mb-2">Total Gross Revenue</p>
          <div className="flex items-baseline gap-1">
             <span className="text-5xl font-black tracking-tighter">${Math.round(analytics?.finances?.grossRevenue || 0)}</span>
          </div>
          <div className="mt-6 flex items-center gap-2">
             <div className="bg-black/10 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
               {venues.length} Managed Venue{venues.length === 1 ? '' : 's'}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <MobileMetricCard label="Tickets" value={analytics?.metrics?.ticketsSold || 0} icon={<Ticket size={18} color="#FF00FF" />} />
          <MobileMetricCard label="Line Skips" value={analytics?.metrics?.fastLaneSold || 0} icon={<Zap size={18} color="#fbbf24" />} />
          <MobileMetricCard label="Check-ins" value={analytics?.metrics?.checkIns || 0} icon={<Users size={18} color="#38bdf8" />} />
          <MobileMetricCard label="Est. Wait" value={`${analytics?.metrics?.avgWaitTime || 0}m`} icon={<TrendingUp size={18} color="#00FFCC" />} />
        </div>

        <section className="space-y-4">
          <div className="flex justify-between items-end">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600">Upcoming Events</h3>
            <span className="text-[10px] font-black text-[var(--accent-cyan)] uppercase">
              {upcomingEvents.length} scheduled
            </span>
          </div>

          <div className="space-y-3">
            {upcomingEvents.length > 0 ? upcomingEvents.map((event) => (
              <div key={event.id} className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-lg font-black uppercase italic tracking-tight">{event.name}</h4>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
                      {new Date(event.date).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                    <p className="text-sm text-gray-400">
                      {[event.neighborhood, event.city].filter(Boolean).join(' • ') || 'San Francisco'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black text-[var(--accent-cyan)]">${Math.round(event.fastLanePrice || 0)}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                      {event.fastLaneSold || 0}/{event.fastLaneCapacity || 0} sold
                    </p>
                  </div>
                </div>
              </div>
            )) : (
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 text-sm text-gray-400">
                No upcoming events are tied to this venue account yet.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex justify-between items-end">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-600">Active Event</h3>
            <span className="text-[10px] font-black text-[var(--accent-cyan)] uppercase animate-pulse">● Live</span>
          </div>

          <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h4 className="text-xl font-black uppercase italic">{analytics?.venue?.currentEventName || 'No Active Events'}</h4>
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
         <div className="grid grid-cols-2 gap-3">
           <Link href="/scanner" className="flex items-center justify-center w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest text-xs">
             Open Scanner
           </Link>
           <div className="flex items-center justify-center w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white/50 font-black uppercase tracking-widest text-xs">
             Event Editing Next
           </div>
         </div>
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
