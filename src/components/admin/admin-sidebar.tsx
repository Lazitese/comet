"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import {
  SquaresFour,
  UsersThree,
  UsersFour,
  CalendarDots,
  Presentation,
  ClipboardText,
  GearSix,
  SignOut,
  ShieldCheck,
  SidebarSimple,
  CaretLeft,
  CaretRight,
} from "@phosphor-icons/react";

const navigationGroups = [
  {
    titleKey: "section.operations",
    items: [
      { nameKey: "nav.overview", href: "/admin/dashboard", icon: SquaresFour },
      { nameKey: "nav.groups", href: "/admin/groups", icon: UsersFour },
      { nameKey: "nav.members", href: "/admin/members", icon: UsersThree },
      { nameKey: "nav.meetings", href: "/admin/meetings", icon: Presentation },
      { nameKey: "nav.schedules", href: "/admin/schedules", icon: CalendarDots },
    ],
  },
  {
    titleKey: "section.security",
    items: [
      { nameKey: "nav.verification", href: "/admin/verification", icon: ShieldCheck },
      { nameKey: "nav.audit", href: "/admin/audit", icon: ClipboardText },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("govsync_sidebar_collapsed");
      if (saved !== null) {
        setCollapsed(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("govsync_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`border-r border-gs-border bg-gs-sidebar flex flex-col justify-between shrink-0 hidden md:flex transition-all duration-300 ease-in-out ${
        collapsed ? "w-[72px]" : "w-[250px]"
      }`}
    >
      <div className="flex flex-col flex-1 min-w-0">
        {/* Brand & Collapse Header */}
        <div className={`py-5 border-b border-gs-border/40 ${collapsed ? "px-3 flex flex-col items-center gap-3" : "px-5 flex items-center justify-between"}`}>
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3 group min-w-0 overflow-hidden"
            title="GovSync Command Center"
          >
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-gs-border shrink-0 shadow-xs">
              <Image
                src="/images/prosperity-party-logo.jpg"
                alt="GovSync"
                width={32}
                height={32}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            {!collapsed && (
              <div className="min-w-0 transition-opacity duration-200">
                <div className="text-[14px] font-bold text-gs-blue tracking-tight leading-none font-benaiah truncate">
                  GOVSYNC
                </div>
                <div className="text-[10px] text-gs-text-secondary mt-1 leading-none font-medium truncate">
                  Establishment Operations
                </div>
              </div>
            )}
          </Link>

          {/* Toggle Button */}
          <button
            onClick={toggleCollapse}
            className="p-1.5 rounded-lg hover:bg-gs-hover text-gs-text-tertiary hover:text-gs-blue transition-colors shrink-0"
            title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <SidebarSimple size={18} weight="bold" />
          </button>
        </div>

        {/* Navigation */}
        <nav className={`py-3 space-y-5 flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}>
          {navigationGroups.map((group, gIdx) => (
            <div key={group.titleKey} className="space-y-1">
              {!collapsed ? (
                <div className="px-3 pb-1.5 text-[10px] font-bold text-gs-text-tertiary uppercase tracking-wider">
                  {t(group.titleKey)}
                </div>
              ) : (
                gIdx > 0 && <div className="my-2 mx-2 h-px bg-gs-border/50" />
              )}
              
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? t(item.nameKey) : undefined}
                      className={`relative flex items-center gap-3 py-2 rounded-lg transition-all duration-150 group overflow-hidden ${
                        collapsed ? "justify-center px-0" : "px-3"
                      } ${
                        active 
                          ? "bg-gs-blue/10 text-gs-blue font-semibold" 
                          : "text-gs-text-secondary hover:bg-gs-hover hover:text-gs-text-primary"
                      }`}
                    >
                      {active && (
                        <div className="absolute left-0 top-1 bottom-1 w-1 bg-gs-blue rounded-r-full" />
                      )}
                      <Icon 
                        size={19} 
                        weight={active ? "bold" : "regular"} 
                        className={`shrink-0 ${active ? "text-gs-blue" : "text-gs-text-tertiary group-hover:text-gs-text-secondary transition-colors"}`} 
                      />
                      {!collapsed && (
                        <span className="text-[13px] tracking-wide truncate">
                          {t(item.nameKey)}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer / Settings */}
      <div className={`p-3 border-t border-gs-border/60 ${collapsed ? "flex flex-col items-center gap-2" : "space-y-1"}`}>
        <Link
          href="/admin/settings"
          title={collapsed ? t("nav.settings") : undefined}
          className={`flex items-center gap-3 py-2 rounded-lg text-gs-text-secondary hover:bg-gs-hover hover:text-gs-text-primary transition-colors group ${
            collapsed ? "justify-center px-0 w-full" : "px-3"
          }`}
        >
          <GearSix size={18} weight="regular" className="shrink-0 text-gs-text-tertiary group-hover:text-gs-text-secondary" />
          {!collapsed && <span className="text-[13px] tracking-wide truncate">{t("nav.settings")}</span>}
        </Link>
        
        <button
          title={collapsed ? "Sign Out" : undefined}
          className={`w-full flex items-center gap-3 py-2 rounded-lg text-gs-text-secondary hover:bg-gs-danger/10 hover:text-gs-danger transition-colors group ${
            collapsed ? "justify-center px-0" : "px-3"
          }`}
        >
          <SignOut size={18} weight="regular" className="shrink-0 text-gs-text-tertiary group-hover:text-gs-danger" />
          {!collapsed && <span className="text-[13px] tracking-wide truncate">Sign Out</span>}
        </button>

        {/* Collapsed expand hint button */}
        {collapsed && (
          <button
            onClick={toggleCollapse}
            className="w-full mt-1 p-1.5 rounded-lg hover:bg-gs-hover text-gs-text-tertiary hover:text-gs-blue transition-colors flex items-center justify-center"
            title={t("sidebar.expand")}
          >
            <CaretRight size={14} weight="bold" />
          </button>
        )}
      </div>
    </aside>
  );
}

