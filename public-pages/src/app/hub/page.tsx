"use client";

import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, ScanLine, Smartphone, LogOut, ShieldCheck, UserRound, Ticket } from 'lucide-react';
import { clearPublicSession, isPublicStaffUser, readPublicSession } from '@/lib/session';

const DEMO_ACCOUNTS = [
  { label: 'Guest Demo', email: 'demo-user@nightflow.app', password: 'nightflow123', role: 'CUSTOMER' },
  { label: 'Owner Demo', email: 'owner@thegrandsf.com', password: 'nightflow123', role: 'VENUE_OWNER' },
  { label: 'Admin Demo', email: 'admin@nightflow.app', password: 'nightflow123', role: 'ADMIN' },
];

export default function HubPage() {
  const session = readPublicSession();
  const user = session?.user || null;

  return (
    <div className="min-h-screen bg-black text-white px-6 pt-12 pb-12 selection:bg-[var(--accent-cyan)] selection:text-black">
      <div className="max-w-md mx-auto space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
            <ShieldCheck size={14} className="text-[var(--accent-cyan)]" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
              Demo Control Center
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl font-black tracking-tighter uppercase italic leading-none">
              Night<span className="text-[var(--accent-cyan)]">flow</span> Access
            </h1>
            <p className="text-gray-500 font-medium tracking-tight">
              Use this screen to jump between the three presentation flows: owner dashboard, guest discovery, and entry scanner.
            </p>
          </div>
        </header>

        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
          {user ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Signed in</p>
                  <p className="mt-1 text-lg font-black text-white">{user.email}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-widest text-[var(--accent-cyan)]">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearPublicSession();
                    window.location.href = '/login';
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>

              {!isPublicStaffUser(user.role) ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                  Guest account is active. Discovery and pass screens are ready; scanner and owner dashboard are still available as separate demo paths.
                </div>
              ) : (
                <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
                  Staff account is active. You can show venue analytics and then jump straight into scanning.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Session</p>
              <p className="text-sm text-gray-300">No active session yet. Sign in with one of the demo accounts below before presenting protected surfaces.</p>
              <Link href="/login" className="inline-flex items-center justify-center rounded-full bg-[var(--accent-cyan)] px-5 py-3 text-sm font-black uppercase tracking-widest text-black">
                Open Login
              </Link>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <AccessCard
            title="Owner Dashboard"
            desc="Venue metrics, event ops, and business performance"
            href="/dashboard"
            icon={<LayoutDashboard color="#00FFCC" size={26} />}
          />
          <AccessCard
            title="Guest Discovery"
            desc="Browse events, open details, and show the consumer experience"
            href="/"
            icon={<Smartphone color="#000" size={26} />}
            bright
          />
          <AccessCard
            title="Ticket Scanner"
            desc="Scan or manually verify passes at the door"
            href="/scanner"
            icon={<ScanLine color="#818cf8" size={26} />}
          />
        </section>

        <section className="space-y-3 rounded-[2rem] border border-white/10 bg-white/5 p-5">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Demo Credentials</p>
          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((account) => (
              <div key={account.email} className="rounded-2xl border border-white/10 bg-black/30 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-white">{account.label}</p>
                    <p className="mt-1 text-xs text-gray-400">{account.email}</p>
                  </div>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[var(--accent-cyan)]">
                    {account.role}
                  </span>
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-gray-300">
                  <Ticket size={13} className="text-gray-500" />
                  Password: <span className="font-black text-white">nightflow123</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AccessCard({
  title,
  desc,
  href,
  icon,
  bright = false,
}: {
  title: string;
  desc: string;
  href: string;
  icon: React.ReactNode;
  bright?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-5 rounded-[2rem] border px-5 py-5 transition-all active:scale-95 ${
        bright
          ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-black shadow-[0_18px_50px_rgba(0,255,204,0.25)]'
          : 'border-white/10 bg-white/5 text-white'
      }`}
    >
      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${bright ? 'bg-black/10' : 'bg-white/5'}`}>
        {icon}
      </div>
      <div className="flex-1">
        <h2 className={`text-lg font-black ${bright ? 'text-black' : 'text-white'}`}>{title}</h2>
        <p className={`text-sm ${bright ? 'text-black/60' : 'text-gray-500'}`}>{desc}</p>
      </div>
      <div className={`rounded-full px-4 py-1.5 text-[10px] font-black uppercase tracking-widest ${bright ? 'bg-black/10 text-black' : 'bg-white/10 text-[var(--accent-cyan)]'}`}>
        Open
      </div>
    </Link>
  );
}
