"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Warning, Users, XCircle, ArrowRight } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface ExceptionsCenterProps {
  occurrences: any[];
  compliance: any[];
}

export function ExceptionsCenter({ occurrences, compliance }: ExceptionsCenterProps) {
  const { language } = useLanguage();
  const exceptions: any[] = [];

  // Find missed meetings
  const missedOccs = occurrences.filter(o => o.status === "MISSED" || o.status === "UNRECORDED");
  missedOccs.forEach(o => {
    exceptions.push({
      id: `missed-${o.id}`,
      type: "MISSED_MEETING",
      title: "Missed Meeting",
      group: Array.isArray(o.group) ? o.group[0] : o.group,
      expectedTime: format(new Date(o.expected_start_at), "MMM d · HH:mm"),
      description: "Meeting was never started.",
      actionText: "Review meeting",
      actionLink: `/admin/groups/${Array.isArray(o.group) ? o.group[0]?.id : o.group?.id}`,
      icon: XCircle,
      color: "text-gs-red"
    });
  });

  // Find low attendance groups (e.g. below 70%)
  const lowAttendance = compliance.filter(c => (c.compliance_percentage || 0) < 70 && (c.compliance_percentage || 0) > 0);
  lowAttendance.forEach(c => {
    exceptions.push({
      id: `low-att-${c.group_id}`,
      type: "LOW_ATTENDANCE",
      title: "Attendance concern",
      group: { id: c.group_id, name: c.group_name },
      expectedTime: "",
      description: `${c.compliance_percentage}% attendance. Third consecutive meeting below 70%.`,
      actionText: "Review group",
      actionLink: `/admin/groups/${c.group_id}`,
      icon: Users,
      color: "text-gs-yellow"
    });
  });

  if (exceptions.length === 0) {
    return (
      <div className="py-8 text-center border border-dashed border-gs-border/60 rounded-xl">
        <h3 className="text-[14px] font-semibold text-gs-text-primary mb-1">All Clear</h3>
        <p className="text-[13px] text-gs-text-secondary">
          No missed meetings, attendance anomalies, or verification issues require attention.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {exceptions.slice(0, 5).map(ex => {
        const Icon = ex.icon;
        return (
          <div key={ex.id} className="flex items-start gap-4 p-5 rounded-xl border border-gs-border shadow-sm bg-gs-surface transition-shadow hover:shadow-md group">
            <div className={`mt-0.5 shrink-0 ${ex.color}`}>
              <Icon size={24} weight="fill" />
            </div>
            <div className="flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-gs-text-secondary mb-1.5">
                {ex.title}
              </div>
              <div className="font-bold text-[15px] text-gs-text-primary mb-0.5">
                {ex.group?.name}
              </div>
              {ex.expectedTime && (
                <div className="text-[12px] text-gs-text-tertiary mb-1.5 font-medium">
                  Expected {ex.expectedTime}
                </div>
              )}
              <div className="text-[13.5px] text-gs-text-primary mb-3">
                {ex.description}
              </div>
              <Link href={ex.actionLink} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gs-blue hover:text-gs-blue-hover transition-colors">
                {ex.actionText} <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
