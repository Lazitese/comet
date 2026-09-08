"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  UsersFour,
  User,
  Phone,
  Calendar,
  Clock,
  MapPin,
  FileText,
  Plus,
  Printer,
  CheckCircle,
  ShieldCheck,
  X,
  Buildings,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { addMemberToFamilyAction } from "@/actions/families";
import { toast } from "sonner";

interface MemberItem {
  id: string;
  full_name: string;
  unique_member_id: string;
  phone_number: string | null;
  woreda: string | null;
  gender: string | null;
  status: string;
}

interface LeaderItem {
  id: string;
  full_name: string;
  unique_member_id: string;
  phone_number: string | null;
  woreda: string | null;
}

interface ReportItem {
  id: string;
  agenda_topic: string;
  report_date: string;
  status: string;
  discussed_total_count: number;
  members_total_count: number;
  families_discussed: number;
  prepared_by: string;
  topic?: { id: string; title: string; round_name: string } | null;
}

interface FamilyDetailProps {
  group: any;
  members: MemberItem[];
  leader: LeaderItem | null;
  reports: ReportItem[];
}

export function FamilyDetailClientView({
  group,
  members: initialMembers,
  leader: initialLeader,
  reports,
}: FamilyDetailProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"members" | "reports">("members");
  const [members, setMembers] = useState<MemberItem[]>(initialMembers);
  const [leader, setLeader] = useState<LeaderItem | null>(initialLeader);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add Member form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+251-9");
  const [woreda, setWoreda] = useState(group.woreda || "ወረዳ 04");
  const [gender, setGender] = useState<"M" | "F">("F");
  const [isLeader, setIsLeader] = useState(false);

  const memberCount = members.length;
  const isTargetSize = memberCount >= 11 && memberCount <= 35;

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error(language === "AM" ? "እባክዎ የአባል ስም ያስገቡ" : "Member name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addMemberToFamilyAction({
        groupId: group.id,
        fullName,
        phone: phone || undefined,
        woreda,
        gender,
        isLeader,
      });

      if (res.success && res.member) {
        toast.success(language === "AM" ? "አባሉ በተሳካ ሁኔታ ተመዝግቧል" : "Member added successfully");
        const newMem: MemberItem = {
          id: res.member.id,
          full_name: res.member.full_name,
          unique_member_id: res.member.unique_member_id,
          phone_number: res.member.phone_number,
          woreda: res.member.woreda,
          gender: res.member.gender,
          status: "ACTIVE",
        };
        setMembers([...members, newMem]);
        if (isLeader) {
          setLeader(newMem);
        }
        setFullName("");
        setIsAddModalOpen(false);
      } else {
        toast.error(res.error || "Failed to add member");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Navigation Breadcrumb & Actions */}
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/admin/families"
          className="inline-flex items-center gap-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-blue transition-colors"
        >
          <ArrowLeft size={16} />
          <span>{language === "AM" ? "← ወደ ቤተሰቦች ዝርዝር" : "Back to Families"}</span>
        </Link>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-gs-surface border border-gs-border hover:bg-gs-hover text-gs-text-primary transition-colors shadow-xs"
          >
            <Printer size={15} />
            <span>{language === "AM" ? "ሰነድ አትም (Print)" : "Print Document"}</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gs-blue text-white hover:bg-gs-blue-hover transition-all shadow-xs"
          >
            <Plus size={16} weight="bold" />
            <span>{language === "AM" ? "አባል ጨምር" : "Add Member"}</span>
          </button>
        </div>
      </div>

      {/* Official Akaki Kality Header Card */}
      <div className="bg-gs-surface border-2 border-gs-blue/20 rounded-xl p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gs-blue" />

        {/* Institutional Title & Emblem */}
        <div className="flex items-center gap-4 border-b border-gs-border/60 pb-5">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-gs-border shrink-0 shadow-xs">
            <Image
              src="/images/prosperity-party-logo.jpg"
              alt="Prosperity Party"
              width={56}
              height={56}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gs-blue font-benaiah tracking-tight">
              በአዲስ አበባ ብልፅግና ፓርቲ ሴቶች ክንፍ የአቃ/ቃ ክ/ከተማ ቅ/ፅ/ቤት
            </h2>
            <p className="text-sm font-semibold text-gs-text-primary mt-0.5">
              ቤተሰብ ውይይት ተሳታፊዎች መረጃ
            </p>
          </div>
        </div>

        {/* 2-Column Metadata Grid matching exact prompt template */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2.5 bg-gs-bg/60 p-4 rounded-lg border border-gs-border/60">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.union_name")}:</span>
              <span className="font-bold text-gs-text-primary text-sm font-benaiah">
                {group.union_name || "ህብረት 1 (አቃቂ ቃሊቲ)"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.family_name")}:</span>
              <span className="font-bold text-gs-blue text-sm font-benaiah">{group.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.woreda")}:</span>
              <span className="font-medium text-gs-text-primary">{group.woreda || "ወረዳ 04"}</span>
            </div>
          </div>

          <div className="space-y-2.5 bg-gs-bg/60 p-4 rounded-lg border border-gs-border/60">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.meeting_day")}:</span>
              <span className="font-medium text-gs-text-primary">{group.meeting_day || "ማክሰኞ"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.meeting_time")}:</span>
              <span className="font-medium text-gs-text-primary">{group.meeting_time || "10:00 ሰዓት"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">{t("family.meeting_place")}:</span>
              <span className="font-medium text-gs-text-primary truncate max-w-[220px]">
                {group.meeting_place || "የቀበሌ መሰብሰቢያ አዳራሽ"}
              </span>
            </div>
          </div>
        </div>

        {/* Sebsabi (Leader) Special Box */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-gs-blue/5 border border-gs-blue/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gs-blue text-white flex items-center justify-center font-bold text-xs">
              ሰብሳቢ
            </div>
            <div>
              <div className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
                {t("family.sebsabi_name")}
              </div>
              <div className="text-sm font-bold text-gs-blue font-benaiah">
                {leader ? leader.full_name : language === "AM" ? "ሰብሳቢ አልተመደበም" : "No leader assigned"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs">
            {leader?.phone_number && (
              <div className="flex items-center gap-2 text-gs-text-primary font-medium">
                <Phone size={15} className="text-gs-blue" />
                <span>{leader.phone_number}</span>
              </div>
            )}

            <div
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-semibold ${
                isTargetSize
                  ? "bg-gs-success/10 text-gs-success border border-gs-success/20"
                  : "bg-gs-warning/10 text-gs-warning border border-gs-warning/20"
              }`}
            >
              <UsersFour size={14} />
              <span>
                {memberCount} {language === "AM" ? "አባላት (ዒላማ 11-35)" : "Members (11-35 Target)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Members Roster vs Previous Submitted Reports */}
      <div className="flex items-center gap-2 border-b border-gs-border/60 pb-1 print:hidden">
        <button
          onClick={() => setActiveTab("members")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors ${
            activeTab === "members"
              ? "bg-gs-blue text-white shadow-xs"
              : "text-gs-text-secondary hover:text-gs-text-primary hover:bg-gs-hover"
          }`}
        >
          <UsersFour size={16} />
          <span>{language === "AM" ? `የተሳታፊዎች ዝርዝር (${memberCount})` : `Members Roster (${memberCount})`}</span>
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors ${
            activeTab === "reports"
              ? "bg-gs-blue text-white shadow-xs"
              : "text-gs-text-secondary hover:text-gs-text-primary hover:bg-gs-hover"
          }`}
        >
          <FileText size={16} />
          <span>{language === "AM" ? `ያለፉ የውይይት ሪፖርቶች (${reports.length})` : `Submitted Reports (${reports.length})`}</span>
        </button>
      </div>

      {/* Tab 1: Members Table (Exact format requested: ተ/ቁ, ስም, ወረዳ, ስልክ, ፊርማ) */}
      {activeTab === "members" && (
        <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gs-border/60 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gs-text-primary font-benaiah">
              {language === "AM" ? "የቤተሰብ ውይይት ተሳታፊ አባላት ሙሉ መረጃ" : "Registered Family Members Roster"}
            </h3>
            <span className="text-xs text-gs-text-tertiary">
              {members.length} {language === "AM" ? "የተመዘገቡ አባላት" : "members enrolled"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gs-bg border-b border-gs-border text-gs-text-secondary uppercase text-[10px] tracking-wider font-semibold">
                  <th className="py-3 px-4 w-14 text-center">ተ/ቁ</th>
                  <th className="py-3 px-4">ስም</th>
                  <th className="py-3 px-4">ሚና</th>
                  <th className="py-3 px-4">ወረዳ</th>
                  <th className="py-3 px-4">ስልክ</th>
                  <th className="py-3 px-4 text-center">ፊርማ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border/60 text-gs-text-primary">
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gs-text-tertiary">
                      {language === "AM" ? "በዚህ ቤተሰብ ውስጥ የተመዘገበ አባል የለም።" : "No members registered in this family yet."}
                    </td>
                  </tr>
                ) : (
                  members.map((mem, index) => {
                    const isSebsabi = leader?.id === mem.id;

                    return (
                      <tr key={mem.id} className="hover:bg-gs-hover/60 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-gs-text-tertiary">
                          {index + 1}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-gs-text-primary font-benaiah text-[13px]">
                            {mem.full_name}
                          </div>
                          <div className="text-[10px] text-gs-text-tertiary font-mono">
                            {mem.unique_member_id}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {isSebsabi ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gs-blue text-white shadow-xs">
                              <ShieldCheck size={12} weight="fill" />
                              ሰብሳቢ
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gs-bg text-gs-text-secondary border border-gs-border">
                              አባል
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {mem.woreda || group.woreda || "ወረዳ 04"}
                        </td>
                        <td className="py-3 px-4 font-mono text-gs-text-secondary">
                          {mem.phone_number || "—"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gs-success bg-gs-success/10 px-2 py-0.5 rounded-md border border-gs-success/20">
                            <CheckCircle size={13} weight="fill" />
                            {language === "AM" ? "የተረጋገጠ" : "Verified"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Previous Submitted Reports */}
      {activeTab === "reports" && (
        <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gs-border/60 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gs-text-primary font-benaiah">
              {language === "AM" ? "በዚህ ቤተሰብ የተካሄዱ የውይይት ሪፖርቶች ታሪክ" : "Submitted Discussion Reports History"}
            </h3>
            <span className="text-xs text-gs-text-tertiary">
              {reports.length} {language === "AM" ? "የገቡ ሪፖርቶች" : "reports logged"}
            </span>
          </div>

          <div className="divide-y divide-gs-border/60">
            {reports.length === 0 ? (
              <div className="py-12 text-center text-gs-text-tertiary">
                <FileText size={36} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">
                  {language === "AM" ? "እስካሁን ምንም የተላከ የውይይት ሪፖርት የለም።" : "No reports submitted by this family yet."}
                </p>
              </div>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="p-5 hover:bg-gs-hover/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gs-bg text-gs-text-secondary border border-gs-border">
                        {rep.report_date}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gs-success/10 text-gs-success">
                        {rep.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-gs-text-primary font-benaiah">
                      {rep.agenda_topic}
                    </h4>
                    <div className="flex items-center gap-4 text-xs text-gs-text-secondary pt-0.5">
                      <span>
                        {language === "AM" ? "ተሳታፊዎች:" : "Attendance:"} <b className="text-gs-blue">{rep.discussed_total_count} / {rep.members_total_count}</b>
                      </span>
                      <span>•</span>
                      <span>
                        {language === "AM" ? "ያዘጋጀው:" : "Prepared by:"} {rep.prepared_by}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/admin/reports/${rep.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gs-blue/10 text-gs-blue hover:bg-gs-blue hover:text-white transition-all shrink-0"
                  >
                    <span>{language === "AM" ? "ሙሉ ሪፖርት ይመልከቱ" : "View Full Report"}</span>
                    <span>→</span>
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xl w-full max-w-md p-6 animate-slide-up">
            <div className="flex items-center justify-between pb-4 border-b border-gs-border/60">
              <h2 className="text-base font-bold text-gs-blue font-benaiah">
                {language === "AM" ? "አዲስ አባል ወደ ቤተሰቡ ጨምር" : "Add Member to Family"}
              </h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1 rounded-md"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gs-text-secondary uppercase mb-1">
                  {language === "AM" ? "ሙሉ ስም *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ምሳሌ፡ ማርታ በቀለ"
                  className="w-full h-10 px-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gs-text-secondary uppercase mb-1">
                    {t("family.phone")}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251-911-000000"
                    className="w-full h-10 px-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gs-text-secondary uppercase mb-1">
                    {t("family.woreda")}
                  </label>
                  <input
                    type="text"
                    value={woreda}
                    onChange={(e) => setWoreda(e.target.value)}
                    placeholder="ወረዳ 04"
                    className="w-full h-10 px-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gs-text-secondary uppercase mb-1">
                  {language === "AM" ? "ጾታ" : "Gender"}
                </label>
                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === "F"}
                      onChange={() => setGender("F")}
                      className="accent-gs-blue"
                    />
                    <span>{language === "AM" ? "ሴት (Female)" : "Female"}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === "M"}
                      onChange={() => setGender("M")}
                      className="accent-gs-blue"
                    />
                    <span>{language === "AM" ? "ወንድ (Male)" : "Male"}</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-gs-border/60">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLeader}
                    onChange={(e) => setIsLeader(e.target.checked)}
                    className="accent-gs-blue w-4 h-4 rounded"
                  />
                  <span className="font-semibold text-gs-blue">
                    {language === "AM" ? "የቤተሰቡ ሰብሳቢ አድርግ (Designate as Sebsabi/Leader)" : "Designate as Family Leader"}
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gs-border/60">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-text-primary rounded-md"
                >
                  {language === "AM" ? "ሰርዝ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-gs-blue text-white text-xs font-semibold rounded-md hover:bg-gs-blue-hover shadow-xs disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && (
                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  )}
                  <span>{language === "AM" ? "መዝግብ" : "Add Member"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
