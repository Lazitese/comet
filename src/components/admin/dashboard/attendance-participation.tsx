"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";
import { Circle, TrendUp, TrendDown, Minus } from "@phosphor-icons/react";

interface MemberRecord {
  id: string;
  name: string;
  memberId: string;
  groupName: string;
  groupId: string;
  totalExpected: number;
  completedAttendances: number;
  absences: number;
  attendancePercent: number;
  status: string;
}

interface AttendanceParticipationProps {
  members: MemberRecord[];
}

export function AttendanceParticipation({
  members,
}: AttendanceParticipationProps) {
  const { t, language } = useLanguage();

  // Early state — no meetings have started yet, so all members have 0 expected
  const hasAnyData = members.some((m) => m.totalExpected > 0);

  // Sort members: most reliable at top, needs attention at bottom
  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      // If no data, sort alphabetically
      if (a.totalExpected === 0 && b.totalExpected === 0)
        return a.name.localeCompare(b.name);
      // Members with data first
      if (a.totalExpected === 0) return 1;
      if (b.totalExpected === 0) return -1;
      return b.attendancePercent - a.attendancePercent;
    });
  }, [members]);

  // Group members by their groups
  const groupedMembers = useMemo(() => {
    const map = new Map<string, MemberRecord[]>();
    members.forEach((m) => {
      const list = map.get(m.groupName) || [];
      list.push(m);
      map.set(m.groupName, list);
    });
    return Array.from(map.entries());
  }, [members]);

  if (!members || members.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        {t("dashboard.hero.empty.title")}
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6 flex items-center justify-between">
        <span>{t("dashboard.participation.title")}</span>
        <span className="text-[11px] font-mono bg-gs-bg px-2 py-0.5 rounded border border-gs-border/50 text-gs-text-tertiary normal-case">
          {members.length} {t("dashboard.overview.total_members").toLowerCase()}
        </span>
      </div>

      {/* Member Roster by Group */}
      <div className="space-y-6">
        {groupedMembers.map(([groupName, groupMembers]) => (
          <div key={groupName}>
            <h3 className="text-[11px] font-bold text-gs-text-secondary uppercase tracking-widest mb-3 flex items-center gap-2">
              <Circle size={8} weight="fill" className="text-gs-blue" />
              {groupName}
              <span className="text-gs-text-tertiary font-mono">
                ({groupMembers.length})
              </span>
            </h3>

            <div className="space-y-1">
              {groupMembers.map((m) => {
                // Determine status styling based on real data
                const hasData = m.totalExpected > 0;
                const pct = m.attendancePercent;

                let statusColor = "text-gs-text-tertiary";
                let bgColor = "";
                let statusLabel =
                  language === "AM" ? "ገና ያልጀመረ" : "Awaiting first session";
                let StatusIcon = Minus;

                if (hasData) {
                  if (pct >= 85) {
                    statusColor = "text-gs-success";
                    bgColor = "bg-gs-success/10";
                    statusLabel = `${pct}%`;
                    StatusIcon = TrendUp;
                  } else if (pct >= 60) {
                    statusColor = "text-gs-warning";
                    bgColor = "bg-gs-warning/10";
                    statusLabel = `${pct}%`;
                    StatusIcon = Minus;
                  } else {
                    statusColor = "text-gs-danger";
                    bgColor = "bg-gs-danger/10";
                    statusLabel = `${pct}%`;
                    StatusIcon = TrendDown;
                  }
                }

                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between group py-2 px-2 -mx-2 rounded-lg hover:bg-gs-bg transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Avatar initial */}
                      <div className="w-7 h-7 rounded-full bg-gs-blue/10 text-gs-blue flex items-center justify-center text-[11px] font-bold shrink-0 border border-gs-blue/20">
                        {m.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="text-[13px] font-semibold text-gs-text-primary group-hover:text-gs-blue transition-colors truncate block"
                        >
                          {m.name}
                        </Link>
                        <span className="text-[11px] text-gs-text-tertiary font-mono">
                          {m.memberId}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 text-[12px] font-medium ${statusColor} ${bgColor} px-2 py-0.5 rounded-md shrink-0`}
                    >
                      {hasData && <StatusIcon size={12} weight="bold" />}
                      <span>{statusLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Summary Footer */}
      {!hasAnyData && (
        <div className="mt-6 pt-4 border-t border-gs-border/40">
          <div className="bg-gs-bg/70 border border-gs-border/40 rounded-lg p-4 text-center">
            <p className="text-[13px] text-gs-text-secondary">
              {language === "AM"
                ? "ስብሰባዎች ሲጀምሩ የአባላት ተሳትፎ መረጃ እዚህ ይታያል።"
                : "Member participation data will populate once meetings begin."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
