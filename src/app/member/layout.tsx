import Link from "next/link";
import { Smartphone, ArrowLeft, QrCode, Home, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between max-w-md mx-auto border-x border-white/[0.08] shadow-[0_0_50px_rgba(0,0,0,0.8)] relative selection:bg-blue-500/30 selection:text-blue-200">
      {/* Ambient background glows */}
      <div className="fixed inset-0 bg-mesh-grid opacity-20 pointer-events-none" />
      <div className="fixed -top-40 left-1/2 -translate-x-1/2 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Member Top Bar */}
      <header className="border-b border-white/[0.08] bg-slate-950/80 backdrop-blur-xl sticky top-0 z-30 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-blue-500 to-cyan-400 p-0.5 flex items-center justify-center glow-blue">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Smartphone className="w-4 h-4 text-blue-400 stroke-[2.5]" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-white font-mono tracking-tight text-sm">
                Women&apos;s Wing MEMBER
              </span>
              <Badge
                variant="outline"
                className="text-[9px] px-1 py-0 border-blue-500/30 text-blue-300 font-mono"
              >
                APP
              </Badge>
            </div>
          </div>
        </div>

        <Link
          href="/"
          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] text-slate-300 text-xs transition-colors"
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Menu</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 space-y-5 overflow-y-auto relative z-10">
        {children}
      </main>

      {/* Bottom Tab Navigation Dock */}
      <nav className="border-t border-white/[0.08] bg-slate-950/85 backdrop-blur-xl sticky bottom-0 z-30 px-6 py-2.5 flex items-center justify-around">
        <Link
          href="/member/dashboard"
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors"
        >
          <Home className="w-4 h-4" />
          <span className="text-[10px] font-medium">Home</span>
        </Link>

        <Link
          href="/member/scan"
          className="flex flex-col items-center -mt-5 bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 p-3.5 rounded-full shadow-[0_0_25px_rgba(16,185,129,0.5)] font-bold hover:scale-105 active:scale-95 transition-all"
        >
          <QrCode className="w-5 h-5 stroke-[2.5]" />
        </Link>

        <Link
          href="/member/history"
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-white transition-colors"
        >
          <History className="w-4 h-4" />
          <span className="text-[10px] font-medium">History</span>
        </Link>
      </nav>
    </div>
  );
}
