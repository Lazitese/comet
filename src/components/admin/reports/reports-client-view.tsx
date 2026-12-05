"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  MagnifyingGlass,
  Calendar,
  UsersFour,
  CheckCircle,
  Eye,
  ArrowRight,
  Printer,
  TrendUp,
  Trash,
  Clock,
  Warning,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { toast } from "sonner";
import { deleteReportAction } from "@/actions/reports";
import { ProsperityAdminHeader } from "@/components/admin/prosperity-admin-header";
import { formatDurationSeconds } from "@/lib/location-requests";
import {
  formatEthiopianDate,
  formatEthiopianYear,
} from "@/lib/ethiopian-date";

interface ReportSummary {
  id: string;
  agenda_topic: string;
  report_date: string;
  status: string;
  subcity: string;
  branch: string;
  institution_name: string;
  families_discussed: number;
  families_not_discussed: number;
  members_total_count: number;
  discussed_total_count: number;
  not_discussed_total_count: number;
  prepared_by: string;
  responsibility_role: string;
  duration_seconds?: number | null;
  location_flag_status?: string | null;
  group?: {
    id: string;
    name: string;
    union_name: string;
    woreda: string;
  } | null;
  topic?: {
    id: string;
    title: string;
    round_name: string;
  } | null;
}

interface ReportsClientViewProps {
  initialReports: ReportSummary[];
  topics: Array<{ id: string; title: string; round_name: string }>;
  initialTopicId?: string;
  initialWoreda?: string;
}

