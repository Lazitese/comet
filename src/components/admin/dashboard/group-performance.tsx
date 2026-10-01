"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Circle } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface GroupPerformanceProps {
  groups: any[];
  occurrences?: any[];
}

export function GroupPerformance({
  groups,
  occurrences = [],
}: GroupPerformanceProps) {
  const { t, language } = useLanguage();

  if (!groups || groups.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        {t("dashboard.hero.empty.title")}
      </div>
    );
  }

  const data = useMemo(() => {
    return groups
      .map((g) => {
        const compliance = Number(g.compliance_percentage || 0);
        const expected = g.total_expected_meetings || 0;
        const completed = g.completed_meetings || 0;
        const unrecorded = g.unrecorded_meetings || 0;

        // Count real attendance from occurrences for this group
        const groupOccurrences = occurrences.filter((occ) => {
          const group = Array.isArray(occ.group) ? occ.group[0] : occ.group;
          return group?.id === g.group_id;
        });

        // Calculate real attendance rate from actual meeting data
        let totalParticipants = 0;
        let totalPresent = 0;

        groupOccurrences.forEach((occ) => {
          const meeting = occ.meetings?.[0];
          if (meeting) {
            const participants = meeting.meeting_participants?.length || 0;
            const present =
              meeting.attendance_records?.filter(
                (a: any) =>
                  a.status === "COMPLETED" || a.status === "CHECKED_IN",
              ).length || 0;
            totalParticipants += participants;
            totalPresent += present;
          }
        });

        const attendanceRate =
          totalParticipants > 0
            ? Math.round((totalPresent / totalParticipants) * 100)
            : 0;

        // Count completed meetings as streak (consecutive completed sessions)
        let streak = 0;
        if (completed > 0) {
          // Sort occurrences by date descending and count consecutive completions
          const sorted = [...groupOccurrences].sort(
            (a, b) =>
              new Date(b.expected_start_at).getTime() -
              new Date(a.expected_start_at).getTime(),
          );
          for (const occ of sorted) {
            const isCompleted =
              occ.status === "COMPLETED" ||
              occ.meetings?.[0]?.status === "COMPLETED";
            if (isCompleted) streak++;
            else break;
          }
        }

        // Determine status based on real data
        let status = "pending";
        let statusText = language === "AM" ? "በመጠባበቅ ላይ" : "Pending";
        let colorClass = "text-gs-text-tertiary";

        if (expected === 0) {
          status = "no-data";
          statusText = language === "AM" ? "መረጃ የለም" : "No Data";
          colorClass = "text-gs-text-tertiary";
        } else if (compliance >= 90 && attendanceRate >= 85) {
          status = "healthy";
          statusText = t("status.healthy");
          colorClass = "text-gs-success";
        } else if (compliance >= 70 || attendanceRate >= 70) {
          status = "attention";
          statusText = t("status.attention");
          colorClass = "text-gs-warning";
        } else if (compliance > 0) {
          status = "critical";
          statusText = t("status.critical");
          colorClass = "text-gs-danger";
        }

        return {
          id: g.group_id,
          name: g.group_name,
          expected,
          completed,
          compliance: Math.round(compliance),
          attendanceRate,
          totalParticipants,
          totalPresent,
          streak,
          status,
          statusText,
          colorClass,
        };
      })
      .sort((a, b) => b.compliance - a.compliance || b.expected - a.expected);
  }, [groups, occurrences, t, language]);

  return (
    <div className="w-full">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6">
        {t("dashboard.performance.title")}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13.5px] border-collapse min-w-[600px]">
          <thead>
            <tr>
              <th className="pb-3 px-3 font-medium text-gs-text-secondary border-b border-gs-border/60">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.group")}
                </span>
              </th>
              <th className="pb-3 px-3 font-medium text-gs-text-secondary border-b border-gs-border/60">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.meetings")}
                </span>
              </th>
              <th className="pb-3 px-3 font-medium text-gs-text-secondary border-b border-gs-border/60">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.attendance")}
                </span>
              </th>
              <th className="pb-3 px-3 font-medium text-gs-text-secondary border-b border-gs-border/60 text-right">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.streak")}
                </span>
              </th>
              <th className="pb-3 px-3 font-medium text-gs-text-secondary border-b border-gs-border/60 text-right">
                <span className="text-[11px] font-mono text-gs-text-tertiary uppercase tracking-widest">
                  {t("dashboard.performance.status")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gs-border/40">
            {data.map((g) => (
              <tr
                key={g.id}
                className="group hover:bg-gs-bg transition-colors cursor-pointer"
              >
                <td className="py-4 px-3">
                  <Link href={`/admin/groups/${g.id}`} className="block">
                    <span className="font-semibold text-gs-text-primary group-hover:text-gs-blue transition-colors text-[14px]">
                      {g.name}
                    </span>
                  </Link>
                </td>
                <td className="py-4 px-3 tabular-nums text-gs-text-primary text-[14px]">
                  <span className="font-semibold">{g.completed}</span>
                  <span className="text-gs-text-secondary">
                    {" "}
                    / {g.expected}
                  </span>
                </td>
                <td className="py-4 px-3 tabular-nums text-gs-text-primary text-[14px]">
                  {g.totalParticipants > 0 ? (
                    <span>{g.attendanceRate}%</span>
                  ) : (
                    <span className="text-gs-text-tertiary">—</span>
                  )}
                </td>
                <td className="py-4 px-3 text-right tabular-nums text-gs-text-primary text-[14px]">
                  {g.streak > 0 ? g.streak : "—"}
                </td>
                <td className="py-4 px-3 text-right">
                  <div
                    className={`flex items-center justify-end gap-2 text-[13px] font-medium ${g.colorClass}`}
                  >
                    <Circle size={10} weight="fill" />
                    {g.statusText}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
