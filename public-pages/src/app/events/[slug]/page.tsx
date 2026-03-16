import React from 'react';
import { Metadata } from 'next';
import LineSkipPurchase from '@/components/LineSkipPurchase';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://nightflow-api.vercel.app';

type Props = {
  params: { slug: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await Promise.resolve(params);
  try {
     const res = await fetch(`${API_BASE_URL}/events/slug/${slug}`, { next: { revalidate: 60 } });
     if (!res.ok) return { title: 'Event Not Found - Nightflow' };
     
     const event = await res.json();
     return {
       title: `${event.name} | Nightflow`,
       description: event.description || `Join us for ${event.name} at ${event.venue?.name}. Buy tickets and skip the line on Nightflow.`,
     }
  } catch (e) {
     return { title: 'Nightflow' };
  }
}

export default async function EventPage({ params }: Props) {
  const { slug } = await Promise.resolve(params);
  
  const res = await fetch(`${API_BASE_URL}/events/slug/${slug}`, { 
    next: { revalidate: 10 },
  });
  
  if (!res.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-black">
        <h1 className="text-3xl font-black uppercase italic text-[var(--accent-magenta)]">Event Not Found</h1>
      </div>
    );
  }

  const event = await res.json();
  const dateObj = new Date(event.date);
  
  return (
    <main className="min-h-screen bg-black text-white pb-32">
      {/* Hero Banner */}
      <div className="relative w-full h-[60vh] min-h-[500px] flex items-end p-8 md:p-16 overflow-hidden">
         {/* Background Effect */}
         <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,255,204,0.1)_0,transparent_50%)]" />
         <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-black to-transparent z-10" />
         
         <div className="relative z-20 max-w-6xl mx-auto w-full space-y-6">
            <div className="space-y-2">
               <p className="text-[var(--accent-cyan)] font-black uppercase tracking-widest text-sm md:text-base">
                 📍 {event.venue?.name} • {event.venue?.city || event.city}
               </p>
               <h1 className="text-6xl md:text-9xl font-black tracking-tighter uppercase italic leading-[0.9]">
                 {event.name}
               </h1>
            </div>
            
            <div className="flex flex-wrap gap-6 items-center text-lg md:text-xl font-bold text-gray-400">
               <div className="flex items-center gap-2">
                 <span className="text-white">🗓️</span>
                 <span>{dateObj.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</span>
               </div>
               <div className="flex items-center gap-2">
                 <span className="text-white">🕒</span>
                 <span>{dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
               </div>
            </div>
         </div>
      </div>

      <div className="max-w-6xl mx-auto w-full px-8 grid grid-cols-1 lg:grid-cols-12 gap-16">
         {/* Details Col */}
         <div className="lg:col-span-7 space-y-16">
            <section>
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 mb-6">About the Experience</h2>
              <p className="text-gray-300 leading-relaxed text-xl md:text-2xl font-medium whitespace-pre-wrap selection:bg-[var(--accent-cyan)] selection:text-black">
                {event.description || "Get ready for an unparalleled night of music and vibes. Secure your entry and experience the best of nightlife."}
              </p>
            </section>
            
            <section>
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 mb-6">The Venue</h2>
              <div className="p-8 rounded-3xl bg-white/5 border border-white/10 group hover:border-[var(--accent-cyan)]/30 transition-all">
                 <h3 className="text-3xl font-black uppercase italic italic mb-2">{event.venue?.name}</h3>
                 <p className="text-xl text-gray-400 font-medium">{event.venue?.location}</p>
                 <div className="mt-8 flex items-center gap-2 text-[var(--accent-cyan)] font-black uppercase tracking-widest text-sm cursor-pointer hover:gap-4 transition-all">
                   Get Directions <span>↗</span>
                 </div>
              </div>
            </section>
         </div>

         {/* Purchase Col */}
         <div className="lg:col-span-5 relative">
            <div className="sticky top-8 space-y-8">
               {/* Line Skip Section (Priority) */}
               <LineSkipPurchase eventId={event.id} eventName={event.name} />

               {/* Standard Tickets */}
               <div className="p-8 rounded-3xl bg-white/5 border border-white/5">
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 mb-8">Standard Tickets</h3>
                  
                  <div className="space-y-6">
                    {event.ticketTiers?.map((tier: any) => (
                      <div key={tier.id} className="flex justify-between items-center group">
                         <div>
                           <p className="text-xl font-bold uppercase italic italic group-hover:text-[var(--accent-cyan)] transition-colors">{tier.name}</p>
                           <p className="text-xs font-black uppercase text-gray-500 tracking-widest">{tier.quantity > 0 ? 'Available' : 'Sold Out'}</p>
                         </div>
                         <p className="text-2xl font-black text-white">${tier.price}</p>
                      </div>
                    ))}
                  </div>

                  <button className="w-full mt-10 py-4 rounded-2xl border-2 border-white/10 text-white font-black uppercase italic tracking-widest hover:bg-white hover:text-black transition-all">
                    General Admission
                  </button>
               </div>
            </div>
         </div>
      </div>
    </main>
  );
}

