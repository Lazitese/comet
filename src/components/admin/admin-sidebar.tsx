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
  CalendarCheck,
  SignOut,
  SidebarSimple,
  CaretRight,
  X,
} from "@phosphor-icons/react";

const navigationGroups = [
  {
    titleKey: "section.core",
    items: [
      { nameKey: "nav.dashboard", href: "/admin/dashboard", icon: SquaresFour },
      { nameKey: "nav.families", href: "/admin/families", icon: UsersFour },
      { nameKey: "nav.meetings", href: "/admin/meetings", icon: CalendarCheck },
      { nameKey: "nav.reports", href: "/admin/reports", icon: ClipboardText },
      { nameKey: "nav.topics", href: "/admin/topics", icon: ChatTeardropText },
    ],
  },
];

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  mobileOpen = false,
  onCloseMobile,
}: AdminSidebarProps) {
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

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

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
      onCloseMobile?.();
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

  const renderNavGroups = (isCollapsed: boolean, onItemClick?: () => void) =>
    navigationGroups.map((group, gIdx) => (
      <div key={group.titleKey} className="space-y-1">
        {!isCollapsed ? (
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
                onClick={onItemClick}
                title={isCollapsed ? t(item.nameKey) : undefined}
                className={`flex items-center gap-2.5 h-10 rounded-lg transition-colors whitespace-nowrap overflow-hidden ${
                  isCollapsed ? "justify-center px-0" : "px-3"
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
                {!isCollapsed && (
                  <span className="text-[13px] truncate">{t(item.nameKey)}</span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    ));

  const renderSignOutButton = (isCollapsed: boolean) => (
    <button
      onClick={handleSignOut}
      disabled={isSigningOut}
      title={isCollapsed ? "Sign Out" : undefined}
      className={`w-full flex items-center gap-2.5 h-10 rounded-lg text-sky-100 hover:bg-red-500/25 hover:text-white transition-colors cursor-pointer ${
        isCollapsed ? "justify-center px-0" : "px-3"
      }`}
    >
      <SignOut size={17} weight="regular" className="shrink-0" />
      {!isCollapsed && (
        <span className="text-[13px] font-medium truncate">
          {isSigningOut
            ? "Signing Out..."
            : language === "AM"
              ? "ከመለያ ውጣ"
              : "Sign Out"}
        </span>
      )}
    </button>
  );

  const brandSubtitle =
    language === "AM"
      ? "አቃቂ ቃሊቲ · ዋና አስተዳዳሪ"
      : "Akaki Kality · Super Admin";

  return (
    <>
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
                    {brandSubtitle}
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
            {renderNavGroups(collapsed)}
          </nav>
        </div>

        {/* Footer / Sign Out */}
        <div
          className={`p-3 border-t border-white/[0.12] shrink-0 ${
            collapsed ? "flex flex-col items-center gap-2" : "space-y-1"
          }`}
        >
          {renderSignOutButton(collapsed)}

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

      {/* Mobile Slide-Out Hamburger Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          language === "AM" ? "የሞባይል አስተዳደር ምናሌ" : "Mobile admin navigation menu"
        }
        className={`print:hidden md:hidden fixed inset-0 z-50 transition-[visibility] duration-200 ${
          mobileOpen
            ? "visible pointer-events-auto"
            : "invisible pointer-events-none"
        }`}
      >
        <div
          onClick={onCloseMobile}
          className={`fixed inset-0 bg-slate-950/45 backdrop-blur-[1px] transition-opacity duration-200 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`relative w-[280px] max-w-[85vw] h-full bg-[#005894] text-white border-r border-[#05386B] flex flex-col justify-between shadow-xl transition-transform duration-200 ease-out select-none ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-4 border-b border-white/[0.12] flex items-center justify-between gap-2.5 shrink-0">
              <Link
                href="/admin/dashboard"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5 min-w-0"
              >
                <div className="w-9 h-9 rounded-lg bg-white p-1.5 shrink-0 flex items-center justify-center">
                  <Image
                    src="/images/comet-logo.png"
                    alt="COMET Logo"
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white tracking-tight leading-none truncate">
                    COMET Admin
                  </div>
                  <div className="text-[11px] text-sky-100/80 mt-1 leading-tight truncate">
                    {brandSubtitle}
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-2 shrink-0">
                <div className="w-7 h-7 rounded-full bg-white overflow-hidden ring-1 ring-white/30">
                  <img
                    src="/images/govlogo.jpeg"
                    alt="Prosperity Party"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label={language === "AM" ? "ምናሌ ዝጋ" : "Close menu"}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>
            </div>

            <nav className="p-3 space-y-4 flex-1 overflow-y-auto">
              {renderNavGroups(false, onCloseMobile)}
            </nav>
          </div>

          <div className="p-3 border-t border-white/[0.12] shrink-0">
            {renderSignOutButton(false)}
          </div>
        </aside>
      </div>
    </>
  );
}
