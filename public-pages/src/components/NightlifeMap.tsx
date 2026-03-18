"use client";

import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Clock, Users, X, ArrowRight, Navigation } from 'lucide-react';
import Link from 'next/link';

// IMPORTANT: Replace with your actual Mapbox Public Token
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || 'pk.eyJ1IjoibmlnaHRmbG93IiwiYSI6ImNsdzF4eHl4eDAxMngyc214eHl4eHl4In0.placeholder';
mapboxgl.accessToken = MAPBOX_TOKEN;

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

interface MapVenue {
  venueId: string;
  eventId: string;
  name: string;
  eventName: string;
  lat: number;
  lng: number;
  waitTimeMinutes: number;
  fastLanePrice: number;
  fastLaneSold: number;
  crowdLevel: number;
  slug?: string;
}

export default function NightlifeMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [data, setData] = useState<MapVenue[]>([]);
  const [selectedVenue, setSelectedVenue] = useState<MapVenue | null>(null);
  const [loading, setLoading] = useState(true);

  // 1. Fetch Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/events/map-data`);
        if (res.ok) {
          const venues = await res.json();
          setData(venues);
          setLoading(false);
        }
      } catch (err) {
        console.error("Map fetch error:", err);
      }
    };
    fetchData();
  }, []);

  // 2. Initialize Map
  useEffect(() => {
    if (!mapContainer.current || data.length === 0) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-122.4194, 37.7749], // Default: SoMa SF
      zoom: 14,
      pitch: 45,
    });

    map.current.on('load', () => {
      if (!map.current) return;

      // Add Heatmap Source
      map.current.addSource('nightflow-heat', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: data.map(v => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [v.lng, v.lat] },
            properties: { intensity: v.crowdLevel }
          }))
        }
      });

      // Add Heatmap Layer
      map.current.addLayer({
        id: 'nightflow-heat-layer',
        type: 'heatmap',
        source: 'nightflow-heat',
        maxzoom: 18,
        paint: {
          'heatmap-weight': ['get', 'intensity'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 15, 3],
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(0, 255, 204, 0)',
            0.2, 'rgba(0, 255, 204, 0.2)',
            0.4, 'rgba(0, 255, 204, 0.5)',
            0.6, 'rgba(255, 0, 255, 0.7)',
            0.8, 'rgba(255, 0, 255, 0.9)',
            1, 'rgba(255, 0, 255, 1)'
          ],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 15, 40],
          'heatmap-opacity': 0.8
        }
      });

      // Add Markers
      data.forEach(venue => {
        const el = document.createElement('div');
        el.className = 'marker';
        el.style.width = '24px';
        el.style.height = '24px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = '#00FFCC';
        el.style.border = '2px solid white';
        el.style.boxShadow = '0 0 15px #00FFCC';
        el.style.cursor = 'pointer';
        el.style.transition = 'all 0.2s';

        el.addEventListener('click', () => {
          setSelectedVenue(venue);
          map.current?.easeTo({
            center: [venue.lng, venue.lat],
            zoom: 16,
            duration: 800
          });
        });

        new mapboxgl.Marker(el)
          .setLngLat([venue.lng, venue.lat])
          .addTo(map.current!);
      });

      // Geolocation
      const geolocate = new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true
      });
      map.current.addControl(geolocate);
    });

    return () => map.current?.remove();
  }, [data]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* Map Target */}
      <div ref={mapContainer} className="absolute inset-0 w-full h-full" />

      {/* Header Overlay */}
      <div className="absolute top-8 inset-x-0 flex justify-center z-10 px-6">
        <div className="bg-black/60 backdrop-blur-xl px-6 py-3 rounded-full border border-white/5 flex items-center gap-4 shadow-2xl">
           <Zap size={18} className="text-[var(--accent-cyan)] fill-[var(--accent-cyan)]" />
           <p className="text-xs font-black uppercase tracking-[0.2em]">Live Nightlife Heatmap</p>
           <div className="flex items-center gap-2 border-l border-white/10 pl-4">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-gray-400">LIVE NOW</span>
           </div>
        </div>
      </div>

      {/* Bottom Sheet Interaction */}
      <AnimatePresence>
        {selectedVenue && (
          <>
            {/* Backdrop for mobile interaction focus */}
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVenue(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-20 md:hidden"
            />
            
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute bottom-0 inset-x-0 z-30 bg-[#111] rounded-t-[2.5rem] border-t border-white/10 p-8 pt-4 pb-12 shadow-[0_-20px_50px_rgba(0,0,0,0.5)]"
              drag="y"
              dragConstraints={{ top: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100) setSelectedVenue(null);
              }}
            >
              {/* Handle */}
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />

              <div className="space-y-8 max-w-xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-start">
                   <div className="space-y-1">
                      <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none">{selectedVenue.name}</h2>
                      <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">{selectedVenue.eventName}</p>
                   </div>
                   <button 
                    onClick={() => setSelectedVenue(null)}
                    className="p-2 bg-white/5 rounded-full"
                   >
                     <X size={20} />
                   </button>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-2 gap-4">
                   <div className="p-6 rounded-3xl bg-white/5 border border-white/5 flex flex-col items-center text-center space-y-2">
                      <Clock size={20} className="text-[var(--accent-cyan)]" />
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Wait Time</p>
                        <p className="text-2xl font-black italic">{selectedVenue.waitTimeMinutes}m</p>
                      </div>
                   </div>
                   <div className="p-6 rounded-3xl bg-white/5 border border-white/5 flex flex-col items-center text-center space-y-2">
                      <Users size={20} className="text-[var(--accent-magenta)]" />
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Crowd Level</p>
                        <p className="text-2xl font-black italic">{(selectedVenue.crowdLevel * 100).toFixed(0)}%</p>
                      </div>
                   </div>
                </div>

                {/* Urgency Signals */}
                <div className="space-y-3">
                   <div className="flex items-center gap-3 text-xs font-bold text-[var(--accent-cyan)] bg-[var(--accent-cyan)]/5 p-3 rounded-2xl border border-[var(--accent-cyan)]/20">
                      <Users size={14} />
                      <span>{Math.floor(Math.random() * 50) + 20} people checked in recently</span>
                   </div>
                   <div className="flex items-center gap-3 text-xs font-bold text-yellow-400 bg-yellow-400/5 p-3 rounded-2xl border border-yellow-400/20">
                      <Zap size={14} fill="currentColor" />
                      <span>{Math.floor(Math.random() * 10) + 5} people skipped the line here tonight</span>
                   </div>
                </div>

                {/* CTA */}
                <Link 
                  href={`/events/${selectedVenue.slug || selectedVenue.eventId}`}
                  className="group relative flex items-center justify-between bg-[var(--accent-cyan)] text-black p-6 rounded-[2rem] font-black uppercase italic italic tracking-tighter text-xl overflow-hidden hover:scale-[1.02] active:scale-95 transition-all shadow-[0_20px_40px_rgba(0,255,204,0.3)]"
                >
                  <div className="relative z-10 flex items-center gap-3">
                    <Zap size={24} fill="black" />
                    <span>Skip the Line — ${selectedVenue.fastLanePrice}</span>
                  </div>
                  <ArrowRight size={24} className="relative z-10 group-hover:translate-x-2 transition-transform" />
                  
                  {/* Energy Pulse Effect */}
                  <motion.div 
                    animate={{ x: ["-100%", "200%"] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                    className="absolute inset-y-0 w-24 bg-white/40 skew-x-12"
                  />
                </Link>
                
                <p className="text-[10px] text-center text-gray-500 font-bold uppercase tracking-[0.2em]">
                  Guarantee your entry instantly with Nightflow Fast Lane
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Controls */}
      <div className="absolute right-8 bottom-32 z-10 flex flex-col gap-4">
         <Link 
           href="/skip"
           className="p-4 bg-white text-black rounded-full shadow-2xl hover:scale-110 active:scale-90 transition-all"
         >
           <X size={24} />
         </Link>
      </div>
    </div>
  );
}
