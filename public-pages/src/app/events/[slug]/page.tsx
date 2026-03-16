import React from 'react';
import { Metadata } from 'next';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

type Props = {
  params: { slug: string };
};

// Next 14/15 allows params to be awaited natively or directly accessed depending on the exact version compiled. 
// We will access them directly for now but the template might complain if we don't await.

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await Promise.resolve(params); // forward compability
  try {
     const res = await fetch(`${API_BASE_URL}/events/slug/${slug}`, { next: { revalidate: 60 } });
     if (!res.ok) return { title: 'Event Not Found - Nightflow' };
     
     const event = await res.json();
     return {
       title: `${event.name} | Nightflow`,
       description: event.description || `Join us for ${event.name} at ${event.venue?.name}. Get your tickets now on Nightflow.`,
       openGraph: {
         title: `${event.name} | Nightflow`,
         description: `Join us at ${event.venue?.name} on ${new Date(event.date).toLocaleDateString()}. Passes available now.`,
         images: ['/default-event-bg.jpg'], // fallback
       }
     }
  } catch (e) {
     return { title: 'Nightflow' };
  }
}

export default async function EventPage({ params }: Props) {
  const { slug } = await Promise.resolve(params);
  
  const res = await fetch(`${API_BASE_URL}/events/slug/${slug}`, { 
    next: { revalidate: 10 },
    // use cache: 'no-store' during dev if needed, using revalidate for pseudo-ISR
  });
  
  if (!res.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <h1 className="text-3xl font-bold text-[var(--accent-magenta)]">Event Not Found</h1>
      </div>
    );
  }

  const event = await res.json();
  const dateObj = new Date(event.date);
  
  return (
    <main className="min-h-screen pb-24">
      {/* Hero Banner */}
      <div className="relative w-full h-[50vh] min-h-[400px] bg-[var(--card-bg)] flex items-end p-8 border-b border-[var(--border-color)]">
         <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] to-transparent z-10" />
         <div className="relative z-20 max-w-4xl mx-auto w-full">
            <h1 className="text-5xl md:text-7xl font-extrabold mb-4 tracking-tight">{event.name}</h1>
            <p className="text-xl text-[var(--accent-cyan)] font-semibold mb-2">📍 {event.venue?.name} • {event.city || event.venue?.city}</p>
            <p className="text-lg text-gray-400">🕒 {dateObj.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })} at {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
         </div>
      </div>

      <div className="max-w-4xl mx-auto w-full px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-12">
         {/* Details Col */}
         <div className="md:col-span-2 space-y-8">
            <section>
              <h2 className="text-2xl font-bold mb-4">About this event</h2>
              <p className="text-gray-300 leading-relaxed text-lg whitespace-pre-wrap">
                {event.description || "Get ready for an unforgettable night. Secure your spot before it sells out."}
              </p>
            </section>
            
            <section>
              <h2 className="text-2xl font-bold mb-4">Location</h2>
              <div className="p-6 rounded-2xl bg-[var(--card-bg)] border border-[var(--border-color)]">
                 <h3 className="font-semibold text-lg">{event.venue?.name}</h3>
                 <p className="text-gray-400 mt-1">{event.venue?.location}</p>
                 <p className="text-[var(--accent-cyan)] mt-4 cursor-pointer text-sm font-semibold">Get Directions ↗</p>
              </div>
            </section>
         </div>

         {/* Ticket Col (Sticky Native App redirect) */}
         <div className="relative">
            <div className="sticky top-8 p-6 rounded-2xl bg-[var(--card-bg)] border border-[var(--border-color)]">
               <h3 className="text-2xl font-bold mb-6">Tickets</h3>
               
               <div className="space-y-4 mb-8">
                 {event.ticketTiers?.map((tier: any) => (
                   <div key={tier.id} className="flex justify-between items-center pb-4 border-b border-[var(--border-color)] last:border-0 last:pb-0">
                      <div>
                        <p className="font-semibold">{tier.name}</p>
                        <p className="text-sm text-gray-400">{tier.quantity > 0 ? 'Available' : 'Sold Out'}</p>
                      </div>
                      <p className="text-xl font-bold text-[var(--accent-cyan)]">${tier.price}</p>
                   </div>
                 ))}
               </div>

               {/* MVP: Deep link to mobile app or fallback to app store. We just use a dummy URL for now. */}
               <a href={`exp://127.0.0.1:8081/--/EventDetail?eventId=${event.id}`} className="btn-neon w-full block text-center">
                 Open in App to Buy
               </a>
               <p className="text-center text-xs text-gray-500 mt-4">Requires the Nightflow app</p>
            </div>
         </div>
      </div>
    </main>
  );
}
