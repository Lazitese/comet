"use client";

import { useState } from "react";
import {
  Plus,
  ChatTeardropText,
  CheckCircle,
  Archive,
  Calendar,
  FileText,
  X,
  Trash,
  UploadSimple,
  Paperclip,
  ArrowSquareOut,
} from "@phosphor-icons/react";
import {
  createTopicAction,
  toggleTopicStatusAction,
  deleteTopicAction,
  updateTopicDocumentAction,
} from "@/actions/topics";
import {
  formatDocBytes as formatBytes,
  MAX_TOPIC_DOC_BYTES as MAX_DOC_BYTES,
  uploadTopicDocToStorage,
} from "@/lib/topic-upload";
import { useLanguage } from "@/contexts/language-context";
import { toast } from "sonner";
import Link from "next/link";
import { ProsperityAdminHeader } from "@/components/admin/prosperity-admin-header";
import { formatEthiopianYear } from "@/lib/ethiopian-date";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";
import {
  TopicDocPreviewModal,
  type AdminDocPreviewItem,
} from "@/components/shared/topic-doc-preview-modal";

interface TopicItem {
  id: string;
  title: string;
  description: string | null;
  round_name: string;
  status: string;
  created_at: string;
  document_url?: string | null;
  document_name?: string | null;
  document_mime_type?: string | null;
  document_size_bytes?: number | null;
  document_uploaded_at?: string | null;
  discussion_reports?: Array<{
    id: string;
    status: string;
    report_date: string;
  }>;
}

