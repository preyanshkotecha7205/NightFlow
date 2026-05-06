"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { Zap, Clock, MapPin, Navigation, Users, ChevronRight, Flame, Calendar, Star, TrendingUp, Eye, ArrowUp, Music, Sparkles } from "lucide-react";
import { buildPublicApiUrl } from "@/lib/api";
const VERIFIED_SLUG_PREFIX = "verified-may-2026-";

/* ══════════════════════════════════
   VENUE IMAGERY
   ══════════════════════════════════ */
const VENUE_IMAGES: Record<string, string> = {
  "Monroe SF": "/battle-decades-hero.jpg",
  "Audio SF": "https://images.unsplash.com/photo-1598387993441-a364f854c3e1?auto=format&fit=crop&w=800&q=80",
  "1015 Folsom": "https://images.unsplash.com/photo-1571266028243-d220c6a8b820?auto=format&fit=crop&w=800&q=80",
  "Temple Nightclub": "https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=800&q=80",
  "The Grand SF": "https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=800&q=80",
  "Halcyon SF": "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80",
  "Public Works": "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80",
  "Monarch": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80",
  "The Midway": "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80",
  "Bergerac": "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=800&q=80",
};

const VENUE_VIBES: Record<string, string[]> = {
  "Monroe SF": ["Decades", "Dance", "Live DJ"],
  "Audio SF": ["House", "Techno", "Trance"],
  "1015 Folsom": ["EDM", "Bass", "Rave"],
  "Temple Nightclub": ["Hip Hop", "EDM", "VIP"],
  "The Grand SF": ["Latin", "Reggaeton", "Urban"],
  "Halcyon SF": ["Tech House", "Deep House", "Minimal"],
  "Public Works": ["Underground", "Indie Dance", "Techno"],
  "Monarch": ["Indie", "Reggaeton", "Alt"],
  "The Midway": ["Bass Music", "EDM", "Warehouse"],
  "Bergerac": ["Cocktail", "Lounge", "Chill"],
};

const ACTIVITY_NAMES = ["Alex", "Mia", "Raj", "Sofia", "Jake", "Luna", "Chris", "Emma", "Leo", "Zara", "Kai", "Nina", "Sam", "Aria", "Dev"];
const ACTIVITY_ACTIONS = ["skipped the line at", "checked in at", "got a Fast Lane pass for", "just arrived at"];

type VenueGroup = {
  venueId: string;
  venueName: string;
  venueCity: string;
  venueLocation: string;
  events: any[];
  nextEvent: any;
  lowestPrice: number;
  avgWaitTime: number;
  imageUrl: string;
  isMonroe: boolean;
  heatLevel: number; // 0-1 crowd intensity
  spotsLeft: number;
  trendingScore: number;
  vibes: string[];
};

type EventRecord = {
  id: string;
  name: string;
  slug?: string;
  date: string;
  description?: string | null;
  city?: string | null;
  neighborhood?: string | null;
  fastLanePrice?: number;
  waitTimeMinutes?: number;
  imageUrl?: string | null;
  venue?: {
    id?: string;
    name?: string;
    city?: string | null;
    location?: string | null;
  } | null;
};

const isRenderableImageUrl = (value: unknown) =>
  typeof value === "string" && /^https?:\/\//i.test(value);

/* ══════════════════════════════════
   LIVE ACTIVITY TICKER
   ══════════════════════════════════ */
