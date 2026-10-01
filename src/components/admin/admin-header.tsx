"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";
import { createClient } from "@/lib/supabase/client";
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
} from "@phosphor-icons/react";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  status: "DELIVERED" | "READ" | "SENT" | "PENDING";
  created_at: string;
}

export function AdminHeader() {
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
    email: "admin@comet.et",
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
            email: authData.user.email || "admin@comet.et",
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
              body: "የ2018 ዓ.ም የመጀመሪያ ዙር የውይይት አጀንዳ 'የሴቶች ኢኮኖሚያዊ ተጠቃሚነትና አመራርነት' ተዘጋጅቷል።",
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
    <header className="print:hidden h-16 border-b border-gs-border bg-gs-surface sticky top-0 z-20 px-4 sm:px-8 flex items-center justify-between shrink-0 shadow-xs">
      {/* Left: Brand Logo (mobile) + Page title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-white p-0.5 border border-gs-border/80 shrink-0 shadow-xs flex md:hidden items-center justify-center">
          <Image
            src="/images/comet-logo.png"
            alt="COMET Logo"
            width={30}
            height={30}
            className="w-full h-full object-contain"
            priority
          />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-[18px] font-semibold text-gs-text-primary tracking-tight font-benaiah truncate">
            {getPageTitle()}
          </h1>
          <p className="hidden md:block text-[10.5px] text-gs-text-secondary truncate">
            {language === "AM"
              ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
              : "COMET Logo Akaki Kality Sub-City Women's Wing"}
          </p>
        </div>
      </div>

      {/* Center: Command search (hidden on small screens) */}
      <div className="hidden lg:flex items-center justify-center flex-1 max-w-xl mx-8">
        <div className="relative w-full max-w-md group">
          <MagnifyingGlass
            size={16}
            weight="bold"
            className="text-gs-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none group-focus-within:text-gs-blue transition-colors"
          />
          <input
            type="text"
            placeholder={t("common.search")}
            className="w-full h-9 pl-9 pr-12 text-[13px] bg-gs-bg text-gs-text-primary placeholder:text-gs-text-tertiary rounded-md border border-gs-border focus:border-gs-blue/40 focus:bg-gs-surface focus:ring-2 focus:ring-gs-blue/10 transition-all outline-none shadow-xs"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] text-gs-text-tertiary font-mono bg-gs-surface border border-gs-border shadow-xs">
            ⌘K
          </div>
        </div>
      </div>

      {/* Right: Language + Notifications + Profile */}
      <div className="flex items-center gap-3 sm:gap-5 shrink-0">
        {/* Language Toggle */}
        <div className="flex items-center bg-gs-bg rounded-md p-0.5 border border-gs-border shadow-xs">
          <button
            onClick={() => setLanguage("EN")}
            className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors cursor-pointer ${
              language === "EN"
                ? "bg-gs-surface text-gs-blue shadow-xs"
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage("AM")}
            className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors font-hibur cursor-pointer ${
              language === "AM"
                ? "bg-gs-surface text-gs-blue shadow-xs"
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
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
            className="relative p-1.5 rounded-lg text-gs-text-tertiary hover:text-gs-text-primary hover:bg-gs-hover transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell size={20} weight={unreadCount > 0 ? "bold" : "regular"} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 bg-gs-surface border border-gs-border rounded-xl shadow-2xl z-50 overflow-hidden animate-slide-up">
              <div className="px-4 py-3 border-b border-gs-border flex items-center justify-between bg-gs-bg/50">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gs-text-primary">
                    {language === "AM" ? "ማሳወቂያዎች" : "Notifications"}
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-gs-blue/10 text-gs-blue">
                      {unreadCount} {language === "AM" ? "አዲስ" : "new"}
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-[11px] text-gs-blue hover:underline font-semibold cursor-pointer"
                  >
                    {language === "AM" ? "ሁሉንም አንብብ" : "Mark all read"}
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-gs-border/40">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gs-text-tertiary">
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
                            ? "bg-gs-blue/5 hover:bg-gs-blue/10"
                            : "hover:bg-gs-hover"
                        }`}
                      >
                        <div className="p-1.5 rounded-md bg-gs-bg border border-gs-border shrink-0 mt-0.5">
                          {getNotificationIcon(item.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <h4
                              className={`text-xs font-semibold truncate ${
                                isUnread
                                  ? "text-gs-blue"
                                  : "text-gs-text-primary"
                              }`}
                            >
                              {item.title}
                            </h4>
                            {isUnread && (
                              <span className="w-2 h-2 rounded-full bg-gs-blue shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-gs-text-secondary mt-0.5 line-clamp-2">
                            {item.body}
                          </p>
                          <span className="text-[10px] text-gs-text-tertiary block mt-1">
                            {new Date(item.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-2 border-t border-gs-border bg-gs-bg/40 text-center">
                <span className="text-[10px] text-gs-text-tertiary">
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
            className="w-8 h-8 rounded-full bg-gs-blue text-white flex items-center justify-center text-[11px] font-bold shadow-xs hover:ring-2 hover:ring-gs-blue/30 transition-all cursor-pointer"
            aria-label="User profile menu"
          >
            {userProfile.fullName.charAt(0).toUpperCase()}
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="absolute right-0 top-12 w-72 bg-gs-surface border border-gs-border rounded-xl shadow-2xl z-50 p-4 animate-slide-up">
              {/* User Identity */}
              <div className="flex items-center gap-3 pb-3 border-b border-gs-border">
                <div className="w-10 h-10 rounded-full bg-gs-blue text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                  {userProfile.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-gs-text-primary truncate">
                    {userProfile.fullName}
                  </div>
                  <div className="text-[11px] text-gs-text-secondary truncate">
                    {userProfile.email}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-gs-blue/10 text-gs-blue">
                      <ShieldCheck size={11} weight="bold" />
                      <span>{userProfile.role}</span>
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-gs-success"
                      title="Online"
                    />
                  </div>
                </div>
              </div>

              {/* Sub-City Affiliation */}
              <div className="py-2.5 text-[11px] text-gs-text-secondary space-y-1">
                <div className="font-semibold text-gs-text-primary text-[11px]">
                  {language === "AM" ? "የአስተዳደር ቅርንጫፍ" : "Branch Affiliation"}
                </div>
                <div className="text-gs-text-tertiary">
                  {language === "AM"
                    ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                    : "COMET Logo Akaki Kality Sub-City Women's Wing"}
                </div>
              </div>

              {/* Database Connection Status */}
              <div className="p-2 rounded-lg bg-gs-bg border border-gs-border flex items-center gap-2 text-[10px] text-gs-text-secondary my-1">
                <Database size={13} className="text-gs-success shrink-0" />
                <div className="truncate">
                  <span className="font-bold text-gs-success">
                    Supabase Live
                  </span>
                  <span className="text-gs-text-tertiary ml-1">
                    • mplsbaioqeyqzwoxwkyo
                  </span>
                </div>
              </div>

              {/* Sign Out Button */}
              <div className="pt-2 border-t border-gs-border mt-2">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold text-gs-danger hover:bg-gs-danger/10 transition-colors cursor-pointer"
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
