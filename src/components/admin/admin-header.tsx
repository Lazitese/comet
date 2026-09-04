"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Search, Bell, X } from "lucide-react";
import { format } from "date-fns";

const pageTitlesAm: Record<string, string> = {
  dashboard: "አጠቃላይ እይታ",
  groups: "ቡድኖች",
  members: "አባላት",
  meetings: "ስብሰባዎች",
  schedules: "መርሐግብር",
  analytics: "ትንታኔ",
  audit: "የኦዲት መዝገብ",
  settings: "ቅንብሮች",
};

export function AdminHeader() {
  const pathname = usePathname();
  const [showNotifications, setShowNotifications] = useState(false);

  const getPageInfo = () => {
    const segments = pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const key = (!last || last === "dashboard" || last === "admin") ? "dashboard" : last;
    
    // Check if it's a UUID (detail page)
    if (key.length === 36 && key.includes("-")) {
      const parent = segments[segments.length - 2];
      return {
        en: "Details",
        am: "ዝርዝሮች",
      };
    }

    return {
      en: key.charAt(0).toUpperCase() + key.slice(1).replace(/-/g, " "),
      am: pageTitlesAm[key] || "",
    };
  };

  const currentDate = format(new Date(), "EEE, MMM d");
  const { en: titleEn, am: titleAm } = getPageInfo();

  return (
    <header className="h-12 border-b border-gs-border bg-gs-sidebar sticky top-0 z-20 px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Page title */}
      <div className="flex items-baseline gap-2">
        <div className="text-sm font-medium text-gs-text-primary">
          {titleEn}
        </div>
        {titleAm && (
          <div className="text-[11px] font-hibur text-gs-text-tertiary hidden sm:block">
            {titleAm}
          </div>
        )}
      </div>

      {/* Center: Command search */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <Search
            className="w-3.5 h-3.5 text-gs-text-tertiary absolute left-3 top-[9px] pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="text"
            placeholder="Search groups, members, meetings..."
            className="w-full h-8 pl-9 pr-12 text-xs bg-gs-elevated text-gs-text-primary placeholder:text-gs-text-tertiary rounded-lg border border-gs-border focus:border-gs-blue/50 focus:ring-1 focus:ring-gs-blue/20 transition-all duration-150 outline-none"
            readOnly
          />
          <kbd className="absolute right-2.5 top-[7px] px-1.5 py-0.5 rounded text-[10px] text-gs-text-tertiary font-mono bg-gs-bg border border-gs-border">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Date + Notifications + Avatar */}
      <div className="flex items-center gap-3">
        <span className="hidden sm:block text-xs text-gs-text-tertiary font-medium">
          {currentDate}
        </span>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-1.5 rounded-md text-gs-text-tertiary hover:text-gs-text-secondary hover:bg-gs-elevated transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" strokeWidth={1.75} />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-gs-blue" />
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-gs-elevated border border-gs-border p-3 z-50 space-y-2 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-gs-border">
                  <span className="text-xs font-medium text-gs-text-primary">
                    Notifications
                  </span>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-gs-text-tertiary hover:text-gs-text-primary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs text-gs-text-tertiary py-4 text-center">
                  No new notifications
                </div>
              </div>
            </>
          )}
        </div>

        {/* Admin Avatar */}
        <div className="w-7 h-7 rounded-full bg-gs-elevated border border-gs-border flex items-center justify-center text-[10px] font-semibold text-gs-text-secondary">
          AD
        </div>
      </div>
    </header>
  );
}
