"use client";

import React, { useEffect, useRef, useState, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Clock, Users, X, ArrowRight, Navigation, MapPin, ChevronRight, Flame, Ticket, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { buildPublicApiUrl } from '@/lib/api';

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || 'pk.eyJ1IjoibmlnaHRmbG93IiwiYSI6ImNsdzF4eHl4eDAxMngyc214eHl4eHl4In0.placeholder';
mapboxgl.accessToken = MAPBOX_TOKEN;

// Real SF venue coordinates
const VENUE_COORDS: Record<string, [number, number]> = {
  "Monroe SF":       [37.7978, -122.4067],
  "Audio SF":        [37.7713, -122.4127],
  "1015 Folsom":     [37.7780, -122.4035],
  "Temple Nightclub":[37.7862, -122.3975],
  "The Grand SF":    [37.7872, -122.3952],
  "Halcyon SF":      [37.7741, -122.4185],
  "Public Works":    [37.7640, -122.4190],
  "Monarch":         [37.7762, -122.4148],
  "The Midway":      [37.7462, -122.3894],
  "Bergerac":        [37.7873, -122.3971],
};

interface MapEvent {
  venueId: string;
  eventId: string;
  name: string;
  eventName: string;
  venueLocation?: string;
  lat: number;
  lng: number;
  waitTimeMinutes: number;
  fastLanePrice: number;
  fastLaneSold: number;
  crowdLevel: number;
  slug?: string;
  date?: string;
}

interface VenuePin {
  venueId: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  events: MapEvent[];
  totalCrowdLevel: number;
  avgWaitTime: number;
  lowestPrice: number;
}

export default function NightlifeMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [data, setData] = useState<MapEvent[]>([]);
  const [selectedVenue, setSelectedVenue] = useState<VenuePin | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventCount, setEventCount] = useState(0);

  // 1. Fetch Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(buildPublicApiUrl('/events/map-data'));
        if (res.ok) {
          const events: MapEvent[] = await res.json();
          setData(events);
          setEventCount(events.length);
          setLoading(false);
        }
      } catch (err) {
        console.error("Map fetch error:", err);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 2. Group events by venue
  const venuePins: VenuePin[] = useMemo(() => {
    const groups: Record<string, VenuePin> = {};
    
    for (const event of data) {
      if (!groups[event.venueId]) {
        // Use real coordinates if available
        const realCoords = VENUE_COORDS[event.name];
        const lat = realCoords ? realCoords[0] : event.lat;
        const lng = realCoords ? realCoords[1] : event.lng;
        
        groups[event.venueId] = {
          venueId: event.venueId,
          name: event.name,
          location: event.venueLocation || '',
          lat,
          lng,
          events: [],
          totalCrowdLevel: 0,
          avgWaitTime: 0,
          lowestPrice: Infinity,
        };
      }
      groups[event.venueId].events.push(event);
      if (event.fastLanePrice < groups[event.venueId].lowestPrice) {
        groups[event.venueId].lowestPrice = event.fastLanePrice;
      }
    }

    return Object.values(groups).map(g => {
      g.totalCrowdLevel = g.events.reduce((s, e) => s + e.crowdLevel, 0) / g.events.length;
      g.avgWaitTime = Math.round(g.events.reduce((s, e) => s + e.waitTimeMinutes, 0) / g.events.length);
      g.events.sort((a, b) => new Date(a.date || '').getTime() - new Date(b.date || '').getTime());
      return g;
    });
  }, [data]);

  // 3. Initialize Map
  useEffect(() => {
    if (!mapContainer.current || venuePins.length === 0) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-122.4094, 37.7749],
      zoom: 13,
      pitch: 45,
    });

    map.current.on('load', () => {
      if (!map.current) return;

      // Add Heatmap Source
      map.current.addSource('nightflow-heat', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: venuePins.map(v => ({
            type: 'Feature' as const,
            geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
            properties: { intensity: v.totalCrowdLevel * v.events.length }
          }))
        }
      });

      // Heatmap Layer
      map.current.addLayer({
        id: 'nightflow-heat-layer',
        type: 'heatmap',
        source: 'nightflow-heat',
        maxzoom: 18,
        paint: {
          'heatmap-weight': ['get', 'intensity'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 15, 3],
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(0, 255, 204, 0)',
            0.2, 'rgba(0, 255, 204, 0.2)',
            0.4, 'rgba(0, 255, 204, 0.5)',
            0.6, 'rgba(255, 0, 255, 0.7)',
            0.8, 'rgba(255, 0, 255, 0.9)',
            1, 'rgba(255, 0, 255, 1)'
          ],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 15, 40],
          'heatmap-opacity': 0.7
        }
      });

      // Add Markers for each VENUE (not each event)
      venuePins.forEach(venue => {
        const el = document.createElement('div');
        el.className = 'nf-marker';
        
        // Outer glow
        el.style.cssText = `
          width: 40px; height: 40px; position: relative; cursor: pointer; transition: transform 0.2s;
        `;
        
        // Inner dot
        const inner = document.createElement('div');
        inner.style.cssText = `
          position: absolute; inset: 0; border-radius: 50%;
          background: radial-gradient(circle, #00FFCC 30%, rgba(0,255,204,0.3) 70%, transparent 100%);
          box-shadow: 0 0 20px rgba(0,255,204,0.6), 0 0 40px rgba(0,255,204,0.2);
          animation: pulse-glow 2s ease-in-out infinite;
        `;
        el.appendChild(inner);
        
        // Event count badge
        if (venue.events.length > 1) {
          const badge = document.createElement('div');
          badge.style.cssText = `
            position: absolute; top: -4px; right: -4px;
            width: 18px; height: 18px; border-radius: 50%;
            background: #FF00FF; color: white; font-size: 10px;
            font-weight: 900; display: flex; align-items: center; justify-content: center;
            border: 2px solid black; box-shadow: 0 0 10px rgba(255,0,255,0.5);
          `;
          badge.textContent = String(venue.events.length);
          el.appendChild(badge);
        }

        // Price label
        const label = document.createElement('div');
        label.style.cssText = `
          position: absolute; bottom: -22px; left: 50%; transform: translateX(-50%);
          background: rgba(0,0,0,0.8); backdrop-filter: blur(8px);
          padding: 2px 8px; border-radius: 8px; white-space: nowrap;
          font-size: 10px; font-weight: 900; color: #00FFCC;
          border: 1px solid rgba(255,255,255,0.1);
        `;
        label.textContent = `$${venue.lowestPrice}`;
        el.appendChild(label);

        el.addEventListener('mouseenter', () => { el.style.transform = 'scale(1.2)'; });
        el.addEventListener('mouseleave', () => { el.style.transform = 'scale(1)'; });

        el.addEventListener('click', () => {
          setSelectedVenue(venue);
          map.current?.easeTo({
            center: [venue.lng, venue.lat],
            zoom: 15,
            duration: 800
          });
        });

        const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
          .setLngLat([venue.lng, venue.lat])
          .addTo(map.current!);
        
        markersRef.current.push(marker);
      });

      // Geolocation
      map.current.addControl(new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true
      }));

      // Navigation controls
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    });

    return () => {
      markersRef.current.forEach(m => m.remove());
      markersRef.current = [];
      map.current?.remove();
    };
  }, [venuePins]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* Pulse animation keyframes */}
      <style jsx global>{`
        @keyframes pulse-glow {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.15); opacity: 1; }
        }
      `}</style>

      {/* Map Container */}
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="flex flex-col items-center gap-3">
            <Zap className="text-[var(--accent-cyan)] animate-pulse" size={48} fill="#00FFCC" />
            <p className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Scanning Venues...</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="absolute top-8 inset-x-0 flex justify-center z-10 px-6">
        <div className="bg-black/70 backdrop-blur-xl px-5 py-3 rounded-full border border-white/10 flex items-center gap-4 shadow-2xl">
          <Link href="/" className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors">
            <ArrowLeft size={16} />
          </Link>
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-[var(--accent-cyan)] fill-[var(--accent-cyan)]" />
            <p className="text-xs font-black uppercase tracking-[0.15em]">Live Heatmap</p>
          </div>
          <div className="w-px h-4 bg-white/10" />
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-bold text-gray-400">
              {venuePins.length} venues · {eventCount} events
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Sheet */}
      <AnimatePresence>
        {selectedVenue && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVenue(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-20"
            />
            
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 200 }}
              className="absolute bottom-0 inset-x-0 z-30 bg-[#0a0a0a] rounded-t-[2.5rem] border-t border-white/10 shadow-[0_-20px_50px_rgba(0,0,0,0.8)] max-h-[80vh] overflow-y-auto"
              drag="y"
              dragConstraints={{ top: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100) setSelectedVenue(null);
              }}
            >
              {/* Handle */}
              <div className="sticky top-0 bg-[#0a0a0a]/90 backdrop-blur-md pt-4 pb-2 px-8 z-10">
                <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto" />
              </div>

              <div className="px-8 pb-10 space-y-6">
                {/* Venue Header */}
                <div className="flex justify-between items-start">
                  <div className="space-y-1.5">
                    <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none">{selectedVenue.name}</h2>
                    {selectedVenue.location && (
                      <p className="text-sm text-gray-500 font-medium flex items-center gap-1.5">
                        <MapPin size={12} className="text-[var(--accent-cyan)]" />
                        {selectedVenue.location}
                      </p>
                    )}
                  </div>
                  <button 
                    onClick={() => setSelectedVenue(null)}
                    className="p-2.5 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-center space-y-1">
                    <Clock size={18} className="text-[var(--accent-cyan)] mx-auto" />
                    <p className="text-lg font-black">{selectedVenue.avgWaitTime}m</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Wait</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-center space-y-1">
                    <Users size={18} className="text-[var(--accent-magenta)] mx-auto" />
                    <p className="text-lg font-black">{(selectedVenue.totalCrowdLevel * 100).toFixed(0)}%</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Crowd</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-center space-y-1">
                    <Ticket size={18} className="text-yellow-400 mx-auto" />
                    <p className="text-lg font-black text-yellow-400">${selectedVenue.lowestPrice}</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">From</p>
                  </div>
                </div>

                {/* Social Proof */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-xs font-bold text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/5 p-3 rounded-2xl border border-[var(--accent-cyan)]/20">
                    <Users size={14} />
                    <span>{Math.floor(Math.random() * 50) + 20} people checked in recently</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold text-yellow-400 bg-yellow-400/5 p-3 rounded-2xl border border-yellow-400/20">
                    <Zap size={14} fill="currentColor" />
                    <span>{Math.floor(Math.random() * 10) + 5} people skipped the line tonight</span>
                  </div>
                </div>

                {/* Events List */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 flex items-center gap-2">
                    <Flame size={12} className="text-rose-400" />
                    {selectedVenue.events.length} Event{selectedVenue.events.length > 1 ? 's' : ''} at this venue
                  </h3>
                  
                  {selectedVenue.events.map((event) => {
                    const isMonroe = selectedVenue.name === 'Monroe SF';
                    const eventHref = isMonroe ? '/monroe' : `/events/${event.slug || event.eventId}`;
                    const eventDate = event.date ? new Date(event.date) : null;
                    const dateStr = eventDate
                      ? eventDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                      : '';

                    return (
                      <Link
                        key={event.eventId}
                        href={eventHref}
                        className="group flex items-center gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.08] hover:border-[var(--accent-cyan)]/30 transition-all active:scale-[0.98]"
                      >
                        <div className="w-12 h-12 rounded-xl bg-[var(--accent-cyan)]/10 flex items-center justify-center shrink-0 group-hover:bg-[var(--accent-cyan)]/20 transition-colors">
                          <Zap size={18} className="text-[var(--accent-cyan)]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-white truncate group-hover:text-[var(--accent-cyan)] transition-colors">
                            {event.eventName}
                          </p>
                          <p className="text-xs text-gray-500 font-medium">
                            {dateStr} · {event.waitTimeMinutes}m wait
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-black text-[var(--accent-cyan)]">${event.fastLanePrice}</p>
                          <p className="text-[9px] font-black uppercase tracking-widest text-gray-600">Skip Line</p>
                        </div>
                        <ChevronRight size={16} className="text-gray-700 group-hover:text-[var(--accent-cyan)] shrink-0 transition-colors" />
                      </Link>
                    );
                  })}
                </div>

                {/* Primary CTA — link to first/next event */}
                {selectedVenue.events.length > 0 && (() => {
                  const firstEvent = selectedVenue.events[0];
                  const isMonroe = selectedVenue.name === 'Monroe SF';
                  const ctaHref = isMonroe ? '/monroe' : `/events/${firstEvent.slug || firstEvent.eventId}`;
                  
                  return (
                    <Link 
                      href={ctaHref}
                      className="group relative flex items-center justify-between bg-[var(--accent-cyan)] text-black p-5 rounded-[2rem] font-black uppercase italic tracking-tighter text-lg overflow-hidden hover:scale-[1.02] active:scale-95 transition-all shadow-[0_20px_40px_rgba(0,255,204,0.3)]"
                    >
                      <div className="relative z-10 flex items-center gap-3">
                        <Zap size={22} fill="black" />
                        <span>Skip the Line — From ${selectedVenue.lowestPrice}</span>
                      </div>
                      <ArrowRight size={22} className="relative z-10 group-hover:translate-x-2 transition-transform" />
                      
                      {/* Shine Effect */}
                      <motion.div 
                        animate={{ x: ["-100%", "200%"] }}
                        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                        className="absolute inset-y-0 w-24 bg-white/30 skew-x-12"
                      />
                    </Link>
                  );
                })()}
                
                <p className="text-[10px] text-center text-gray-600 font-bold uppercase tracking-[0.15em]">
                  Guarantee your entry instantly with Nightflow
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating back button */}
      <div className="absolute left-6 bottom-8 z-10">
        <Link 
          href="/"
          className="flex items-center gap-2 px-5 py-3 bg-black/70 backdrop-blur-xl text-white rounded-full border border-white/10 shadow-2xl hover:border-[var(--accent-cyan)]/50 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} />
          <span className="text-xs font-black uppercase tracking-widest">Back</span>
        </Link>
      </div>
    </div>
  );
}
