"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

const CITIES = ["San Francisco", "Oakland", "San Jose", "Palo Alto", "Berkeley"];

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState("San Francisco");
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(5);

  useEffect(() => {
    setLoading(true);
    setVisibleCount(5); // Reset visible count on city change
    fetch(`${API_BASE_URL}/events?city=${selectedCity}`)
      .then((res) => res.json())
      .then((data) => {
        setEvents(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fetch error:", err);
        setLoading(false);
      });
  }, [selectedCity]);

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-[var(--accent-cyan)] selection:text-black">
      {/* Hero Section */}
      <section className="relative h-[60vh] flex flex-col items-center justify-center p-8 overflow-hidden">
        {/* Navigation / Login Button */}
        <div className="absolute top-6 right-6 z-50">
          <Link href="/login" className="px-6 py-2.5 rounded-full bg-white/5 border border-white/10 hover:border-[var(--accent-cyan)]/50 hover:text-[var(--accent-cyan)] text-white font-bold uppercase tracking-widest text-xs transition-colors backdrop-blur-md">
             Sign In / Activate
          </Link>
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,255,204,0.15)_0,transparent_70%)] opacity-50" />
        <div className="relative z-10 text-center space-y-4 max-w-4xl">
          <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic">
            Night<span className="text-[var(--accent-cyan)]">flow</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 font-medium tracking-tight">
            Discover. Pay. <span className="text-white">Skip the Line.</span>
          </p>
        </div>
      </section>

      {/* Discovery Interface */}
      <main className="max-w-7xl mx-auto px-6 pb-32">
        <div className="sticky top-0 z-30 bg-black/80 backdrop-blur-md py-6 border-b border-white/5 mb-12">
          <div className="flex flex-wrap gap-3 items-center justify-center md:justify-start">
            <span className="text-sm font-bold uppercase tracking-widest text-gray-500 mr-2">Around You</span>
            {CITIES.map((city) => (
              <button
                key={city}
                onClick={() => setSelectedCity(city)}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${
                  selectedCity === city
                    ? "bg-white text-black"
                    : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-3xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/10">
            <p className="text-2xl font-bold text-gray-500">No events found in {selectedCity} today.</p>
            <button
              onClick={() => setSelectedCity(CITIES[0])}
              className="mt-6 text-[var(--accent-cyan)] font-bold hover:underline"
            >
              Check San Francisco →
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-sm font-black uppercase tracking-widest text-gray-500 mb-6">This Week</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {events.slice(0, visibleCount).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {events.length > visibleCount && (
              <div className="mt-12 flex justify-center">
                <button
                  onClick={() => setVisibleCount((prev) => prev + 5)}
                  className="px-8 py-4 rounded-full border border-white/20 text-white font-black text-sm uppercase tracking-widest hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)]/10 transition-all shadow-lg"
                >
                  See More ꜜ
                </button>
              </div>
            )}

            <div className="mt-20">
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-500 mb-6">Upcoming</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <div className="h-[28rem] rounded-[2.5rem] bg-white/5 border border-white/10 flex flex-col items-center justify-center p-8 text-center backdrop-blur-md hover:border-[var(--accent-cyan)]/50 transition-all duration-300">
                   <p className="text-gray-400 font-bold uppercase tracking-widest text-sm drop-shadow-md">More events dropping</p>
                   <p className="text-white font-black uppercase tracking-widest text-xl mt-2 drop-shadow-xl">Next Week</p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

const PLACEHOLDER_IMAGES = [
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=800&q=80"
];

function EventCard({ event }: { event: any }) {
  const date = new Date(event.date);
  
  // Pick a stable placeholder image based on the venue name
  const venueCharSum = (event.venue?.name || "club").split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
  let imageUrl = PLACEHOLDER_IMAGES[venueCharSum % PLACEHOLDER_IMAGES.length];

  // Route Monroe events to the dedicated Monroe page
  const isMonroe = event.venue?.name === 'Monroe SF';
  const href = isMonroe ? '/monroe' : `/events/${event.slug || event.id}`;
  
  let displayEventName = event.name;

  if (isMonroe) {
    imageUrl = '/battle-decades-hero.jpg';
    displayEventName = 'Battle of the Decades: 60s 70s 80s 90s Dance Party';
  }

  return (
    <Link 
      href={href}
      className="group relative h-[28rem] rounded-[2.5rem] overflow-hidden bg-[#0a0a0a] border border-white/5 hover:border-[var(--accent-cyan)]/50 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] flex flex-col justify-end p-6 md:p-8"
    >
      {/* Background Image */}
      <img src={imageUrl} alt="Venue" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700" />
      
      {/* Background Glow Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent z-10" />
      
      {/* Highlighted Date Badge */}
      <div className="absolute top-6 right-6 bg-black/50 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/10 z-30 shadow-2xl">
         <p className="text-[var(--accent-cyan)] font-black uppercase tracking-widest text-xs">
           {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
         </p>
      </div>

      {/* Content */}
      <div className="relative z-20 space-y-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className={isMonroe ? "text-white font-black text-sm uppercase tracking-widest drop-shadow-md" : "text-white/70 font-bold text-[10px] uppercase tracking-widest drop-shadow-md"}>
              {event.venue?.name || "Premium Venue"} • {event.venue?.city || event.city}
            </p>
            <h3 className="text-3xl font-black leading-tight uppercase tracking-tight text-white group-hover:text-[var(--accent-cyan)] transition-colors drop-shadow-xl" style={{ textWrap: 'balance' }}>
              {displayEventName}
            </h3>
          </div>
        </div>

        <div className="pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 group-hover:bg-[var(--accent-cyan)] group-hover:text-black group-hover:border-[var(--accent-cyan)] transition-all shadow-xl">
            <span className="text-[10px] font-black uppercase tracking-widest leading-none">Skip the Line Available</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)] group-hover:bg-black animate-pulse shadow-[0_0_10px_rgba(0,255,204,0.8)]" />
          </div>
        </div>
      </div>
    </Link>
  );
}

