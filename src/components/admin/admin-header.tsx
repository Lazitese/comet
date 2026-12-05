"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";
import { createClient } from "@/lib/supabase/client";
import {
  formatEthiopianTime,
  formatEthiopianYear,
} from "@/lib/ethiopian-date";
import {
  MagnifyingGlass,
  Bell,
  CheckCircle,
  SignOut,
  User,
  ShieldCheck,
  X,
  Database,
  ChatCircleText,
  ClipboardText,
  UsersFour,
  List,
} from "@phosphor-icons/react";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  status: "DELIVERED" | "READ" | "SENT" | "PENDING";
  created_at: string;
}

interface AdminHeaderProps {
  mobileMenuOpen?: boolean;
  onOpenMobileMenu?: () => void;
}

export function AdminHeader({
  mobileMenuOpen = false,
  onOpenMobileMenu,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [userProfile, setUserProfile] = useState<{
    email: string;
    fullName: string;
    role: string;
  }>({
    email: "admin@akaki-women.et",
    fullName: "System Administrator",
    role: "SUPER_ADMIN",
  });

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setShowProfile(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial profile & notifications from Supabase
  useEffect(() => {
    const supabase = createClient();

    async function loadData() {
      try {
        // Load User
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user) {
          const { data: prof } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", authData.user.id)
            .single();

          setUserProfile({
            email: authData.user.email || "admin@akaki-women.et",
            fullName: prof?.full_name || "System Administrator",
            role: prof?.role || "SUPER_ADMIN",
          });
        }

        // Load Notifications
        const { data: notifs } = await supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10);

        if (notifs && notifs.length > 0) {
          setNotifications(notifs as NotificationItem[]);
        } else {
          // Fallback defaults if empty
          setNotifications([
            {
              id: "n1",
              type: "REPORT_SUBMITTED",
              title: "አዲስ የውይይት ሪፖርት ቀርቧል",
              body: "ከወረዳ 04 'አንድነት የሴቶች የብልጽግና ቤተሰብ' የመጀመሪያ ዙር የውይይት ሪፖርት ተልኳል።",
              status: "DELIVERED",
              created_at: new Date(Date.now() - 25 * 60000).toISOString(),
            },
            {
              id: "n2",
              type: "TOPIC_PUBLISHED",
              title: "አዲስ አጀንዳ ጸድቋል",
              body: `የ${formatEthiopianYear(new Date(), "am")} የመጀመሪያ ዙር የውይይት አጀንዳ 'የሴቶች ኢኮኖሚያዊ ተጠቃሚነትና አመራርነት' ተዘጋጅቷል።`,
              status: "DELIVERED",
              created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
            },
          ]);
        }
      } catch (err) {
        console.warn("Could not load header data:", err);
      }
    }

    loadData();
  }, []);

  const unreadCount = notifications.filter((n) => n.status !== "READ").length;

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, status: "READ" })));
    try {
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ status: "READ", read_at: new Date().toISOString() })
        .neq("status", "READ");
    } catch {
      // ignore
    }
  };

  const markOneAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n)),
    );
    try {
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ status: "READ", read_at: new Date().toISOString() })
        .eq("id", id);
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
    } catch {
      router.push("/login");
    }
  };

  const getPageTitle = () => {
    const segments = pathname.split("/").filter(Boolean);
    const last = segments[segments.length - 1];
    const key =
      !last || last === "dashboard" || last === "admin" ? "dashboard" : last;

    if (key.length === 36 && key.includes("-")) {
      return language === "EN" ? "Details" : "ዝርዝሮች";
    }

    const titleMap: Record<string, { EN: string; AM: string }> = {
      dashboard: { EN: "Dashboard", AM: "ዳሽቦርድ" },
      families: { EN: "Prosperity Families", AM: "የብልጽግና ቤተሰቦች" },
      reports: { EN: "Discussion Reports", AM: "የውይይት ሪፖርቶች" },
      topics: { EN: "Discussion Topics", AM: "የመወያያ አጀንዳዎች" },
    };

    return (
      titleMap[key]?.[language] ||
      key.charAt(0).toUpperCase() + key.slice(1).replace(/-/g, " ")
    );
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "REPORT_SUBMITTED":
        return <ClipboardText size={16} className="text-gs-blue shrink-0" />;
      case "TOPIC_PUBLISHED":
        return (
          <ChatCircleText size={16} className="text-gs-success shrink-0" />
        );
      default:
        return <UsersFour size={16} className="text-gs-warning shrink-0" />;
    }
  };

  return (
    <header className="print:hidden h-14 md:h-16 border-b border-white/15 md:border-slate-900/[0.08] bg-[#005894] md:bg-white text-white md:text-slate-900 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0">
      {/* Left: Mobile Hamburger Button + Page title */}
      <div className="flex items-center gap-2.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={language === "AM" ? "ምናሌ ክፈት" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="w-9 h-9 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 flex md:hidden items-center justify-center text-white shrink-0 transition-colors cursor-pointer"
          >
            <List size={20} weight="bold" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base md:text-lg font-medium text-white md:text-slate-900 tracking-tight font-benaiah truncate">
            {getPageTitle()}
          </h1>
          <p className="hidden md:block text-[11px] text-slate-500 truncate">
            {language === "AM"
              ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
              : "Akaki Kality Sub-City Women's Wing"}
          </p>
        </div>
      </div>

      {/* Center: Command search (hidden on small screens) */}
      <div className="hidden lg:flex items-center justify-center flex-1 max-w-xl mx-8">
        <div className="relative w-full max-w-md group">
          <MagnifyingGlass
            size={15}
            weight="bold"
            className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none group-focus-within:text-[#0077BE] transition-colors"
          />
          <input
            type="text"
            placeholder={t("common.search")}
            className="w-full h-9 pl-9 pr-12 text-[13px] bg-[#F5F8FC] text-slate-900 placeholder:text-slate-400 rounded-lg border border-slate-900/[0.08] focus:border-[#0077BE] focus:bg-white focus:ring-2 focus:ring-[#0077BE]/10 transition-colors outline-none"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] text-slate-400 font-mono bg-white border border-slate-900/[0.08]">
            ⌘K
          </div>
        </div>
      </div>

      {/* Right: Language + Notifications + Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
        {/* Language Toggle */}
        <div className="flex items-center bg-white/10 md:bg-[#F5F8FC] rounded-lg p-0.5 border border-white/20 md:border-slate-900/[0.08]">
          <button
            onClick={() => setLanguage("EN")}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
              language === "EN"
                ? "bg-white text-[#0077BE] md:bg-[#0077BE] md:text-white"
                : "text-sky-100 md:text-slate-600 hover:text-white md:hover:text-slate-900"
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage("AM")}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors font-hibur cursor-pointer ${
              language === "AM"
                ? "bg-white text-[#0077BE] md:bg-[#0077BE] md:text-white"
                : "text-sky-100 md:text-slate-600 hover:text-white md:hover:text-slate-900"
            }`}
          >
            አማ
          </button>
        </div>

        {/* Notification Bell & Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
            }}
            className="relative w-8 h-8 md:w-9 md:h-9 rounded-lg border border-white/20 md:border-slate-900/[0.08] bg-white/10 md:bg-white text-white md:text-slate-700 hover:bg-white/20 md:hover:bg-[#F5F8FC] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell size={17} weight={unreadCount > 0 ? "bold" : "regular"} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[9px] font-medium flex items-center justify-center ring-2 ring-[#005894] md:ring-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-11 w-80 sm:w-96 bg-white text-slate-900 border border-slate-900/[0.08] rounded-xl shadow-lg z-50 overflow-hidden animate-slide-up">
              <div className="px-4 py-3 border-b border-slate-900/[0.06] flex items-center justify-between bg-[#F5F8FC]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-900">
                    {language === "AM" ? "ማሳወቂያዎች" : "Notifications"}
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#E8F4FC] text-[#005F99] tabular-nums">
                      {unreadCount} {language === "AM" ? "አዲስ" : "new"}
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] text-[#0077BE] hover:underline font-medium cursor-pointer"
                  >
                    {language === "AM" ? "ሁሉንም አንብብ" : "Mark all read"}
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-900/[0.06]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    {language === "AM" ? "ምንም ማሳወቂያ የለም" : "No notifications"}
                  </div>
                ) : (
                  notifications.map((item) => {
                    const isUnread = item.status !== "READ";
                    return (
                      <div
                        key={item.id}
                        onClick={() => markOneAsRead(item.id)}
                        className={`p-3 text-xs transition-colors cursor-pointer flex gap-3 items-start ${
                          isUnread
                            ? "bg-[#E8F4FC]/60 hover:bg-[#E8F4FC]"
                            : "hover:bg-[#F5F8FC]"
                        }`}
                      >
                        <div className="p-1.5 rounded-md bg-[#F5F8FC] border border-slate-900/[0.08] shrink-0 mt-0.5">
                          {getNotificationIcon(item.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <h4
                              className={`text-xs font-medium truncate ${
                                isUnread ? "text-[#0077BE]" : "text-slate-900"
                              }`}
                            >
                              {item.title}
                            </h4>
                            {isUnread && (
                              <span className="w-2 h-2 rounded-full bg-[#0077BE] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                            {item.body}
                          </p>
                          <span className="text-[10px] text-slate-400 block mt-1 tabular-nums">
                            {formatEthiopianTime(item.created_at, {
                              lang: language === "AM" ? "am" : "en",
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-2 border-t border-slate-900/[0.06] bg-[#F5F8FC] text-center">
                <span className="text-[10px] text-slate-400">
                  {language === "AM"
                    ? "ከSupabase ጋር የተመሳሰለ የቀጥታ ማሳወቂያ"
                    : "Live notifications synced with Supabase"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar & Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            className="w-8 h-8 md:w-9 md:h-9 rounded-lg bg-[#0077BE] text-white border border-white/20 md:border-transparent flex items-center justify-center text-xs font-medium hover:bg-[#005F99] transition-colors cursor-pointer"
            aria-label="User profile menu"
          >
            {userProfile.fullName.charAt(0).toUpperCase()}
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="absolute right-0 top-11 w-72 bg-white text-slate-900 border border-slate-900/[0.08] rounded-xl shadow-lg z-50 p-4 animate-slide-up">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-900/[0.06]">
                <div className="w-10 h-10 rounded-lg bg-[#0077BE] text-white flex items-center justify-center font-medium text-sm shrink-0">
                  {userProfile.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-slate-900 truncate">
                    {userProfile.fullName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {userProfile.email}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#E8F4FC] text-[#005F99]">
                      <ShieldCheck size={11} weight="bold" />
                      <span>{userProfile.role}</span>
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-600"
                      title="Online"
                    />
                  </div>
                </div>
              </div>

              <div className="py-2.5 text-[11px] text-slate-600 space-y-1">
                <div className="font-medium text-slate-900">
                  {language === "AM" ? "የአስተዳደር ቅርንጫፍ" : "Branch Affiliation"}
                </div>
                <div className="text-slate-500">
                  {language === "AM"
                    ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                    : "Akaki Kality Sub-City Women's Wing"}
                </div>
              </div>

              <div className="p-2 rounded-lg bg-[#F5F7FA] border border-slate-900/[0.06] flex items-center gap-2 text-[10px] text-slate-600 my-1">
                <Database size={13} className="text-emerald-600 shrink-0" />
                <div className="truncate">
                  <span className="font-medium text-emerald-700">
                    Supabase Live
                  </span>
                  <span className="text-slate-400 ml-1">
                    • mplsbaioqeyqzwoxwkyo
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-900/[0.06] mt-2">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 h-9 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <SignOut size={15} weight="bold" />
                  <span>{language === "AM" ? "ከመለያ ውጣ" : "Sign Out"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
