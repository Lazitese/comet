"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface VerificationAnalyticsProps {
  stats: {
    totalVerified: number;
  };
}

export function VerificationAnalytics({ stats }: VerificationAnalyticsProps) {
  const { language } = useLanguage();

  const gpsCount = Math.floor(stats.totalVerified * 0.85);
  const faceCount = Math.floor(stats.totalVerified * 0.12);
  const hostCount = stats.totalVerified - gpsCount - faceCount;
  const failedCount = 27; // Demo

  const total = stats.totalVerified + failedCount;

  const getWidth = (val: number) => {
    return Math.max(2, (val / total) * 100);
  };

  const failedAttempts = [
    { id: "1", memberId: "MEM-20481", time: "17:42", reason: "GPS outside meeting radius", icon: "📍" },
    { id: "2", memberId: "MEM-20172", time: "17:15", reason: "Face verification failed", icon: "👤" },
    { id: "3", memberId: "MEM-20911", time: "16:50", reason: "Multiple verification attempts", icon: "⚠" },
  ];

  return (
    <div className="w-full">
      {/* Funnel/Bars */}
      <div className="mb-10 space-y-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-gs-text-secondary w-32 shrink-0">GPS verified</span>
            <span className="font-semibold text-gs-text-primary text-right">{gpsCount.toLocaleString()}</span>
          </div>
          <div className="h-4 bg-gs-bg rounded-r-md">
            <div className="h-full bg-gs-blue rounded-r-md" style={{ width: `${getWidth(gpsCount)}%` }} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-gs-text-secondary w-32 shrink-0">Biometric verified</span>
            <span className="font-semibold text-gs-text-primary text-right">{faceCount.toLocaleString()}</span>
          </div>
          <div className="h-4 bg-gs-bg rounded-r-md">
            <div className="h-full bg-gs-blue opacity-80 rounded-r-md" style={{ width: `${getWidth(faceCount)}%` }} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-gs-text-secondary w-32 shrink-0">Leader assisted</span>
            <span className="font-semibold text-gs-text-primary text-right">{hostCount.toLocaleString()}</span>
          </div>
          <div className="h-4 bg-gs-bg rounded-r-md">
            <div className="h-full bg-gs-blue opacity-60 rounded-r-md" style={{ width: `${getWidth(hostCount)}%` }} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-gs-red font-medium w-32 shrink-0">Failed attempts</span>
            <span className="font-semibold text-gs-red text-right">{failedCount.toLocaleString()}</span>
          </div>
          <div className="h-4 bg-gs-bg rounded-r-md">
            <div className="h-full bg-gs-red rounded-r-md" style={{ width: `${getWidth(failedCount)}%` }} />
          </div>
        </div>
      </div>

      {/* Actionable Failed List */}
      <div>
        <h3 className="text-[12px] font-semibold text-gs-text-secondary uppercase tracking-widest mb-4 flex items-center justify-between">
          <span>Failed verifications</span>
          <span className="bg-gs-red/10 text-gs-red px-2 py-0.5 rounded-full text-[10px]">{failedCount}</span>
        </h3>
        
        <div className="space-y-3">
          {failedAttempts.map(f => (
            <div key={f.id} className="p-3 rounded-lg border border-gs-border/60 hover:bg-gs-hover transition-colors group">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[12px]">{f.icon}</span>
                <span className="text-[13px] font-semibold text-gs-text-primary">{f.memberId}</span>
                <span className="text-[12px] text-gs-text-tertiary ml-auto">{f.time}</span>
              </div>
              <div className="text-[13px] text-gs-text-secondary mb-2 pl-6">
                {f.reason}
              </div>
              <div className="pl-6">
                <Link href={`/admin/members/${f.memberId}`} className="text-[12.5px] font-medium text-gs-blue hover:text-gs-blue-hover transition-colors inline-flex items-center gap-1 opacity-0 group-hover:opacity-100">
                  Review attempt <ArrowRight size={12} weight="bold" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
