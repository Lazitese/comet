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
      className="print:hidden md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-900/[0.08] shadow-[0_-4px_16px_rgba(0,88,148,0.06)] safe-area-pb"
    >
      <div className="max-w-lg mx-auto grid grid-cols-4 h-[60px] px-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          const label = language === "AM" ? item.labelAm : item.labelEn;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium whitespace-nowrap transition-colors"
            >
              <span
                className={`w-11 h-7 rounded-full flex items-center justify-center transition-colors ${
                  active ? "bg-[#0077BE] text-white" : "text-slate-500"
                }`}
              >
                <Icon size={17} weight={active ? "fill" : "regular"} />
              </span>
              <span
                className={`truncate max-w-full leading-none ${
                  active ? "text-[#0077BE] font-medium" : "text-slate-500"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
