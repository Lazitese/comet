"use client";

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
  ChartLineUp,
  ClipboardText,
  GearSix,
  SignOut,
} from "@phosphor-icons/react";

const navigationGroups = [
  {
    titleKey: "section.operations",
    items: [
      { nameKey: "nav.overview", href: "/admin/dashboard", icon: SquaresFour },
      { nameKey: "nav.groups", href: "/admin/groups", icon: UsersFour },
      { nameKey: "nav.members", href: "/admin/members", icon: UsersThree },
    ],
  },
  {
    titleKey: "section.meetings",
    items: [
      { nameKey: "nav.meetings", href: "/admin/meetings", icon: Presentation },
      { nameKey: "nav.schedules", href: "/admin/schedules", icon: CalendarDots },
    ],
  },
  {
    titleKey: "section.insights",
    items: [
      { nameKey: "nav.analytics", href: "/admin/analytics", icon: ChartLineUp },
      { nameKey: "nav.audit", href: "/admin/audit", icon: ClipboardText },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <aside className="w-[250px] border-r border-gs-border bg-gs-sidebar flex flex-col justify-between shrink-0 hidden md:flex">
      <div className="flex flex-col flex-1">
        {/* Brand */}
        <div className="px-6 py-6">
          <Link href="/admin/dashboard" className="flex items-center gap-3 group">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-gs-border shrink-0 shadow-sm">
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
              <div className="text-[14px] font-bold text-gs-blue tracking-tight leading-none font-benaiah">
                GOVSYNC
              </div>
              <div className="text-[11px] text-gs-text-secondary mt-1 leading-none font-medium">
                Establishment Operations
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="px-4 py-2 space-y-6 flex-1 overflow-y-auto">
          {navigationGroups.map((group) => (
            <div key={group.titleKey} className="space-y-1">
              <div className="px-3 pb-2 text-[11px] font-semibold text-gs-text-tertiary uppercase tracking-wider">
                {t(group.titleKey)}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`relative flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-150 group overflow-hidden ${
                        active 
                          ? "bg-gs-blue-muted text-gs-blue font-medium" 
                          : "text-gs-text-secondary hover:bg-gs-hover hover:text-gs-text-primary"
                      }`}
                    >
                      {active && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gs-blue rounded-r-full" />
                      )}
                      <Icon 
                        size={18} 
                        weight={active ? "duotone" : "regular"} 
                        className={active ? "text-gs-blue" : "text-gs-text-tertiary group-hover:text-gs-text-secondary transition-colors"} 
                      />
                      <span className="text-[13px] tracking-wide">
                        {t(item.nameKey)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer / Settings */}
      <div className="p-4 border-t border-gs-border">
        <Link
          href="/admin/settings"
          className="flex items-center gap-3 px-3 py-2 rounded-md text-gs-text-secondary hover:bg-gs-hover hover:text-gs-text-primary transition-colors group"
        >
          <GearSix size={18} weight="regular" className="text-gs-text-tertiary group-hover:text-gs-text-secondary" />
          <span className="text-[13px] tracking-wide">Settings</span>
        </Link>
        
        <button
          className="w-full mt-1 flex items-center gap-3 px-3 py-2 rounded-md text-gs-text-secondary hover:bg-gs-hover hover:text-gs-red transition-colors group"
        >
          <SignOut size={18} weight="regular" className="text-gs-text-tertiary group-hover:text-gs-red" />
          <span className="text-[13px] tracking-wide">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
