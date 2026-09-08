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
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gs-surface/95 backdrop-blur-md border-t border-gs-border h-16 flex items-center justify-around px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        const label = language === "AM" ? item.labelAm : item.labelEn;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1.5 transition-colors relative ${
              active
                ? "text-gs-blue font-bold"
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-gs-blue rounded-full" />
            )}
            <div
              className={`p-1 rounded-lg transition-transform ${
                active ? "scale-110 bg-gs-blue/10" : ""
              }`}
            >
              <Icon size={20} weight={active ? "bold" : "regular"} />
            </div>
            <span className="text-[10px] tracking-tight leading-tight mt-0.5 truncate max-w-[68px]">
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
