"use client";

import { format, subDays, isSameDay } from "date-fns";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";

interface MeetingAccountabilityProps {
  occurrences: any[];
}

export function MeetingAccountability({
  occurrences,
}: MeetingAccountabilityProps) {
  const { language, t } = useLanguage();

  if (!occurrences || occurrences.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        {t("dashboard.hero.empty.title")}
      </div>
    );
  }

  // Generate last 7 days including today
  const days = Array.from({ length: 7 }).map((_, i) =>
    subDays(new Date(), 6 - i),
  );

  const getDayName = (date: Date) => {
    const enDay = format(date, "EEE");
    if (language === "AM") {
      const amDays: Record<string, string> = {
        Mon: "ሰኞ",
        Tue: "ማክሰ",
        Wed: "ረቡዕ",
        Thu: "ሐሙስ",
        Fri: "አርብ",
        Sat: "ቅዳሜ",
        Sun: "እሑድ",
      };
      return amDays[enDay] || enDay;
    }
    return enDay;
  };

  const getMonthDay = (date: Date) => {
    return format(date, "MMM d");
  };

  // Get unique groups
  const groupMap = new Map();
  occurrences.forEach((occ) => {
    const group = Array.isArray(occ.group) ? occ.group[0] : occ.group;
    if (group && !groupMap.has(group.id)) {
      groupMap.set(group.id, group);
    }
  });
  const uniqueGroups = Array.from(groupMap.values()).slice(0, 5);

  return (
    <div className="w-full">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6">
        {t("dashboard.matrix.title")}
      </div>

      <div className="overflow-x-auto pb-6">
        <table className="w-full text-left text-[14px] border-collapse min-w-[500px]">
          <thead>
            <tr>
              <th className="pb-4 px-3 font-medium text-gs-text-secondary w-[200px] border-b border-gs-border/60">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.group")}
                </span>
              </th>
              {days.map((day, i) => (
                <th
                  key={i}
                  className="pb-4 px-2 text-center w-[40px] border-b border-gs-border/60"
                >
                  <div className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                    {getDayName(day)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gs-border/30">
            {uniqueGroups.map((group) => {
              return (
                <tr
                  key={group.id}
                  className="group hover:bg-gs-bg transition-colors"
                >
                  <td className="py-4 px-3">
                    <Link
                      href={`/admin/groups/${group.id}`}
                      className="font-semibold text-[13.5px] text-gs-text-primary hover:text-gs-blue transition-colors"
                    >
                      {group.name}
                    </Link>
                  </td>

                  {days.map((day, i) => {
                    // Find occurrence for this group on this day
                    const occ = occurrences.find((o) => {
                      const oGroup = Array.isArray(o.group)
                        ? o.group[0]
                        : o.group;
                      return (
                        oGroup?.id === group.id &&
                        isSameDay(new Date(o.expected_start_at), day)
                      );
                    });

                    if (!occ) {
                      return (
                        <td
                          key={i}
                          className="py-4 px-2 text-center align-middle"
                        >
                          <span className="text-gs-text-tertiary opacity-30 text-xs select-none">
                            ○
                          </span>
                        </td>
                      );
                    }

                    let actualMeeting = null;
                    if (occ.meetings && occ.meetings.length > 0) {
                      actualMeeting = occ.meetings[0];
                    }

                    const isLive =
                      occ.status === "ACTIVE" ||
                      actualMeeting?.status === "ACTIVE";
                    const isCompleted =
                      occ.status === "COMPLETED" ||
                      actualMeeting?.status === "COMPLETED";
                    const isMissed =
                      occ.status === "MISSED" || occ.status === "UNRECORDED";

                    let node = "○";
                    let color = "text-gs-text-tertiary opacity-30";
                    let statusText = t("status.not_scheduled");

                    if (isCompleted) {
                      node = "●";
                      color = "text-gs-blue";
                      statusText = t("status.completed");
                    } else if (isLive) {
                      node = "◉";
                      color = "text-gs-blue animate-pulse";
                      statusText = t("status.live");
                    } else if (isMissed) {
                      node = "×";
                      color = "text-gs-danger font-bold";
                      statusText = t("status.missed");
                    } else {
                      node = "◐";
                      color = "text-gs-warning";
                      statusText = t("status.incomplete");
                    }

                    const linkHref = actualMeeting?.id
                      ? `/admin/meetings/${actualMeeting.id}`
                      : `/admin/groups/${group.id}`;

                    let total =
                      actualMeeting?.meeting_participants?.length || 0;
                    let present =
                      actualMeeting?.attendance_records?.filter(
                        (a: any) =>
                          a.status === "COMPLETED" || a.status === "CHECKED_IN",
                      ).length || 0;

                    return (
                      <td
                        key={i}
                        className="py-4 px-2 text-center align-middle relative group/cell"
                      >
                        <Link
                          href={linkHref}
                          className={`text-xl leading-none select-none ${color} hover:opacity-70 transition-opacity flex items-center justify-center`}
                        >
                          {node}
                        </Link>

                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-gs-surface border border-gs-border rounded-md shadow-lg p-3 opacity-0 invisible group-hover/cell:opacity-100 group-hover/cell:visible transition-all z-20 pointer-events-none">
                          <div className="text-[12px] font-bold text-gs-text-primary">
                            {group.name}
                          </div>
                          <div className="text-[11px] text-gs-text-secondary mt-0.5">
                            {getMonthDay(day)}
                          </div>
                          <div
                            className={`mt-2 text-[11px] font-bold uppercase tracking-wider ${
                              isCompleted
                                ? "text-gs-success"
                                : isLive
                                  ? "text-gs-blue"
                                  : isMissed
                                    ? "text-gs-danger"
                                    : "text-gs-warning"
                            }`}
                          >
                            {statusText}
                          </div>
                          {(isCompleted || isLive) && (
                            <div className="mt-1 text-[11px] text-gs-text-secondary flex justify-between">
                              <span>
                                {t("dashboard.performance.attendance")}
                              </span>
                              <span className="font-semibold text-gs-text-primary">
                                {present} / {total}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
