"use client";

import { format } from "date-fns";
import { Plus, CaretDown } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface DashboardHeaderProps {
  stats: {
    expected: number;
    completed: number;
    missed: number;
    unrecorded: number;
    meetingCompliancePercent: string | number;
    attendanceCompliancePercent: string | number;
    totalVerified: number;
  };
}

export function DashboardHeader({ stats }: DashboardHeaderProps) {
  const { language } = useLanguage();
  const incomplete = stats.expected - stats.completed - stats.missed - stats.unrecorded;

  // Visual bar calculations
  const total = stats.expected || 1;
  const completedPct = (stats.completed / total) * 100;
  const missedPct = (stats.missed / total) * 100;
  const incompletePct = (incomplete / total) * 100;
  const unrecordedPct = (stats.unrecorded / total) * 100;

  const getMetricString = () => {
    if (language === "AM") {
      return `ከ${stats.expected} የተያዙ ስብሰባዎች ${stats.completed} ተከናውነዋል።`;
    }
    return `${stats.completed} of ${stats.expected} scheduled meetings were successfully completed.`;
  };

  const exceptionsCount = stats.missed + incomplete + stats.unrecorded;

  return (
    <div className="pb-10 border-b border-gs-border mb-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        
        {/* Editorial Title Area */}
        <div className="flex-1 max-w-2xl">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-widest">
              {language === "EN" ? "Overview" : "አጠቃላይ እይታ"}
            </h1>
            <span className="text-gs-text-tertiary text-[11px] font-mono">
              {format(new Date(), "MMM d, yyyy")}
            </span>
          </div>

          <h2 className="text-[26px] md:text-3xl font-bold text-gs-blue tracking-tight font-benaiah mb-1">
            {language === "EN" ? "Establishment meeting accountability" : "የስብሰባ ተጠያቂነት"}
          </h2>
          
          <div className="mt-8 flex items-baseline gap-4">
            <span className="text-4xl md:text-5xl font-bold text-gs-blue tracking-tighter">
              {stats.meetingCompliancePercent}%
            </span>
          </div>
          
          <p className="text-gs-text-primary text-[15px] font-medium mt-2">
            {getMetricString()}
          </p>

          {/* Stacked Visual Bar */}
          <div className="mt-5 w-full">
            <div className="h-3 w-full bg-gs-border rounded-full overflow-hidden flex shadow-inner">
              {completedPct > 0 && <div style={{ width: `${completedPct}%` }} className="h-full bg-gs-blue" />}
              {incompletePct > 0 && <div style={{ width: `${incompletePct}%` }} className="h-full bg-gs-yellow" />}
              {unrecordedPct > 0 && <div style={{ width: `${unrecordedPct}%` }} className="h-full bg-gs-text-tertiary opacity-50" />}
              {missedPct > 0 && <div style={{ width: `${missedPct}%` }} className="h-full bg-gs-red" />}
            </div>
            
            <div className="flex items-center gap-6 mt-3 text-[13px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gs-blue shrink-0" />
                <span className="font-semibold text-gs-text-primary">{stats.completed}</span>
                <span className="text-gs-text-secondary">{language === "EN" ? "Completed" : "የተጠናቀቀ"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gs-red shrink-0" />
                <span className="font-semibold text-gs-text-primary">{stats.missed}</span>
                <span className="text-gs-text-secondary">{language === "EN" ? "Missed" : "ያመለጠ"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gs-yellow shrink-0" />
                <span className="font-semibold text-gs-text-primary">{incomplete}</span>
                <span className="text-gs-text-secondary">{language === "EN" ? "Incomplete" : "ያልተሟላ"}</span>
              </div>
            </div>
          </div>
          
          {exceptionsCount > 0 && (
            <div className="mt-5 pt-5 border-t border-gs-border/60 flex items-center justify-between w-full max-w-sm">
              <span className="text-[13.5px] font-medium text-gs-red">
                {exceptionsCount} {language === "EN" ? "meetings require attention" : "ስብሰባዎች ትኩረት ይፈልጋሉ"}
              </span>
              <button className="text-[13px] font-medium text-gs-blue hover:text-gs-blue-hover transition-colors">
                {language === "EN" ? "Review exceptions →" : "ልዩነቶችን ይገምግሙ →"}
              </button>
            </div>
          )}
        </div>

        {/* Operations Action */}
        <div className="shrink-0 flex flex-col items-end">
          <div className="relative group">
            <button className="flex items-center gap-2 bg-gs-blue hover:bg-gs-blue-hover text-white px-5 py-2.5 rounded-md font-semibold text-[13px] transition-colors shadow-sm w-fit">
              <Plus size={16} weight="bold" />
              {language === "EN" ? "Create" : "ፍጠር"}
              <CaretDown size={14} weight="bold" className="ml-1 opacity-70" />
            </button>
            
            {/* Dropdown menu (simulated hover state for now) */}
            <div className="absolute right-0 top-full mt-1 w-48 bg-gs-surface border border-gs-border rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 py-1">
              <div className="px-3 py-1.5 text-[10px] font-semibold text-gs-text-tertiary uppercase tracking-wider">
                Operations
              </div>
              <button className="w-full text-left px-3 py-2 text-[13px] text-gs-text-primary hover:bg-gs-hover transition-colors">Create meeting</button>
              <button className="w-full text-left px-3 py-2 text-[13px] text-gs-text-primary hover:bg-gs-hover transition-colors">New schedule</button>
              <button className="w-full text-left px-3 py-2 text-[13px] text-gs-text-primary hover:bg-gs-hover transition-colors">New group</button>
              <button className="w-full text-left px-3 py-2 text-[13px] text-gs-text-primary hover:bg-gs-hover transition-colors">New member</button>
              <button className="w-full text-left px-3 py-2 text-[13px] text-gs-text-primary hover:bg-gs-hover transition-colors">New leader account</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
