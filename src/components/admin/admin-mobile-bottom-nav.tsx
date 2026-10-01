"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import {
  SquaresFour,
  UsersFour,
  ClipboardText,
  ChatTeardropText,
} from "@phosphor-icons/react";

export function AdminMobileBottomNav() {
  const pathname = usePathname();
  const { language } = useLanguage();

  const navItems = [
    {
      href: "/admin/dashboard",
      icon: SquaresFour,
      labelEn: "Home",
      labelAm: "መነሻ",
    },
    {
      href: "/admin/families",
      icon: UsersFour,
      labelEn: "Families",
      labelAm: "ቤተሰብ",
    },
    {
      href: "/admin/reports",
      icon: ClipboardText,
      labelEn: "Reports",
      labelAm: "ሪፖርት",
    },
    {
      href: "/admin/topics",
      icon: ChatTeardropText,
      labelEn: "Topics",
      labelAm: "አጀንዳ",
    },
  ];

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="print:hidden md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 h-[68px] flex items-center justify-around px-2 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] safe-area-pb"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        const label = language === "AM" ? item.labelAm : item.labelEn;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 transition-colors relative group ${
              active ? "text-gs-blue" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-1 bg-gs-blue rounded-b-md" />
            )}
            <div
              className={`p-1.5 rounded-2xl transition-all duration-300 ${
                active
                  ? "bg-gs-blue/10 scale-110 text-gs-blue mb-0.5"
                  : "group-hover:bg-slate-50 mb-0"
              }`}
            >
              <Icon size={24} weight={active ? "fill" : "regular"} />
            </div>
            <span
              className={`text-[10px] tracking-wide truncate max-w-[72px] transition-all ${
                active ? "font-bold" : "font-medium"
              }`}
            >
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
