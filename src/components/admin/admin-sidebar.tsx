"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import { createClient } from "@/lib/supabase/client";
import {
  SquaresFour,
  UsersFour,
  ClipboardText,
  ChatTeardropText,
  SignOut,
  SidebarSimple,
  CaretRight,
} from "@phosphor-icons/react";

const navigationGroups = [
  {
    titleKey: "section.core",
    items: [
      { nameKey: "nav.dashboard", href: "/admin/dashboard", icon: SquaresFour },
      { nameKey: "nav.families", href: "/admin/families", icon: UsersFour },
      { nameKey: "nav.reports", href: "/admin/reports", icon: ClipboardText },
      { nameKey: "nav.topics", href: "/admin/topics", icon: ChatTeardropText },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, language } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("comet_sidebar_collapsed");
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
        localStorage.setItem("comet_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
    } catch {
      router.push("/login");
    } finally {
      setIsSigningOut(false);
    }
  };

  const isActive = (href: string) => {
    if (href === "/admin/dashboard") return pathname === href;
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`print:hidden h-screen sticky top-0 border-r border-[#004878] bg-[#005894] text-white flex-col justify-between shrink-0 hidden md:flex transition-[width] duration-200 z-30 select-none ${
        collapsed ? "w-[72px]" : "w-[256px]"
      }`}
    >
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Brand & Collapse Header */}
        <div
          className={`p-4 border-b border-white/[0.12] shrink-0 ${
            collapsed
              ? "flex flex-col items-center gap-3"
              : "flex items-center justify-between gap-2"
          }`}
        >
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-2.5 min-w-0 overflow-hidden"
            title={
              language === "AM"
                ? "ኮሜት — የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                : "COMET — Akaki Kality Women's Wing"
            }
          >
            <div className="w-9 h-9 rounded-lg bg-white p-1.5 shrink-0 flex items-center justify-center">
              <Image
                src="/images/comet-logo.png"
                alt="COMET Logo"
                width={32}
                height={32}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-medium text-white tracking-tight leading-none truncate">
                  COMET Admin
                </div>
                <div className="text-[11px] text-sky-100/80 mt-1 leading-tight line-clamp-1">
                  {language === "AM"
                    ? "አቃቂ ቃሊቲ · ዋና አስተዳዳሪ"
                    : "Akaki Kality · Super Admin"}
                </div>
              </div>
            )}
          </Link>

          <button
            onClick={toggleCollapse}
            className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/15 text-sky-100 hover:text-white transition-colors shrink-0 cursor-pointer"
            title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <SidebarSimple size={17} weight="bold" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={`p-3 space-y-4 flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}
        >
          {navigationGroups.map((group, gIdx) => (
            <div key={group.titleKey} className="space-y-1">
              {!collapsed ? (
                <div className="px-3 pb-1 text-[11px] font-medium text-sky-100/70">
                  {t(group.titleKey)}
                </div>
              ) : (
                gIdx > 0 && <div className="my-2 mx-2 h-px bg-white/15" />
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? t(item.nameKey) : undefined}
                      className={`flex items-center gap-2.5 h-10 rounded-lg transition-colors whitespace-nowrap overflow-hidden ${
                        collapsed ? "justify-center px-0" : "px-3"
                      } ${
                        active
                          ? "bg-[#0086D1] text-white font-medium shadow-sm"
                          : "text-sky-100/85 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      <Icon
                        size={18}
                        weight={active ? "fill" : "regular"}
                        className={`shrink-0 ${
                          active ? "text-white" : "text-sky-200/80"
                        }`}
                      />
                      {!collapsed && (
                        <span className="text-[13px] truncate">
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

      {/* Footer / Sign Out */}
      <div
        className={`p-3 border-t border-white/[0.12] shrink-0 ${
          collapsed ? "flex flex-col items-center gap-2" : "space-y-1"
        }`}
      >
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          title={collapsed ? "Sign Out" : undefined}
          className={`w-full flex items-center gap-2.5 h-10 rounded-lg text-sky-100 hover:bg-red-500/25 hover:text-white transition-colors cursor-pointer ${
            collapsed ? "justify-center px-0" : "px-3"
          }`}
        >
          <SignOut size={17} weight="regular" className="shrink-0" />
          {!collapsed && (
            <span className="text-[13px] font-medium truncate">
              {isSigningOut
                ? "Signing Out..."
                : language === "AM"
                  ? "ከመለያ ውጣ"
                  : "Sign Out"}
            </span>
          )}
        </button>

        {collapsed && (
          <button
            onClick={toggleCollapse}
            className="w-full p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            title={t("sidebar.expand")}
          >
            <CaretRight size={14} weight="bold" />
          </button>
        )}
      </div>
    </aside>
  );
}
