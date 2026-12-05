"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarCheck,
  Clock,
  FileText,
  Paperclip,
  Play,
  Plus,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/language-context";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { formatEthiopianDateTime } from "@/lib/ethiopian-date";
import { ProsperityAdminHeader } from "@/components/admin/prosperity-admin-header";
import { createAdminMeetingAction } from "@/actions/meetings";
import { formatDocBytes, uploadTopicDocToStorage } from "@/lib/topic-upload";

export interface AdminMeetingRow {
  id: string;
  title: string;
  meeting_type: string;
  actual_start_at: string | null;
  actual_end_at: string | null;
  scheduled_start_at: string | null;
  duration_seconds: number | null;
  status: string;
  created_at: string;
  document_name?: string | null;
  groupName: string;
  leaderName: string;
  totalParticipants: number;
  completedAttendance: number;
}

export interface AdminGroupOption {
  id: string;
  name: string;
  woreda: string | null;
  leaderName: string | null;
  hasRegisteredVenue: boolean;
}

export interface AdminTopicOption {
  id: string;
  title: string;
  description: string | null;
  document_url: string | null;
  document_name: string | null;
  document_mime_type: string | null;
}

function formatDuration(sec?: number | null): string | null {
  if (sec == null || sec < 0) return null;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function AdminMeetingsClientView({
  meetings,
  groups,
  topics,
}: {
  meetings: AdminMeetingRow[];
  groups: AdminGroupOption[];
  topics: AdminTopicOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language } = useLanguage();
  const isAm = language === "AM";

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "DRAFT" | "COMPLETED"
  >("ALL");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  // Create Meeting form state
  const [groupId, setGroupId] = useState(groups[0]?.id || "");
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [agenda, setAgenda] = useState("");
  const [meetingType, setMeetingType] = useState<"SCHEDULED" | "EXTRA">(
    "SCHEDULED",
  );
  const [mode, setMode] = useState<"SCHEDULE" | "START_NOW">("SCHEDULE");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setModalOpen(true);
    }
  }, [searchParams]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId) || null,
    [groups, groupId],
  );
  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === topicId) || null,
    [topics, topicId],
  );

  const filteredMeetings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meetings.filter((m) => {
      if (statusFilter === "ACTIVE") {
        if (m.status !== "ACTIVE" && m.status !== "CHECKOUT_PENDING") {
          return false;
        }
      } else if (statusFilter !== "ALL" && m.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.groupName.toLowerCase().includes(q) ||
        m.leaderName.toLowerCase().includes(q)
      );
    });
  }, [meetings, statusFilter, search]);

  const handleSelectTopic = (nextTopicId: string) => {
    setTopicId(nextTopicId);
    const tp = topics.find((t) => t.id === nextTopicId);
    if (tp) {
      if (!title.trim()) setTitle(tp.title);
      if (!agenda.trim() && tp.description) setAgenda(tp.description);
    }
  };

  const resetForm = () => {
    setTopicId("");
    setTitle("");
    setAgenda("");
    setMeetingType("SCHEDULED");
    setMode("SCHEDULE");
    setSelectedFile(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupId) {
      toast.error(isAm ? "እባክዎ ቤተሰብ ይምረጡ" : "Please select a family group");
      return;
    }
    if (!title.trim()) {
      toast.error(isAm ? "የስብሰባ ርዕስ ያስፈልጋል" : "Meeting title is required");
      return;
    }

    setSubmitting(true);
    try {
      let docUrl = selectedTopic?.document_url ?? null;
      let docName = selectedTopic?.document_name ?? null;
      let docMime = selectedTopic?.document_mime_type ?? null;

      if (selectedFile) {
        const uploaded = await uploadTopicDocToStorage(selectedFile);
        docUrl = uploaded.documentUrl;
        docName = uploaded.documentName;
        docMime = uploaded.documentMimeType;
      }

      const res = await createAdminMeetingAction({
        groupId,
        title,
        agenda,
        meetingType,
        mode,
        scheduledStartAt: mode === "SCHEDULE" ? scheduledAt : null,
        topicId: topicId || null,
        documentUrl: docUrl,
        documentName: docName,
        documentMimeType: docMime,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to create meeting");
        return;
      }

      toast.success(
        mode === "START_NOW"
          ? isAm
            ? "አዲስ ስብሰባ በቀጥታ ተጀምሯል!"
            : "Meeting started live!"
          : isAm
            ? "አዲስ ስብሰባ ለቤተሰብ ሰብሳቢው ተይዟል!"
            : "New meeting scheduled for family leader!",
      );
      setModalOpen(false);
      resetForm();
      router.refresh();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create meeting",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 font-sans">
      <ProsperityAdminHeader
        title={isAm ? "የስብሰባዎች መዝገብ" : "Meetings Registry"}
        subtitle={
          isAm
            ? `${meetings.length} የተመዘገቡ ስብሰባዎች · አዲስ ስብሰባ ለቤተሰብ ይፍጠሩ`
            : `${meetings.length} recorded sessions · schedule or launch family sessions`
        }
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-white hover:bg-sky-50 text-[#005F99] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus size={16} weight="bold" />
            <span>{isAm ? "አዲስ ስብሰባ ፍጠር" : "New Meeting"}</span>
          </button>
        }
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-900/[0.08]">
          {(
            [
              { id: "ALL", label: isAm ? "ሁሉም" : "All" },
              { id: "ACTIVE", label: isAm ? "በመካሄድ ላይ" : "Active" },
              { id: "DRAFT", label: isAm ? "የታቀዱ" : "Scheduled" },
              { id: "COMPLETED", label: isAm ? "የተጠናቀቁ" : "Completed" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#0077BE] text-white"
                  : "text-slate-600 hover:text-slate-900 hover:bg-[#F5F8FC]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            isAm ? "በርዕስ፣ ቤተሰብ ወይም ሰብሳቢ ፈልግ..." : "Search title, family, leader..."
          }
          className="h-10 px-3.5 rounded-xl bg-white border border-slate-900/[0.08] text-xs text-slate-900 placeholder:text-slate-400 w-full sm:w-72 focus:outline-none focus:border-[#0077BE]"
        />
      </div>

      {/* Meetings Table */}
      <div className="bg-white rounded-2xl border border-slate-900/[0.08] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F8FC] text-slate-500 border-b border-slate-900/[0.08] text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 font-medium">
                  {isAm ? "ስብሰባ" : "Session"}
                </th>
                <th className="py-3 px-3 font-medium">
                  {isAm ? "ቤተሰብ" : "Group"}
                </th>
                <th className="py-3 px-3 font-medium">
                  {isAm ? "ሰብሳቢ" : "Leader"}
                </th>
                <th className="py-3 px-3 font-medium">
                  {isAm ? "ቀን እና ሰዓት" : "Date & Time"}
                </th>
                <th className="py-3 px-3 font-medium text-right">
                  {isAm ? "ተሳትፎ" : "Attendance"}
                </th>
                <th className="py-3 px-3 font-medium">
                  {isAm ? "ሁኔታ" : "Status"}
                </th>
                <th className="py-3 px-4 font-medium text-right">
                  {isAm ? "ተግባር" : "Action"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.06]">
              {filteredMeetings.length > 0 ? (
                filteredMeetings.map((m) => {
                  const dur = formatDuration(m.duration_seconds);
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-[#F5F8FC]/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {m.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 uppercase font-mono mt-0.5">
                          <span>{m.meeting_type}</span>
                          {dur && <span>· {dur}</span>}
                          {m.document_name && (
                            <span className="inline-flex items-center gap-0.5 text-[#005894]">
                              <FileText size={11} />
                              {m.document_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-800">{m.groupName}</td>
                      <td className="py-3 px-3 text-slate-600">{m.leaderName}</td>
                      <td className="py-3 px-3 font-mono text-slate-600 text-[11px] tabular-nums">
                        {formatDateTime(
                          m.actual_start_at ||
                            m.scheduled_start_at ||
                            m.created_at,
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-right tabular-nums">
                        <span className="font-medium text-slate-900">
                          {m.completedAttendance}
                        </span>
                        <span className="text-slate-400">
                          {" "}
                          / {m.totalParticipants}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={m.status} variant="status" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/meetings/${m.id}`}
                          className="text-xs text-[#0077BE] hover:underline font-medium"
                        >
                          {isAm ? "ዝርዝር →" : "View →"}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    {isAm ? "ምንም ስብሰባ አልተገኘም።" : "No meetings match this view."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New Meeting Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#004878]/55 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => !submitting && setModalOpen(false)}
        >
          <div
            className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-xl border border-slate-900/[0.08]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#005894] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#0086D1] border border-white/20 flex items-center justify-center shrink-0">
                  <CalendarCheck size={18} weight="bold" />
                </div>
                <div>
                  <h2 className="text-base font-medium font-heading">
                    {isAm ? "አዲስ ስብሰባ ፍጠር" : "Create New Meeting"}
                  </h2>
                  <p className="text-[11px] text-sky-100/80">
                    {isAm
                      ? "ለተመረጠው ቤተሰብ ስብሰባ ይመድቡ ወይም በቀጥታ ያስጀምሩ"
                      : "Schedule an upcoming session or start one immediately"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isAm ? "የብልጽግና ቤተሰብ *" : "Target Family Group *"}
                </label>
                <select
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-slate-900/15 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#0077BE]"
                >
                  <option value="">
                    {isAm ? "ቤተሰብ ይምረጡ..." : "Select a family group..."}
                  </option>
                  {[...groups]
                    .sort((a, b) => Number(b.hasRegisteredVenue) - Number(a.hasRegisteredVenue))
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {g.woreda ? ` (${g.woreda})` : ""}
                        {g.leaderName ? ` — ${g.leaderName}` : " — No leader"}
                        {g.hasRegisteredVenue ? " ✓ GPS" : ""}
                      </option>
                    ))}
                </select>
                {selectedGroup && !selectedGroup.leaderName && (
                  <p className="text-[11px] text-[#B87D0B] mt-1">
                    {isAm
                      ? "ማስጠንቀቂያ: ለዚህ ቤተሰብ ገና ንቁ ሰብሳቢ አልተመደበም።"
                      : "Warning: this group has no active leader assigned."}
                  </p>
                )}
              </div>

              {topics.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isAm
                      ? "ከአጀንዳ ዝርዝር ይምረጡ (አማራጭ)"
                      : "Link Discussion Topic (optional)"}
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => handleSelectTopic(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-900/15 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#0077BE]"
                  >
                    <option value="">
                      {isAm ? "— አዲስ ርዕስ በእጅ ይጻፉ —" : "— Custom meeting title —"}
                    </option>
                    {topics.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.title}
                        {tp.document_name ? ` (📎 ${tp.document_name})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isAm ? "የስብሰባ ርዕስ *" : "Meeting Title *"}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isAm
                      ? "ምሳሌ፦ የሳምንቱ የቤተሰብ ውይይት"
                      : "e.g., Weekly Prosperity Family Session"
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-900/15 text-xs text-slate-900 focus:outline-none focus:border-[#0077BE]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isAm ? "የአጀንዳ ዝርዝር" : "Agenda / Notes"}
                </label>
                <textarea
                  rows={2}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  placeholder={
                    isAm ? "ዋና የመወያያ ነጥቦች..." : "Key discussion points..."
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-900/15 text-xs text-slate-900 focus:outline-none focus:border-[#0077BE]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isAm ? "የስብሰባ አይነት" : "Meeting Type"}
                  </label>
                  <select
                    value={meetingType}
                    onChange={(e) =>
                      setMeetingType(e.target.value as "SCHEDULED" | "EXTRA")
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-900/15 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#0077BE]"
                  >
                    <option value="SCHEDULED">
                      {isAm ? "መደበኛ (SCHEDULED)" : "Scheduled"}
                    </option>
                    <option value="EXTRA">
                      {isAm ? "አስቸኳይ / ተጨማሪ (EXTRA)" : "Extra / Special"}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isAm ? "አጀማመር" : "Launch Mode"}
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg h-10">
                    <button
                      type="button"
                      onClick={() => setMode("SCHEDULE")}
                      className={`rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                        mode === "SCHEDULE"
                          ? "bg-white text-[#005894] shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      <Clock size={13} />
                      <span>{isAm ? "ቀጠሮ" : "Upcoming"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("START_NOW")}
                      className={`rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                        mode === "START_NOW"
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      <Play size={13} weight="fill" />
                      <span>{isAm ? "አሁን ጀምር" : "Start Now"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {mode === "SCHEDULE" && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isAm ? "የታቀደበት ቀን እና ሰዓት" : "Scheduled Date & Time"}
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-900/15 text-xs text-slate-900 focus:outline-none focus:border-[#0077BE]"
                  />
                  {scheduledAt && (
                    <p className="mt-1.5 text-[11px] font-medium text-[#0077BE] tabular-nums">
                      {isAm ? "በኢትዮጵያ ሰዓት/ቀን፦ " : "Ethiopian: "}
                      {formatEthiopianDateTime(scheduledAt, {
                        lang: isAm ? "am" : "en",
                        showWeekday: true,
                      })}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isAm
                    ? "የስብሰባ ሰነድ (PDF / Word - አማራጭ)"
                    : "Briefing Document (optional)"}
                </label>
                <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 bg-[#F5F8FC] hover:bg-[#E8F4FC] cursor-pointer text-xs text-slate-700 transition-colors">
                  <span className="flex items-center gap-2 truncate">
                    {selectedFile || selectedTopic?.document_name ? (
                      <>
                        <Paperclip size={15} className="text-[#0077BE] shrink-0" />
                        <span className="truncate font-medium">
                          {selectedFile
                            ? `${selectedFile.name} (${formatDocBytes(selectedFile.size)})`
                            : selectedTopic?.document_name}
                        </span>
                      </>
                    ) : (
                      <>
                        <UploadSimple size={15} className="text-slate-500 shrink-0" />
                        <span>
                          {isAm ? "ፋይል ይምረጡ (PDF / DOC)" : "Choose PDF / DOC file"}
                        </span>
                      </>
                    )}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    className="hidden"
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] || null)
                    }
                  />
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-900/15 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {isAm ? "ሰርዝ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-lg bg-[#0077BE] hover:bg-[#005F99] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Plus size={15} weight="bold" />
                      <span>
                        {mode === "START_NOW"
                          ? isAm
                            ? "ስብሰባ አስጀምር"
                            : "Start Session"
                          : isAm
                            ? "ስብሰባ መዝግብ"
                            : "Create Meeting"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
