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
      className={`print:hidden h-screen sticky top-0 border-r border-gs-border bg-gs-sidebar flex flex-col justify-between shrink-0 hidden md:flex transition-all duration-300 ease-in-out z-30 select-none ${
        collapsed ? "w-[72px]" : "w-[260px]"
      }`}
    >
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Brand & Collapse Header */}
        <div
          className={`py-4 border-b border-gs-border/40 shrink-0 ${
            collapsed
              ? "px-3 flex flex-col items-center gap-3"
              : "px-4 flex items-center justify-between"
          }`}
        >
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-2.5 group min-w-0 overflow-hidden"
            title={
              language === "AM"
                ? "ኮሜት — የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                : "COMET — Akaki Kality Women's Wing"
            }
          >
            <div className="relative w-8 h-8 rounded-lg bg-white p-0.5 border border-gs-border/80 shrink-0 shadow-xs flex items-center justify-center">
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
              <div className="min-w-0 transition-opacity duration-200">
                <div className="text-[14px] font-bold text-gs-blue tracking-tight leading-none font-benaiah truncate">
                  COMET
                </div>
                <div className="text-[9.5px] text-gs-text-secondary mt-1 leading-snug font-medium line-clamp-2">
                  {language === "AM"
                    ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                    : "Akaki Kality Women's Wing"}
                </div>
              </div>
            )}
          </Link>

          {/* Toggle Button */}
          <button
            onClick={toggleCollapse}
            className="p-1.5 rounded-lg hover:bg-gs-blue/5 text-gs-text-tertiary hover:text-gs-blue transition-all duration-200 active:scale-[0.95] shrink-0 cursor-pointer"
            title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <SidebarSimple size={18} weight="bold" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={`py-3 space-y-5 flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}
        >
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
                      className={`relative flex items-center gap-3 py-2 rounded-lg transition-all duration-200 ease-out group overflow-hidden ${
                        collapsed ? "justify-center px-0" : "px-3"
                      } ${
                        active
                          ? "bg-gs-blue/10 text-gs-blue font-semibold"
                          : "text-gs-text-secondary hover:bg-gs-blue/5 hover:text-gs-text-primary active:scale-[0.98]"
                      }`}
                    >
                      {active && (
                        <div className="absolute left-0 top-1 bottom-1 w-1 bg-gs-blue rounded-r-full" />
                      )}
                      <Icon
                        size={19}
                        weight={active ? "fill" : "regular"}
                        className={`shrink-0 ${
                          active
                            ? "text-gs-blue"
                            : "text-gs-text-tertiary group-hover:text-gs-text-secondary transition-colors"
                        }`}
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

      {/* Footer / Sign Out */}
      <div
        className={`p-3 border-t border-gs-border/60 shrink-0 ${
          collapsed ? "flex flex-col items-center gap-2" : "space-y-1"
        }`}
      >
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          title={collapsed ? "Sign Out" : undefined}
          className={`w-full flex items-center gap-3 py-2 rounded-lg text-gs-text-secondary hover:bg-gs-danger/10 hover:text-gs-danger transition-all duration-200 ease-out group cursor-pointer active:scale-[0.98] ${
            collapsed ? "justify-center px-0" : "px-3"
          }`}
        >
          <SignOut
            size={18}
            weight="regular"
            className="shrink-0 text-gs-text-tertiary group-hover:text-gs-danger transition-colors"
          />
          {!collapsed && (
            <span className="text-[13px] tracking-wide truncate">
              {isSigningOut ? "Signing Out..." : "Sign Out"}
            </span>
          )}
        </button>

        {/* Collapsed expand hint button */}
        {collapsed && (
          <button
            onClick={toggleCollapse}
            className="w-full mt-1 p-1.5 rounded-lg hover:bg-gs-blue/5 text-gs-text-tertiary hover:text-gs-blue transition-all duration-200 active:scale-[0.95] flex items-center justify-center cursor-pointer"
            title={t("sidebar.expand")}
          >
            <CaretRight size={14} weight="bold" />
          </button>
        )}
      </div>
    </aside>
  );
}
