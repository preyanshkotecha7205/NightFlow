"use client";

import dynamic from 'next/dynamic';
import React from 'react';
import { Zap } from 'lucide-react';

// Lazy load the map to avoid SSR issues with Mapbox GL
const NightlifeMap = dynamic(() => import('@/components/NightlifeMap'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-black flex items-center justify-center p-12">
      <div className="flex flex-col items-center gap-4">
        <Zap className="text-[var(--accent-cyan)] animate-pulse" size={48} fill="#00FFCC" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Initializing Live Radar...</p>
      </div>
    </div>
  )
});

export default function MapPage() {
  return (
    <main className="fixed inset-0 w-screen h-screen bg-black overflow-hidden">
      <NightlifeMap />
    </main>
  );
}