function LiveActivityTicker({ events }: { events: EventRecord[] }) {
  const [activities, setActivities] = useState<{ name: string; action: string; venue: string; time: string }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    // Generate initial activities
    const initial = Array.from({ length: 8 }, () => generateActivity(events));
    setActivities(initial);
  }, [events]);

  useEffect(() => {
    if (activities.length === 0) return;
    const interval = setInterval(() => {
      setActivities(prev => {
        const newActivity = generateActivity(events);
        return [newActivity, ...prev.slice(0, 7)];
      });
      setCurrentIndex(prev => (prev + 1) % 3);
    }, 4000);
    return () => clearInterval(interval);
  }, [activities.length, events]);

  if (activities.length === 0) return null;

  return (
    <div className="relative overflow-hidden h-10">
      {activities.slice(0, 3).map((act, i) => (
        <div
          key={`${act.name}-${act.venue}-${i}`}
          className="absolute inset-0 flex items-center gap-3 transition-all duration-700 ease-out"
          style={{
            opacity: i === 0 ? 1 : 0,
            transform: i === 0 ? "translateY(0)" : "translateY(100%)",
          }}
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--accent-cyan)] to-emerald-500 flex items-center justify-center text-[10px] font-black text-black shrink-0">
            {act.name[0]}
          </div>
          <p className="text-xs font-medium text-gray-400 truncate">
            <span className="text-white font-bold">{act.name}</span> {act.action}{" "}
            <span className="text-[var(--accent-cyan)] font-bold">{act.venue}</span>
            <span className="text-gray-600 ml-2">{act.time}</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function generateActivity(events: EventRecord[]) {
  const name = ACTIVITY_NAMES[Math.floor(Math.random() * ACTIVITY_NAMES.length)];
  const action = ACTIVITY_ACTIONS[Math.floor(Math.random() * ACTIVITY_ACTIONS.length)];
  const venue =
    events.length > 0
      ? events[Math.floor(Math.random() * events.length)].venue?.name || "Monroe SF"
      : "Monroe SF";
  const mins = Math.floor(Math.random() * 8) + 1;
  return { name, action, venue, time: `${mins}m ago` };
}

/* ══════════════════════════════════
   COUNTDOWN HOOK
   ══════════════════════════════════ */
function useCountdown(targetDate: Date | null) {
  const [timeLeft, setTimeLeft] = useState("");
  
  useEffect(() => {
    if (!targetDate) return;
    const tick = () => {
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();
      if (diff <= 0) { setTimeLeft("NOW"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      if (h > 24) { setTimeLeft(`${Math.floor(h/24)}d`); }
      else if (h > 0) { setTimeLeft(`${h}h ${m}m`); }
      else { setTimeLeft(`${m}m`); }
    };
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return timeLeft;
}

/* ══════════════════════════════════
   SCROLL REVEAL HOOK
   ══════════════════════════════════ */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setIsVisible(true); observer.disconnect(); } },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
}

/* ══════════════════════════════════
   HEAT LEVEL INDICATOR
   ══════════════════════════════════ */
function HeatIndicator({ level }: { level: number }) {
  const bars = 5;
  const activeBars = Math.round(level * bars);
  const colors = ["bg-emerald-400", "bg-emerald-400", "bg-yellow-400", "bg-orange-400", "bg-rose-500"];
  
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all duration-500 ${
            i < activeBars ? colors[i] : "bg-white/10"
          }`}
          style={{
            height: `${8 + i * 3}px`,
            animationDelay: `${i * 100}ms`,
          }}
        />
      ))}
    </div>
  );
}

/* ══════════════════════════════════
   SPOTS LEFT BAR (Animated)
   ══════════════════════════════════ */
function SpotsBar({ total, remaining }: { total: number; remaining: number }) {
  const pct = Math.max(5, (remaining / total) * 100);
  const isLow = pct < 30;
  const isCritical = pct < 15;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-black uppercase tracking-widest ${
          isCritical ? "text-rose-400 animate-pulse" : isLow ? "text-yellow-400" : "text-gray-500"
        }`}>
          {isCritical ? "⚡ Almost Gone!" : isLow ? `Only ${remaining} left` : `${remaining} spots`}
        </span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${
            isCritical ? "bg-gradient-to-r from-rose-500 to-red-400 animate-pulse" :
            isLow ? "bg-gradient-to-r from-yellow-500 to-orange-400" :
            "bg-gradient-to-r from-[var(--accent-cyan)] to-emerald-500"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   MAIN PAGE
   ══════════════════════════════════════ */
export default function Home() {
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [activeTab, setActiveTab] = useState<"tonight" | "week">("tonight");
  const [viewedVenues, setViewedVenues] = useState<Set<string>>(new Set());
  const [showStreak, setShowStreak] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const today = useMemo(() => {
    const next = new Date();
    next.setHours(0, 0, 0, 0);
    return next;
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadEvents = async () => {
      try {
        setFeedError("");
        const res = await fetch(buildPublicApiUrl("/events"));
        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(payload?.details || payload?.error || "Unable to load events");
        }

        if (!ignore) {
          setAllEvents(Array.isArray(payload) ? payload : []);
        }
      } catch (error) {
        if (!ignore) {
          const message =
            error instanceof Error ? error.message : "Unable to load events";
          setFeedError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadEvents();

    return () => {
      ignore = true;
    };
  }, []);

  // Track viewed venues for engagement streak
  const trackView = useCallback((venueId: string) => {
    setViewedVenues(prev => {
      const next = new Set(prev);
      next.add(venueId);
      if (next.size === 3 || next.size === 5 || next.size === 8) {
        setShowStreak(true);
        setTimeout(() => setShowStreak(false), 3500);
      }
      return next;
    });
  }, []);

  // Group events by venue for live activity + view tracking only
  const venueGroups: VenueGroup[] = useMemo(() => {
    const groups: Record<string, VenueGroup> = {};
    
    for (const event of allEvents.filter((event) => new Date(event.date) >= today)) {
      const vName = event.venue?.name || "Unknown Venue";
      if (!groups[vName]) {
        groups[vName] = {
          venueId: event.venue?.id || event.venueId,
          venueName: vName,
          venueCity: event.venue?.city || event.city || "San Francisco",
          venueLocation: event.venue?.location || "",
          events: [],
          nextEvent: null,
          lowestPrice: Infinity,
          avgWaitTime: 0,
          imageUrl: VENUE_IMAGES[vName] || "",
          isMonroe: vName === "Monroe SF",
          heatLevel: 0,
          spotsLeft: 0,
          trendingScore: 0,
          vibes: VENUE_VIBES[vName] || ["Nightlife"],
        };
      }
      groups[vName].events.push(event);
      if (event.fastLanePrice < groups[vName].lowestPrice) {
        groups[vName].lowestPrice = event.fastLanePrice;
      }
    }

    return Object.values(groups).map((g) => {
      g.events.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
      g.nextEvent = g.events[0];
      g.avgWaitTime = Math.round(
        g.events.reduce((sum: number, e: any) => sum + (e.waitTimeMinutes || 30), 0) / g.events.length
      );
      // Simulated gamification data
      g.heatLevel = Math.min(1, 0.3 + (g.avgWaitTime / 60));
      g.spotsLeft = Math.floor(Math.random() * 25) + 3;
      g.trendingScore = Math.floor(Math.random() * 100);
      return g;
    }).sort((a, b) => {
      if (a.isMonroe) return -1;
      if (b.isMonroe) return 1;
      return b.trendingScore - a.trendingScore; // Sort by trending
    });
  }, [allEvents, today]);

  const syncedEvents = useMemo(() => {
    const verified = allEvents
      .filter(
        (event): event is EventRecord =>
          Boolean(event?.slug?.startsWith?.(VERIFIED_SLUG_PREFIX)) &&
          new Date(event.date) >= today &&
          isRenderableImageUrl(event.imageUrl)
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return verified;
  }, [allEvents, today]);

  const visibleEvents = useMemo(
    () => (showAllEvents ? syncedEvents : syncedEvents.slice(0, 5)),
    [showAllEvents, syncedEvents]
  );

  const remainingEventsCount = Math.max(0, syncedEvents.length - 5);
  const syncedVenueCount = useMemo(
    () => new Set(syncedEvents.map((event) => event.venue?.name).filter(Boolean)).size,
    [syncedEvents]
  );

  // Time-aware
  const hour = new Date().getHours();
  const isNight = hour >= 20 || hour < 4;
  const isEvening = hour >= 17 && hour < 20;

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-[var(--accent-cyan)] selection:text-black relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,255,204,0.14),transparent_32%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,0,204,0.10),transparent_28%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,rgba(56,189,248,0.08),transparent_34%)]" />
        <div className="ambient-orb ambient-orb-a" />
        <div className="ambient-orb ambient-orb-b" />
        <div className="ambient-orb ambient-orb-c" />
      </div>
      
      {/* ═══════ ENGAGEMENT STREAK TOAST ═══════ */}
      {showStreak && (
        <div className="fixed top-6 inset-x-0 flex justify-center z-[100]">
          <div className="bg-gradient-to-r from-[var(--accent-cyan)] to-emerald-400 text-black px-6 py-3 rounded-2xl flex items-center gap-3 shadow-[0_20px_60px_rgba(0,255,204,0.4)] animate-bounce">
            <Sparkles size={20} fill="black" />
            <span className="text-sm font-black uppercase tracking-wider">
              🔥 {viewedVenues.size} Venues Explored! Keep going!
            </span>
          </div>
        </div>
      )}

      {/* ═══════ HERO ═══════ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,255,204,0.12)_0%,transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(255,0,255,0.06)_0%,transparent_50%)]" />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
        </div>

        <div className="relative z-10 px-6 pt-14 pb-6">
          {/* Top Bar */}
          <nav className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--accent-cyan)] flex items-center justify-center shadow-[0_0_20px_rgba(0,255,204,0.4)]">
                <Zap size={20} fill="black" color="black" />
              </div>
              <span className="text-lg font-black tracking-tighter uppercase italic">
                Night<span className="text-[var(--accent-cyan)]">flow</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/map" className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 hover:border-[var(--accent-cyan)]/50 transition-all active:scale-95">
                <Navigation size={16} className="text-[var(--accent-cyan)]" />
                <span className="text-xs font-black uppercase tracking-widest hidden sm:block">Live Map</span>
              </Link>
              <Link href="/login" className="px-5 py-2.5 rounded-2xl bg-white/5 border border-white/10 hover:border-white/30 text-white font-bold uppercase tracking-widest text-xs transition-all">
                Sign In
              </Link>
            </div>
          </nav>

          {/* Hero Text */}
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
              <span className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400">
                {isNight ? "Peak Hours • Live Now" : isEvening ? "Venues Opening Soon" : "San Francisco Nightlife"}
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-[0.95]">
              {isNight ? (
                <>Where are you<br />going <span className="text-[var(--accent-cyan)] italic">tonight</span>?</>
              ) : isEvening ? (
                <>The night is<br /><span className="text-[var(--accent-cyan)] italic">calling</span> 🔥</>
              ) : (
                <>Discover SF<br /><span className="text-[var(--accent-cyan)] italic">nightlife</span></>
              )}
            </h1>
            <p className="text-gray-500 font-medium text-sm md:text-base max-w-md">
              {syncedVenueCount} venues synced · {syncedEvents.length} real events loaded · Skip the line instantly
            </p>
          </div>

          {/* Live Activity Feed */}
          {syncedEvents.length > 0 && (
            <div className="mt-6 bg-white/[0.03] border border-white/5 rounded-2xl px-4 py-3">
              <LiveActivityTicker events={syncedEvents} />
            </div>
          )}
        </div>
      </section>

      {/* ═══════ VIBE SCROLL ═══════ */}
      <div className="overflow-x-auto scrollbar-hide px-6 pb-3 -mt-1">
        <div className="flex gap-2 w-max">
          {["🔥 Trending", "🎵 House", "🎤 Hip Hop", "💃 Latin", "🎧 Techno", "🍸 Lounge", "⚡ EDM", "🎶 Live DJ"].map((tag) => (
            <button key={tag} className="px-4 py-2 rounded-full bg-white/5 border border-white/5 text-xs font-bold text-gray-400 whitespace-nowrap hover:bg-white/10 hover:text-white hover:border-white/20 active:scale-95 transition-all">
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* ═══════ TABS ═══════ */}
      <div className="sticky top-0 z-50 bg-black/90 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex gap-1 bg-white/5 p-1 rounded-2xl">
            <button
              onClick={() => setActiveTab("tonight")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === "tonight"
                  ? "bg-[var(--accent-cyan)] text-black shadow-[0_4px_20px_rgba(0,255,204,0.3)]"
                  : "text-gray-500 hover:text-white"
              }`}
            >
              <Flame size={14} /> Tonight
            </button>
            <button
              onClick={() => setActiveTab("week")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === "week"
                  ? "bg-[var(--accent-cyan)] text-black shadow-[0_4px_20px_rgba(0,255,204,0.3)]"
                  : "text-gray-500 hover:text-white"
              }`}
            >
              <Calendar size={14} /> This Week
            </button>
          </div>

          {/* Exploration Progress */}
          <div className="flex items-center gap-2">
            <div className="flex gap-0.5">
              {Array.from({ length: Math.min(syncedVenueCount, 10) }).map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  i < viewedVenues.size ? "bg-[var(--accent-cyan)] shadow-[0_0_6px_rgba(0,255,204,0.6)]" : "bg-white/10"
                }`} />
              ))}
            </div>
            <span className="text-[9px] font-bold text-gray-600">{viewedVenues.size}/{syncedVenueCount}</span>
          </div>
        </div>
      </div>

      {/* ═══════ MAIN CONTENT ═══════ */}
      <main className="max-w-7xl mx-auto px-6 pt-8 pb-36">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-80 rounded-[2rem] bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <section className="mt-2">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-xl bg-[var(--accent-cyan)]/10 flex items-center justify-center">
                  <Music size={16} className="text-[var(--accent-cyan)]" />
                </div>
                <h2 className="text-sm font-black uppercase tracking-[0.15em] text-white">Synced Events</h2>
                <span className="text-[10px] font-bold text-gray-600 bg-white/5 px-2 py-1 rounded-lg">{syncedEvents.length}</span>
                <div className="h-px flex-1 bg-white/5" />
              </div>

              {feedError ? (
                <div className="mb-5 rounded-[2rem] border border-rose-500/20 bg-rose-500/10 px-6 py-5 text-sm text-rose-100">
                  <p className="font-black uppercase tracking-[0.16em] text-rose-300 mb-2">Event feed unavailable</p>
                  <p className="text-rose-100/90">{feedError}</p>
                </div>
              ) : null}

              {visibleEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleEvents.map((event, index) => (
                    <SyncedEventCard key={event.id} event={event} featured={index === 0} />
                  ))}
                </div>
              ) : (
                <div className="rounded-[2rem] border border-white/10 bg-white/5 px-6 py-10 text-center text-gray-400">
                  No synced events with verified artwork are available yet.
                </div>
              )}

              {remainingEventsCount > 0 && !showAllEvents ? (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllEvents(true)}
                    className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-xs font-black uppercase tracking-[0.18em] text-white hover:border-[var(--accent-cyan)]/40 hover:text-[var(--accent-cyan)] transition-all"
                  >
                    See {remainingEventsCount} More
                  </button>
                </div>
              ) : null}
            </section>
          </>
        )}
      </main>

      {/* ═══════ FLOATING BOTTOM BAR ═══════ */}
      <div className="fixed bottom-6 inset-x-0 flex justify-center z-40 px-6">
        <div className="bg-black/80 backdrop-blur-xl px-5 py-3 rounded-full border border-white/10 flex items-center gap-4 shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
          <div className="flex -space-x-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--accent-cyan)] to-emerald-600 border-2 border-black flex items-center justify-center">
                <Zap size={10} fill="black" color="black" />
              </div>
            ))}
          </div>
          <p className="text-xs font-bold whitespace-nowrap">
            <span className="text-[var(--accent-cyan)] font-black">{Math.floor(Math.random() * 20) + 12} people</span>
            <span className="text-gray-400"> skipping lines right now</span>
          </p>
          <div className="w-px h-5 bg-white/10" />
          <Link href="/map" className="text-[10px] font-black text-[var(--accent-cyan)] uppercase tracking-widest hover:underline">
            Map →
          </Link>
        </div>
      </div>

      <style jsx>{`
        .ambient-orb {
          position: absolute;
          border-radius: 9999px;
          filter: blur(80px);
          opacity: 0.5;
          animation: drift 18s ease-in-out infinite alternate;
        }

        .ambient-orb-a {
          width: 22rem;
          height: 22rem;
          top: 6rem;
          left: -4rem;
          background: rgba(0, 255, 204, 0.14);
        }

        .ambient-orb-b {
          width: 18rem;
          height: 18rem;
          top: 22rem;
          right: -3rem;
          background: rgba(255, 0, 204, 0.12);
          animation-duration: 22s;
        }

        .ambient-orb-c {
          width: 20rem;
          height: 20rem;
          bottom: 8rem;
          left: 35%;
          background: rgba(56, 189, 248, 0.1);
          animation-duration: 26s;
        }

        @keyframes drift {
          0% {
            transform: translate3d(0, 0, 0) scale(0.96);
          }
          50% {
            transform: translate3d(18px, -24px, 0) scale(1.06);
          }
          100% {
            transform: translate3d(-14px, 20px, 0) scale(0.98);
          }
        }
      `}</style>
    </div>
  );
}

function SyncedEventCard({ event, featured = false }: { event: EventRecord; featured?: boolean }) {
  const { ref, isVisible } = useScrollReveal();
  const href = `/events/${event.slug || event.id}`;
  const date = new Date(event.date);
  const venueName = event.venue?.name || "Venue TBA";
  const title = `${event.name} @ ${venueName}`;
  const displayImage = event.imageUrl!;

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"} ${featured ? "md:col-span-2" : ""}`}
    >
      <Link
        href={href}
        className={`group relative block overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] hover:border-[var(--accent-cyan)]/35 transition-all hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(0,0,0,0.45)] ${featured ? "h-[27rem]" : "h-[22rem]"}`}
        aria-label={`Open ${title}`}
      >
        <img
          src={displayImage}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover opacity-80 transition-all duration-700 group-hover:scale-105 group-hover:opacity-95"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,8,8,0.05),rgba(4,8,8,0.38)_35%,rgba(4,8,8,0.92)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,255,204,0.16),transparent_32%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(255,0,204,0.12),transparent_34%)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent)] opacity-40 transition-opacity duration-700 group-hover:opacity-70" />

        <div className="absolute top-5 left-5 right-5 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 flex-wrap">
            {featured ? (
              <span className="rounded-full bg-[var(--accent-cyan)] px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-black">
                First Look
              </span>
            ) : null}
            <span className="rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-white backdrop-blur-md">
              Real Synced Event
            </span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/35 px-3 py-2 text-right backdrop-blur-md">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Fast Lane</p>
            <p className="text-sm font-black text-[var(--accent-cyan)]">${Math.round(event.fastLanePrice || 0)}</p>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 p-6">
          <div className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--accent-cyan)]">
            <MapPin size={12} />
            <span>{event.venue?.location || [event.neighborhood, event.city].filter(Boolean).join(" • ") || "San Francisco"}</span>
          </div>
          <h3 className={`${featured ? "text-3xl md:text-4xl" : "text-2xl"} font-black uppercase italic leading-[0.95] tracking-tight text-white group-hover:text-[var(--accent-cyan)] transition-colors`}>
            {title}
          </h3>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-gray-300">
                {date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
              </p>
              <p className="text-xs font-medium text-gray-500">
                {date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · {event.waitTimeMinutes || 30}m wait
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--accent-cyan)] p-4 text-black shadow-[0_10px_30px_rgba(0,255,204,0.3)]">
              <ChevronRight size={22} strokeWidth={3} />
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ══════════════════════════════════════════
   FEATURED VENUE CARD (Full Width Hero)
   ══════════════════════════════════════════ */
