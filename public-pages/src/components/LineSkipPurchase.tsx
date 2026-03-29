"use client";

import { useEffect, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://nightflow-api.vercel.app";

interface LineSkipPurchaseProps {
  eventId: string;
  eventName: string;
}

export default function LineSkipPurchase({ eventId, eventName }: LineSkipPurchaseProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [purchaseResult, setPurchaseResult] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/line-skip/status/${eventId}`);
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [eventId]);

  const handlePurchase = async () => {
    setPurchasing(true);
    setPurchaseResult(null);

    try {
      // Check if this is a demo event (monroe-event-demo)
      const isDemo = eventId === 'monroe-event-demo' || eventName.toLowerCase().includes('monroe') && eventName.toLowerCase().includes('demo');
      
      if (isDemo) {
        const res = await fetch(`${API_BASE_URL}/demo/create-pass`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });

        if (res.ok) {
          const data = await res.json();
          // Redirect to the pass page for the frictionless experience
          window.location.href = `/pass/${data.passId}`;
          return;
        }
      }

      // Standard Purchase Flow
      const res = await fetch(`${API_BASE_URL}/fast-lane/${eventId}/fast-lane-purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "customer-placeholder-id", // In real use, this would be the logged-in user
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          // Redirect to Stripe
          window.location.href = data.url;
        } else {
          alert("Error: Checkout URL not provided.");
        }
      } else {
        const error = await res.json();
        alert(error.error || "Purchase failed");
      }
    } catch (error) {
      console.error("Purchase error:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) return (
    <div className="p-6 rounded-3xl bg-[#141414] border border-white/5 animate-pulse flex justify-between items-center">
      <div className="space-y-2 w-1/2">
         <div className="h-5 bg-white/10 rounded w-full" />
         <div className="h-4 bg-white/5 rounded w-2/3" />
      </div>
      <div className="h-8 w-16 bg-white/10 rounded" />
    </div>
  );

  if (!stats) return null;

  if (purchaseResult) {
    return (
      <div className="p-8 rounded-3xl bg-[var(--accent-cyan)] text-black border border-[var(--accent-cyan)] shadow-[0_0_40px_rgba(0,255,204,0.3)] text-center space-y-6 animate-in zoom-in-95 duration-300">
        <div className="text-4xl">⚡</div>
        <h3 className="text-3xl font-black uppercase leading-none">You're in the Fast Lane!</h3>
        <p className="font-bold">Show this QR code at the door to skip the line.</p>
        
        <div className="bg-white p-4 rounded-2xl inline-block shadow-xl">
           <div className="w-48 h-48 bg-zinc-100 flex items-center justify-center border-4 border-black">
              <span className="text-[8px] font-mono break-all px-4 text-center">{purchaseResult.qrCode}</span>
           </div>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-black uppercase tracking-widest opacity-60">Pass ID</p>
          <p className="font-mono text-xs">{purchaseResult.passId}</p>
        </div>

        <button 
          onClick={() => setPurchaseResult(null)}
          className="text-xs font-bold uppercase tracking-widest hover:underline"
        >
          Close & Return
        </button>
      </div>
    );
  }

  return (
    <div className="group relative flex flex-col p-6 rounded-3xl bg-[#141414] border border-white/5 hover:border-[var(--accent-cyan)]/30 hover:bg-[#1a1a1a] transition-all overflow-hidden gap-4">
      <div className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-cyan)] opacity-0 group-hover:opacity-100 transition-opacity" />
      
      {/* Top LineSkip Card Info */}
      <div className="flex justify-between items-center cursor-pointer">
         <div className="space-y-1 w-2/3">
           <p className="font-bold text-lg text-white flex items-center gap-2">
             LineSkip Pass
             <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
           </p>
           <p className="text-sm font-medium text-gray-500">Wait: {stats.waitTime}m • {stats.capacity} Capacity</p>
         </div>
         <p className="text-2xl font-black text-white">${stats.lineSkipPrice}</p>
      </div>

      {/* Button to purchase */}
      <div className="pt-2 border-t border-white/5">
         <button 
           onClick={handlePurchase}
           disabled={purchasing}
           className="w-full py-3 rounded-xl bg-white/5 text-[var(--accent-cyan)] font-bold text-sm uppercase tracking-wide hover:bg-[var(--accent-cyan)] hover:text-black transition-all disabled:opacity-50"
         >
           {purchasing ? "Processing..." : "Get LineSkip ⚡"}
         </button>
      </div>
    </div>
  );
}
