"use client";

import {
  PlayCircle,
  CheckCircle,
  WarningCircle,
  UserPlus,
  XCircle,
  Prohibit,
  GearSix,
  UsersThree,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { formatEthiopianDateTime } from "@/lib/ethiopian-date";

interface OperationalActivityProps {
  activity: any[];
}

export function OperationalActivity({ activity }: OperationalActivityProps) {
  const { t, language } = useLanguage();

  const getEventIcon = (type: string) => {
    switch (type) {
      case "MEETING_STARTED":
        return <PlayCircle size={18} weight="fill" className="text-gs-blue" />;
      case "MEETING_COMPLETED":
        return (
          <CheckCircle size={18} weight="fill" className="text-gs-success" />
        );
      case "MEMBER_VERIFIED":
        return <UserPlus size={18} weight="fill" className="text-gs-blue" />;
      case "MEETING_MISSED":
        return <XCircle size={18} weight="fill" className="text-gs-danger" />;
      case "MEETING_CANCELLED":
        return <Prohibit size={18} weight="fill" className="text-gs-warning" />;
      case "GROUP_CREATED":
        return <UsersThree size={18} weight="fill" className="text-gs-blue" />;
      case "SYSTEM_INIT":
        return (
          <GearSix size={18} weight="fill" className="text-gs-text-secondary" />
        );
      default:
        return (
          <WarningCircle
            size={18}
            weight="fill"
            className="text-gs-text-tertiary"
          />
        );
    }
  };

  const getEventText = (event: any) => {
    const data = event.new_data || {};

    if (language === "AM") {
      switch (event.event_type) {
        case "MEETING_STARTED":
          return `ስብሰባ ተጀምሯል`;
        case "MEETING_COMPLETED":
          return `ስብሰባ ተጠናቋል`;
        case "MEMBER_VERIFIED":
          return `አባል ተረጋግጧል`;
        case "MEETING_MISSED":
          return `ስብሰባ ያልተገኙበት`;
        case "MEETING_CANCELLED":
          return `ስብሰባ ተሰርዟል`;
        case "GROUP_CREATED":
          return `ቡድን ተፈጥሯል: ${data.name || ""}`;
        case "SYSTEM_INIT":
          return `ስርዓቱ ተዘጋጅቷል (${data.groups_created || 0} ቡድኖች, ${data.members_created || 0} አባላት)`;
        default:
          return event.event_type;
      }
    }

    switch (event.event_type) {
      case "MEETING_STARTED":
        return `Meeting started`;
      case "MEETING_COMPLETED":
        return `Meeting completed`;
      case "MEMBER_VERIFIED":
        return `Member verification via ${event.metadata?.method || "GPS"}`;
      case "MEETING_MISSED":
        return `Meeting missed`;
      case "MEETING_CANCELLED":
        return `Meeting cancelled`;
      case "GROUP_CREATED":
        return `Group created: ${data.name || ""}`;
      case "SYSTEM_INIT":
        return `System initialized (${data.groups_created || 0} groups, ${data.members_created || 0} members)`;
      default:
        return event.event_type;
    }
  };

  if (!activity || activity.length === 0) {
    return (
      <div className="w-full space-y-4">
        <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6">
          {t("dashboard.activity.title")}
        </div>
        <div className="py-6 text-center bg-gs-bg/70 border border-gs-border/40 rounded-lg">
          <p className="text-[13px] text-gs-text-secondary">
            {language === "AM"
              ? "የቅርብ ጊዜ እንቅስቃሴ የለም።"
              : "No recent operational activity."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6">
        {t("dashboard.activity.title")}
      </div>

      <div className="space-y-3">
        {activity.map((event) => (
          <div
            key={event.id}
            className="flex items-start gap-3 group hover:bg-gs-bg p-2 -ml-2 rounded-lg transition-colors cursor-default"
          >
            <div className="mt-0.5 shrink-0 bg-gs-bg p-1.5 rounded-full border border-gs-border/60 shadow-sm">
              {getEventIcon(event.event_type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] text-gs-text-primary leading-tight font-medium group-hover:text-gs-blue transition-colors">
                {getEventText(event)}
              </div>
              {event.reason && (
                <div className="text-[12px] text-gs-text-secondary mt-0.5 truncate">
                  {event.reason}
                </div>
              )}
              <div
                className="text-[11px] font-mono text-gs-text-tertiary mt-1"
                suppressHydrationWarning
              >
                {formatEthiopianDateTime(event.created_at, {
                  lang: language === "AM" ? "am" : "en",
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
