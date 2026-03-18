"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Smartphone, Zap, ArrowDown } from 'lucide-react';

export default function VenueQRPoster() {
  const { id } = useParams();
  const [venue, setVenue] = useState<any>(null);

  useEffect(() => {
    // We'll fetch venue details to show the name
    const fetchVenue = async () => {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";
      try {
        const res = await fetch(`${API_BASE_URL}/venues/${id}`);
        if (res.ok) {
          const data = await res.json();
          setVenue(data);
        } else {
          setVenue({ name: "THE GRAND SF" });
        }
      } catch (e) {
        setVenue({ name: "THE GRAND SF" });
      }
    };
    fetchVenue();
  }, [id]);

  const skipUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://nightflow.app'}/skip?venueId=${id}`;

  return (
    <div className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-12 selection:bg-black selection:text-white print:p-0">
      <div className="max-w-3xl w-full border-[20px] border-black p-16 flex flex-col items-center text-center space-y-16 shadow-2xl overflow-hidden relative">
        
        {/* Decorative corner elements */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-black -translate-x-16 -translate-y-16 rotate-45" />
        <div className="absolute bottom-0 right-0 w-32 h-32 bg-black translate-x-16 translate-y-16 rotate-45" />

        <div className="space-y-4">
           <div className="bg-black text-white px-8 py-3 rounded-full inline-block">
              <p className="text-xl font-black uppercase tracking-[0.2em]">Nightflow</p>
           </div>
           <h1 className="text-7xl font-black italic tracking-tighter uppercase leading-none">
             Skip the <br /> Line
           </h1>
           <p className="text-2xl font-bold text-gray-400 uppercase tracking-widest leading-none">
             at {venue?.name || "THE VENUE"}
           </p>
        </div>

        <div className="relative group">
           <div className="absolute -inset-4 bg-emerald-500/10 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
           <div className="relative border-[3px] border-black p-10 rounded-[3rem] bg-white print:border-[1px]">
              <QRCodeSVG 
                value={skipUrl} 
                size={340}
                level="H"
                includeMargin={false}
              />
           </div>
           <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black text-white px-8 py-3 rounded-2xl flex items-center gap-3 whitespace-nowrap">
              <Smartphone size={24} />
              <p className="text-lg font-black uppercase italic tracking-tighter text-sm">Scan to Buy</p>
           </div>
        </div>

        <div className="space-y-8 max-w-md">
           <div className="flex flex-col items-center gap-2">
              <Zap size={32} fill="black" className="animate-bounce" />
              <p className="text-2xl font-black uppercase italic tracking-tighter">Enter Instantly</p>
           </div>
           <p className="text-gray-500 font-medium leading-relaxed">
             Open your camera or scan this code to see live wait times and purchase a Fast Lane pass.
           </p>
        </div>

        <div className="pt-12 border-t border-gray-100 w-full flex justify-between items-end">
           <div className="text-left space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Powered by</p>
              <p className="text-sm font-black italic uppercase tracking-tight">Nightflow Ops</p>
           </div>
           <div className="text-right">
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500 px-4 py-1 bg-emerald-50 rounded-full">✓ Verified Fast Lane</p>
           </div>
        </div>
      </div>

      <div className="mt-12 no-print">
         <button 
           onClick={() => window.print()}
           className="bg-black text-white px-10 py-4 rounded-2xl font-black uppercase italic tracking-widest text-sm hover:scale-105 active:scale-95 transition-all shadow-xl"
         >
           Print Poster
         </button>
      </div>

      <style jsx global>{`
        @media print {
          .no-print { display: none !important; }
          body { padding: 0; margin: 0; }
          @page { margin: 0; }
        }
      `}</style>
    </div>
  );
}
