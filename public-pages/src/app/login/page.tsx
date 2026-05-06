"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, MapPin, Lock, Mail, ArrowRight } from 'lucide-react';
import { buildPublicApiUrl } from '@/lib/api';
import { persistPublicSession, type PublicAuthSession } from '@/lib/session';
const DEMO_ACCOUNTS = [
  { label: 'Guest Demo', email: 'demo-user@nightflow.app', password: 'nightflow123' },
  { label: 'Owner Demo', email: 'owner@thegrandsf.com', password: 'nightflow123' },
  { label: 'Admin Demo', email: 'admin@nightflow.app', password: 'nightflow123' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'login' | 'location'>('login');
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const body = isLogin 
        ? JSON.stringify({ email, password })
        : JSON.stringify({ email, password, name: email.split('@')[0], role: email.includes('admin@nightflow') ? 'ADMIN' : 'CUSTOMER' });

      const res = await fetch(buildPublicApiUrl(endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body,
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      if (data.token && data.user?.id) {
        persistPublicSession(data as PublicAuthSession);
      }

      // Route based on role
      setLoading(false);
      if (isLogin) {
        router.push('/hub');
        return;
      }

      if (data.user?.role === 'ADMIN' || data.user?.role === 'VENUE_OWNER') {
        router.push('/hub');
        return;
      }

      setStep('location');
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleShareLocation = () => {
    setLoading(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const res = await fetch(buildPublicApiUrl(`/events/closest?lat=${latitude}&lng=${longitude}`));
            if (res.ok) {
              const data = await res.json();
              if (data.event) {
                // Route to the closest party
                router.push(data.event.slug ? `/events/${data.event.slug}` : '/monroe');
              } else {
                router.push('/');
              }
            } else {
              router.push('/');
            }
          } catch (e) {
            console.error(e);
            router.push('/');
          }
        },
        (error) => {
          console.error(error);
          router.push('/'); // Fallback if they deny permission locally
        }
      );
    } else {
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[150vw] md:w-[70vw] md:h-[70vw] bg-[var(--accent-cyan)]/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10 w-full max-w-sm">
        {step === 'login' ? (
          <div className="space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="text-center space-y-2">
              <Zap size={48} className="mx-auto text-[var(--accent-cyan)] mb-6" fill="currentColor" />
              <h1 className="text-4xl font-black uppercase italic tracking-tighter">Nightflow</h1>
              <p className="text-gray-500 font-bold text-xs uppercase tracking-widest">Connect to the night</p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                  <input 
                    type="text" 
                    required
                    placeholder="EMAIL ADDRESS"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white font-bold uppercase tracking-widest text-xs outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                  <input 
                    type="password" 
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="PASSWORD"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white font-bold uppercase tracking-widest text-xs outline-none focus:border-[var(--accent-cyan)]/50 transition-colors"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-red-500 text-xs font-bold text-center uppercase tracking-wider">{errorMsg}</p>
              )}

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-[var(--accent-cyan)] text-black py-4 rounded-2xl font-black uppercase italic tracking-tighter text-xl hover:bg-[#00CCAA] transition-colors mt-4 shadow-[0_0_30px_rgba(0,255,204,0.3)] disabled:opacity-50"
              >
                {loading ? 'PROCESSING...' : isLogin ? 'LOG IN' : 'CREATE ACCOUNT'}
              </button>
            </form>

            <button 
              onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }}
              className="w-full text-center text-[10px] uppercase tracking-widest text-gray-400 font-bold hover:text-white transition-colors"
            >
               {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
            </button>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <p className="text-center text-[10px] uppercase tracking-[0.2em] text-gray-500 font-black">
                Demo Access
              </p>
              <div className="grid gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                      setIsLogin(true);
                      setErrorMsg('');
                    }}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left hover:border-[var(--accent-cyan)]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest text-white">{account.label}</p>
                        <p className="text-[11px] text-gray-500 font-medium">{account.email}</p>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-[var(--accent-cyan)]">
                        Use
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500 text-center p-8 bg-white/5 border border-white/10 rounded-[2.5rem] backdrop-blur-xl">
             <div className="w-24 h-24 bg-[var(--accent-cyan)]/10 rounded-full flex items-center justify-center mx-auto relative">
                <div className="absolute inset-0 border border-[var(--accent-cyan)] rounded-full animate-ping opacity-30" />
                <MapPin size={36} className="text-[var(--accent-cyan)]" />
             </div>
             
             <div className="space-y-3">
               <h2 className="text-3xl font-black uppercase italic tracking-tighter">Find Your Party</h2>
               <p className="text-gray-400 font-medium text-sm">Allow location access to instantly discover the hottest events nearest to you right now.</p>
             </div>

             <div className="pt-4 space-y-4">
                <button 
                  onClick={handleShareLocation}
                  disabled={loading}
                  className="w-full group bg-white text-black py-4 rounded-2xl font-black uppercase italic tracking-tighter text-lg active:scale-95 transition-all flex justify-center items-center gap-2"
                >
                  {loading ? 'Scanning Area...' : 'Share Location'}
                  {!loading && <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" color="#00FFCC" />}
                </button>
                
                <button 
                  onClick={() => router.push('/')}
                  className="text-[10px] w-full font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                >
                  Skip for now
                </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