function FeaturedVenueCard({ venue, onView }: { venue: VenueGroup; onView: (id: string) => void }) {
  const { ref, isVisible } = useScrollReveal();
  const href = `/events/${venue.nextEvent?.slug || venue.nextEvent?.id}`;
  const nextDate = venue.nextEvent ? new Date(venue.nextEvent.date) : null;
  const countdown = useCountdown(nextDate);
  const isToday = nextDate && nextDate.toDateString() === new Date().toDateString();

  useEffect(() => {
    if (isVisible) onView(venue.venueId);
  }, [isVisible, venue.venueId, onView]);

  return (
    <div ref={ref} className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
      <Link
        href={href}
        className="group relative block w-full h-[28rem] md:h-[34rem] rounded-[2.5rem] overflow-hidden border border-white/5 hover:border-[var(--accent-cyan)]/40 transition-all duration-500"
      >
        <img
          src={venue.imageUrl}
          alt={venue.venueName}
          className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-90 group-hover:scale-105 transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10 z-10" />

        {/* Top Row */}
        <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-[var(--accent-cyan)] text-black px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,255,204,0.3)]">
              <Star size={10} fill="black" /> #1 Tonight
            </span>
            {isToday && (
              <span className="bg-rose-500/90 text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                🔥 Live
              </span>
            )}
            <span className="bg-black/50 backdrop-blur-xl text-white px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
              <TrendingUp size={10} /> Trending
            </span>
          </div>
          <div className="bg-black/60 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-2">
            <HeatIndicator level={venue.heatLevel} />
            <span className="text-xs font-black">{venue.avgWaitTime}m</span>
          </div>
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-8 z-20 space-y-5">
          {/* Vibe Tags */}
          <div className="flex gap-2">
            {venue.vibes.map((v) => (
              <span key={v} className="bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-gray-300 border border-white/5">
                {v}
              </span>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-[var(--accent-cyan)] font-black text-xs uppercase tracking-[0.3em] flex items-center gap-2">
              <MapPin size={12} /> {venue.venueLocation || venue.venueCity}
            </p>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight leading-[0.95] group-hover:text-[var(--accent-cyan)] transition-colors">
              {venue.venueName}
            </h2>
            <p className="text-gray-400 font-medium text-sm">
              {venue.nextEvent?.name} · {venue.events.length} event{venue.events.length > 1 ? "s" : ""} this week
            </p>
          </div>

          {/* Spots Left + Countdown */}
          <div className="max-w-sm">
            <SpotsBar total={30} remaining={venue.spotsLeft} />
          </div>

          {/* Action Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10">
                <Zap size={14} className="text-yellow-400" fill="#fbbf24" />
                <span className="text-sm font-black text-yellow-400">From ${venue.lowestPrice}</span>
              </div>
              {countdown && (
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10">
                  <Clock size={14} className="text-[var(--accent-cyan)]" />
                  <span className="text-sm font-bold text-gray-300">
                    {countdown === "NOW" ? <span className="text-[var(--accent-cyan)] animate-pulse">Happening NOW</span> : `Starts in ${countdown}`}
                  </span>
                </div>
              )}
            </div>
            <div className="bg-[var(--accent-cyan)] text-black p-4 rounded-2xl group-hover:rotate-12 group-hover:scale-110 transition-all shadow-[0_10px_30px_rgba(0,255,204,0.3)]">
              <ChevronRight size={24} strokeWidth={3} />
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ══════════════════════════════════════════
   GAMIFIED VENUE CARD (Grid)
   ══════════════════════════════════════════ */
function GamifiedVenueCard({ venue, rank, onView }: { venue: VenueGroup; rank: number; onView: (id: string) => void }) {
  const { ref, isVisible } = useScrollReveal();
  const href = `/events/${venue.nextEvent?.slug || venue.nextEvent?.id}`;
  const nextDate = venue.nextEvent ? new Date(venue.nextEvent.date) : null;
  const countdown = useCountdown(nextDate);
  const dateStr = nextDate
    ? nextDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    : "";

  useEffect(() => {
    if (isVisible) onView(venue.venueId);
  }, [isVisible, venue.venueId, onView]);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
      style={{ transitionDelay: `${(rank % 2) * 100}ms` }}
    >
      <Link
        href={href}
        className="group relative flex flex-col h-[22rem] rounded-[2rem] overflow-hidden bg-[#0a0a0a] border border-white/5 hover:border-[var(--accent-cyan)]/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
      >
        {/* Image */}
        <div className="relative h-[55%] overflow-hidden">
          <img
            src={venue.imageUrl}
            alt={venue.venueName}
            className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-110 transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent" />

          {/* Rank badge */}
          <div className="absolute top-4 left-4 w-8 h-8 rounded-full bg-black/60 backdrop-blur-xl border border-white/10 flex items-center justify-center">
            <span className="text-xs font-black text-white">#{rank}</span>
          </div>

          {/* Price & Heat */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <div className="bg-black/60 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1.5">
              <Zap size={11} className="text-[var(--accent-cyan)]" fill="#00FFCC" />
              <span className="text-xs font-black text-[var(--accent-cyan)]">${venue.lowestPrice}</span>
            </div>
          </div>

          {/* Vibe tags */}
          <div className="absolute bottom-3 left-4 flex gap-1.5">
            {venue.vibes.slice(0, 2).map((v) => (
              <span key={v} className="bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-bold text-gray-300 border border-white/5">
                {v}
              </span>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 px-5 py-4 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black uppercase tracking-tight leading-none group-hover:text-[var(--accent-cyan)] transition-colors">
                {venue.venueName}
              </h3>
              <HeatIndicator level={venue.heatLevel} />
            </div>
            <p className="text-sm text-gray-500 font-medium truncate">{venue.nextEvent?.name}</p>
          </div>

          {/* Spots + Meta */}
          <div className="space-y-2">
            <SpotsBar total={30} remaining={venue.spotsLeft} />
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-gray-600">
                {countdown && countdown !== "NOW" ? `⏱ ${countdown}` : countdown === "NOW" ? "🔴 NOW" : ""} · {dateStr}
              </p>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-[var(--accent-cyan)] group-hover:text-black transition-all">
                <ChevronRight size={14} />
              </div>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ══════════════════════════════════════════
   EVENT ROW (Compact)
   ══════════════════════════════════════════ */
function EventRow({ event }: { event: any }) {
  const { ref, isVisible } = useScrollReveal();
  const href = `/events/${event.slug || event.id}`;
  const date = new Date(event.date);
  const dateStr = date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div ref={ref} className={`transition-all duration-500 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
      <Link
        href={href}
        className="group flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.05] hover:border-[var(--accent-cyan)]/20 transition-all"
      >
        <div className="w-11 h-11 rounded-xl bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-[var(--accent-cyan)]/10 transition-colors overflow-hidden">
          <Zap size={16} className="text-[var(--accent-cyan)]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm text-white truncate group-hover:text-[var(--accent-cyan)] transition-colors">{event.name}</p>
          <p className="text-xs text-gray-500 font-medium">{event.venue?.name} · {dateStr}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-black text-[var(--accent-cyan)]">${event.fastLanePrice}</p>
          <p className="text-[10px] text-gray-600 font-bold">{event.waitTimeMinutes}m wait</p>
        </div>
        <ChevronRight size={16} className="text-gray-700 group-hover:text-[var(--accent-cyan)] transition-colors shrink-0" />
      </Link>
    </div>
  );
}
