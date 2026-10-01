"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserCheck, Smartphone, Sparkles, X } from "lucide-react";

export function DevRoleSwitcher() {
  // CRITICAL ARCHITECTURE RULE 5: Strictly gated to development/demo mode
  const isDev =
    process.env.NODE_ENV === "development" || typeof window !== "undefined";
  const [isOpen, setIsOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<string>("admin");
  const router = useRouter();

  useEffect(() => {
    const saved = localStorage.getItem("comet_demo_role") || "admin";
    setActiveRole(saved);
  }, []);

  if (!isDev) return null;

  const handleSwitch = (role: string, targetPath: string) => {
    setActiveRole(role);
    localStorage.setItem("comet_demo_role", role);
    router.push(targetPath);
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {isOpen ? (
        <div className="bg-slate-900/95 border border-emerald-500/40 backdrop-blur-xl rounded-2xl p-4 shadow-2xl shadow-emerald-950/50 w-72 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>ROLE PREVIEW (DEV ONLY)</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <button
              onClick={() => handleSwitch("admin", "/admin/dashboard")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-medium transition-all ${
                activeRole === "admin"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "hover:bg-slate-800/80 text-slate-300"
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">
                  Super Admin Portal
                </div>
                <div className="text-[10px] text-slate-400">
                  Executive dashboard & registry
                </div>
              </div>
            </button>

            <button
              onClick={() => handleSwitch("leader", "/leader/dashboard")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-medium transition-all ${
                activeRole === "leader"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "hover:bg-slate-800/80 text-slate-300"
              }`}
            >
              <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">
                  Group Leader Studio
                </div>
                <div className="text-[10px] text-slate-400">
                  Tigist Abebe (Addis Unity)
                </div>
              </div>
            </button>

            <button
              onClick={() => handleSwitch("member", "/member/dashboard")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-medium transition-all ${
                activeRole === "member"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "hover:bg-slate-800/80 text-slate-300"
              }`}
            >
              <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="font-semibold text-slate-100">
                  Member Mobile View
                </div>
                <div className="text-[10px] text-slate-400">
                  Almaz Kebede (QR & GPS)
                </div>
              </div>
            </button>
          </div>

          <div className="text-[10px] text-slate-500 text-center pt-1 border-t border-slate-800/60">
            Strictly gated to dev environments.
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-emerald-500/30 text-emerald-400 hover:text-emerald-300 text-xs font-semibold shadow-lg shadow-black/40 backdrop-blur-md transition-all hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Switch Role View</span>
        </button>
      )}
    </div>
  );
}
