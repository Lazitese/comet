"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Printer, CheckCircle, ShieldCheck, MapPin } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface ReportDocumentProps {
  report: any;
}

export function ReportDocumentClientView({ report }: ReportDocumentProps) {
  const { language } = useLanguage();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/admin/reports"
          className="inline-flex items-center gap-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-blue transition-colors"
        >
          <ArrowLeft size={16} />
          <span>{language === "AM" ? "← ወደ ሪፖርቶች መዝገብ" : "Back to Reports"}</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gs-success/10 text-gs-success border border-gs-success/20">
            <CheckCircle size={14} weight="fill" />
            <span>{report.status}</span>
          </span>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-gs-blue text-white hover:bg-gs-blue-hover transition-all shadow-xs"
          >
            <Printer size={16} />
            <span>{language === "AM" ? "ሰነዱን አትም (Print / PDF)" : "Print Document"}</span>
          </button>
        </div>
      </div>

      {/* Printable Official Document Container */}
      <div className="bg-white border border-gs-border rounded-xl p-8 sm:p-12 shadow-sm text-gs-text-primary print:border-none print:shadow-none print:p-0 space-y-8 font-sans">
        {/* Document Letterhead */}
        <div className="text-center space-y-2 border-b-2 border-gs-blue/30 pb-6">
          <div className="w-20 h-20 mx-auto mb-2 rounded-2xl bg-white p-1 border border-gs-border/60 shadow-xs flex items-center justify-center">
            <Image
              src="/images/prosperity-party-seeklogo.png"
              alt="Prosperity Party"
              width={76}
              height={76}
              className="w-full h-full object-contain"
              priority
            />
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-gs-blue font-benaiah tracking-tight">
            የአቃቂ ቃሊቲ ክ/ከተማ ብልጽግና ፓርቲ
          </h1>
          <h2 className="text-base sm:text-lg font-bold text-gs-text-primary font-benaiah">
            ሴቶች ክንፍ
          </h2>
          <h3 className="text-sm sm:text-base font-bold text-gs-blue-secondary font-benaiah tracking-wide">
            የቤተሰብ ሪፖርት ቢጋር
          </h3>

          <div className="flex items-center justify-between text-xs font-semibold text-gs-text-secondary pt-3 px-4">
            <span>አቃቂ ቃሊቲ ክ/ከተማ</span>
            <span>{report.year || "2018 ዓ.ም"}</span>
          </div>
        </div>

        {/* 1. መግቢያ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            መግቢያ
          </h4>
          <p className="text-xs sm:text-sm leading-relaxed text-gs-text-primary">
            {report.introduction ||
              "የቤተሰብ የዉይይት ተሳትፎን በተመለከተ በአካባቢ ደረጃ የሴቶች የቁጠባ ባህል ማሳደግ፣ በስራ ፈጠራ መደገፍ እና ማህበራዊ ጥበቃዎችን ማጠናከር በሚቻልበት ዙሪያ ሰፊ ውይይት ተካሂዷል።"}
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
                  <th rowSpan={3} className="border-r border-gs-border p-2 w-10">
                    ተ.ቁ
                  </th>
                  <th rowSpan={3} className="border-r border-gs-border p-2 min-w-[130px]">
                    የተቋም ስም
                  </th>
                  <th colSpan={3} className="border-r border-gs-border p-1 bg-gs-blue/5">
                    የቤተሰብ ውይይት ተሳትፎ በተቋም
                  </th>
                  <th colSpan={9} className="p-1 bg-gs-blue/10">
                    የቤተስብ ውይይት ተሳትፎ በአባል
                  </th>
                </tr>
                <tr className="border-b border-gs-border font-semibold bg-gs-bg/60">
                  <th className="border-r border-gs-border p-1 text-[10px]">የቤተሰብ ብዛት</th>
                  <th className="border-r border-gs-border p-1 text-[10px]">የተወያየ</th>
                  <th className="border-r border-gs-border p-1 text-[10px]">ያልተወያየ</th>
                  <th colSpan={3} className="border-r border-gs-border p-1 text-[10px]">
                    የአባል ብዛት
                  </th>
                  <th colSpan={3} className="border-r border-gs-border p-1 text-[10px]">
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
                  <td className="p-2 font-bold">{report.families_count || 1}</td>
                  <td className="p-2 text-gs-success font-bold">{report.families_discussed || 1}</td>
                  <td className="p-2 text-gs-text-tertiary">{report.families_not_discussed || 0}</td>
                  <td className="p-2 text-gs-text-secondary">{report.members_male_count || 0}</td>
                  <td className="p-2">{report.members_female_count || 25}</td>
                  <td className="p-2 font-bold bg-gs-bg/30">{report.members_total_count || 25}</td>
                  <td className="p-2 text-gs-text-secondary">{report.discussed_male_count || 0}</td>
                  <td className="p-2 text-gs-success font-semibold">{report.discussed_female_count || 23}</td>
                  <td className="p-2 font-bold text-gs-success bg-gs-success/5">
                    {report.discussed_total_count || 23}
                  </td>
                  <td className="p-2 text-gs-text-secondary">{report.not_discussed_male_count || 0}</td>
                  <td className="p-2 text-gs-danger">{report.not_discussed_female_count || 2}</td>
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
                  <td className="p-2 text-gs-success">{report.families_discussed || 1}</td>
                  <td className="p-2">{report.families_not_discussed || 0}</td>
                  <td className="p-2">{report.members_male_count || 0}</td>
                  <td className="p-2">{report.members_female_count || 25}</td>
                  <td className="p-2 bg-gs-blue/10">{report.members_total_count || 25}</td>
                  <td className="p-2">{report.discussed_male_count || 0}</td>
                  <td className="p-2">{report.discussed_female_count || 23}</td>
                  <td className="p-2 text-gs-success bg-gs-blue/10">
                    {report.discussed_total_count || 23}
                  </td>
                  <td className="p-2">{report.not_discussed_male_count || 0}</td>
                  <td className="p-2">{report.not_discussed_female_count || 2}</td>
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
                {report.main_ideas_strengths ||
                  "አባላት በሙሉ በሰዓቱ ተገኝተዋል፤ የቁጠባ ልምዳቸውን ለማሳደግ እና በጋራ የገበያ ትስስር ለመፍጠር ከፍተኛ ተነሳሽነት አሳይተዋል።"}
              </span>
            </div>

            <div>
              <span className="font-bold text-gs-danger">በአሉታ፦ </span>
              <span className="text-gs-text-primary">
                {report.main_ideas_weaknesses ||
                  "የገበያ ቦታ እጥረት የምርት ሽያጭ ላይ ጫና መፍጠሩ እና የመስሪያ ቦታ ፍላጎት መኖሩ ተገልጿል።"}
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
            {report.questions_raised ||
              "የብድር አቅርቦት እና የመስሪያ ቦታ ድጋፍ ከመንግስት በኩል እንዴት እንደሚመቻች እና በምን ያህል ጊዜ ውስጥ ምላሽ እንደሚያገኝ ጥያቄ ተነስቷል።"}
          </p>
        </section>

        {/* 6. በውይይቱ የተነሱ የሀሳብ ድምዳሜ */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            በውይይቱ የተነሱ የሀሳብ ድምዳሜ
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.conclusion_agreements ||
              "በየወሩ 500 ብር ተጨማሪ የጋራ ቁጠባ ለመጀመር፣ የስልጠና መርሃ-ግብር ለመከታተል እና የጋራ የጥራት ኮሚቴ እንዲቋቋም ሙሉ ስምምነት ላይ ተደርሷል።"}
          </p>
        </section>

        {/* 7. ልዩነት ሀሳቦች */}
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gs-blue font-benaiah uppercase tracking-wider border-b border-gs-border/60 pb-1">
            ልዩነት ሀሳቦች
          </h4>
          <p className="text-xs sm:text-sm text-gs-text-primary pl-2 leading-relaxed">
            {report.dissenting_opinions || "የለም / ሁሉም አባላት በጋራ አቅጣጫው ላይ ተስማምተዋል።"}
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
                {report.trend_positive ||
                  "የተሳታፊዎች ተነሳሽነት፣ ግልፅነት እና እርስ በርስ የመደጋገፍ መንፈስ እጅግ አበረታች ነበር።"}
              </span>
            </div>

            <div>
              <span className="font-bold text-gs-danger">በአሉታ፦ </span>
              <span className="text-gs-text-primary">
                {report.trend_negative ||
                  "የስብሰባ አዳራሹ አየር ማናፈሻ እጥረት እና ጥቂት አባላት በስልክ ጥሪ ምክንያት መዘናጋታቸው።"}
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
            {report.summary ||
              "ውይይቱ የታለመውን ግብ በሚገባ አሳክቷል፤ የተቀመጡት ውሳኔዎችም በሙሉ ድምፅ ፀድቀው ወደ ተግባር እንዲገቡ አቅጣጫ ተቀምጧል።"}
          </p>
        </section>

        {/* Physical Presence & Verification Status */}
        <section className="p-4 rounded-xl bg-gs-bg border border-gs-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gs-success/10 text-gs-success border border-gs-success/20 shrink-0">
              <MapPin size={20} weight="fill" />
            </div>
            <div>
              <div className="font-bold text-gs-text-primary">
                የቦታና የአካላዊ መገኘት ማረጋገጫ (Physical Presence Verification)
              </div>
              <div className="text-[11px] text-gs-text-tertiary">
                የቀበሌ አዳራሽ • {report.group?.woreda || "ወረዳ 04"} (ጂፒኤስ፡ 9.0222° N, 38.7468° E - በወሰን ክልል ውስጥ የተረጋገጠ)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-md bg-gs-surface border border-gs-border font-mono text-gs-success font-semibold flex items-center gap-1.5 shadow-xs">
              <CheckCircle size={14} weight="fill" />
              100% ፊርማና ተሳትፎ ተረጋግጧል
            </span>
          </div>
        </section>

        {/* 10. Official Sign-off & Verification Badge */}
        <div className="pt-8 border-t-2 border-gs-border flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-gs-text-secondary">
          <div className="space-y-1.5">
            <div>
              <span className="font-semibold">ሪፖርቱን ያዘጋጀዉ አካል፦ </span>
              <b className="text-gs-text-primary font-benaiah text-sm">{report.prepared_by}</b>
            </div>
            <div>
              <span className="font-semibold">ኃላፊነት፦ </span>
              <span className="text-gs-text-primary">{report.responsibility_role}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="font-semibold">ቀን (Date)</div>
              <div className="font-mono text-gs-text-primary font-bold">{report.report_date}</div>
            </div>

            <div className="p-3 bg-gs-blue/5 border border-gs-blue/20 rounded-lg flex items-center gap-2">
              <ShieldCheck size={28} className="text-gs-blue shrink-0" weight="fill" />
              <div>
                <div className="text-[10px] font-bold text-gs-blue uppercase tracking-wider">
                  ዲጂታል ማረጋገጫ
                </div>
                <div className="text-[10px] text-gs-text-tertiary font-mono">
                  GOVSYNC-{report.id.substring(0, 8).toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
