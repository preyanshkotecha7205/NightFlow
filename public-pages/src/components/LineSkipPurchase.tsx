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
    <div className="p-6 rounded-3xl bg-white/5 border border-white/10 animate-pulse">
      <div className="h-4 w-24 bg-white/10 rounded mb-4" />
      <div className="h-8 w-48 bg-white/10 rounded" />
    </div>
  );

  if (!stats) return null;

  if (purchaseResult) {
    return (
      <div className="p-8 rounded-3xl bg-[var(--accent-cyan)] text-black border border-[var(--accent-cyan)] shadow-[0_0_40px_rgba(0,255,204,0.3)] text-center space-y-6 animate-in zoom-in-95 duration-300">
        <div className="text-4xl">⚡</div>
        <h3 className="text-3xl font-black uppercase italic leading-none">You're in the Fast Lane!</h3>
        <p className="font-bold">Show this QR code at the door to skip the line.</p>
        
        <div className="bg-white p-4 rounded-2xl inline-block shadow-xl">
           {/* In a real app, this would be a proper QR code component */}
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
    <div className="p-8 rounded-3xl bg-[var(--card-bg)] border border-white/10 space-y-6">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <p className="text-xs font-black uppercase tracking-widest text-gray-500">Live Status</p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
            <span className="text-2xl font-black uppercase italic">The Line is {stats.waitTime}m</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-black uppercase tracking-widest text-gray-500 italic">Fast Lane</p>
          <p className="text-3xl font-black text-[var(--accent-cyan)] leading-none">${stats.lineSkipPrice}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
          <p className="text-[10px] font-bold uppercase text-gray-500">Capacity</p>
          <p className="text-xl font-black tracking-tight">{stats.capacity}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
          <p className="text-[10px] font-bold uppercase text-gray-500">Entry Velocity</p>
          <p className="text-xl font-black tracking-tight">{stats.checkInsPerMinute}/min</p>
        </div>
      </div>

      <button 
        onClick={handlePurchase}
        disabled={purchasing}
        className="w-full py-5 rounded-2xl bg-[var(--accent-cyan)] text-black font-black text-xl uppercase italic tracking-tight hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_10px_30px_rgba(0,255,204,0.2)] disabled:opacity-50 disabled:hover:scale-100"
      >
        {purchasing ? "Processing..." : "Skip the Line ⚡"}
      </button>

      <p className="text-[10px] text-center text-gray-500 font-bold uppercase tracking-widest">
        Purchase instant skip-the-line access for {eventName}
      </p>
    </div>
  );
}
