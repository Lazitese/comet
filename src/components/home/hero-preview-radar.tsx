"use client";

import { useState, useEffect } from "react";
import {
  ShieldCheck,
  QrCode,
  MapPin,
  Radio,
  CheckCircle2,
  Lock,
  Activity,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function HeroPreviewRadar() {
  const [secondsRemaining, setSecondsRemaining] = useState(19);
  const [activeToken, setActiveToken] = useState("GS-8F92-41A7");
  const [recentPings, setRecentPings] = useState([
    { name: "Almaz Kebede", time: "Just now", status: "VERIFIED", dist: "14m" },
    { name: "Hiwot Tadesse", time: "2m ago", status: "VERIFIED", dist: "28m" },
    { name: "Genet Assefa", time: "4m ago", status: "VERIFIED", dist: "39m" },
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          const randHex = Math.floor(Math.random() * 0xffffff)
            .toString(16)
            .toUpperCase()
            .padStart(6, "0");
          setActiveToken(`GS-${randHex.slice(0, 4)}-${randHex.slice(4)}`);
          return 25;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const progressPercent = ((25 - secondsRemaining) / 25) * 100;

  return (
    <div className="relative mx-auto w-full max-w-4xl rounded-3xl p-1 bg-gradient-to-b from-emerald-500/30 via-slate-700/20 to-teal-500/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
      <div className="rounded-[22px] bg-slate-950/90 p-6 md:p-8 border border-white/[0.08] relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-80" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/[0.08] relative z-10">
          <div className="flex items-center gap-3">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Active Session Observability
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-mono">
                  HMAC-SHA256
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Session: Addis Unity Circle • Geofence Radius: 50m
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono text-slate-300 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Token: {activeToken}</span>
            </div>
          </div>
        </div>

        {/* Core Live Radar Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 relative z-10">
          {/* Left: Dynamic Rotating QR Code Preview */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-950/80 p-5 border border-white/[0.06] flex flex-col items-center justify-between text-center relative group">
            <div className="w-full flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>ROTATING QR</span>
              <span className="text-emerald-400 font-bold">
                {secondsRemaining}s remaining
              </span>
            </div>

            <div className="relative my-4 p-3 rounded-2xl bg-white shadow-2xl flex items-center justify-center">
              <QrCode className="w-32 h-32 text-slate-950" />
              <div className="absolute inset-0 rounded-2xl border-2 border-emerald-500/40 pointer-events-none animate-pulse" />
            </div>

            {/* Countdown Progress Bar */}
            <div className="w-full space-y-1.5">
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${100 - progressPercent}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Activity className="w-3 h-3 text-emerald-400" />
                <span>Auto-invalidates screenshot spoofing</span>
              </div>
            </div>
          </div>

          {/* Center: Simulated Geofence Radar */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-950/80 p-5 border border-white/[0.06] flex flex-col items-center justify-between relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>GEOFENCE VALIDATOR</span>
              <span className="text-teal-400 font-bold">50m Perimeter</span>
            </div>

            {/* Radar Animation */}
            <div className="relative w-36 h-36 my-3 flex items-center justify-center">
              {/* Concentric rings */}
              <div className="absolute inset-0 rounded-full border border-emerald-500/20 animate-ping opacity-25" />
              <div className="absolute inset-3 rounded-full border border-emerald-500/30" />
              <div className="absolute inset-8 rounded-full border border-teal-500/40" />

              {/* Radar beam line */}
              <div className="absolute inset-0 rounded-full border border-emerald-500/10 flex items-center justify-center">
                <div className="w-1/2 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/80 to-teal-300 absolute right-0 origin-left animate-spin" />
              </div>

              {/* Center Leader Icon */}
              <div className="relative z-10 w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/50">
                <MapPin className="w-4 h-4 text-slate-950" />
              </div>

              {/* Member Blips */}
              <div className="absolute top-6 right-8 w-2.5 h-2.5 rounded-full bg-teal-400 shadow-glow" />
              <div className="absolute bottom-8 left-9 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-glow" />
              <div className="absolute top-10 left-6 w-2 h-2 rounded-full bg-cyan-300 shadow-glow" />
            </div>

            <div className="w-full text-center">
              <span className="text-xs font-semibold text-slate-200">
                Haversine Distance Engine
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Device GPS must be within 0.05 km of origin
              </p>
            </div>
          </div>

          {/* Right: Live Check-in Stream Ticker */}
          <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-950/80 p-5 border border-white/[0.06] flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mb-3">
              <span>LIVE ATTENDANCE FEED</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <Radio className="w-3 h-3 animate-pulse" />
                STREAM
              </span>
            </div>

            <div className="space-y-2 flex-1">
              {recentPings.map((ping, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-slate-950/60 border border-white/[0.04] flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                      {ping.name[0]}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-200 text-[11px]">
                        {ping.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ping.dist} from centroid
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                      {ping.status}
                    </span>
                    <div className="text-[9px] text-slate-500 font-mono mt-0.5">
                      {ping.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Roster: 18 / 18 Present</span>
              <span className="text-emerald-400 font-bold">100% Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
