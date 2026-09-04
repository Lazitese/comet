"use client";

import { format } from "date-fns";
import Link from "next/link";
import { formatTimeCompact } from "@/lib/utils";
import { Check, ArrowRight } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface TodayCommandAreaProps {
  todayOccurrences: any[];
}

export function TodayCommandArea({ todayOccurrences }: TodayCommandAreaProps) {
  const { language, t } = useLanguage();

  if (!todayOccurrences || todayOccurrences.length === 0) {
    return (
      <div className="py-8 text-gs-text-secondary text-[14px]">
        {language === "EN" 
          ? "No meetings scheduled for today." 
          : "ለዛሬ የታቀደ ስብሰባ የለም።"}
      </div>
    );
  }

  const live = todayOccurrences.filter(o => o.status === "ACTIVE" || o.meetings?.[0]?.status === "ACTIVE").length;
  const completed = todayOccurrences.filter(o => o.status === "COMPLETED" || o.meetings?.[0]?.status === "COMPLETED").length;
  const upcoming = todayOccurrences.length - live - completed;

  return (
    <div className="space-y-6">
      
      {/* Overview Line */}
      <div className="text-[13px] text-gs-text-secondary font-medium pb-2 border-b border-gs-border/50">
        <span className="text-gs-text-primary font-semibold">{todayOccurrences.length}</span> {language === "EN" ? "meetings scheduled" : "ስብሰባዎች ተይዘዋል"}
        <span className="mx-2">·</span>
        <span className="text-gs-text-primary font-semibold">{completed}</span> {language === "EN" ? "completed" : "ተጠናቅቋል"}
        <span className="mx-2">·</span>
        <span className={live > 0 ? "text-gs-blue font-semibold" : "text-gs-text-primary font-semibold"}>{live}</span> {language === "EN" ? "live" : "በቀጥታ"}
        <span className="mx-2">·</span>
        <span className="text-gs-text-primary font-semibold">{upcoming}</span> {language === "EN" ? "upcoming" : "በቅርብ ቀን"}
      </div>

      <div className="space-y-8">
        {todayOccurrences.map((occ, index) => {
          const timeStr = formatTimeCompact(occ.expected_start_at);
          const groupName = Array.isArray(occ.group) ? occ.group[0]?.name : occ.group?.name;
          const scheduleTitle = Array.isArray(occ.schedule) ? occ.schedule[0]?.title : occ.schedule?.title;
          
          let actualMeeting = null;
          if (occ.meetings && occ.meetings.length > 0) {
            actualMeeting = occ.meetings[0];
          }

          const isLive = occ.status === "ACTIVE" || actualMeeting?.status === "ACTIVE";
          const isCompleted = occ.status === "COMPLETED" || actualMeeting?.status === "COMPLETED";
          const isMissed = occ.status === "MISSED" || occ.status === "UNRECORDED";

          let total = actualMeeting?.meeting_participants?.length || 0;
          let present = actualMeeting?.attendance_records?.filter((a: any) => a.status === "COMPLETED" || a.status === "CHECKED_IN").length || 0;
          let rate = total > 0 ? Math.round((present / total) * 100) : 0;
          
          if (!isLive && !isCompleted && !isMissed) {
             // Fallback for expected members if upcoming
             total = 21; // Placeholder for demo
          }

          return (
            <div key={occ.id} className="relative flex items-start gap-5 group">
              {/* Time */}
              <div className="w-12 shrink-0 pt-1">
                <span className="font-mono text-[13px] font-medium text-gs-text-primary">{timeStr}</span>
              </div>

              {/* Content */}
              <div className={`flex-1 ${isLive ? "bg-gs-blue/5 border border-gs-blue/20 p-5 rounded-lg shadow-sm" : ""}`}>
                <div className={`font-semibold text-[14px] uppercase tracking-wide ${isLive ? "text-gs-blue" : "text-gs-text-primary"}`}>
                  {groupName}
                </div>
                <div className="text-[13.5px] text-gs-text-secondary mt-1">
                  {scheduleTitle || "Meeting"}
                </div>

                {/* LIVE STATE */}
                {isLive && (
                  <div className="mt-4 space-y-4">
                    <div className="flex items-center gap-1.5 text-gs-blue font-bold text-[12px] uppercase tracking-wider">
                      <span className="relative flex h-2.5 w-2.5 mr-1">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gs-blue opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gs-blue"></span>
                      </span>
                      LIVE NOW
                    </div>
                    
                    <div className="text-[13.5px] text-gs-text-secondary">
                      Started {format(new Date(actualMeeting?.actual_start_at || occ.expected_start_at), "HH:mm")}
                      <br/>
                      <span className="text-gs-text-primary font-semibold">{present} / {total}</span> verified
                      <span className="text-gs-text-primary font-semibold ml-3">{rate}%</span> attendance
                    </div>

                    <div className="h-1.5 w-full bg-gs-blue/10 rounded-full overflow-hidden">
                      <div className="h-full bg-gs-blue transition-all" style={{ width: `${rate}%` }} />
                    </div>

                    <Link href={`/admin/meetings/${actualMeeting?.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gs-blue hover:text-gs-blue-hover mt-1 transition-colors">
                      Open live meeting <ArrowRight size={14} weight="bold" />
                    </Link>
                  </div>
                )}

                {/* COMPLETED STATE */}
                {isCompleted && (
                  <div className="mt-3">
                    <div className="text-[13px] text-gs-text-secondary flex items-center gap-1.5 font-medium">
                      <Check size={16} weight="bold" className="text-gs-green" />
                      COMPLETED
                    </div>
                    <div className="text-[13px] text-gs-text-secondary mt-1">
                      <span className="text-gs-text-primary font-semibold">{present} / {total}</span> verified
                      <br/>
                      <span className="text-gs-text-primary font-semibold">{rate}%</span> attendance
                    </div>
                  </div>
                )}

                {/* UPCOMING STATE */}
                {!isLive && !isCompleted && !isMissed && (
                  <div className="mt-3">
                    <div className="text-[13px] text-gs-text-tertiary uppercase tracking-wider font-semibold">
                      Upcoming
                    </div>
                    <div className="text-[13px] text-gs-text-secondary mt-1">
                      {total} members expected
                    </div>
                    <Link href={`/admin/groups/${Array.isArray(occ.group) ? occ.group[0]?.id : occ.group?.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-gs-text-tertiary hover:text-gs-text-primary mt-2 transition-colors">
                      View group <ArrowRight size={14} weight="bold" />
                    </Link>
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
