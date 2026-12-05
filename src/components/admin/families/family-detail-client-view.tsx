"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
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
  Key,
  Copy,
  PencilSimple,
  Trash,
  Compass,
  LockOpen,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import {
  addMemberToFamilyAction,
  resetLeaderPasswordAction,
  updateFamilyAction,
  deleteFamilyAction,
  removeMemberFromFamilyAction,
} from "@/actions/families";
import { resetGroupLocationLockAction } from "@/actions/location-requests";
import { LocationChangeRequestsCard } from "@/components/admin/families/location-change-requests-card";
import type { PendingLocationChangeRequest } from "@/lib/location-requests";
import { deleteReportAction } from "@/actions/reports";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";
import { toast } from "sonner";

interface MemberItem {
  id: string;
  full_name: string;
  grandfather_name?: string | null;
  unique_member_id: string;
  phone_number: string | null;
  woreda: string | null;
  gender: string | null;
  age?: number | null;
  ethnicity?: string | null;
  membership_year?: string | null;
  membership_level?: string | null;
  role_in_family?: string | null;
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
  pendingLocationRequests?: PendingLocationChangeRequest[];
}

export function FamilyDetailClientView({
  group,
  members: initialMembers,
  leader: initialLeader,
  reports: initialReports,
  pendingLocationRequests = [],
}: FamilyDetailProps) {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"members" | "reports">("members");
  const [members, setMembers] = useState<MemberItem[]>(initialMembers);
  const [reportsList, setReportsList] = useState<ReportItem[]>(initialReports);
  const [leader, setLeader] = useState<LeaderItem | null>(initialLeader);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [unlockingLocation, setUnlockingLocation] = useState(false);
  const [locationLocked, setLocationLocked] = useState<boolean>(
    group.location_locked !== false,
  );

  useEffect(() => {
    setLocationLocked(group.location_locked !== false);
  }, [group.location_locked]);
  // Edit Family Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(group.name || "");
  const [editUnionName, setEditUnionName] = useState(group.union_name || "");
  const [editWoreda, setEditWoreda] = useState(group.woreda || "");
  const [editSubcity, setEditSubcity] = useState(group.subcity || "");
  const [editFamilyType, setEditFamilyType] = useState(group.family_type || "");
  const [editMeetingDay, setEditMeetingDay] = useState(group.meeting_day || "ማክሰኞ");
  const [editMeetingTime, setEditMeetingTime] = useState(group.meeting_time || "10:00 ሰዓት");
  const [editMeetingPlace, setEditMeetingPlace] = useState(group.meeting_place || "");
  const [isUpdatingFamily, setIsUpdatingFamily] = useState(false);

  // Add Member Form States (Full Form 06 Specification)
  const [fullName, setFullName] = useState("");
  const [newGrandfatherName, setNewGrandfatherName] = useState("");
  const [phone, setPhone] = useState("");
  const [woreda, setWoreda] = useState(group.woreda || "ወረዳ 04");
  const [gender, setGender] = useState<"M" | "F">("F");
  const [newAge, setNewAge] = useState<number | "">("");
  const [newEthnicity, setNewEthnicity] = useState("");
  const [newEducationLevel, setNewEducationLevel] = useState("");
  const [newEducationType, setNewEducationType] = useState("");
  const [newMembershipYear, setNewMembershipYear] = useState("");
  const [newMembershipLevel, setNewMembershipLevel] = useState("ሙሉ አባል");
  const [newRoleInFamily, setNewRoleInFamily] = useState("አባል");
  const [newMonthlyFee, setNewMonthlyFee] = useState<number | "">(6);
  const [isLeader, setIsLeader] = useState(false);

  // Reset Password State
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] =
    useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState("comet@2026");
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessData, setResetSuccessData] = useState<{
    phone: string;
    password: string;
  } | null>(null);

  const memberCount = members.length;
  const isTargetSize = memberCount >= 11 && memberCount <= 35;
  const {
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
    stop: stopVoice,
  } = useAmharicVoiceInput();

  const handleUpdateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalEditName = resolveVoiceValue("editFamilyName", editName).trim();
    const finalEditUnionName = resolveVoiceValue(
      "editFamilyUnionName",
      editUnionName
    ).trim();
    const finalEditWoreda = resolveVoiceValue(
      "editFamilyWoreda",
      editWoreda
    ).trim();
    const finalEditSubcity = resolveVoiceValue(
      "editFamilySubcity",
      editSubcity
    ).trim();
    const finalEditFamilyType = resolveVoiceValue(
      "editFamilyType",
      editFamilyType
    ).trim();
    const finalEditMeetingDay = resolveVoiceValue(
      "editFamilyMeetingDay",
      editMeetingDay
    ).trim();
    const finalEditMeetingTime = resolveVoiceValue(
      "editFamilyMeetingTime",
      editMeetingTime
    ).trim();
    const finalEditMeetingPlace = resolveVoiceValue(
      "editFamilyMeetingPlace",
      editMeetingPlace
    ).trim();
    stopVoice();

    if (!finalEditName) {
      toast.error("የቤተሰብ ስም ያስፈልጋል (Family name required)");
      return;
    }
    setIsUpdatingFamily(true);
    try {
      const res = await updateFamilyAction({
        id: group.id,
        name: finalEditName,
        unionName: finalEditUnionName,
        woreda: finalEditWoreda,
        subcity: finalEditSubcity,
        familyType: finalEditFamilyType,
        meetingDay: finalEditMeetingDay,
        meetingTime: finalEditMeetingTime,
        meetingPlace: finalEditMeetingPlace,
      });
      if (res.success) {
        toast.success("የቤተሰብ መረጃ በተሳካ ሁኔታ ተሻሽሏል! (Family updated)");
        setIsEditModalOpen(false);
        window.location.reload();
      } else {
        toast.error(res.error || "ማሻሻል አልተቻለም");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update");
    } finally {
      setIsUpdatingFamily(false);
    }
  };

  const handleDeleteFamily = async () => {
    if (!confirm(language === "AM" ? "እርግጠኛ ነዎት ይህን ቤተሰብ መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this family?)" : "Are you sure you want to delete this family?")) {
      return;
    }
    try {
      const res = await deleteFamilyAction(group.id);
      if (res.success) {
        toast.success(language === "AM" ? "ቤተሰቡ ተሰርዟል (Family deleted)" : "Family deleted successfully");
        window.location.href = "/admin/families";
      } else {
        toast.error(res.error || "መሰረዝ አልተቻለም");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete");
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!confirm(language === "AM" ? `እርግጠኛ ነዎት "${memberName}" የተሰኙትን አባል ከዚህ ቤተሰብ መሰረዝ ይፈልጋሉ?` : `Are you sure you want to remove "${memberName}" from this family?`)) {
      return;
    }
    try {
      const res = await removeMemberFromFamilyAction(memberId, group.id);
      if (res.success) {
        toast.success(language === "AM" ? "አባሉ ከቤተሰቡ ተሰርዟል" : "Member removed from family");
        setMembers((prev) => prev.filter((m) => m.id !== memberId));
      } else {
        toast.error(res.error || "Failed to remove member");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove member");
    }
  };

  const handleDeleteFamilyReport = async (reportId: string) => {
    if (!confirm(language === "AM" ? "እርግጠኛ ነዎት ይህን ሪፖርት መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this report?)" : "Are you sure you want to delete this report?")) {
      return;
    }
    try {
      const res = await deleteReportAction(reportId);
      if (res.success) {
        toast.success(language === "AM" ? "ሪፖርቱ ተሰርዟል" : "Report deleted successfully");
        setReportsList((prev) => prev.filter((r) => r.id !== reportId));
      } else {
        toast.error(res.error || "Failed to delete report");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete report");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leader?.phone_number) return;
    setIsResetting(true);
    try {
      const res = await resetLeaderPasswordAction({
        phone: leader.phone_number,
        newPassword: resetPasswordValue,
      });
      if (res.success) {
        toast.success(
          language === "AM"
            ? "የይለፍ ቃል በተሳካ ሁኔታ ተቀይሯል"
            : "Password reset successfully",
        );
        setResetSuccessData({
          phone: res.phone || leader.phone_number,
          password: res.newPassword || resetPasswordValue,
        });
      } else {
        toast.error(res.error || "Failed to reset password");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsResetting(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalFullName = resolveVoiceValue("memberFullName", fullName).trim();
    const finalGrandfatherName = resolveVoiceValue(
      "memberGrandfatherName",
      newGrandfatherName
    ).trim();
    const finalEthnicity = resolveVoiceValue(
      "memberEthnicity",
      newEthnicity
    ).trim();
    const finalWoreda = resolveVoiceValue("memberWoreda", woreda).trim();
    const finalEducationLevel = resolveVoiceValue(
      "memberEducationLevel",
      newEducationLevel
    ).trim();
    const finalEducationType = resolveVoiceValue(
      "memberEducationType",
      newEducationType
    ).trim();
    const finalMembershipLevel = resolveVoiceValue(
      "memberMembershipLevel",
      newMembershipLevel
    ).trim();
    stopVoice();

    if (!finalFullName) {
      toast.error(
        language === "AM" ? "እባክዎ የአባል ስም ያስገቡ" : "Member name is required",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await addMemberToFamilyAction({
        groupId: group.id,
        fullName: finalFullName,
        grandfatherName: finalGrandfatherName || undefined,
        phone: phone || undefined,
        woreda: finalWoreda,
        gender,
        age: typeof newAge === "number" ? newAge : undefined,
        ethnicity: finalEthnicity || undefined,
        educationLevel: finalEducationLevel || undefined,
        educationType: finalEducationType || undefined,
        membershipYear: newMembershipYear || undefined,
        membershipLevel: finalMembershipLevel || undefined,
        roleInFamily: newRoleInFamily,
        monthlyFee: typeof newMonthlyFee === "number" ? newMonthlyFee : undefined,
        isLeader: isLeader || newRoleInFamily === "ሰብሳቢ" || newRoleInFamily === "የቤተሰብ ሰባሳቢ",
      });

      if (res.success && res.member) {
        toast.success(
          language === "AM"
            ? "አባሉ በተሳካ ሁኔታ ተመዝግቧል"
            : "Member added successfully",
        );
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
        setNewGrandfatherName("");
        setPhone("");
        setNewAge("");
        setNewEthnicity("");
        setNewEducationLevel("");
        setNewEducationType("");
        setNewMembershipYear("");
        setNewMembershipLevel("ሙሉ አባል");
        setNewRoleInFamily("አባል");
        setNewMonthlyFee(6);
        setIsLeader(false);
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
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5 sm:space-y-6 font-sans">
      {/* Navigation Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/families"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#0077BE] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>
            {language === "AM" ? "← ወደ ቤተሰቦች ዝርዝር" : "Back to Families"}
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-900/12 hover:bg-[#F5F7FA] text-slate-800 transition-colors"
          >
            <PencilSimple size={15} />
            <span>{language === "AM" ? "አስተካክል (Edit)" : "Edit"}</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteFamily}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 transition-colors"
          >
            <Trash size={15} />
            <span>{language === "AM" ? "ሰርዝ (Delete)" : "Delete Family"}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-900/12 hover:bg-[#F5F7FA] text-slate-800 transition-colors"
          >
            <Printer size={15} />
            <span>
              {language === "AM" ? "ሰነድ አትም (Print)" : "Print Document"}
            </span>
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
          <div className="w-16 h-16 rounded-full bg-white p-0.5 border border-gs-border/80 shrink-0 shadow-xs flex items-center justify-center overflow-hidden">
            <Image
              src="/images/govlogo.jpeg"
              alt="Prosperity Party"
              width={64}
              height={64}
              className="w-full h-full object-cover rounded-full"
              priority
            />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gs-blue font-benaiah tracking-tight">
              በአዲስ አበባ ብልፅግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ ዘርፍ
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
              <span className="font-semibold text-gs-text-secondary">
                {t("family.union_name")}:
              </span>
              <span className="font-bold text-gs-text-primary text-sm font-benaiah">
                {group.union_name || "ህብረት 1 (አቃቂ ቃሊቲ)"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">
                {t("family.family_name")}:
              </span>
              <span className="font-bold text-gs-blue text-sm font-benaiah">
                {group.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">
                {t("family.woreda")}:
              </span>
              <span className="font-medium text-gs-text-primary">
                {group.woreda || "ወረዳ 04"}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 bg-gs-bg/60 p-4 rounded-lg border border-gs-border/60">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">
                {t("family.meeting_day")}:
              </span>
              <span className="font-medium text-gs-text-primary">
                {group.meeting_day || "ማክሰኞ"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">
                {t("family.meeting_time")}:
              </span>
              <span className="font-medium text-gs-text-primary">
                {group.meeting_time || "10:00 ሰዓት"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gs-text-secondary">
                {t("family.meeting_place")}:
              </span>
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
                {leader
                  ? leader.full_name
                  : language === "AM"
                    ? "ሰብሳቢ አልተመደበም"
                    : "No leader assigned"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {leader?.phone_number && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-gs-text-primary font-medium">
                  <Phone size={15} className="text-gs-blue" />
                  <span>{leader.phone_number}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResetSuccessData(null);
                    setResetPasswordValue("comet@2026");
                    setIsResetPasswordModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-gs-blue bg-gs-blue/10 hover:bg-gs-blue/20 rounded-md transition-colors"
                  title="የይለፍ ቃል ቀይር / Reset Password"
                >
                  <Key size={13} weight="bold" />
                  <span>
                    {language === "AM" ? "የይለፍ ቃል ቀይር" : "Reset Password"}
                  </span>
                </button>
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
                {memberCount}{" "}
                {language === "AM"
                  ? "አባላት (ዒላማ 11-35)"
                  : "Members (11-35 Target)"}
              </span>
            </div>
          </div>
        </div>
        {/* Registered Venue Coordinates & Lock Control */}
        <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#F5F8FC] border border-slate-900/[0.08] text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#005894] text-white flex items-center justify-center shrink-0">
              <Compass size={16} weight="bold" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="font-semibold text-slate-900">
                {language === "AM"
                  ? "የተመዘገበ ቋሚ የስብሰባ ቦታ (GPS)"
                  : "Registered Permanent Venue (GPS)"}
              </div>
              {group.registered_latitude != null &&
              group.registered_longitude != null ? (
                <div className="flex flex-wrap items-center gap-2 text-slate-600 tabular-nums">
                  <span className="font-mono text-slate-900">
                    {Number(group.registered_latitude).toFixed(5)},{" "}
                    {Number(group.registered_longitude).toFixed(5)}
                  </span>
                  <span>
                    · ±{group.registered_radius_meters || 120}m
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded font-medium ${
                      locationLocked
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-[#B87D0B]"
                    }`}
                  >
                    {locationLocked
                      ? language === "AM"
                        ? "የተቆለፈ"
                        : "Locked"
                      : language === "AM"
                        ? "ለለውጥ ክፍት"
                        : "Unlocked"}
                  </span>
                </div>
              ) : (
                <div className="text-slate-500">
                  {language === "AM"
                    ? "በቤተሰብ ሰብሳቢው ገና አልተመዘገበም"
                    : "Not yet registered by family leader"}
                </div>
              )}
            </div>
          </div>

          {group.registered_latitude != null && locationLocked && (
            <button
              type="button"
              disabled={unlockingLocation}
              onClick={async () => {
                setUnlockingLocation(true);
                const res = await resetGroupLocationLockAction(group.id);
                setUnlockingLocation(false);
                if (res.success) {
                  setLocationLocked(false);
                  router.refresh();
                  toast.success(
                    language === "AM"
                      ? "ሰብሳቢው አዲስ የስብሰባ ቦታ እንዲመዘግብ ተፈቅዷል!"
                      : "Venue unlocked for leader re-registration!",
                  );
                } else {
                  toast.error(res.error || "Failed to unlock venue");
                }
              }}
              className="h-9 px-3 rounded-lg bg-[#0077BE] hover:bg-[#005F99] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <LockOpen size={15} weight="bold" />
              <span>
                {language === "AM"
                  ? "ቦታ ለመቀየር ክፈት"
                  : "Unlock Venue Change"}
              </span>
            </button>
          )}
        </div>
      </div>

      <LocationChangeRequestsCard initialRequests={pendingLocationRequests} />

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
          <span>
            {language === "AM"
              ? `የተሳታፊዎች ዝርዝር (${memberCount})`
              : `Members Roster (${memberCount})`}
          </span>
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
          <span>
            {language === "AM"
              ? `ያለፉ የውይይት ሪፖርቶች (${reportsList.length})`
              : `Submitted Reports (${reportsList.length})`}
          </span>
        </button>
      </div>

      {/* Tab 1: Members Table (Exact format requested: ተ/ቁ, ስም, ወረዳ, ስልክ, ፊርማ) */}
      {activeTab === "members" && (
        <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-gs-border/60 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gs-text-primary font-benaiah">
              {language === "AM"
                ? "የቤተሰብ ውይይት ተሳታፊ አባላት ሙሉ መረጃ"
                : "Registered Family Members Roster"}
            </h3>
            <span className="text-xs text-gs-text-tertiary">
              {members.length}{" "}
              {language === "AM" ? "የተመዘገቡ አባላት" : "members enrolled"}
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
                  <th className="py-3 px-4 text-center">ተግባር</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border/60 text-gs-text-primary">
                {members.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-gs-text-tertiary"
                    >
                      {language === "AM"
                        ? "በዚህ ቤተሰብ ውስጥ የተመዘገበ አባል የለም።"
                        : "No members registered in this family yet."}
                    </td>
                  </tr>
                ) : (
                  members.map((mem, index) => {
                    const isSebsabi = leader?.id === mem.id;

                    return (
                      <tr
                        key={mem.id}
                        className="hover:bg-gs-hover/60 transition-colors"
                      >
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
                          {(() => {
                            const r = mem.role_in_family || (isSebsabi ? "ሰብሳቢ" : "አባል");
                            if (r === "ሰብሳቢ" || r === "የቤተሰብ ሰባሳቢ") {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gs-blue text-white shadow-xs">
                                  <ShieldCheck size={12} weight="fill" />
                                  ሰብሳቢ
                                </span>
                              );
                            }
                            if (r === "ም/ሰብሰብ" || r === "ምክትል ሰብሳቢ" || r === "ም/ሰብሳቢ") {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white shadow-xs">
                                  <ShieldCheck size={12} weight="fill" />
                                  ም/ሰብሳቢ
                                </span>
                              );
                            }
                            if (r === "ፖለቲካ ዘርፍ") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                  ፖለቲካ ዘርፍ
                                </span>
                              );
                            }
                            if (r === "አደረጃጀት ዘርፍ") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  አደረጃጀት ዘርፍ
                                </span>
                              );
                            }
                            if (r === "ፋይናንስ ዘርፍ" || r === "ገንዘብ ያዥ") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                  {r}
                                </span>
                              );
                            }
                            if (r === "ህ/ ፀሀፊ") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
                                  ህ/ ፀሀፊ
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gs-bg text-gs-text-secondary border border-gs-border">
                                አባል
                              </span>
                            );
                          })()}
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
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(mem.id, mem.full_name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg text-gs-danger hover:bg-gs-danger/10 hover:text-gs-danger transition-colors"
                            title={language === "AM" ? "አባል ሰርዝ (Delete Member)" : "Delete Member"}
                          >
                            <Trash size={14} />
                            <span>{language === "AM" ? "ሰርዝ" : "Delete"}</span>
                          </button>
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
              {language === "AM"
                ? "በዚህ ቤተሰብ የተካሄዱ የውይይት ሪፖርቶች ታሪክ"
                : "Submitted Discussion Reports History"}
            </h3>
            <span className="text-xs text-gs-text-tertiary">
              {reportsList.length}{" "}
              {language === "AM" ? "የገቡ ሪፖርቶች" : "reports logged"}
            </span>
          </div>

          <div className="divide-y divide-gs-border/60">
            {reportsList.length === 0 ? (
              <div className="py-12 text-center text-gs-text-tertiary">
                <FileText size={36} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">
                  {language === "AM"
                    ? "እስካሁን ምንም የተላከ የውይይት ሪፖርት የለም።"
                    : "No reports submitted by this family yet."}
                </p>
              </div>
            ) : (
              reportsList.map((rep) => (
                <div
                  key={rep.id}
                  className="p-5 hover:bg-gs-hover/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gs-bg text-gs-text-secondary border border-gs-border">
                        {formatEthiopianDate(rep.report_date, {
                          lang: language === "AM" ? "am" : "en",
                          includeEra: true,
                        })}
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
                        {language === "AM" ? "ተሳታፊዎች:" : "Attendance:"}{" "}
                        <b className="text-gs-blue">
                          {rep.discussed_total_count} /{" "}
                          {rep.members_total_count}
                        </b>
                      </span>
                      <span>•</span>
                      <span>
                        {language === "AM" ? "ያዘጋጀው:" : "Prepared by:"}{" "}
                        {rep.prepared_by}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/admin/reports/${rep.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-gs-blue/10 text-gs-blue hover:bg-gs-blue hover:text-white transition-all shrink-0"
                    >
                      <span>
                        {language === "AM" ? "ሙሉ ሪፖርት ይመልከቱ" : "View Full Report"}
                      </span>
                      <span>→</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteFamilyReport(rep.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg text-gs-danger bg-gs-danger/10 hover:bg-gs-danger hover:text-white transition-all shrink-0"
                      title={language === "AM" ? "ሪፖርት ሰርዝ" : "Delete Report"}
                    >
                      <Trash size={14} />
                      <span>{language === "AM" ? "ሰርዝ" : "Delete"}</span>
                    </button>
                  </div>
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
                {language === "AM"
                  ? "አዲስ አባል ወደ ቤተሰቡ ጨምር"
                  : "Add Member to Family"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setIsAddModalOpen(false);
                }}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1 rounded-md"
              >
                <X size={18} />
              </button>
            </div>

                        <form onSubmit={handleAddMember} className="space-y-3.5 mt-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
              {/* Full Name & Grandfather Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "ሙሉ ስም" : "Full Name"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberFullName", setFullName, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberFullName",
                      fullName,
                      setFullName,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder={language === "AM" ? "ስም ከአባት" : "First & Father name"}
                    required
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "የአያት ስም" : "Grandfather Name"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberGrandfatherName", setNewGrandfatherName, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberGrandfatherName",
                      newGrandfatherName,
                      setNewGrandfatherName,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder={language === "AM" ? "የአያት ስም" : "Grandfather name"}
                  />
                </div>
              </div>

              {/* Role in Family & Monthly Fee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gs-text-secondary mb-1">
                    {language === "AM" ? "በቤተሰብ ያለው ኃላፊነት (ሚና)" : "Role in Family"}
                  </label>
                  <select
                    value={newRoleInFamily}
                    onChange={(e) => {
                      setNewRoleInFamily(e.target.value);
                      if (e.target.value === "ሰብሳቢ" || e.target.value === "የቤተሰብ ሰባሳቢ") {
                        setIsLeader(true);
                      } else {
                        setIsLeader(false);
                      }
                    }}
                    className="w-full h-9 px-3 text-xs bg-gs-bg border border-gs-border rounded-md text-gs-text-primary focus:outline-none focus:border-gs-blue"
                  >
                    <option value="አባል">አባል</option>
                    <option value="ሰብሳቢ">ሰብሳቢ</option>
                    <option value="ም/ሰብሰብ">ም/ሰብሰብ (ምክትል ሰብሳቢ)</option>
                    <option value="ፖለቲካ ዘርፍ">ፖለቲካ ዘርፍ</option>
                    <option value="አደረጃጀት ዘርፍ">አደረጃጀት ዘርፍ</option>
                    <option value="ፋይናንስ ዘርፍ">ፋይናንስ ዘርፍ</option>
                    <option value="ገንዘብ ያዥ">ገንዘብ ያዥ</option>
                    <option value="ህ/ ፀሀፊ">ህ/ ፀሀፊ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gs-text-secondary mb-1">
                    {language === "AM" ? "የወርሃዊ መዋጮ" : "Monthly Fee"}
                  </label>
                  <input
                    type="number"
                    value={newMonthlyFee}
                    onChange={(e) => setNewMonthlyFee(e.target.value ? Number(e.target.value) : "")}
                    placeholder="6"
                    className="w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                  />
                </div>
              </div>

              {/* Gender & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gs-text-secondary mb-1">
                    {language === "AM" ? "ጾታ" : "Gender"}
                  </label>
                  <div className="flex items-center gap-3 h-9">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="gender"
                        checked={gender === "F"}
                        onChange={() => setGender("F")}
                        className="accent-gs-blue"
                      />
                      <span>{language === "AM" ? "ሴት" : "Female"}</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="gender"
                        checked={gender === "M"}
                        onChange={() => setGender("M")}
                        className="accent-gs-blue"
                      />
                      <span>{language === "AM" ? "ወንድ" : "Male"}</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gs-text-secondary mb-1">
                    {language === "AM" ? "ዕድሜ" : "Age"}
                  </label>
                  <input
                    type="number"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value ? Number(e.target.value) : "")}
                    placeholder="25"
                    className="w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                  />
                </div>
              </div>

              {/* Ethnicity & Woreda */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "ብሄር" : "Ethnicity"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberEthnicity", setNewEthnicity, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberEthnicity",
                      newEthnicity,
                      setNewEthnicity,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder="አማራ፣ ኦሮሞ፣ ጉራጌ..."
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "ወረዳ" : "Woreda"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberWoreda", setWoreda, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberWoreda",
                      woreda,
                      setWoreda,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder="ወረዳ 06"
                  />
                </div>
              </div>

              {/* Education Level & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "የትምህርት ደረጃ" : "Education Level"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberEducationLevel", setNewEducationLevel, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberEducationLevel",
                      newEducationLevel,
                      setNewEducationLevel,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder="8፣ 10፣ 12፣ ዲፕሎማ..."
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "የትምህርት ዓይነት" : "Education Type"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberEducationType", setNewEducationType, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberEducationType",
                      newEducationType,
                      setNewEducationType,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder="ቀለም፣ ሙያ..."
                  />
                </div>
              </div>

              {/* Membership Year & Level */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gs-text-secondary mb-1">
                    {language === "AM" ? "የአባልነት ዘመን" : "Membership Year"}
                  </label>
                  <input
                    type="text"
                    value={newMembershipYear}
                    onChange={(e) => setNewMembershipYear(e.target.value)}
                    placeholder="2014"
                    className="w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label={language === "AM" ? "የአባልነት ደረጃ" : "Membership Level"}
                    labelClassName="block font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("memberMembershipLevel", setNewMembershipLevel, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "memberMembershipLevel",
                      newMembershipLevel,
                      setNewMembershipLevel,
                      "w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                    )}
                    placeholder="ሙሉ አባል፣ መካከለኛ..."
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block font-semibold text-gs-text-secondary mb-1">
                  {language === "AM" ? "ስልክ ቁጥር" : "Phone Number"}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0911000000"
                  className="w-full h-9 px-3 text-xs bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gs-border/60">
                <button
                  type="button"
                  onClick={() => {
                    stopVoice();
                    setIsAddModalOpen(false);
                  }}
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

      {/* Reset Leader Password Modal */}
      {isResetPasswordModalOpen && leader && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xl w-full max-w-md p-6 animate-slide-up space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gs-border/60">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-gs-blue/10 text-gs-blue">
                  <Key size={18} weight="bold" />
                </div>
                <h3 className="text-base font-bold text-gs-blue font-benaiah">
                  {language === "AM"
                    ? "የሰብሳቢ የይለፍ ቃል መቀየሪያ"
                    : "Reset Leader Password"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsResetPasswordModalOpen(false);
                  setResetSuccessData(null);
                }}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1 rounded-md"
              >
                <X size={18} />
              </button>
            </div>

            {resetSuccessData ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs">
                    <CheckCircle size={16} weight="fill" />
                    <span>
                      {language === "AM"
                        ? "የይለፍ ቃል በተሳካ ሁኔታ ተቀይሯል!"
                        : "Password successfully updated!"}
                    </span>
                  </div>
                  <p className="text-xs text-gs-text-secondary">
                    {language === "AM"
                      ? "ይህን አዲስ የይለፍ ቃል ለሰብሳቢው በማጋራት ወደ ሞባይል መተግበሪያ እንዲገቡ ያድርጉ።"
                      : "Share this updated password with the leader so they can log in to the mobile app."}
                  </p>
                  <div className="p-2.5 bg-gs-surface rounded border border-gs-border flex items-center justify-between text-xs mt-2">
                    <span className="font-medium text-gs-text-secondary">
                      ስልክ / Phone:
                    </span>
                    <span className="font-mono font-bold text-gs-blue">
                      {resetSuccessData.phone}
                    </span>
                  </div>
                  <div className="p-2.5 bg-gs-surface rounded border border-gs-border flex items-center justify-between text-xs">
                    <span className="font-medium text-gs-text-secondary">
                      አዲስ የይለፍ ቃል:
                    </span>
                    <span className="font-mono font-bold text-emerald-600">
                      {resetSuccessData.password}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Akaki Kality Women's Wing New Password for ${leader.full_name}:\nPhone: ${resetSuccessData.phone}\nPassword: ${resetSuccessData.password}`,
                      );
                      toast.success(
                        language === "AM"
                          ? "የይለፍ ቃል ተገልብጧል (Copied)"
                          : "Password copied to clipboard!",
                      );
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gs-bg hover:bg-gs-border/40 text-gs-blue border border-gs-border rounded-lg text-xs font-semibold transition-all"
                  >
                    <Copy size={16} weight="bold" />
                    <span>
                      {language === "AM" ? "ኮፒ አድርግ" : "Copy Password"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsResetPasswordModalOpen(false);
                      setResetSuccessData(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2.5 bg-gs-blue text-white rounded-lg text-xs font-semibold hover:bg-gs-blue-hover shadow-xs transition-all"
                  >
                    <span>{language === "AM" ? "ተጠናቋል" : "Done"}</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="p-3 bg-gs-bg rounded-lg border border-gs-border/80 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-gs-text-secondary">
                      {language === "AM" ? "ሰብሳቢ ስም" : "Leader"}:
                    </span>
                    <span className="font-bold text-gs-text-primary">
                      {leader.full_name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gs-text-secondary">
                      {language === "AM" ? "ስልክ ቁጥር" : "Phone"}:
                    </span>
                    <span className="font-mono font-bold text-gs-blue">
                      {leader.phone_number}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gs-text-secondary mb-1">
                    {language === "AM"
                      ? "አዲስ የይለፍ ቃል (New Password)"
                      : "New Password"}
                  </label>
                  <div className="relative">
                    <Key
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gs-text-tertiary"
                    />
                    <input
                      type="text"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      placeholder="comet@2026"
                      className="w-full h-10 pl-9 pr-3 text-sm font-mono bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-gs-text-tertiary mt-1">
                    {language === "AM"
                      ? "ነባሪው 'comet@2026' ነው፤ ወይም የሚፈልጉትን ብጁ የይለፍ ቃል ይጻፉ።"
                      : "Default is 'comet@2026' or type a custom password."}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gs-border/60">
                  <button
                    type="button"
                    onClick={() => setIsResetPasswordModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-text-primary rounded-md"
                  >
                    {language === "AM" ? "ሰርዝ" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="px-5 py-2 bg-gs-blue text-white text-xs font-semibold rounded-md hover:bg-gs-blue-hover shadow-xs disabled:opacity-50 flex items-center gap-2"
                  >
                    {isResetting && (
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    )}
                    <span>
                      {language === "AM" ? "የይለፍ ቃል ቀይር" : "Reset Password"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Edit Family Modal ── */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-gs-surface border border-gs-border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-5 border-b border-gs-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gs-text-primary text-base">
                  የቤተሰብ መረጃ ማስተካከያ (Edit Family)
                </h3>
                <p className="text-xs text-gs-text-secondary mt-0.5">
                  የቤተሰቡን ስም፣ ህብረት፣ ክፍለ ከተማ እና የስብሰባ መረጃዎችን ያሻሽሉ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setIsEditModalOpen(false);
                }}
                className="p-1.5 rounded-lg hover:bg-gs-bg text-gs-text-tertiary hover:text-gs-text-primary"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateFamily} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <VoiceFieldLabel
                  label="የቤተሰብ ስም (Family Name) *"
                  labelClassName="block text-xs font-semibold text-gs-text-secondary"
                  {...voiceLabelProps("editFamilyName", setEditName, isUpdatingFamily)}
                />
                <input
                  type="text"
                  required
                  {...voiceFieldProps(
                    "editFamilyName",
                    editName,
                    setEditName,
                    "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                  )}
                />
              </div>

              <div>
                <VoiceFieldLabel
                  label="የህብረት ስም (Union Name)"
                  labelClassName="block text-xs font-semibold text-gs-text-secondary"
                  {...voiceLabelProps("editFamilyUnionName", setEditUnionName, isUpdatingFamily)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "editFamilyUnionName",
                    editUnionName,
                    setEditUnionName,
                    "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <VoiceFieldLabel
                    label="ክፍለ ከተማ (Sub-city)"
                    labelClassName="block text-xs font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("editFamilySubcity", setEditSubcity, isUpdatingFamily)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "editFamilySubcity",
                      editSubcity,
                      setEditSubcity,
                      "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                    )}
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label="ወረዳ (Woreda)"
                    labelClassName="block text-xs font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("editFamilyWoreda", setEditWoreda, isUpdatingFamily)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "editFamilyWoreda",
                      editWoreda,
                      setEditWoreda,
                      "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                    )}
                  />
                </div>
              </div>

              <div>
                <VoiceFieldLabel
                  label="የቤተሰብ ዓይነት (Social Base Type)"
                  labelClassName="block text-xs font-semibold text-gs-text-secondary"
                  {...voiceLabelProps("editFamilyType", setEditFamilyType, isUpdatingFamily)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "editFamilyType",
                    editFamilyType,
                    setEditFamilyType,
                    "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                  )}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <VoiceFieldLabel
                    label="የስብሰባ ዕለት"
                    labelClassName="block text-xs font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("editFamilyMeetingDay", setEditMeetingDay, isUpdatingFamily)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "editFamilyMeetingDay",
                      editMeetingDay,
                      setEditMeetingDay,
                      "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                    )}
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label="ሰዓት"
                    labelClassName="block text-xs font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("editFamilyMeetingTime", setEditMeetingTime, isUpdatingFamily)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "editFamilyMeetingTime",
                      editMeetingTime,
                      setEditMeetingTime,
                      "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                    )}
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label="ቦታ"
                    labelClassName="block text-xs font-semibold text-gs-text-secondary"
                    {...voiceLabelProps("editFamilyMeetingPlace", setEditMeetingPlace, isUpdatingFamily)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "editFamilyMeetingPlace",
                      editMeetingPlace,
                      setEditMeetingPlace,
                      "w-full h-10 px-3 text-xs bg-gs-bg border border-gs-border rounded-lg text-gs-text-primary focus:outline-none focus:border-gs-blue"
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gs-border">
                <button
                  type="button"
                  onClick={() => {
                    stopVoice();
                    setIsEditModalOpen(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-text-primary"
                >
                  ይቅር (Cancel)
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingFamily}
                  className="px-4 py-2 text-xs font-semibold bg-gs-blue text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                >
                  {isUpdatingFamily ? "በማሻሻል ላይ..." : "አሻሽል (Save Changes)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
