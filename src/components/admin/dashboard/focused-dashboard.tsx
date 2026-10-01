"use client";

import Link from "next/link";
import Image from "next/image";
import {
  UsersFour,
  ChatTeardropText,
  ClipboardText,
  TrendUp,
  Plus,
  ArrowRight,
  CheckCircle,
  Calendar,
  Clock,
  MapPin,
  User,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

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
}

export function FocusedDashboard({
  familiesCount,
  membersCount,
  topicsCount,
  attendanceRate,
  families,
  recentReports,
}: DashboardProps) {
  const { language } = useLanguage();

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in font-sans">
      {/* Top Banner / Hero */}
      <div className="bg-gs-surface border border-gs-border rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1 border border-gs-border/80 shadow-xs shrink-0 flex items-center justify-center">
              <Image
                src="/images/comet-logo.png"
                alt="COMET Logo"
                width={40}
                height={40}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gs-blue/10 text-gs-blue border border-gs-blue/20">
              {language === "AM"
                ? "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ"
                : "COMET Logo Akaki Kality Sub-City Women's Wing"}
            </span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-bold text-gs-blue uppercase tracking-wider font-mono">
              COMET
            </span>
            <span className="text-xs text-gs-text-tertiary">•</span>
            <span className="text-xs text-gs-text-secondary">
              Coordination & Meeting Execution Technology
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-gs-blue font-benaiah tracking-tight">
            {language === "AM"
              ? "የብልጽግና ቤተሰብ ውይይት እና ተሳትፎ መከታተያ"
              : "Prosperity Family Discussion & Attendance Console"}
          </h1>
          <p className="text-sm text-gs-text-secondary max-w-2xl leading-relaxed">
            {language === "AM"
              ? "የቤተሰብ ውይይቶች መካሄዳቸውን፣ የአባላት ተሳትፎን እና ይፋዊ የሪፖርት አፈፃፀምን በአስተማማኝነት ማረጋገጫ እና መከታተያ ማዕከል"
              : "Executive telemetry verifying family discussion execution, member participation, and official submitted reports"}
          </p>
        </div>

        {/* Quick Shortcuts */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
          <Link
            href="/admin/topics"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gs-blue text-white text-xs font-semibold hover:bg-gs-blue-hover shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus size={16} weight="bold" />
            <span>{language === "AM" ? "አጀንዳ ፍጠር" : "New Topic"}</span>
          </Link>

          <Link
            href="/admin/families"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gs-surface border border-gs-border text-gs-text-primary text-xs font-semibold hover:bg-gs-hover shadow-xs transition-all"
          >
            <UsersFour size={16} />
            <span>{language === "AM" ? "ቤተሰቦች" : "Families"}</span>
          </Link>
        </div>
      </div>

      {/* 4 Focused Key Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-gs-surface border border-gs-border rounded-xl p-5 shadow-xs hover:border-gs-blue/30 transition-colors">
          <div className="flex items-center justify-between text-gs-text-tertiary">
            <span className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
              {language === "AM" ? "የብልጽግና ቤተሰቦች" : "Prosperity Families"}
            </span>
            <UsersFour size={18} className="text-gs-blue" />
          </div>
          <div className="text-3xl font-black text-gs-blue font-benaiah mt-2">
            {familiesCount}
          </div>
          <div className="text-[11px] text-gs-text-tertiary mt-1">
            {language === "AM" ? "በአቃቂ ቃሊቲ ወረዳዎች" : "Across sub-city woredas"}
          </div>
        </div>

        <div className="bg-gs-surface border border-gs-border rounded-xl p-5 shadow-xs hover:border-gs-blue/30 transition-colors">
          <div className="flex items-center justify-between text-gs-text-tertiary">
            <span className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
              {language === "AM" ? "ጠቅላላ የተመዘገቡ አባላት" : "Enrolled Members"}
            </span>
            <User size={18} className="text-gs-blue" />
          </div>
          <div className="text-3xl font-black text-gs-text-primary font-benaiah mt-2">
            {membersCount}
          </div>
          <div className="text-[11px] text-gs-text-tertiary mt-1">
            {language === "AM"
              ? "ዒላማ፦ 11 - 35 በቤተሰብ"
              : "Target 11–35 per family"}
          </div>
        </div>

        <div className="bg-gs-surface border border-gs-border rounded-xl p-5 shadow-xs hover:border-gs-blue/30 transition-colors">
          <div className="flex items-center justify-between text-gs-text-tertiary">
            <span className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
              {language === "AM" ? "ንቁ የመወያያ አጀንዳዎች" : "Discussion Topics"}
            </span>
            <ChatTeardropText size={18} className="text-gs-blue" />
          </div>
          <div className="text-3xl font-black text-gs-blue font-benaiah mt-2">
            {topicsCount}
          </div>
          <div className="text-[11px] text-gs-text-tertiary mt-1">
            {language === "AM" ? "2018 ዓ.ም - ዙር 1" : "2018 E.C. - Round 1"}
          </div>
        </div>

        <div className="bg-gs-surface border border-gs-border rounded-xl p-5 shadow-xs hover:border-gs-blue/30 transition-colors">
          <div className="flex items-center justify-between text-gs-text-tertiary">
            <span className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
              {language === "AM" ? "የተሳትፎ ምጣኔ" : "Attendance Rate"}
            </span>
            <TrendUp size={18} className="text-gs-success" />
          </div>
          <div className="text-3xl font-black text-gs-success font-benaiah mt-2">
            {attendanceRate}%
          </div>
          <div className="text-[11px] text-gs-text-tertiary mt-1 flex items-center gap-1">
            <CheckCircle size={12} weight="fill" className="text-gs-success" />
            <span>{language === "AM" ? "ከዒላማ በላይ" : "Above 85% target"}</span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Content: Families Status + Recent Submitted Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Prosperity Families Directory Preview (7 cols) */}
        <div className="lg:col-span-7 bg-gs-surface border border-gs-border rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gs-border/60">
            <div>
              <h2 className="text-base font-bold text-gs-blue font-benaiah">
                {language === "AM"
                  ? "የብልጽግና ቤተሰቦች ሁኔታ"
                  : "Prosperity Families Status"}
              </h2>
              <p className="text-xs text-gs-text-secondary">
                {language === "AM"
                  ? "የቡድኖች አባላት እና የአመራር መረጃ"
                  : "Family circles, leadership & schedules"}
              </p>
            </div>

            <Link
              href="/admin/families"
              className="inline-flex items-center gap-1 text-xs font-bold text-gs-blue hover:underline"
            >
              <span>{language === "AM" ? "ሁሉንም ይመልከቱ" : "View All"}</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          <div className="divide-y divide-gs-border/60">
            {families.map((fam) => (
              <div
                key={fam.id}
                className="py-4 hover:bg-gs-hover/40 transition-colors flex items-center justify-between gap-4 first:pt-1 last:pb-1"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gs-text-primary font-benaiah truncate">
                      {fam.name}
                    </span>
                    <span className="px-2 py-0.2 rounded text-[10px] font-semibold bg-gs-bg text-gs-blue border border-gs-border">
                      {fam.woreda}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-gs-text-secondary">
                    <span className="flex items-center gap-1 text-gs-text-tertiary">
                      <User size={13} />
                      {fam.leaderName ||
                        (language === "AM" ? "ሰብሳቢ አልተመደበም" : "No leader")}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-gs-text-tertiary">
                      <Clock size={13} />
                      {fam.meetingDay} {fam.meetingTime}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      fam.memberCount >= 11 && fam.memberCount <= 35
                        ? "bg-gs-success/10 text-gs-success"
                        : "bg-gs-warning/10 text-gs-warning"
                    }`}
                  >
                    {fam.memberCount} {language === "AM" ? "አባላት" : "members"}
                  </span>

                  <Link
                    href={`/admin/families/${fam.id}`}
                    className="px-2.5 py-1 text-xs font-semibold text-gs-blue bg-gs-blue/10 rounded-lg hover:bg-gs-blue hover:text-white transition-colors"
                  >
                    {language === "AM" ? "ዝርዝር" : "View"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Recent Submitted Reports (5 cols) */}
        <div className="lg:col-span-5 bg-gs-surface border border-gs-border rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gs-border/60">
            <div>
              <h2 className="text-base font-bold text-gs-blue font-benaiah">
                {language === "AM"
                  ? "የቅርብ ጊዜ የገቡ ሪፖርቶች"
                  : "Recent Submitted Reports"}
              </h2>
              <p className="text-xs text-gs-text-secondary">
                {language === "AM"
                  ? "በቢጋሩ መሰረት የቀረቡ ሪፖርቶች"
                  : "Official reports per format"}
              </p>
            </div>

            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-bold text-gs-blue hover:underline"
            >
              <span>{language === "AM" ? "ሁሉንም ሪፖርቶች" : "All Reports"}</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          <div className="divide-y divide-gs-border/60">
            {recentReports.length === 0 ? (
              <div className="py-12 text-center text-gs-text-tertiary">
                <ClipboardText size={36} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">
                  {language === "AM"
                    ? "እስካሁን ምንም ሪፖርት አልቀረበም።"
                    : "No submitted reports yet."}
                </p>
              </div>
            ) : (
              recentReports.map((rep) => (
                <div
                  key={rep.id}
                  className="py-3.5 space-y-1.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gs-text-primary text-[13px] font-benaiah">
                      {rep.familyName}
                    </span>
                    <span className="text-[11px] font-mono text-gs-text-tertiary">
                      {rep.report_date}
                    </span>
                  </div>

                  <p className="text-xs text-gs-blue font-medium line-clamp-1">
                    {rep.agenda_topic}
                  </p>

                  <div className="flex items-center justify-between text-xs text-gs-text-secondary pt-1">
                    <span>
                      {language === "AM" ? "ተሳትፎ፦" : "Attendance:"}{" "}
                      <b className="text-gs-success">{rep.discussedCount}</b> /{" "}
                      {rep.totalCount}
                    </span>

                    <Link
                      href={`/admin/reports/${rep.id}`}
                      className="text-xs font-bold text-gs-blue hover:underline inline-flex items-center gap-1"
                    >
                      <span>
                        {language === "AM" ? "ሰነዱን ይመልከቱ" : "View Doc"}
                      </span>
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