export function TopicsClientView({
  initialTopics,
}: {
  initialTopics: TopicItem[];
}) {
  const { language, t } = useLanguage();
  const [topics, setTopics] = useState<TopicItem[]>(initialTopics);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingTopicId, setUploadingTopicId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<AdminDocPreviewItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roundName, setRoundName] = useState(
    () => `${formatEthiopianYear(new Date(), "am")} - ዙር 1`,
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const {
    stop: stopVoice,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  } = useAmharicVoiceInput();

  const filteredTopics = topics.filter(
    (top) =>
      top.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (top.description &&
        top.description.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = resolveVoiceValue("topicTitle", title);
    const finalRoundName = resolveVoiceValue("topicRound", roundName);
    const finalDescription = resolveVoiceValue("topicDesc", description);
    stopVoice();

    if (!finalTitle.trim()) {
      toast.error(
        language === "AM"
          ? "እባክዎ የመወያያ አጀንዳ ርዕስ ያስገቡ"
          : "Topic title is required",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let docMeta: {
        documentUrl?: string;
        documentName?: string;
        documentMimeType?: string;
        documentSizeBytes?: number;
      } = {};

      if (selectedFile) {
        docMeta = await uploadTopicDocToStorage(selectedFile);
      }

      const res = await createTopicAction({
        title: finalTitle,
        description: finalDescription || undefined,
        roundName: finalRoundName,
        ...docMeta,
      });

      if (res.success && res.topic) {
        toast.success(
          language === "AM"
            ? "አጀንዳው በተሳካ ሁኔታ ተፈጥሯል"
            : "Discussion topic created successfully",
        );
        setTopics([res.topic, ...topics]);
        setTitle("");
        setDescription("");
        setSelectedFile(null);
        setIsModalOpen(false);
      } else {
        toast.error(res.error || "Failed to create topic");
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : language === "AM"
            ? "ስህተት ተከስቷል"
            : "An error occurred",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttachExistingDoc = async (topicId: string, file: File) => {
    setUploadingTopicId(topicId);
    try {
      const uploaded = await uploadTopicDocToStorage(file);
      const res = await updateTopicDocumentAction(topicId, uploaded);
      if (res.success && res.topic) {
        setTopics((prev) =>
          prev.map((top) =>
            top.id === topicId ? { ...top, ...res.topic } : top,
          ),
        );
        toast.success(
          language === "AM"
            ? "ሰነዱ በተሳካ ሁኔታ ተያይዟል"
            : "Document attached to topic",
        );
      } else {
        toast.error(res.error || "Failed to update topic document");
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Document upload failed",
      );
    } finally {
      setUploadingTopicId(null);
    }
  };

  const handleToggleStatus = async (topicId: string, currentStatus: string) => {
    try {
      const res = await toggleTopicStatusAction(topicId, currentStatus);
      if (res.success && res.newStatus) {
        setTopics(
          topics.map((top) =>
            top.id === topicId ? { ...top, status: res.newStatus } : top,
          ),
        );
        toast.success(
          language === "AM"
            ? `ሁኔታው ወደ ${res.newStatus} ተቀይሯል`
            : `Status updated to ${res.newStatus}`,
        );
      }
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteTopic = async (topicId: string, topicTitle: string) => {
    if (
      !confirm(
        language === "AM"
          ? `እርግጠኛ ነዎት "${topicTitle}" የተሰኘውን አጀንዳ መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this topic?)`
          : `Are you sure you want to delete topic "${topicTitle}"?`,
      )
    ) {
      return;
    }
    try {
      const res = await deleteTopicAction(topicId);
      if (res.success) {
        toast.success(
          language === "AM" ? "አጀንዳው ተሰርዟል" : "Topic deleted successfully",
        );
        setTopics((prev) => prev.filter((top) => top.id !== topicId));
      } else {
        toast.error(res.error || "Failed to delete topic");
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete topic",
      );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 font-sans">
      {/* Prosperity Blue Header with Top-Right Logo */}
      <ProsperityAdminHeader
        title={
          <span className="inline-flex items-center gap-2.5 flex-wrap">
            <span>{t("topic.title")}</span>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-white/15 border border-white/20 text-white tabular-nums">
              {topics.length} {language === "AM" ? "አጀንዳዎች" : "Topics"}
            </span>
          </span>
        }
        subtitle={
          language === "AM"
            ? "ለቤተሰብ ውይይቶች የሚሰራጩ ኦፊሴላዊ የመወያያ አጀንዳዎች እና መመሪያ ሰነዶች ማስተዳደሪያ"
            : "Official discussion agendas and guidance documents distributed to families"
        }
        actions={
          <button
            onClick={() => setIsModalOpen(true)}
            className="h-10 inline-flex items-center justify-center gap-2 px-4 bg-white hover:bg-sky-50 text-[#005F99] rounded-lg font-medium text-xs sm:text-sm transition-colors shrink-0"
          >
            <Plus size={17} weight="bold" />
            <span>{t("topic.create")}</span>
          </button>
        }
      />

      {/* Filter and Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === "AM"
                ? "አጀንዳ ፈልግ..."
                : "Search topics by title or keywords..."
            }
            className="w-full h-10 px-3.5 text-sm bg-white text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:ring-2 focus:ring-[#0077BE]/10 outline-none transition-colors"
          />
        </div>
      </div>

      {/* Topics Cards / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {filteredTopics.length === 0 ? (
          <div className="col-span-full text-center py-14 bg-white border border-dashed border-slate-900/15 rounded-2xl">
            <ChatTeardropText
              size={40}
              className="mx-auto text-slate-300 mb-3"
            />
            <h3 className="text-base font-medium text-slate-900">
              {language === "AM" ? "ምንም አጀንዳ አልተገኘም" : "No topics found"}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {language === "AM"
                ? "አዲስ የመወያያ አጀንዳ ለመፍጠር 'አጀንዳ ፍጠር' የሚለውን ቁልፍ ይጫኑ።"
                : "Create a new discussion agenda to distribute official topics to families."}
            </p>
          </div>
        ) : (
          filteredTopics.map((item) => {
            const reportCount = item.discussion_reports?.length || 0;
            const isActive = item.status === "ACTIVE";

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-900/[0.08] hover:border-[#0077BE]/40 rounded-2xl overflow-hidden transition-colors flex flex-col justify-between group"
              >
                <div className="h-1 bg-[#0077BE]" />
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[#F5F8FC] text-slate-600 border border-slate-900/[0.06]">
                        <Calendar size={13} />
                        {item.round_name}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          isActive
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle size={12} weight="fill" />
                            {language === "AM" ? "ንቁ" : "Active"}
                          </>
                        ) : (
                          <>
                            <Archive size={12} weight="fill" />
                            {language === "AM" ? "የተዘጋ" : "Archived"}
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="text-base font-medium text-slate-900 font-heading group-hover:text-[#0077BE] transition-colors leading-snug">
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {/* Briefing Document Pill / Quick Attach */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-2 min-w-0">
                      {item.document_url ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: item.title,
                              documentUrl: item.document_url!,
                              documentName: item.document_name,
                              documentMimeType: item.document_mime_type,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#E8F4FC] border border-[#0077BE]/15 text-xs font-medium text-[#0077BE] hover:bg-[#D6ECFA] transition-colors max-w-full min-w-0 cursor-pointer text-left"
                        >
                          <Paperclip
                            size={13}
                            weight="bold"
                            className="shrink-0"
                          />
                          <span className="truncate min-w-0 flex-1">
                            {item.document_name ||
                              (language === "AM"
                                ? "የውይይት ሰነድ"
                                : "Briefing Document")}
                          </span>
                          {item.document_size_bytes ? (
                            <span className="text-[10px] opacity-75 shrink-0 tabular-nums">
                              ({formatBytes(item.document_size_bytes)})
                            </span>
                          ) : null}
                          <ArrowSquareOut size={12} className="shrink-0" />
                        </button>
                      ) : null}

                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-900/15 hover:border-[#0077BE] text-[11px] font-medium text-slate-600 hover:text-[#0077BE] cursor-pointer transition-colors">
                        <UploadSimple size={13} />
                        <span>
                          {uploadingTopicId === item.id
                            ? language === "AM"
                              ? "በመጫን ላይ..."
                              : "Uploading..."
                            : item.document_url
                              ? language === "AM"
                                ? "ሰነድ ቀይር"
                                : "Replace doc"
                              : language === "AM"
                                ? "ሰነድ አያይዝ (PDF/Doc)"
                                : "Attach doc (PDF/Doc)"}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp"
                          disabled={uploadingTopicId === item.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleAttachExistingDoc(item.id, file);
                            }
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-900/[0.06] flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 text-[#0077BE] font-medium tabular-nums">
                      <FileText size={15} />
                      <span>
                        {reportCount}{" "}
                        {language === "AM"
                          ? "የገቡ ሪፖርቶች"
                          : "submitted reports"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item.id, item.status)}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md hover:bg-[#F5F8FC] text-slate-600 transition-colors"
                      >
                        {isActive
                          ? language === "AM"
                            ? "ዝጋ"
                            : "Archive"
                          : language === "AM"
                            ? "አንቃ"
                            : "Activate"}
                      </button>

                      <Link
                        href={`/admin/reports?topic_id=${item.id}`}
                        className="px-2.5 py-1 text-[11px] font-medium text-[#0077BE] hover:underline"
                      >
                        {language === "AM" ? "ሪፖርቶች →" : "Reports →"}
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDeleteTopic(item.id, item.title)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        title={language === "AM" ? "አጀንዳ ሰርዝ" : "Delete Topic"}
                      >
                        <Trash size={13} />
                        <span>{language === "AM" ? "ሰርዝ" : "Delete"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Topic Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#005894]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-slate-900/[0.08] rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-lg animate-slide-up max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-[#005894] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <h2 className="text-base font-medium font-heading">
                {t("topic.new_title")}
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
              onSubmit={handleCreateTopic}
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
            >
              <div>
                <VoiceFieldLabel
                  label={t("topic.title_label")}
                  labelClassName="block text-xs font-medium text-slate-600"
                  {...voiceLabelProps("topicTitle", setTitle, isSubmitting)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "topicTitle",
                    title,
                    setTitle,
                    "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                  )}
                  placeholder={
                    language === "AM"
                      ? "ምሳሌ፡ የሴቶች ሁለንተናዊ ተጠቃሚነት እና የኢኮኖሚ አቅም ግንባታ ውይይት"
                      : "e.g. Women economic capacity building and savings circle review"
                  }
                  required
                />
              </div>

              <div>
                <VoiceFieldLabel
                  label={t("topic.round")}
                  labelClassName="block text-xs font-medium text-slate-600"
                  {...voiceLabelProps("topicRound", setRoundName, isSubmitting)}
                />
                <input
                  type="text"
                  {...voiceFieldProps(
                    "topicRound",
                    roundName,
                    setRoundName,
                    "w-full h-10 px-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none"
                  )}
                  placeholder={`${formatEthiopianYear(new Date(), "am")} - ዙር 1`}
                />
              </div>

              <div>
                <VoiceFieldLabel
                  label={t("topic.desc_label")}
                  labelClassName="block text-xs font-medium text-slate-600"
                  {...voiceLabelProps("topicDesc", setDescription, isSubmitting)}
                />
                <textarea
                  rows={3}
                  {...voiceFieldProps(
                    "topicDesc",
                    description,
                    setDescription,
                    "w-full p-3 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white outline-none resize-none"
                  )}
                  placeholder={
                    language === "AM"
                      ? "የውይይቱ ዋና ዋና ነጥቦች እና ለሰብሳቢዎች የሚሰጡ መመሪያዎች..."
                      : "Optional discussion prompt or guidelines for family discussion leaders..."
                  }
                />
              </div>

              {/* Supporting Document Upload */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  {language === "AM"
                    ? "የአጀንዳ ሰነድ (PDF, Word, Slide, Image)"
                    : "Briefing Document (Optional · PDF, Word, Slides, Image)"}
                </label>

                {selectedFile ? (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#E8F4FC] border border-[#0077BE]/20">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip
                        size={16}
                        weight="bold"
                        className="text-[#0077BE] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {selectedFile.name}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {formatBytes(selectedFile.size)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                      aria-label="Remove file"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border border-dashed border-slate-900/15 hover:border-[#0077BE] bg-[#F5F8FC] hover:bg-[#E8F4FC]/60 cursor-pointer transition-colors text-center">
                    <UploadSimple size={20} className="text-[#0077BE]" />
                    <span className="text-xs font-medium text-slate-900">
                      {language === "AM"
                        ? "ለመምረጥ ይጫኑ (እስከ 25 MB)"
                        : "Click to upload topic guidance file (up to 25 MB)"}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      PDF, DOCX, PPTX, PNG, JPG
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (file && file.size > MAX_DOC_BYTES) {
                          toast.error("Document must be 25 MB or smaller");
                          return;
                        }
                        setSelectedFile(file);
                      }}
                    />
                  </label>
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
                  <span>{language === "AM" ? "አጀንዳ ፍጠር" : "Create Topic"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TopicDocPreviewModal
        doc={previewDoc}
        isAm={language === "AM"}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
