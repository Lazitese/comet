"use client";

import Link from "next/link";
import {
  UsersFour,
  ChatTeardropText,
  ClipboardText,
  TrendUp,
  Plus,
  ArrowRight,
  CheckCircle,
  Clock,
  User,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { ProsperityAdminHeader } from "@/components/admin/prosperity-admin-header";
import { LocationChangeRequestsCard } from "@/components/admin/families/location-change-requests-card";
import type { PendingLocationChangeRequest } from "@/lib/location-requests";
import {
  formatEthiopianDate,
  formatEthiopianYear,
} from "@/lib/ethiopian-date";

interface DashboardProps {
  familiesCount: number;
  membersCount: number;
  topicsCount: number;
  attendanceRate: string;
  families: Array<{
    id: string;
    name: string;
    unionName: string;
    woreda: string;
    meetingDay: string;
    meetingTime: string;
    meetingPlace: string;
    memberCount: number;
    leaderName: string | null;
    status: string;
    lastReportDate?: string | null;
  }>;
  recentReports: Array<{
    id: string;
    agenda_topic: string;
    report_date: string;
    familyName: string;
    woreda: string;
    discussedCount: number;
    totalCount: number;
    preparedBy: string;
  }>;
  pendingLocationRequests?: PendingLocationChangeRequest[];
}

export function FocusedDashboard({
  familiesCount,
  membersCount,
  topicsCount,
  attendanceRate,
  families,
  recentReports,
  pendingLocationRequests = [],
}: DashboardProps) {
  const { language } = useLanguage();
  const isAm = language === "AM";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6 font-sans">
      {/* Prosperity Blue Command Header with Top-Right Logo */}
      <ProsperityAdminHeader
        title={
          isAm
            ? "የብልጽግና ቤተሰብ ውይይት እና ተሳትፎ መከታተያ"
            : "Prosperity Family Discussion & Attendance Console"
        }
        subtitle={
          isAm
            ? "የቤተሰብ ውይይቶችን፣ የአባላት ተሳትፎን እና ይፋዊ ሪፖርቶችን በቀጥታ ማስተዳደሪያ ማዕከል"
            : "Executive oversight for family sessions, attendance verification, and official reports"
        }
        actions={
          <>
            <Link
              href="/admin/meetings?new=1"
              className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-white hover:bg-sky-50 text-[#005F99] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus size={16} weight="bold" />
              <span>{isAm ? "አዲስ ስብሰባ" : "New Meeting"}</span>
            </Link>

            <Link
              href="/admin/topics"
              className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Plus size={16} weight="bold" />
              <span>{isAm ? "አጀንዳ ፍጠር" : "New Topic"}</span>
            </Link>

            <Link
              href="/admin/families"
              className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <UsersFour size={16} />
              <span>{isAm ? "ቤተሰቦች" : "Families"}</span>
            </Link>
          </>
        }
      />

      {/* 4 Focused Key Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#005894] text-white border border-[#05386B] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-sky-100">
            <span className="text-xs font-medium">
              {isAm ? "የብልጽግና ቤተሰቦች" : "Prosperity Families"}
            </span>
            <UsersFour size={18} className="text-white/90" />
          </div>
          <div className="text-2xl sm:text-3xl font-medium text-white font-heading mt-2 tabular-nums">
            {familiesCount}
          </div>
          <div className="text-[11px] text-sky-100/80 mt-1">
            {isAm ? "በአቃቂ ቃሊቲ ወረዳዎች" : "Across sub-city woredas"}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">
              {isAm ? "ጠቅላላ የተመዘገቡ አባላት" : "Enrolled Members"}
            </span>
            <User size={18} className="text-[#0077BE]" />
          </div>
          <div className="text-2xl sm:text-3xl font-medium text-slate-900 font-heading mt-2 tabular-nums">
            {membersCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAm ? "ዒላማ፦ 11 - 35 በቤተሰብ" : "Target 11–35 per family"}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">
              {isAm ? "ንቁ የመወያያ አጀንዳዎች" : "Discussion Topics"}
            </span>
            <ChatTeardropText size={18} className="text-[#0077BE]" />
          </div>
          <div className="text-2xl sm:text-3xl font-medium text-[#0077BE] font-heading mt-2 tabular-nums">
            {topicsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isAm
              ? `${formatEthiopianYear(new Date(), "am")} - ዙር 1`
              : `${formatEthiopianYear(new Date(), "en")} - Round 1`}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">
              {isAm ? "የተሳትፎ ምጣኔ" : "Attendance Rate"}
            </span>
            <TrendUp size={18} className="text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-medium text-emerald-700 font-heading mt-2 tabular-nums">
            {attendanceRate}%
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <CheckCircle size={12} weight="fill" className="text-emerald-600" />
            <span>{isAm ? "ከዒላማ በላይ" : "Above 85% target"}</span>
          </div>
        </div>
      </div>

      <LocationChangeRequestsCard initialRequests={pendingLocationRequests} />

      {/* Main Two-Column Content: Families Status + Recent Submitted Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left: Prosperity Families Directory Preview (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-900/[0.08] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-900/[0.06] flex items-center justify-between">
            <div>
              <h2 className="text-base font-medium text-slate-900 font-heading">
                {isAm ? "የብልጽግና ቤተሰቦች ሁኔታ" : "Prosperity Families Status"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAm
                  ? "የቡድኖች አባላት እና የአመራር መረጃ"
                  : "Family circles, leadership & schedules"}
              </p>
            </div>

            <Link
              href="/admin/families"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0077BE] hover:underline shrink-0"
            >
              <span>{isAm ? "ሁሉንም ይመልከቱ" : "View all"}</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          <div className="divide-y divide-slate-900/[0.06]">
            {families.map((fam) => (
              <div
                key={fam.id}
                className="px-5 py-3.5 hover:bg-[#F5F8FC] transition-colors flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {fam.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#E8F4FC] text-[#005F99] shrink-0">
                      {fam.woreda}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-slate-500 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <User size={13} />
                      {fam.leaderName || (isAm ? "ሰብሳቢ አልተመደበም" : "No leader")}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} />
                      {fam.meetingDay} {fam.meetingTime}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-md tabular-nums ${
                      fam.memberCount >= 11 && fam.memberCount <= 35
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-[#B87D0B]"
                    }`}
                  >
                    {fam.memberCount} {isAm ? "አባላት" : "members"}
                  </span>

                  <Link
                    href={`/admin/families/${fam.id}`}
                    className="px-3 py-1.5 text-xs font-medium text-[#0077BE] bg-[#E8F4FC] rounded-lg hover:bg-[#0077BE] hover:text-white transition-colors"
                  >
                    {isAm ? "ዝርዝር" : "View"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Recent Submitted Reports (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-900/[0.08] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-900/[0.06] flex items-center justify-between">
            <div>
              <h2 className="text-base font-medium text-slate-900 font-heading">
                {isAm ? "የቅርብ ጊዜ የገቡ ሪፖርቶች" : "Recent Submitted Reports"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAm
                  ? "በቢጋሩ መሰረት የቀረቡ ሪፖርቶች"
                  : "Official reports per format"}
              </p>
            </div>

            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0077BE] hover:underline shrink-0"
            >
              <span>{isAm ? "ሁሉንም" : "All reports"}</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          <div className="divide-y divide-slate-900/[0.06]">
            {recentReports.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <ClipboardText size={36} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">
                  {isAm ? "እስካሁን ምንም ሪፖርት አልቀረበም።" : "No submitted reports yet."}
                </p>
              </div>
            ) : (
              recentReports.map((rep) => (
                <div
                  key={rep.id}
                  className="px-5 py-3.5 space-y-1.5 hover:bg-[#F5F8FC] transition-colors"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900">
                      {rep.familyName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {formatEthiopianDate(rep.report_date, {
                        lang: isAm ? "am" : "en",
                        includeEra: true,
                      })}
                    </span>
                  </div>

                  <p className="text-xs text-[#0077BE] font-medium line-clamp-1">
                    {rep.agenda_topic}
                  </p>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
                    <span className="tabular-nums">
                      {isAm ? "ተሳትፎ፦" : "Attendance:"}{" "}
                      <b className="text-emerald-700 font-medium">
                        {rep.discussedCount}
                      </b>{" "}
                      / {rep.totalCount}
                    </span>

                    <Link
                      href={`/admin/reports/${rep.id}`}
                      className="text-xs font-medium text-[#0077BE] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{isAm ? "ሰነዱን ይመልከቱ" : "View doc"}</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
