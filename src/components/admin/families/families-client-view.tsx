"use client";

import { useState } from "react";
import Link from "next/link";
import {
  UsersFour,
  Plus,
  MagnifyingGlass,
  MapPin,
  Calendar,
  Clock,
  User,
  Phone,
  ArrowRight,
  FileText,
  CheckCircle,
  X,
  Key,
  Copy,
  ShieldCheck,
  Trash,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { createFamilyAction, deleteFamilyAction } from "@/actions/families";
import { toast } from "sonner";
import { ProsperityAdminHeader } from "@/components/admin/prosperity-admin-header";
import { LocationChangeRequestsCard } from "@/components/admin/families/location-change-requests-card";
import type { PendingLocationChangeRequest } from "@/lib/location-requests";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";

interface FamilySummary {
  subcity?: string;
  familyType?: string;
  id: string;
  name: string;
  unionName: string;
  woreda: string;
  meetingDay: string;
  meetingTime: string;
  meetingPlace: string;
  status: string;
  memberCount: number;
  leader: { id: string; full_name: string; phone_number: string | null } | null;
  reportsCount: number;
  latestReport: {
    id: string;
    agenda_topic: string;
    report_date: string;
    status: string;
    discussed_total_count: number;
    members_total_count: number;
  } | null;
}

export function FamiliesClientView({
  initialFamilies,
  pendingLocationRequests = [],
}: {
  initialFamilies: FamilySummary[];
  pendingLocationRequests?: PendingLocationChangeRequest[];
}) {
  const { language, t } = useLanguage();
  const [families, setFamilies] = useState<FamilySummary[]>(initialFamilies);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWoreda, setSelectedWoreda] = useState<string>("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [unionName, setUnionName] = useState("ህብረት 1 (አቃቂ ቃሊቲ)");
  const [woreda, setWoreda] = useState("ወረዳ 04");
  const [meetingDay, setMeetingDay] = useState("ማክሰኞ");
  const [meetingTime, setMeetingTime] = useState("10:00 ሰዓት");
  const [meetingPlace, setMeetingPlace] = useState("የቀበሌ መሰብሰቢያ አዳራሽ");
  const [subcity, setSubcity] = useState("አዲስ አበባ");
  const [familyType, setFamilyType] = useState("ሴት መኖሪያ");
  const [sebsabiName, setSebsabiName] = useState("");
  const [sebsabiPhone, setSebsabiPhone] = useState("+251-9");
  const [sebsabiPassword, setSebsabiPassword] = useState("comet@2026");
  const [useCustomPassword, setUseCustomPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    fullName: string;
    phone: string;
    password: string;
  } | null>(null);
  const {
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
    stop: stopVoice,
  } = useAmharicVoiceInput();

  const woredas = Array.from(new Set(families.map((f) => f.woreda))).filter(
    Boolean,
  );

  const filteredFamilies = families.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.unionName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.leader &&
        f.leader.full_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesWoreda =
      selectedWoreda === "ALL" || f.woreda === selectedWoreda;
    return matchesSearch && matchesWoreda;
  });

  const handleDeleteSingle = async (e: React.MouseEvent, id: string, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`እርግጠኛ ነዎት "${name}" የተሰኘውን ቤተሰብ መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this family?)`)) {
      return;
    }
    try {
      const res = await deleteFamilyAction(id);
      if (res.success) {
        toast.success("ቤተሰቡ ተሰርዟል (Family deleted)");
        setFamilies(prev => prev.filter(f => f.id !== id));
      } else {
        toast.error(res.error || "መሰረዝ አልተቻለም");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete");
    }
  };

  const handleCreateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = resolveVoiceValue("familyName", name).trim();
    const finalUnionName = resolveVoiceValue("familyUnionName", unionName).trim();
    const finalWoreda = resolveVoiceValue("familyWoreda", woreda).trim();
    const finalMeetingTime = resolveVoiceValue("familyMeetingTime", meetingTime).trim();
    const finalMeetingPlace = resolveVoiceValue("familyMeetingPlace", meetingPlace).trim();
    const finalSebsabiName = resolveVoiceValue("familySebsabiName", sebsabiName).trim();
    stopVoice();

    if (!finalName) {
      toast.error(
        language === "AM" ? "እባክዎ የቤተሰብ ስም ያስገቡ" : "Family name is required",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const finalPassword = useCustomPassword ? sebsabiPassword : "comet@2026";
      const res = await createFamilyAction({
        name: finalName,
        unionName: finalUnionName,
        woreda: finalWoreda,
        meetingDay,
        meetingTime: finalMeetingTime,
        meetingPlace: finalMeetingPlace,
        sebsabiName: finalSebsabiName || undefined,
        sebsabiPhone: sebsabiPhone || undefined,
        sebsabiPassword:
          finalSebsabiName && sebsabiPhone ? finalPassword : undefined,
      });

      if (res.success && res.group) {
        toast.success(
          language === "AM"
            ? "ቤተሰቡ በተሳካ ሁኔታ ተመዝግቧል"
            : "Family registered successfully",
        );
        const newFam: FamilySummary = {
          id: res.group.id,
          name: res.group.name,
          unionName: res.group.union_name || finalUnionName,
          woreda: res.group.woreda || finalWoreda,
          meetingDay: res.group.meeting_day || meetingDay,
          meetingTime: res.group.meeting_time || finalMeetingTime,
          meetingPlace: res.group.meeting_place || finalMeetingPlace,
          status: res.group.status,
          memberCount: finalSebsabiName ? 1 : 0,
          leader: finalSebsabiName
            ? { id: "temp", full_name: finalSebsabiName, phone_number: sebsabiPhone }
            : null,
          reportsCount: 0,
          latestReport: null,
        };
        setFamilies([newFam, ...families]);
        setName("");
        setSebsabiName("");
        setSebsabiPhone("+251-9");
        setSebsabiPassword("comet@2026");
        setUseCustomPassword(false);
        setIsModalOpen(false);

        if (res.credentials) {
          setCreatedCredentials(res.credentials);
        }
      } else {
        toast.error(res.error || "Failed to register family");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 font-sans">
      {/* Prosperity Blue Header with Top-Right Logo */}
      <ProsperityAdminHeader
        title={
          <span className="inline-flex items-center gap-2.5 flex-wrap">
            <span>{t("family.title")}</span>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-white/15 border border-white/20 text-white tabular-nums">
              {families.length} {language === "AM" ? "ቤተሰቦች" : "Families"}
            </span>
          </span>
        }
        subtitle={t("family.subtitle")}
        actions={
          <button
            onClick={() => setIsModalOpen(true)}
            className="h-10 inline-flex items-center justify-center gap-2 px-4 bg-white hover:bg-sky-50 text-[#005F99] rounded-lg font-medium text-xs sm:text-sm transition-colors shrink-0"
          >
            <Plus size={17} weight="bold" />
            <span>
              {language === "AM" ? "አዲስ ቤተሰብ መዝግብ" : "Register Family"}
            </span>
          </button>
        }
      />

      <LocationChangeRequestsCard initialRequests={pendingLocationRequests} />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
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
                ? "የቤተሰብ ስም፣ ህብረት ወይም ሰብሳቢ ፈልግ..."
                : "Search by family name, union, or leader..."
            }
            className="w-full h-10 pl-9 pr-4 text-sm bg-white text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:ring-2 focus:ring-[#0077BE]/10 outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-medium text-slate-500">
            {language === "AM" ? "ወረዳ:" : "Woreda:"}
          </span>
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

      {/* Families Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {filteredFamilies.length === 0 ? (
          <div className="col-span-full text-center py-14 bg-white border border-dashed border-slate-900/15 rounded-2xl">
            <UsersFour
              size={40}
              className="mx-auto text-slate-300 mb-3"
            />
            <h3 className="text-base font-medium text-slate-900">
              {language === "AM"
                ? "ምንም የብልጽግና ቤተሰብ አልተገኘም"
                : "No families found"}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {language === "AM"
                ? "አዲስ የብልጽግና ቤተሰብ ለመመዝገብ 'አዲስ ቤተሰብ መዝግብ' የሚለውን ይጫኑ።"
                : "Register a new family circle to populate the directory."}
            </p>
          </div>
        ) : (
          filteredFamilies.map((fam) => {
            const hasValidCount =
              fam.memberCount >= 11 && fam.memberCount <= 35;

            return (
              <div
                key={fam.id}
                className="bg-white border border-slate-900/[0.08] hover:border-[#0077BE]/40 rounded-2xl overflow-hidden transition-colors flex flex-col justify-between group"
              >
                <div className="h-1 bg-[#0077BE]" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[#E8F4FC] text-[#0077BE]">
                        {fam.unionName}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 px-2 py-0.5 rounded bg-[#F5F8FC]">
                        {fam.woreda}
                      </span>
                    </div>

                    <h3 className="text-base font-medium text-slate-900 font-heading group-hover:text-[#0077BE] transition-colors">
                      {fam.name}
                    </h3>

                    <div className="mt-2.5 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium tabular-nums ${
                          hasValidCount
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-[#FEF8EC] text-[#B87D0B] border border-amber-200"
                        }`}
                        title="11 - 35 members recommended per family"
                      >
                        <UsersFour size={14} />
                        <span>
                          {fam.memberCount}{" "}
                          {language === "AM" ? "አባላት" : "members"}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        (11–35 {language === "AM" ? "መስፈርት" : "target"})
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-900/[0.06] space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-2 text-slate-900 font-medium">
                        <User size={15} className="text-[#0077BE]" />
                        <span>
                          {fam.leader
                            ? fam.leader.full_name
                            : language === "AM"
                              ? "ሰብሳቢ አልተመደበም"
                              : "No leader assigned"}
                        </span>
                      </div>

                      {fam.leader?.phone_number && (
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 pl-6 tabular-nums">
                          <Phone size={13} />
                          <span>{fam.leader.phone_number}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                        <Calendar size={13} />
                        <span>
                          {fam.meetingDay} • {fam.meetingTime}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <MapPin size={13} />
                        <span className="truncate">{fam.meetingPlace}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-900/[0.06] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-500 tabular-nums">
                      <FileText size={14} />
                      <span>
                        {fam.reportsCount}{" "}
                        {language === "AM" ? "ሪፖርቶች" : "reports"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSingle(e, fam.id, fam.name)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title={
                          language === "AM"
                            ? "ቤተሰብ ሰርዝ (Delete Family)"
                            : "Delete Family"
                        }
                      >
                        <Trash size={15} />
                      </button>
                      <Link
                        href={`/admin/families/${fam.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#E8F4FC] text-[#0077BE] hover:bg-[#0077BE] hover:text-white text-xs font-medium transition-colors"
                      >
                        <span>
                          {language === "AM" ? "ዝርዝር መረጃ" : "View family"}
                        </span>
                        <ArrowRight size={13} weight="bold" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Register Family Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#005894]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-slate-900/[0.08] rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-lg animate-slide-up max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-[#005894] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <h2 className="text-base font-medium font-heading">
                {language === "AM"
                  ? "አዲስ የብልጽግና ቤተሰብ መመዝገቢያ"
                  : "Register Prosperity Family"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setIsModalOpen(false);
                }}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <form
              onSubmit={handleCreateFamily}
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
            >
              <div>
                <VoiceFieldLabel
                  label={`${t("family.family_name")} *`}
                  labelClassName="block text-xs font-medium text-slate-600"
                  {...voiceLabelProps("familyName", setName, isSubmitting)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "familyName",
                    name,
                    setName,
                    "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                  )}
                  placeholder="ምሳሌ፡ አዲስ አንድነት የሴቶች የብልጽግና ቤተሰብ"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <VoiceFieldLabel
                    label={t("family.union_name")}
                    labelClassName="block text-xs font-medium text-slate-600"
                    {...voiceLabelProps("familyUnionName", setUnionName, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "familyUnionName",
                      unionName,
                      setUnionName,
                      "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                    )}
                    placeholder="ህብረት 1 (አቃቂ ቃሊቲ)"
                  />
                </div>
                <div>
                  <VoiceFieldLabel
                    label={t("family.woreda")}
                    labelClassName="block text-xs font-medium text-slate-600"
                    {...voiceLabelProps("familyWoreda", setWoreda, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "familyWoreda",
                      woreda,
                      setWoreda,
                      "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                    )}
                    placeholder="ወረዳ 04"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t("family.meeting_day")}
                  </label>
                  <select
                    value={meetingDay}
                    onChange={(e) => setMeetingDay(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 outline-none focus:border-[#0077BE]"
                  >
                    <option value="ሰኞ">ሰኞ (Monday)</option>
                    <option value="ማክሰኞ">ማክሰኞ (Tuesday)</option>
                    <option value="ረቡዕ">ረቡዕ (Wednesday)</option>
                    <option value="ሐሙስ">ሐሙስ (Thursday)</option>
                    <option value="አርብ">አርብ (Friday)</option>
                    <option value="ቅዳሜ">ቅዳሜ (Saturday)</option>
                    <option value="እሑድ">እሑድ (Sunday)</option>
                  </select>
                </div>
                <div>
                  <VoiceFieldLabel
                    label={t("family.meeting_time")}
                    labelClassName="block text-xs font-medium text-slate-600"
                    {...voiceLabelProps("familyMeetingTime", setMeetingTime, isSubmitting)}
                  />
                  <input
                    type="text"
                    {...voiceFieldProps(
                      "familyMeetingTime",
                      meetingTime,
                      setMeetingTime,
                      "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                    )}
                    placeholder="10:00 ሰዓት"
                  />
                </div>
              </div>

              <div>
                <VoiceFieldLabel
                  label={t("family.meeting_place")}
                  labelClassName="block text-xs font-medium text-slate-600"
                  {...voiceLabelProps("familyMeetingPlace", setMeetingPlace, isSubmitting)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "familyMeetingPlace",
                    meetingPlace,
                    setMeetingPlace,
                    "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                  )}
                  placeholder="ወረዳ 04 የቀበሌ መሰብሰቢያ አዳራሽ"
                />
              </div>

              {/* Initial Leader info */}
              <div className="pt-3 border-t border-slate-900/[0.06]">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-medium text-[#0077BE]">
                    {language === "AM"
                      ? "የቤተሰቡ ሰብሳቢ መረጃ"
                      : "Family Leader (Sebsabi)"}
                  </h4>
                  <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                    {language === "AM"
                      ? "መተግበሪያ መግቢያ ይፈጠራል"
                      : "App login enabled"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <VoiceFieldLabel
                      label={t("family.sebsabi_name")}
                      labelClassName="block text-xs font-medium text-slate-600"
                      {...voiceLabelProps("familySebsabiName", setSebsabiName, isSubmitting)}
                    />
                    <input
                      type="text"
                      {...voiceFieldProps(
                        "familySebsabiName",
                        sebsabiName,
                        setSebsabiName,
                        "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                      )}
                      placeholder="ምሳሌ፡ ትዕግስት አበበ"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      {t("family.phone")}
                    </label>
                    <input
                      type="text"
                      value={sebsabiPhone}
                      onChange={(e) => setSebsabiPhone(e.target.value)}
                      placeholder="+251-911-000000"
                      className="w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none tabular-nums"
                    />
                  </div>
                </div>

                {resolveVoiceValue("familySebsabiName", sebsabiName).trim() && (
                  <div className="mt-3 p-3 bg-[#F5F8FC] rounded-lg border border-slate-900/[0.08] space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!useCustomPassword}
                          onChange={(e) =>
                            setUseCustomPassword(!e.target.checked)
                          }
                          className="rounded text-[#0077BE]"
                        />
                        <span className="text-xs text-slate-600 font-medium">
                          {language === "AM"
                            ? "ነባሪ የይለፍ ቃል ተጠቀም (comet@2026)"
                            : "Use default password (comet@2026)"}
                        </span>
                      </label>
                    </div>

                    {useCustomPassword && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {language === "AM" ? "ብጁ የይለፍ ቃል" : "Custom Password"}
                        </label>
                        <div className="relative">
                          <Key
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            value={sebsabiPassword}
                            onChange={(e) => setSebsabiPassword(e.target.value)}
                            placeholder="comet@2026"
                            className="w-full h-9 pl-9 pr-3 text-xs font-mono bg-white text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-900/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    stopVoice();
                    setIsModalOpen(false);
                  }}
                  className="px-4 h-10 text-xs font-medium text-slate-600 hover:bg-[#F5F8FC] rounded-lg transition-colors"
                >
                  {language === "AM" ? "ሰርዝ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 h-10 bg-[#0077BE] text-white text-xs font-medium rounded-lg hover:bg-[#005F99] transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && (
                    <div className="w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                  )}
                  <span>
                    {language === "AM" ? "ቤተሰብ መዝግብ" : "Register Family"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leader Credentials Success Modal */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 bg-[#005894]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-slate-900/[0.08] rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-slide-up">
            <div className="bg-[#005894] text-white px-5 py-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0077BE] border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} weight="fill" />
              </div>
              <div>
                <h3 className="text-base font-medium font-heading">
                  {language === "AM"
                    ? "የሰብሳቢ መግቢያ መረጃ ተዘጋጅቷል"
                    : "Leader App Credentials Created"}
                </h3>
                <p className="text-xs text-sky-100/85 mt-0.5">
                  {language === "AM"
                    ? "ሰብሳቢው በአቃቂ ቃሊቲ የሴቶች ክንፍ መተግበሪያ እንዲገቡ ይህንን መረጃ ያጋሩ።"
                    : "Share these login details with the family leader."}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="p-4 bg-[#F5F8FC] rounded-xl border border-slate-900/[0.08] space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">
                    {language === "AM" ? "የሰብሳቢ ስም" : "Leader Name"}:
                  </span>
                  <span className="font-medium text-slate-900">
                    {createdCredentials.fullName}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">
                    {language === "AM" ? "የመግቢያ ስልክ ቁጥር" : "Login Phone"}:
                  </span>
                  <span className="font-mono font-medium text-[#0077BE] tabular-nums">
                    {createdCredentials.phone}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">
                    {language === "AM" ? "የይለፍ ቃል (Password)" : "Password"}:
                  </span>
                  <span className="font-mono font-medium px-2 py-0.5 bg-white rounded border border-slate-900/[0.08] text-emerald-700">
                    {createdCredentials.password}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const copyText = `Akaki Kality Women's Wing Leader Login:\nPhone: ${createdCredentials.phone}\nPassword: ${createdCredentials.password}\nFamily: ${createdCredentials.fullName}`;
                    navigator.clipboard.writeText(copyText);
                    toast.success(
                      language === "AM"
                        ? "የመግቢያ መረጃ ተገልብጧል (Copied)"
                        : "Login credentials copied!",
                    );
                  }}
                  className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 px-4 bg-[#F5F8FC] hover:bg-[#E8F4FC] text-[#0077BE] border border-slate-900/[0.08] rounded-lg text-xs font-medium transition-colors"
                >
                  <Copy size={16} weight="bold" />
                  <span>
                    {language === "AM" ? "መረጃውን ቅዳ" : "Copy credentials"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreatedCredentials(null)}
                  className="flex-1 h-10 inline-flex items-center justify-center px-4 bg-[#0077BE] hover:bg-[#005F99] text-white rounded-lg text-xs font-medium transition-colors"
                >
                  <span>{language === "AM" ? "ተጠናቋል" : "Done"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
