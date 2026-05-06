import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import LineSkipPurchase from '@/components/LineSkipPurchase';
import { buildPublicApiUrl } from '@/lib/api';

type Props = {
  params: { slug: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await Promise.resolve(params);
  try {
     const res = await fetch(buildPublicApiUrl(`/events/slug/${slug}`), { next: { revalidate: 60 } });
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
  
  const res = await fetch(buildPublicApiUrl(`/events/slug/${slug}`), { 
    next: { revalidate: 10 },
  });
  
  if (!res.ok) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#0a0a0a]">
        <h1 className="text-xl font-bold uppercase text-[var(--accent-magenta)]">Event Not Found</h1>
      </div>
    );
  }

  const event = await res.json();
  const dateObj = new Date(event.date);
  const heroImage = typeof event.imageUrl === 'string' && /^https?:\/\//i.test(event.imageUrl)
    ? event.imageUrl
    : null;
  
  // Format dates matching LineLeap "Today, Mar 28"
  const formattedDate = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const isToday = new Date().toDateString() === dateObj.toDateString();
  const dateDisplay = isToday ? `Today, ${formattedDate.split(', ')[1]}` : formattedDate;
  
  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white pb-32 font-sans selection:bg-[var(--accent-cyan)] selection:text-black relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,255,204,0.12),transparent_30%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,0,204,0.10),transparent_28%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,rgba(56,189,248,0.08),transparent_35%)]" />
      </div>
      <div className="max-w-xl mx-auto w-full relative">
        {/* Top Navbar */}
        <nav className="flex items-center justify-between p-6 sticky top-0 bg-[#0a0a0a]/80 backdrop-blur-md z-50">
          <Link href="/" className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </Link>
          <button className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
          </button>
        </nav>

        {/* Hero Image Poster (Unified text overlaid on image) */}
        <div className="px-6 mt-2 relative">
          <div className="w-full aspect-[4/5] rounded-[2.5rem] bg-[#121212] border border-white/5 shadow-2xl overflow-hidden relative group">
             {heroImage ? (
               <img 
                 src={heroImage}
                 alt="Event Cover" 
                 className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:opacity-95 group-hover:scale-105 transition-all duration-700" 
               />
             ) : null}
             <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,255,204,0.18),transparent_28%)]" />
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(255,0,204,0.12),transparent_34%)]" />
             
             {/* Overlay Text Content */}
             <div className="absolute bottom-0 left-0 right-0 p-8 flex flex-col justify-end">
                <span className="text-[var(--accent-cyan)] font-black uppercase tracking-widest text-xs mb-2 drop-shadow-md">
                   {event.venue?.name || 'NIGHTFLOW'}
                </span>
                <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight leading-tight text-white mb-3 drop-shadow-xl" style={{ textWrap: 'balance' }}>
                  {event.name} @ {event.venue?.name || 'Venue TBA'}
                </h1>
                <p className="text-gray-300 font-medium flex items-center gap-2 text-sm drop-shadow-md">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                  {event.venue?.location || event.city || "San Francisco, CA"}
                </p>
             </div>
          </div>
        </div>

        <div className="px-6 mt-12 space-y-8">
           {/* Tickets Section */}
           <section>
              <h3 className="text-xl font-bold mb-4">{dateDisplay}</h3>
              <div className="space-y-4">
                 {/* Fast Lane Card Component inside here */}
                 <LineSkipPurchase eventId={event.id} eventName={event.name} />

                 {/* Standard Tickets */}
                 {event.ticketTiers?.map((tier: any) => (
                    <div 
                      key={tier.id} 
                      className="group relative flex justify-between items-center p-6 rounded-3xl bg-[#141414] border border-white/5 hover:border-[var(--accent-cyan)]/30 hover:bg-[#1a1a1a] transition-all cursor-pointer overflow-hidden"
                    >
                       <div className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-cyan)] opacity-0 group-hover:opacity-100 transition-opacity" />
                       <div className="space-y-1">
                         <p className="font-bold text-lg text-white group-hover:text-[var(--accent-cyan)] transition-colors">{tier.name}</p>
                         <p className="text-sm font-medium text-gray-500">{tier.quantity > 0 ? 'Available' : 'Sold Out'}</p>
                       </div>
                       <p className="text-2xl font-black text-white">${tier.price}</p>
                    </div>
                 ))}
              </div>
           </section>

           {/* Description Section */}
           <section className="pt-8 mb-20">
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-4">Description</h3>
              <div className="p-6 rounded-3xl bg-[#141414] border border-white/5">
                <p className="text-sm text-gray-400 leading-relaxed font-medium whitespace-pre-wrap">
                  {event.description || "DOES NOT INCLUDE ENTRY/COVER. Purchase this pass to skip to the front of the line. Show door staff pass to redeem. Does not guarantee immediate entry. No refunds."}
                </p>
              </div>
           </section>
        </div>
      </div>
      
      {/* Mobile Sticky Checkout Action (Mockup matching LineLeap structure) */}
      <div className="fixed bottom-0 inset-x-0 w-full bg-[#0a0a0a]/90 backdrop-blur-xl border-t border-white/10 p-4 pb-8 z-50 transition-transform flex justify-center">
        <div className="w-full max-w-xl">
           <p className="text-xs text-center text-gray-500 font-medium mb-3">
             When you tap Select Pass, you will proceed to checkout. All sales final.
           </p>
           <button className="w-full py-4 rounded-2xl bg-[var(--accent-cyan)] text-black font-black text-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_10px_30px_rgba(0,255,204,0.2)]">
             Select Pass
           </button>
        </div>
      </div>
    </main>
  );
}
