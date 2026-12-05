"use client";

import Link from "next/link";
import { Warning, Users, XCircle } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { formatEthiopianDateTime } from "@/lib/ethiopian-date";

interface ExceptionsCenterProps {
  occurrences: any[];
  compliance: any[];
}

export function ExceptionsCenter({
  occurrences,
  compliance,
}: ExceptionsCenterProps) {
  const { t, language } = useLanguage();
  const exceptions: any[] = [];

  // Find missed meetings
  const missedOccs = occurrences.filter(
    (o) => o.status === "MISSED" || o.status === "UNRECORDED",
  );
  missedOccs.forEach((o) => {
    exceptions.push({
      id: `missed-${o.id}`,
      type: "MISSED_MEETING",
      title: language === "AM" ? "ያመለጠ ስብሰባ" : "Missed Meeting",
      group: Array.isArray(o.group) ? o.group[0] : o.group,
      expectedTime: formatEthiopianDateTime(o.expected_start_at, {
        lang: language === "AM" ? "am" : "en",
      }),
      description:
        language === "AM" ? "ስብሰባው አልተጀመረም" : "Meeting was never started.",
      actionText: t("action.review"),
      actionLink: `/admin/groups/${Array.isArray(o.group) ? o.group[0]?.id : o.group?.id}`,
      icon: XCircle,
      color: "text-gs-danger",
      bg: "bg-gs-danger/10 border-gs-danger/20",
    });
  });

  // Find low attendance groups (e.g. below 70%)
  const lowAttendance = compliance.filter(
    (c) =>
      (c.compliance_percentage || 0) < 70 && (c.compliance_percentage || 0) > 0,
  );
  lowAttendance.forEach((c) => {
    exceptions.push({
      id: `low-att-${c.group_id}`,
      type: "LOW_ATTENDANCE",
      title: language === "AM" ? "የተሳትፎ ስጋት" : "Attendance concern",
      group: { id: c.group_id, name: c.group_name },
      expectedTime: "",
      description:
        language === "AM"
          ? `${Math.round(c.compliance_percentage)}% ተሳትፎ። ከ 70% በታች።`
          : `${Math.round(c.compliance_percentage)}% attendance. Consistently below 70%.`,
      actionText: t("action.review"),
      actionLink: `/admin/groups/${c.group_id}`,
      icon: Users,
      color: "text-gs-warning",
      bg: "bg-gs-warning/10 border-gs-warning/20",
    });
  });

  return (
    <div className="w-full space-y-4">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-2 flex justify-between items-end">
        <span>{t("dashboard.exceptions.title")}</span>
        {exceptions.length > 0 && (
          <span className="bg-gs-danger/10 text-gs-danger px-2 py-0.5 rounded-sm text-[11px] font-bold">
            {exceptions.length}
          </span>
        )}
      </div>

      {exceptions.length === 0 ? (
        <div className="py-8 text-center bg-gs-bg border border-gs-border/60 rounded-lg">
          <h3 className="text-[13px] font-semibold text-gs-text-primary mb-1">
            {language === "EN" ? "All Clear" : "ምንም ችግር የለም"}
          </h3>
          <p className="text-[12px] text-gs-text-secondary">
            {language === "EN"
              ? "No missed meetings or anomalies require attention."
              : "ምንም ያመለጡ ስብሰባዎች ወይም ያልተለመዱ ነገሮች ትኩረት አይፈልጉም።"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {exceptions.slice(0, 5).map((ex) => {
            const Icon = ex.icon;
            return (
              <div
                key={ex.id}
                className={`flex items-start gap-3 p-4 rounded-lg border transition-colors group ${ex.bg}`}
              >
                <div className={`mt-0.5 shrink-0 ${ex.color}`}>
                  <Icon size={20} weight="fill" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-gs-text-primary/70">
                      {ex.title}
                    </div>
                    {ex.expectedTime && (
                      <div className="text-[11px] text-gs-text-secondary font-mono">
                        {ex.expectedTime}
                      </div>
                    )}
                  </div>
                  <div className="font-semibold text-[14px] text-gs-text-primary mb-0.5 truncate">
                    {ex.group?.name}
                  </div>
                  <div className="text-[13px] text-gs-text-secondary mb-3">
                    {ex.description}
                  </div>
                  <Link
                    href={ex.actionLink}
                    className="inline-flex items-center gap-1.5 text-[12px] font-bold text-gs-blue hover:text-gs-blue-secondary transition-colors"
                  >
                    {ex.actionText}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