export function ReportsClientView({
  initialReports,
  topics,
  initialTopicId,
  initialWoreda,
}: ReportsClientViewProps) {
  const { language, t } = useLanguage();
  const [reports, setReports] = useState<ReportSummary[]>(initialReports);

  const handleDeleteReport = async (reportId: string) => {
    if (
      !confirm(
        language === "AM"
          ? "እርግጠኛ ነዎት ይህን ሪፖርት መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this report?)"
          : "Are you sure you want to delete this report?"
      )
    ) {
      return;
    }
    try {
      const res = await deleteReportAction(reportId);
      if (res.success) {
        toast.success(
          language === "AM" ? "ሪፖርቱ ተሰርዟል" : "Report deleted successfully"
        );
        setReports((prev) => prev.filter((r) => r.id !== reportId));
      } else {
        toast.error(res.error || "Failed to delete report");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete report");
    }
  };
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    initialTopicId || "ALL",
  );
  const [selectedWoreda, setSelectedWoreda] = useState<string>(
    initialWoreda || "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const woredas = Array.from(
    new Set(reports.map((r) => r.group?.woreda).filter(Boolean)),
  ) as string[];

  const filteredReports = reports.filter((rep) => {
    const matchesSearch =
      rep.agenda_topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (rep.group?.name &&
        rep.group.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      rep.prepared_by.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTopic =
      selectedTopicId === "ALL" || rep.topic?.id === selectedTopicId;
    const matchesWoreda =
      selectedWoreda === "ALL" || rep.group?.woreda === selectedWoreda;

    return matchesSearch && matchesTopic && matchesWoreda;
  });

  // Calculate high-level summary KPIs
  const totalReports = reports.length;
  const totalFamiliesDiscussed = reports.reduce(
    (sum, r) => sum + (r.families_discussed || 0),
    0,
  );
  const totalMembersDiscussed = reports.reduce(
    (sum, r) => sum + (r.discussed_total_count || 0),
    0,
  );
  const totalMembersExpected = reports.reduce(
    (sum, r) => sum + (r.members_total_count || 0),
    0,
  );
  const avgAttendancePercent =
    totalMembersExpected > 0
      ? ((totalMembersDiscussed / totalMembersExpected) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 font-sans">
      {/* Prosperity Blue Header with Top-Right Logo */}
      <ProsperityAdminHeader
        title={
          <span className="inline-flex items-center gap-2.5 flex-wrap">
            <span>{t("report.title")}</span>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-white/15 border border-white/20 text-white tabular-nums">
              {totalReports} {language === "AM" ? "ሪፖርቶች" : "Reports"}
            </span>
          </span>
        }
        subtitle={
          language === "AM"
            ? "ከየብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ ቤተሰቦች የቀረቡ ይፋዊ የውይይት ሪፖርቶች"
            : "Repository of official family discussion reports across Akaki Kality Women's Wing"
        }
        actions={
          <span className="text-xs px-3 py-1.5 rounded-lg bg-white/15 border border-white/20 font-medium text-white">
            {language === "AM"
              ? `የሪፖርት ቢጋር፦ ${formatEthiopianYear(new Date(), "am")}`
              : `Framework: ${formatEthiopianYear(new Date(), "en")}`}
          </span>
        }
      />

      {/* Summary KPI Highlights */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-900/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {language === "AM" ? "ጠቅላላ የገቡ ሪፖርቶች" : "Total Reports"}
          </div>
          <div className="text-2xl font-medium text-[#0077BE] font-heading mt-1 tabular-nums">
            {totalReports}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {language === "AM" ? "የተወያዩ ቤተሰቦች" : "Families Discussed"}
          </div>
          <div className="text-2xl font-medium text-emerald-700 font-heading mt-1 tabular-nums">
            {totalFamiliesDiscussed}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {language === "AM" ? "የተወያዩ አባላት ብዛት" : "Members Discussed"}
          </div>
          <div className="text-2xl font-medium text-slate-900 font-heading mt-1 tabular-nums">
            {totalMembersDiscussed}
          </div>
        </div>

        <div className="bg-white border border-slate-900/[0.08] rounded-xl p-4">
          <div className="text-xs text-slate-500">
            {language === "AM" ? "የተሳትፎ ምጣኔ" : "Attendance Rate"}
          </div>
          <div className="text-2xl font-medium text-[#0077BE] font-heading mt-1 flex items-center gap-1.5 tabular-nums">
            <span>{avgAttendancePercent}%</span>
            <TrendUp size={18} className="text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative w-full md:max-w-md">
          <MagnifyingGlass
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === "AM"
                ? "በአጀንዳ፣ በቤተሰብ ስም ወይም በሰብሳቢ ፈልግ..."
                : "Search by agenda, family, or preparer..."
            }
            className="w-full h-10 pl-9 pr-4 text-sm bg-white text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:ring-2 focus:ring-[#0077BE]/10 outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="h-10 px-3 text-xs bg-white text-slate-900 rounded-lg border border-slate-900/12 outline-none focus:border-[#0077BE] max-w-[220px] truncate"
          >
            <option value="ALL">
              {language === "AM" ? "ሁሉም አጀንዳዎች" : "All Topics"}
            </option>
            {topics.map((top) => (
              <option key={top.id} value={top.id}>
                {top.title}
              </option>
            ))}
          </select>

          <select
            value={selectedWoreda}
            onChange={(e) => setSelectedWoreda(e.target.value)}
            className="h-10 px-3 text-xs bg-white text-slate-900 rounded-lg border border-slate-900/12 outline-none focus:border-[#0077BE]"
          >
            <option value="ALL">
              {language === "AM" ? "ሁሉም ወረዳዎች" : "All Woredas"}
            </option>
            {woredas.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reports Table / Directory */}
      <div className="bg-white border border-slate-900/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-900/[0.06] flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-900 font-heading">
            {language === "AM"
              ? "የተረከቡ የቤተሰብ ውይይት ሪፖርቶች መዝገብ"
              : "Submitted Reports Registry"}
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {filteredReports.length} {language === "AM" ? "ሪፖርቶች" : "entries"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F7FA] border-b border-slate-900/[0.08] text-slate-600 text-xs font-medium">
                <th className="py-3 px-4">ቀን (Date)</th>
                <th className="py-3 px-4">የቤተሰብ ስም (Family)</th>
                <th className="py-3 px-4">ወረዳ / ህብረት</th>
                <th className="py-3 px-4">የመወያያ አጀንዳ (Agenda Topic)</th>
                <th className="py-3 px-4 text-center">ተሳትፎ (Attendance)</th>
                <th className="py-3 px-4">ያዘጋጀው አካል</th>
                <th className="py-3 px-4 text-center">ሁኔታ</th>
                <th className="py-3 px-4 text-right">ተግባር</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border/60 text-gs-text-primary">
              {filteredReports.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-14 text-center text-gs-text-tertiary"
                  >
                    <FileText size={38} className="mx-auto mb-2 opacity-50" />
                    <p className="text-xs">
                      {language === "AM"
                        ? "ምንም የተላከ ሪፖርት አልተገኘም።"
                        : "No submitted reports found."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep) => {
                  const rate =
                    rep.members_total_count > 0
                      ? Math.round(
                          (rep.discussed_total_count /
                            rep.members_total_count) *
                            100,
                        )
                      : 0;

                  return (
                    <tr
                      key={rep.id}
                      className="hover:bg-gs-hover/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-gs-text-secondary">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={13} className="text-gs-blue" />
                          <span>
                            {formatEthiopianDate(rep.report_date, {
                              lang: language === "AM" ? "am" : "en",
                              includeEra: true,
                            })}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gs-text-primary font-benaiah text-[13px]">
                          {rep.group?.name || "የቤተሰብ ስም"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-gs-text-primary font-medium">
                          {rep.group?.woreda || "ወረዳ 04"}
                        </div>
                        <div className="text-[10px] text-gs-text-tertiary">
                          {rep.group?.union_name || "ህብረት 1"}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-gs-blue line-clamp-1">
                          {rep.agenda_topic}
                        </div>
                        {rep.topic?.round_name && (
                          <div className="text-[10px] text-gs-text-tertiary">
                            {rep.topic.round_name}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="font-bold text-gs-text-primary">
                          {rep.discussed_total_count}
                        </span>
                        <span className="text-gs-text-tertiary">
                          {" "}
                          / {rep.members_total_count}
                        </span>
                        <span className="ml-2 text-[10px] font-bold text-gs-success bg-gs-success/10 px-1.5 py-0.5 rounded">
                          {rate}%
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-gs-text-primary">
                          {rep.prepared_by}
                        </div>
                        <div className="text-[10px] text-gs-text-tertiary">
                          {rep.responsibility_role}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gs-success/10 text-gs-success border border-gs-success/20">
                            <CheckCircle size={11} weight="fill" />
                            {rep.status}
                          </span>
                          {rep.duration_seconds != null && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-600 tabular-nums">
                              <Clock size={11} />
                              {formatDurationSeconds(rep.duration_seconds)}
                            </span>
                          )}
                          {rep.location_flag_status &&
                            rep.location_flag_status !== "VERIFIED" && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-[#B87D0B] border border-amber-200">
                                <Warning size={11} weight="fill" />
                                {rep.location_flag_status === "OUT_OF_RANGE"
                                  ? language === "AM"
                                    ? "ከክልል ውጪ"
                                    : "Out of range"
                                  : language === "AM"
                                    ? "ቦታ Flag"
                                    : "Location flagged"}
                              </span>
                            )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/reports/${rep.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-gs-blue bg-gs-blue/10 rounded-lg hover:bg-gs-blue hover:text-white transition-all"
                          >
                            <Eye size={14} />
                            <span>{language === "AM" ? "ይመልከቱ" : "View"}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteReport(rep.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-gs-danger bg-gs-danger/10 rounded-lg hover:bg-gs-danger hover:text-white transition-all"
                            title={language === "AM" ? "ሪፖርት ሰርዝ" : "Delete Report"}
                          >
                            <Trash size={14} />
                            <span>{language === "AM" ? "ሰርዝ" : "Delete"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
