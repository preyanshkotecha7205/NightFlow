"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

const CITIES = ["San Francisco", "Oakland", "San Jose", "Palo Alto", "Berkeley"];

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState("San Francisco");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function EventCard({ event }: { event: any }) {
  const date = new Date(event.date);
  
  return (
    <Link 
      href={`/events/${event.slug || event.id}`}
      className="group relative h-96 rounded-3xl overflow-hidden bg-[var(--card-bg)] border border-white/10 hover:border-[var(--accent-cyan)]/50 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] flex flex-col justify-end p-8"
    >
      {/* Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
      
      {/* Content */}
      <div className="relative z-20 space-y-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-[var(--accent-cyan)] font-bold text-xs uppercase tracking-widest">
              {event.venue?.name || "Premium Venue"}
            </p>
            <h3 className="text-3xl font-black leading-none uppercase italic group-hover:text-[var(--accent-cyan)] transition-colors">
              {event.name}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-400 font-medium">
          <p>📍 {event.venue?.city || event.city}</p>
          <span>•</span>
          <p>{date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
        </div>

        <div className="pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 group-hover:bg-[var(--accent-cyan)] group-hover:text-black transition-all">
            <span className="text-xs font-black uppercase">Skip the Line Available</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)] group-hover:bg-black animate-pulse" />
          </div>
        </div>
      </div>
    </Link>
  );
}

