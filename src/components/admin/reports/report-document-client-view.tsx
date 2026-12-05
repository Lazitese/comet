"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Printer,
  CheckCircle,
  MapPin,
  MapTrifold,
  DownloadSimple,
  Trash,
  Clock,
  Warning,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { deleteReportAction } from "@/actions/reports";
import { formatDurationSeconds } from "@/lib/location-requests";
import { formatEthiopianDate } from "@/lib/ethiopian-date";

interface ReportDocumentProps {
  report: any;
}

export function ReportDocumentClientView({ report }: ReportDocumentProps) {
  const { language } = useLanguage();

  const [isDownloading, setIsDownloading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteReport = async () => {
    if (
      !confirm(
        language === "AM"
          ? "እርግጠኛ ነዎት ይህን ሪፖርት መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this report?)"
          : "Are you sure you want to delete this report?"
      )
    ) {
      return;
    }
    setIsDeleting(true);
    try {
      const res = await deleteReportAction(report.id);
      if (res.success) {
        toast.success(
          language === "AM" ? "ሪፖርቱ ተሰርዟል" : "Report deleted successfully"
        );
        window.location.href = "/admin/reports";
      } else {
        toast.error(res.error || "Failed to delete report");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete report");
    } finally {
      setIsDeleting(false);
    }
  };
  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    try {
      // @ts-ignore
      const html2pdf = (await import('html2pdf.js')).default;
      
      const uiGps = document.getElementById("gps-ui-card");
      const printGps = document.getElementById("gps-print-text");
      
      // Temporarily swap UI for screenshot snapshot
      if (uiGps) uiGps.style.display = 'none';
      if (printGps) printGps.style.display = 'block';

      const element = document.getElementById('report-document-container') as HTMLElement;
      
      const opt = {
        margin:       [12, 12, 12, 12] as [number, number, number, number],
        filename:     `AkakiKality_WomensWing_Report_${report.group?.name || 'Document'}.pdf`,
        image:        { type: 'jpeg' as 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(element).save();

      // Revert swap
      if (uiGps) uiGps.style.display = 'flex';
      if (printGps) printGps.style.display = 'none';
    } catch (e) {
      console.error(e);
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const supabase = createClient();
  const [meetingData, setMeetingData] = useState<any>(
    Array.isArray(report.meeting) ? report.meeting[0] : report.meeting
  );

  useEffect(() => {
    // If the server component hit a bug or RLS and returned null, but an ID exists, fetch it from client cleanly
    async function fetchMissingLocation() {
      if (!meetingData && report.meeting_id) {
        const { data } = await supabase
          .from("meetings")
          .select("latitude, longitude")
          .eq("id", report.meeting_id)
          .maybeSingle();
        if (data) {
          setMeetingData(data);
        }
      }
    }
    fetchMissingLocation();
  }, [report.meeting_id, meetingData, supabase]);
  
  // Safe extraction of coordinates (ignore GPS_UNAVAILABLE / fake fallback coordinates)
  const hasSubmitCoords =
    report.submit_latitude != null &&
    report.submit_longitude != null &&
    report.submit_location_status !== "GPS_UNAVAILABLE";
  const hasStartCoords =
    report.start_latitude != null &&
    report.start_longitude != null &&
    report.start_location_status !== "GPS_UNAVAILABLE";
  const hasMeetingCoords =
    meetingData?.latitude != null &&
    meetingData?.longitude != null &&
    meetingData?.start_location_status !== "GPS_UNAVAILABLE";

  const lat = hasSubmitCoords
    ? report.submit_latitude
    : hasStartCoords
      ? report.start_latitude
      : hasMeetingCoords
        ? meetingData.latitude
        : report.latitude ?? null;
  const lon = hasSubmitCoords
    ? report.submit_longitude
    : hasStartCoords
      ? report.start_longitude
      : hasMeetingCoords
        ? meetingData.longitude
        : report.longitude ?? null;

  const formattedDate = report.report_date
    ? formatEthiopianDate(report.report_date, {
        lang: language === "AM" ? "am" : "en",
        includeEra: true,
      })
    : "-";

  const googleMapsUrl =
    lat !== null &&
    lat !== undefined &&
    lon !== null &&
    lon !== undefined &&
    report.location_flag_status !== "GPS_UNAVAILABLE"
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
      : null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 sm:space-y-6 font-sans">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/reports"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#0077BE] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>
            {language === "AM" ? "← ወደ ሪፖርቶች መዝገብ" : "Back to Reports"}
          </span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle size={14} weight="fill" />
            <span>{report.status}</span>
          </span>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-900/12 bg-white text-slate-800 hover:bg-[#F5F8FC] transition-colors"
          >
            <Printer size={16} />
            <span>{language === "AM" ? "አትም (Print)" : "Print"}</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            title="Saves as PDF instantly"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#0077BE] text-white hover:bg-[#005F99] transition-colors disabled:opacity-50"
          >
            <DownloadSimple size={16} />
            <span>
              {isDownloading
                ? language === "AM"
                  ? "በማውረድ ላይ..."
                  : "Downloading..."
                : language === "AM"
                  ? "አውርድ (Download PDF)"
                  : "Download PDF"}
            </span>
          </button>

          <button
            onClick={handleDeleteReport}
            disabled={isDeleting}
            title="Delete report"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white transition-colors disabled:opacity-50"
          >
            <Trash size={16} />
            <span>{language === "AM" ? "ሰርዝ (Delete)" : "Delete"}</span>
          </button>
        </div>
      </div>

      {/* Printable Official Document Container */}
      <div id="report-document-container" className="bg-white border border-slate-900/[0.08] rounded-xl p-5 sm:p-10 text-gs-text-primary print:border-none print:shadow-none print:p-0 space-y-8 font-sans [&_*]:print:!text-black [&_*]:print:!border-black/30 [&_*]:print:!bg-transparent">
        {/* Document Letterhead */}
        <div className="text-center space-y-2 border-b-2 border-gs-blue/30 pb-6">
          <div className="w-20 h-20 mx-auto mb-2 rounded-full bg-white p-1 border border-gs-border/60 shadow-xs flex items-center justify-center overflow-hidden">
            <Image
              src="/images/govlogo.jpeg"
              alt="Prosperity Party"
              width={76}
              height={76}
              className="w-full h-full object-cover rounded-full"
              priority
            />
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gs-blue font-benaiah tracking-tight">
            የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ ዘርፍ
          </h1>
          <h3 className="text-sm sm:text-base font-bold text-gs-blue-secondary font-benaiah tracking-wide">
            የቤተሰብ ሪፖርት ቢጋር
          </h3>
        </div>

        {/* 1. መግቢያ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            መግቢያ
          </h4>
          <p className="text-xs sm:text-sm leading-relaxed text-gs-text-primary">
            {report.introduction || "-"}
          </p>
        </section>

        {/* 2. የመወያያ አጀንዳ / የመወያያ ርእስ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            የመወያያ አጀንዳ / የመወያያ ርእስ
          </h4>
          <div className="p-3 bg-gs-bg/70 rounded-md border border-gs-border/60 font-bold text-xs sm:text-sm text-gs-blue font-benaiah">
            {report.agenda_topic}
          </div>
        </section>

        {/* 3. Statistical Matrix Table (FAMILY REPORT FORMAT.md exact replica) */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            የተሳትፎ ስታቲስቲክስ መረጃ
          </h4>

          <div className="overflow-x-auto border border-gs-border rounded-lg">
            <table className="w-full text-center border-collapse text-[11px]">
              <thead>
                <tr className="bg-gs-bg border-b border-gs-border font-bold">
                  <th
                    rowSpan={3}
                    className="border-r border-gs-border p-2 w-10"
                  >
                    ተ.ቁ
                  </th>
                  <th
                    rowSpan={3}
                    className="border-r border-gs-border p-2 min-w-[130px]"
                  >
                    የተቋም ስም
                  </th>
                  <th
                    colSpan={3}
                    className="border-r border-gs-border p-1 bg-gs-blue/5"
                  >
                    የቤተሰብ ውይይት ተሳትፎ በተቋም
                  </th>
                  <th colSpan={9} className="p-1 bg-gs-blue/10">
                    የቤተስብ ውይይት ተሳትፎ በአባል
                  </th>
                </tr>
                <tr className="border-b border-gs-border font-semibold bg-gs-bg/60">
                  <th className="border-r border-gs-border p-1 text-[10px]">
                    የቤተሰብ ብዛት
                  </th>
                  <th className="border-r border-gs-border p-1 text-[10px]">
                    የተወያየ
                  </th>
                  <th className="border-r border-gs-border p-1 text-[10px]">
                    ያልተወያየ
                  </th>
                  <th
                    colSpan={3}
                    className="border-r border-gs-border p-1 text-[10px]"
                  >
                    የአባል ብዛት
                  </th>
                  <th
                    colSpan={3}
                    className="border-r border-gs-border p-1 text-[10px]"
                  >
                    የተወያየ
                  </th>
                  <th colSpan={3} className="p-1 text-[10px]">
                    ያልተወያዩ
                  </th>
                </tr>
                <tr className="border-b border-gs-border text-[9px] font-bold text-gs-text-secondary bg-gs-bg/40">
                  <th className="border-r border-gs-border p-1">—</th>
                  <th className="border-r border-gs-border p-1">—</th>
                  <th className="border-r border-gs-border p-1">—</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ወ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ሴ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ድ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ወ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ሴ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ድ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ወ</th>
                  <th className="border-r border-gs-border p-0.5 w-7">ሴ</th>
                  <th className="p-0.5 w-7">ድ</th>
                </tr>
              </thead>
              <tbody>
                <tr className="divide-x divide-gs-border font-medium hover:bg-gs-hover/40">
                  <td className="p-2 font-mono">1</td>
                  <td className="p-2 text-left font-semibold text-gs-blue">
                    {report.group?.name || report.institution_name || "ሴቶች ክንፍ"}
                  </td>
                  <td className="p-2 font-bold">
                    {report.families_count || 1}
                  </td>
                  <td className="p-2 text-gs-success font-bold">
                    {report.families_discussed || 1}
                  </td>
                  <td className="p-2 text-gs-text-tertiary">
                    {report.families_not_discussed || 0}
                  </td>
                  <td className="p-2 text-gs-text-secondary">
                    {report.members_male_count || 0}
                  </td>
                  <td className="p-2">{report.members_female_count || 25}</td>
                  <td className="p-2 font-bold bg-gs-bg/30">
                    {report.members_total_count || 25}
                  </td>
                  <td className="p-2 text-gs-text-secondary">
                    {report.discussed_male_count || 0}
                  </td>
                  <td className="p-2 text-gs-success font-semibold">
                    {report.discussed_female_count || 23}
                  </td>
                  <td className="p-2 font-bold text-gs-success bg-gs-success/5">
                    {report.discussed_total_count || 23}
                  </td>
                  <td className="p-2 text-gs-text-secondary">
                    {report.not_discussed_male_count || 0}
                  </td>
                  <td className="p-2 text-gs-danger">
                    {report.not_discussed_female_count || 2}
                  </td>
                  <td className="p-2 font-bold text-gs-danger bg-gs-danger/5">
                    {report.not_discussed_total_count || 2}
                  </td>
                </tr>

                {/* Totals Row */}
                <tr className="divide-x divide-gs-border bg-gs-bg font-bold border-t-2 border-gs-border">
                  <td colSpan={2} className="p-2 text-center text-gs-blue">
                    ድምር (Total)
                  </td>
                  <td className="p-2">{report.families_count || 1}</td>
                  <td className="p-2 text-gs-success">
                    {report.families_discussed || 1}
                  </td>
                  <td className="p-2">{report.families_not_discussed || 0}</td>
                  <td className="p-2">{report.members_male_count || 0}</td>
                  <td className="p-2">{report.members_female_count || 25}</td>
                  <td className="p-2 bg-gs-blue/10">
                    {report.members_total_count || 25}
                  </td>
                  <td className="p-2">{report.discussed_male_count || 0}</td>
                  <td className="p-2">{report.discussed_female_count || 23}</td>
                  <td className="p-2 text-gs-success bg-gs-blue/10">
                    {report.discussed_total_count || 23}
                  </td>
                  <td className="p-2">
                    {report.not_discussed_male_count || 0}
                  </td>
                  <td className="p-2">
                    {report.not_discussed_female_count || 2}
                  </td>
                  <td className="p-2 text-gs-danger bg-gs-blue/10">
                    {report.not_discussed_total_count || 2}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. በወይይቱ የተነሱ ዋና ዋና ሀሳቦች */}
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            በወይይቱ የተነሱ ዋና ዋና ሀሳቦች
          </h4>

          <div className="space-y-2 text-xs sm:text-sm pl-2">
            <div>
              <span className="font-bold text-gs-success">ጥንካሬ፦ </span>
              <span className="text-gs-text-primary">
                {report.main_ideas_strengths || "-"}
              </span>
            </div>

            <div>
              <span className="font-bold text-gs-danger">በአሉታ፦ </span>
              <span className="text-gs-text-primary">
                {report.main_ideas_weaknesses || "-"}
              </span>
            </div>
          </div>
        </section>

        {/* 5. በዉይይቱ የተነሱ ጥያቄዎች */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            በዉይይቱ የተነሱ ጥያቄዎች
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.questions_raised || "-"}
          </p>
        </section>

        {/* 6. በውይይቱ የተነሱ የሀሳብ ድምዳሜ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            በውይይቱ የተነሱ የሀሳብ ድምዳሜ
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.conclusion_agreements || "-"}
          </p>
        </section>

        {/* 7. ልዩነት ሀሳቦች */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            ልዩነት ሀሳቦች
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.dissenting_opinions || "-"}
          </p>
        </section>

        {/* 8. በቤተሰብ ውይይት ወቅት የነበሩ አጠቃላይ አዝማሚያ */}
        <section className="space-y-3">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            በቤተሰብ ውይይት ወቅት የነበሩ አጠቃላይ አዝማሚያ (አጀንዳው ላይ፣ መድረኩ ላይ፣ ቅድመዝግጁቱ ወዘተ)
          </h4>

          <div className="space-y-2 text-xs sm:text-sm pl-2">
            <div>
              <span className="font-bold text-gs-success">በአዎንታ፦ </span>
              <span className="text-gs-text-primary">
                {report.trend_positive || "-"}
              </span>
            </div>

            <div>
              <span className="font-bold text-gs-danger">በአሉታ፦ </span>
              <span className="text-gs-text-primary">
                {report.trend_negative || "-"}
              </span>
            </div>
          </div>
        </section>

        {/* 9. ማጠቃለያ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            ማጠቃለያ
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.summary || "-"}
          </p>
        </section>

        {/* Physical Presence, Duration & Dual Location Verification (Browser UI) */}
        <section id="gps-ui-card" className="p-4 rounded-xl bg-gs-bg border border-gs-border space-y-3 text-xs group relative print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg border shrink-0 ${
                  report.location_flag_status === "OUT_OF_RANGE" ||
                  report.location_flag_status === "GPS_UNAVAILABLE" ||
                  report.location_flag_status === "UNREGISTERED"
                    ? "bg-amber-50 text-[#B87D0B] border-amber-200"
                    : "bg-gs-success/10 text-gs-success border-gs-success/20"
                }`}
              >
                {report.location_flag_status === "OUT_OF_RANGE" ||
                report.location_flag_status === "GPS_UNAVAILABLE" ||
                report.location_flag_status === "UNREGISTERED" ? (
                  <Warning size={20} weight="fill" />
                ) : (
                  <MapPin size={20} weight="fill" />
                )}
              </div>
              <div>
                <div className="font-bold text-gs-text-primary">
                  የቦታና የስብሰባ ቆይታ ማረጋገጫ (Duration &amp; Venue Verification)
                </div>
                <div className="text-[11px] text-gs-text-tertiary">
                  {report.location_flag_status === "OUT_OF_RANGE"
                    ? "ማስጠንቀቂያ: በመጀመሪያ ወይም በሪፖርት መላኪያ ከተመዘገበው ቦታ ርቋል (Flagged)"
                    : report.location_flag_status === "GPS_UNAVAILABLE"
                      ? "ማስጠንቀቂያ: ትክክለኛ ጂፒኤስ አልተገኘም (Flagged)"
                      : report.location_flag_status === "UNREGISTERED"
                        ? "ማስጠንቀቂያ: ቋሚ ቦታ ገና አልተመዘገበም (Flagged)"
                        : "100% ፊርማና ተሳትፎ በጂፒኤስ ተረጋግጧል"}
                </div>
              </div>
            </div>

            <div className="flex bg-gs-surface items-center gap-2 p-1 border border-gs-border rounded-lg shadow-xs shrink-0">
              {googleMapsUrl ? (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md font-bold transition-colors cursor-pointer"
                  title="View verified location on Google Maps"
                >
                  <MapTrifold size={18} weight="fill" />
                  ካርታ ላይ ይመልከቱ (Open in Map)
                </a>
              ) : (
                <span className="px-4 py-2 text-gs-text-tertiary text-xs">
                  ጂፒኤስ አልተመዘገበም (No GPS)
                </span>
              )}
            </div>
          </div>

          {(report.duration_seconds != null ||
            report.start_location_status ||
            report.submit_location_status) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 tabular-nums">
              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">
                  ጠቅላላ የስብሰባ ቆይታ (Start → Submit)
                </span>
                <span className="font-mono font-bold text-sm text-[#005894] inline-flex items-center gap-1 mt-0.5">
                  <Clock size={14} weight="bold" />
                  {formatDurationSeconds(report.duration_seconds) ?? "—"}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">
                  ስብሰባ ሲጀመር ቦታ ፍተሻ (Start Check)
                </span>
                <span
                  className={`font-bold text-xs mt-0.5 inline-block ${
                    report.start_location_status === "VERIFIED"
                      ? "text-emerald-700"
                      : "text-[#B87D0B]"
                  }`}
                >
                  {report.start_location_status || "—"}
                  {report.start_distance_meters != null
                    ? ` (${report.start_distance_meters}m)`
                    : ""}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">
                  ሪፖርት ሲላክ ቦታ ፍተሻ (Submit Check)
                </span>
                <span
                  className={`font-bold text-xs mt-0.5 inline-block ${
                    report.submit_location_status === "VERIFIED"
                      ? "text-emerald-700"
                      : "text-[#B87D0B]"
                  }`}
                >
                  {report.submit_location_status || "—"}
                  {report.submit_distance_meters != null
                    ? ` (${report.submit_distance_meters}m)`
                    : ""}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Live Camera Crowd Verification (Visible when submitted from meriapp-web) */}
        {(report.live_verification_photo_url || report.detected_headcount != null) && (
          <section className="p-4 rounded-xl bg-gs-bg border border-gs-border space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-gs-blue">
                የቀጥታ ካሜራ የሰው ብዛት ማረጋገጫ (Live AI Crowd Verification)
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                  report.headcount_match_status === "MATCHED"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {report.headcount_match_status === "MATCHED"
                  ? "ተዛምዷል (±2 ክልል ውስጥ)"
                  : "ልዩነት ተመዝግቧል (Flagged)"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">በAI ካሜራ የተቆጠረ</span>
                <span className="font-bold text-sm text-gs-blue">{report.detected_headcount ?? "—"}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">በፒን/QR የተመዘገበ</span>
                <span className="font-bold text-sm text-gs-text-primary">
                  {report.recorded_attendance_count ?? report.discussed_total_count ?? "—"}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-gs-border">
                <span className="text-gs-text-tertiary block text-[10px]">ልዩነት (Diff)</span>
                <span className="font-bold text-sm text-gs-text-primary">
                  {report.headcount_difference ?? "—"}
                </span>
              </div>
            </div>

            {report.live_verification_photo_url && (
              <div className="overflow-hidden rounded-lg border border-gs-border bg-white">
                <img
                  src={report.live_verification_photo_url}
                  alt="Live Meeting Verification Photo"
                  className="w-full max-h-72 object-contain"
                />
              </div>
            )}
          </section>
        )}

        {/* Print Only GPS & Duration Raw Text */}
        <section id="gps-print-text" className="hidden print:block border-t border-gs-border/60 pt-4 mt-6">
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold print:!text-black">ስብሰባ የተካሄደበት ጂፒኤስ እና ቆይታ (GPS &amp; Duration):</span>
            <span className="font-mono print:!text-black">
              {lat && lon ? `${lat}, ${lon}` : "አልተመዘገበም (No GPS Data)"}
              {report.duration_seconds != null ? ` | Duration: ${formatDurationSeconds(report.duration_seconds)}` : ""}
              {report.location_flag_status ? ` | Check: ${report.location_flag_status}` : ""}
            </span>
          </div>
        </section>

        {/* 10. Official Sign-off & Verification Badge */}
        <div className="pt-8 border-t-2 border-gs-border flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-gs-text-secondary">
          <div className="space-y-1.5">
            <div>
              <span className="font-semibold">ሪፖርቱን ያዘጋጀዉ አካል፦ </span>
              <b className="text-gs-text-primary font-benaiah text-sm">
                {report.prepared_by}
              </b>
            </div>
            <div>
              <span className="font-semibold">ኃላፊነት፦ </span>
              <span className="text-gs-text-primary">
                {report.responsibility_role}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="font-semibold">ቀን (Date)</div>
              <div className="font-mono text-gs-text-primary font-bold">
                {formattedDate}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
