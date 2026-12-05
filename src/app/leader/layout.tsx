import Link from "next/link";
import { UserCheck, ArrowLeft, Radio, Home, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function LeaderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative selection:bg-amber-500/30 selection:text-amber-200">
      {/* Ambient background glows */}
      <div className="fixed inset-0 bg-mesh-grid opacity-20 pointer-events-none" />
      <div className="fixed -top-40 right-1/4 w-[500px] h-[300px] bg-amber-500/[0.06] rounded-full blur-3xl pointer-events-none" />

      {/* Leader Top Bar */}
      <header className="border-b border-white/[0.08] bg-slate-950/70 backdrop-blur-xl sticky top-0 z-30 px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/leader/dashboard" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 p-0.5 flex items-center justify-center glow-amber">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <UserCheck className="w-4 h-4 text-amber-400 stroke-[2.5]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-white font-mono tracking-tight text-sm">
                  Women&apos;s Wing LEADER
                </span>
                <Badge
                  variant="warning"
                  className="text-[9px] px-1.5 py-0 font-mono"
                >
                  STUDIO
                </Badge>
              </div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/[0.08] text-slate-300 text-xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </Link>
        </div>
      </header>

      {/* Main Leader Content */}
      <main className="flex-1 p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-6 relative z-10">
        {children}
      </main>
    </div>
  );
}
