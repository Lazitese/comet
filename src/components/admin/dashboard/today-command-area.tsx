"use client";

import Link from "next/link";
import {
  Check,
  ArrowRight,
  Circle,
  Record,
  WarningCircle,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import {
  formatEthiopianDate,
  formatEthiopianTime,
} from "@/lib/ethiopian-date";

interface TodayCommandAreaProps {
  todayOccurrences: any[];
}

export function TodayCommandArea({ todayOccurrences }: TodayCommandAreaProps) {
  const { t, language } = useLanguage();
  const ethLang = language === "AM" ? "am" : "en";

  if (!todayOccurrences || todayOccurrences.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        {t("dashboard.hero.empty.title")}
      </div>
    );
  }

  const live = todayOccurrences.filter(
    (o) => o.status === "ACTIVE" || o.meetings?.[0]?.status === "ACTIVE",
  ).length;
  const completed = todayOccurrences.filter(
    (o) => o.status === "COMPLETED" || o.meetings?.[0]?.status === "COMPLETED",
  ).length;
  const upcoming = todayOccurrences.length - live - completed;

  return (
    <div className="space-y-6">
      {/* Overview Line */}
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest">
        {t("dashboard.today.title")} ·{" "}
        {formatEthiopianDate(new Date(), { lang: ethLang, compact: true })}
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 mb-6 text-[13px] text-gs-text-secondary">
        <span className="font-semibold text-gs-text-primary">
          {todayOccurrences.length}
        </span>{" "}
        {t("dashboard.hero.expected")}
        <span className="text-gs-border mx-2">·</span>
        <span className="font-semibold text-gs-text-primary">
          {completed}
        </span>{" "}
        {t("status.completed").toLowerCase()}
        <span className="text-gs-border mx-2">·</span>
        <span
          className={
            live > 0
              ? "font-semibold text-gs-blue"
              : "font-semibold text-gs-text-primary"
          }
        >
          {live}
        </span>{" "}
        {t("status.live").toLowerCase()}
        <span className="text-gs-border mx-2">·</span>
        <span className="font-semibold text-gs-text-primary">
          {upcoming}
        </span>{" "}
        {t("dashboard.today.upcoming").toLowerCase()}
      </div>

      <div className="relative border-l-2 border-gs-border/60 ml-[52px] space-y-10 py-2">
        {todayOccurrences.map((occ, index) => {
          const timeStr = formatEthiopianTime(occ.expected_start_at, {
            lang: ethLang,
            shortPeriod: true,
          });
          const groupName = Array.isArray(occ.group)
            ? occ.group[0]?.name
            : occ.group?.name;
          const scheduleTitle = Array.isArray(occ.schedule)
            ? occ.schedule[0]?.title
            : occ.schedule?.title;

          let actualMeeting = null;
          if (occ.meetings && occ.meetings.length > 0) {
            actualMeeting = occ.meetings[0];
          }

          const isLive =
            occ.status === "ACTIVE" || actualMeeting?.status === "ACTIVE";
          const isCompleted =
            occ.status === "COMPLETED" || actualMeeting?.status === "COMPLETED";
          const isMissed =
            occ.status === "MISSED" || occ.status === "UNRECORDED";

          let total = actualMeeting?.meeting_participants?.length || 0;
          let present =
            actualMeeting?.attendance_records?.filter(
              (a: any) => a.status === "COMPLETED" || a.status === "CHECKED_IN",
            ).length || 0;
          let rate = total > 0 ? Math.round((present / total) * 100) : 0;

          // No placeholder — total stays at 0 if no meeting data exists

          return (
            <div key={occ.id} className="relative flex items-start group">
              {/* Timeline Marker & Time */}
              <div className="absolute -left-[54px] w-12 text-right pt-1">
                <span className="font-mono text-[13px] font-medium text-gs-text-secondary group-hover:text-gs-text-primary transition-colors">
                  {timeStr}
                </span>
              </div>

              <div className="absolute -left-[7px] top-1.5 bg-gs-bg rounded-full">
                {isLive && (
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gs-blue opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-gs-blue border-2 border-gs-bg shadow-sm"></span>
                  </span>
                )}
                {isCompleted && (
                  <Record
                    size={16}
                    weight="fill"
                    className="text-gs-success bg-gs-bg -mt-0.5"
                  />
                )}
                {isMissed && (
                  <WarningCircle
                    size={16}
                    weight="fill"
                    className="text-gs-danger bg-gs-bg -mt-0.5"
                  />
                )}
                {!isLive && !isCompleted && !isMissed && (
                  <Circle
                    size={12}
                    weight="bold"
                    className="text-gs-text-tertiary bg-gs-bg ml-0.5"
                  />
                )}
              </div>

              {/* Content Box */}
              <div className="pl-6 w-full max-w-xl">
                <div className="flex items-center gap-2 mb-1">
                  {isLive && (
                    <span className="text-[11px] font-bold text-gs-blue uppercase tracking-widest bg-gs-blue/10 px-2 py-0.5 rounded-sm">
                      {t("dashboard.today.live")}
                    </span>
                  )}
                  {isCompleted && (
                    <span className="text-[11px] font-bold text-gs-success uppercase tracking-widest flex items-center gap-1">
                      <Check size={12} weight="bold" /> {t("status.completed")}
                    </span>
                  )}
                  {isMissed && (
                    <span className="text-[11px] font-bold text-gs-danger uppercase tracking-widest flex items-center gap-1">
                      {t("status.missed")}
                    </span>
                  )}
                  {!isLive && !isCompleted && !isMissed && (
                    <span className="text-[11px] font-bold text-gs-text-tertiary uppercase tracking-widest">
                      {t("dashboard.today.upcoming")}
                    </span>
                  )}
                </div>

                <div
                  className={`font-semibold text-[16px] tracking-tight ${isLive ? "text-gs-blue" : "text-gs-text-primary"}`}
                >
                  {groupName}
                </div>
                <div className="text-[13px] text-gs-text-secondary mt-0.5">
                  {scheduleTitle || "Scheduled Meeting"}
                </div>

                {/* LIVE STATE Details */}
                {isLive && (
                  <div className="mt-4 bg-gs-blue/5 border border-gs-blue/20 p-4 rounded-lg shadow-sm">
                    <div className="flex justify-between items-end mb-2">
                      <div className="text-[13px] text-gs-text-primary">
                        <span className="font-semibold">
                          {present} / {total}
                        </span>{" "}
                        {t("dashboard.today.verified")}
                      </div>
                      <div className="text-[11px] text-gs-text-secondary font-mono">
                        {formatEthiopianTime(
                          actualMeeting?.actual_start_at ||
                            occ.expected_start_at,
                          { lang: ethLang },
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-gs-blue/20 rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full bg-gs-blue transition-all"
                        style={{ width: `${rate}%` }}
                      />
                    </div>

                    <Link
                      href={`/admin/meetings/${actualMeeting?.id}`}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-gs-blue hover:text-gs-blue-secondary transition-colors"
                    >
                      {t("action.view_meeting")}
                    </Link>
                  </div>
                )}

                {/* COMPLETED STATE Details */}
                {isCompleted && (
                  <div className="mt-2 text-[13px] text-gs-text-secondary">
                    <span className="text-gs-text-primary font-medium">
                      {present} / {total}
                    </span>{" "}
                    {t("dashboard.today.verified")}
                    <span className="mx-2 border-l border-gs-border h-3 inline-block align-middle" />
                    <span className="text-gs-text-primary font-medium">
                      {rate}%
                    </span>{" "}
                    {t("dashboard.performance.attendance").toLowerCase()}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
