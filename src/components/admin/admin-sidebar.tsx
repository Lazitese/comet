"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Building2,
  Calendar,
  FileCheck2,
  BarChart3,
  History,
  Settings,
  LogOut,
} from "lucide-react";

const navigationGroups = [
  {
    title: "WORKSPACE",
    titleAm: "የስራ ቦታ",
    items: [
      { name: "Overview", nameAm: "አጠቃላይ እይታ", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Groups", nameAm: "ቡድኖች", href: "/admin/groups", icon: Building2 },
      { name: "Members", nameAm: "አባላት", href: "/admin/members", icon: Users },
    ],
  },
  {
    title: "MEETINGS",
    titleAm: "ስብሰባዎች",
    items: [
      { name: "Meetings", nameAm: "ስብሰባዎች", href: "/admin/meetings", icon: FileCheck2 },
      { name: "Schedules", nameAm: "መርሐግብር", href: "/admin/schedules", icon: Calendar },
    ],
  },
  {
    title: "INSIGHTS",
    titleAm: "ግንዛቤዎች",
    items: [
      { name: "Analytics", nameAm: "ትንታኔ", href: "/admin/analytics", icon: BarChart3 },
      { name: "Audit Log", nameAm: "የኦዲት መዝገብ", href: "/admin/audit", icon: History },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-[232px] border-r border-gs-border bg-gs-sidebar flex flex-col justify-between shrink-0 hidden md:flex">
      <div className="flex flex-col flex-1">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-gs-border">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 group">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-gs-border shrink-0">
              <Image
                src="/images/prosperity-party-logo.jpg"
                alt="GovSync"
                width={32}
                height={32}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-gs-text-primary tracking-tight leading-tight">
                GOVSYNC
              </div>
              <div className="text-[9px] text-gs-text-tertiary font-hibur mt-0.5 leading-none">
                የብልጽግና ፓርቲ • አስተዳደራዊ
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="px-3 py-4 space-y-5 flex-1 overflow-y-auto">
          {navigationGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 pb-1 flex items-center justify-between">
                <span className="text-[10px] font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
                  {group.title}
                </span>
                <span className="text-[9px] font-hibur text-gs-text-tertiary opacity-70">
                  {group.titleAm}
                </span>
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-all duration-150 ${
                      active
                        ? "bg-gs-blue/10 border-l-2 border-gs-blue -ml-px"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-gs-blue" : "text-gs-text-tertiary"
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className={`text-[13px] font-medium ${
                        active ? "text-gs-text-primary" : "text-gs-text-secondary group-hover:text-gs-text-primary"
                      }`}>
                        {item.name}
                      </span>
                    </div>
                    <span className={`text-[9px] font-hibur ${
                      active ? "text-gs-blue/70" : "text-gs-text-tertiary/50 group-hover:text-gs-text-tertiary"
                    }`}>
                      {item.nameAm}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom: Settings */}
        <div className="px-3 pb-2">
          <Link
            href="/admin/settings"
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-all duration-150 ${
              pathname === "/admin/settings"
                ? "bg-gs-blue/10 border-l-2 border-gs-blue -ml-px"
                : "hover:bg-white/[0.03]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Settings className={`w-4 h-4 shrink-0 ${
                pathname === "/admin/settings" ? "text-gs-blue" : "text-gs-text-tertiary"
              }`} strokeWidth={1.75} />
              <span className={`text-[13px] font-medium ${
                pathname === "/admin/settings" ? "text-gs-text-primary" : "text-gs-text-secondary"
              }`}>
                Settings
              </span>
            </div>
            <span className={`text-[9px] font-hibur ${
              pathname === "/admin/settings" ? "text-gs-blue/70" : "text-gs-text-tertiary/50"
            }`}>
              ቅንብሮች
            </span>
          </Link>
        </div>
      </div>

      {/* Admin Footer */}
      <div className="px-3 py-3 border-t border-gs-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-gs-elevated border border-gs-border flex items-center justify-center text-[10px] font-semibold text-gs-text-secondary shrink-0">
              AD
            </div>
            <div className="truncate">
              <div className="text-xs font-medium text-gs-text-primary truncate leading-tight">
                Administrator
              </div>
              <div className="text-[10px] text-gs-text-tertiary font-hibur truncate">
                አስተዳዳሪ
              </div>
            </div>
          </div>
          <Link
            href="/login"
            className="p-1.5 text-gs-text-tertiary hover:text-gs-red rounded-md hover:bg-gs-red/10 transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </aside>
  );
}
