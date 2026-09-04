"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import { MagnifyingGlass, Bell } from "@phosphor-icons/react";

export function AdminHeader() {
  const pathname = usePathname();
  const { language, setLanguage } = useLanguage();
  const [showNotifications, setShowNotifications] = useState(false);

  const getPageTitle = () => {
    const segments = pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const key = (!last || last === "dashboard" || last === "admin") ? "dashboard" : last;
    
    // Check if it's a UUID (detail page)
    if (key.length === 36 && key.includes("-")) {
      return language === "EN" ? "Details" : "ዝርዝሮች";
    }

    const titleMap: Record<string, { EN: string, AM: string }> = {
      dashboard: { EN: "Dashboard", AM: "ዳሽቦርድ" },
      groups: { EN: "Groups", AM: "ቡድኖች" },
      members: { EN: "Members", AM: "አባላት" },
      meetings: { EN: "Meetings", AM: "ስብሰባዎች" },
      schedules: { EN: "Schedules", AM: "መርሐ ግብር" },
      analytics: { EN: "Analytics", AM: "ትንታኔ" },
      audit: { EN: "Audit Log", AM: "የኦዲት መዝገብ" },
      settings: { EN: "Settings", AM: "ቅንብሮች" },
    };

    return titleMap[key]?.[language] || (key.charAt(0).toUpperCase() + key.slice(1).replace(/-/g, " "));
  };

  return (
    <header className="h-16 border-b border-gs-border bg-gs-surface sticky top-0 z-20 px-8 flex items-center justify-between shrink-0 shadow-sm">
      {/* Left: Page title */}
      <div className="flex items-center gap-2 min-w-[200px]">
        <h1 className="text-[18px] font-semibold text-gs-text-primary tracking-tight font-benaiah">
          {getPageTitle()}
        </h1>
      </div>

      {/* Center: Command search */}
      <div className="hidden lg:flex items-center justify-center flex-1 max-w-xl mx-8">
        <div className="relative w-full max-w-md group">
          <MagnifyingGlass
            size={16}
            weight="bold"
            className="text-gs-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none group-focus-within:text-gs-blue transition-colors"
          />
          <input
            type="text"
            placeholder="Search groups, members, meetings..."
            className="w-full h-9 pl-9 pr-12 text-[13px] bg-gs-bg text-gs-text-primary placeholder:text-gs-text-tertiary rounded-md border border-gs-border focus:border-gs-blue/40 focus:bg-gs-surface focus:ring-2 focus:ring-gs-blue/10 transition-all outline-none shadow-sm"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] text-gs-text-tertiary font-mono bg-gs-surface border border-gs-border shadow-sm">
            ⌘K
          </div>
        </div>
      </div>

      {/* Right: Language + Notifications + Profile */}
      <div className="flex items-center gap-6 shrink-0">
        
        {/* Language Toggle */}
        <div className="flex items-center bg-gs-bg rounded-md p-0.5 border border-gs-border shadow-sm">
          <button
            onClick={() => setLanguage("EN")}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
              language === "EN" 
                ? "bg-gs-surface text-gs-blue shadow-sm" 
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage("AM")}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm transition-colors font-hibur ${
              language === "AM" 
                ? "bg-gs-surface text-gs-blue shadow-sm" 
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            አማ
          </button>
        </div>

        {/* Notification Bell */}
        <button
          className="relative text-gs-text-tertiary hover:text-gs-text-primary transition-colors"
          aria-label="Notifications"
        >
          <Bell size={20} weight="regular" />
          <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-gs-blue border border-gs-surface" />
        </button>

        {/* Profile */}
        <button className="w-8 h-8 rounded-full bg-gs-blue text-white flex items-center justify-center text-[11px] font-bold shadow-sm">
          A
        </button>
      </div>
    </header>
  );
}
