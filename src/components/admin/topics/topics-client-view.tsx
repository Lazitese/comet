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
} from "@phosphor-icons/react";
import { createTopicAction, toggleTopicStatusAction, deleteTopicAction } from "@/actions/topics";
import { useLanguage } from "@/contexts/language-context";
import { toast } from "sonner";
import Link from "next/link";

interface TopicItem {
  id: string;
  title: string;
  description: string | null;
  round_name: string;
  status: string;
  created_at: string;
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
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roundName, setRoundName] = useState("2018 ዓ.ም - ዙር 1");

  const filteredTopics = topics.filter(
    (top) =>
      top.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (top.description &&
        top.description.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(
        language === "AM"
          ? "እባክዎ የመወያያ አጀንዳ ርዕስ ያስገቡ"
          : "Topic title is required",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createTopicAction({
        title,
        description: description || undefined,
        roundName,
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
        setIsModalOpen(false);
      } else {
        toast.error(res.error || "Failed to create topic");
      }
    } catch {
      toast.error(language === "AM" ? "ስህተት ተከስቷል" : "An error occurred");
    } finally {
      setIsSubmitting(false);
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

  const handleDeleteTopic = async (topicId: string, title: string) => {
    if (
      !confirm(
        language === "AM"
          ? `እርግጠኛ ነዎት "${title}" የተሰኘውን አጀንዳ መሰረዝ ይፈልጋሉ? (Are you sure you want to delete this topic?)`
          : `Are you sure you want to delete topic "${title}"?`
      )
    ) {
      return;
    }
    try {
      const res = await deleteTopicAction(topicId);
      if (res.success) {
        toast.success(
          language === "AM" ? "አጀንዳው ተሰርዟል" : "Topic deleted successfully"
        );
        setTopics((prev) => prev.filter((top) => top.id !== topicId));
      } else {
        toast.error(res.error || "Failed to delete topic");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete topic");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gs-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gs-blue font-benaiah tracking-tight">
              {t("topic.title")}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gs-blue/10 text-gs-blue border border-gs-blue/20">
              {topics.length} {language === "AM" ? "አጀንዳዎች" : "Topics"}
            </span>
          </div>
          <p className="text-sm text-gs-text-secondary mt-1">
            {language === "AM"
              ? "ለቤተሰብ ውይይቶች የሚሰራጩ ኦፊሴላዊ የመወያያ አጀንዳዎች እና መመሪያዎች ማስተዳደሪያ"
              : "Official discussion topics and guidance distributed to prosperity families"}
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gs-blue text-white rounded-lg font-medium text-sm hover:bg-gs-blue-hover shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus size={18} weight="bold" />
          <span>{t("topic.create")}</span>
        </button>
      </div>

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
            className="w-full h-10 px-3.5 text-sm bg-gs-surface text-gs-text-primary rounded-lg border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none shadow-xs transition-all"
          />
        </div>
      </div>

      {/* Topics Cards / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredTopics.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-gs-surface border border-dashed border-gs-border rounded-xl">
            <ChatTeardropText
              size={42}
              className="mx-auto text-gs-text-tertiary mb-3 opacity-60"
            />
            <h3 className="text-base font-semibold text-gs-text-primary">
              {language === "AM" ? "ምንም አጀንዳ አልተገኘም" : "No topics found"}
            </h3>
            <p className="text-xs text-gs-text-secondary mt-1 max-w-sm mx-auto">
              {language === "AM"
                ? "አዲስ የመወያያ አጀንዳ ለመፍጠር 'አጀንዳ ፍጠር' የሚለውን ቁልፍ ይጫኑ።"
                : "Create a new discussion agenda to start distributing topics to families."}
            </p>
          </div>
        ) : (
          filteredTopics.map((item) => {
            const reportCount = item.discussion_reports?.length || 0;
            const isActive = item.status === "ACTIVE";

            return (
              <div
                key={item.id}
                className="bg-gs-surface border border-gs-border rounded-xl p-5 shadow-xs hover:border-gs-blue/30 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-gs-bg text-gs-text-secondary border border-gs-border">
                      <Calendar size={13} />
                      {item.round_name}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isActive
                          ? "bg-gs-success/10 text-gs-success border border-gs-success/20"
                          : "bg-gs-text-tertiary/10 text-gs-text-tertiary border border-gs-border"
                      }`}
                    >
                      {isActive ? (
                        <>
                          <CheckCircle size={12} weight="fill" />
                          {language === "AM" ? "ንቁ" : "ACTIVE"}
                        </>
                      ) : (
                        <>
                          <Archive size={12} weight="fill" />
                          {language === "AM" ? "የተዘጋ" : "ARCHIVED"}
                        </>
                      )}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-gs-text-primary font-benaiah group-hover:text-gs-blue transition-colors leading-snug">
                    {item.title}
                  </h3>

                  {item.description && (
                    <p className="text-xs text-gs-text-secondary mt-2 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-gs-border/60 flex items-center justify-between text-xs text-gs-text-secondary">
                  <div className="flex items-center gap-1.5 text-gs-blue font-medium">
                    <FileText size={15} />
                    <span>
                      {reportCount}{" "}
                      {language === "AM" ? "የገቡ ሪፖርቶች" : "submitted reports"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(item.id, item.status)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded hover:bg-gs-hover text-gs-text-secondary transition-colors"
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
                      className="px-2.5 py-1 text-[11px] font-semibold text-gs-blue hover:underline"
                    >
                      {language === "AM" ? "ሪፖርቶች ይመልከቱ →" : "View Reports →"}
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDeleteTopic(item.id, item.title)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-gs-danger hover:bg-gs-danger/10 rounded transition-colors"
                      title={language === "AM" ? "አጀንዳ ሰርዝ" : "Delete Topic"}
                    >
                      <Trash size={13} />
                      <span>{language === "AM" ? "ሰርዝ" : "Delete"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Topic Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-gs-surface border border-gs-border rounded-xl shadow-xl w-full max-w-lg p-6 animate-slide-up">
            <div className="flex items-center justify-between pb-4 border-b border-gs-border/60">
              <h2 className="text-lg font-bold text-gs-blue font-benaiah">
                {t("topic.new_title")}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1 rounded-md"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTopic} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gs-text-secondary uppercase tracking-wider mb-1">
                  {t("topic.title_label")}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    language === "AM"
                      ? "ምሳሌ፡ የሴቶች ሁለንተናዊ ተጠቃሚነት እና የኢኮኖሚ አቅም ግንባታ ውይይት"
                      : "e.g. Women economic capacity building and savings circle review"
                  }
                  className="w-full h-10 px-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gs-text-secondary uppercase tracking-wider mb-1">
                  {t("topic.round")}
                </label>
                <input
                  type="text"
                  value={roundName}
                  onChange={(e) => setRoundName(e.target.value)}
                  placeholder="2018 ዓ.ም - ዙር 1"
                  className="w-full h-10 px-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gs-text-secondary uppercase tracking-wider mb-1">
                  {t("topic.desc_label")}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    language === "AM"
                      ? "የውይይቱ ዋና ዋና ነጥቦች እና ለሰብሳቢዎች የሚሰጡ መመሪያዎች..."
                      : "Optional discussion prompt or guidelines for family discussion leaders..."
                  }
                  className="w-full p-3 text-sm bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:ring-2 focus:ring-gs-blue/10 outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gs-border/60">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gs-text-secondary hover:text-gs-text-primary rounded-md transition-colors"
                >
                  {language === "AM" ? "ሰርዝ" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-gs-blue text-white text-xs font-semibold rounded-md hover:bg-gs-blue-hover transition-colors shadow-xs disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && (
                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  )}
                  <span>{language === "AM" ? "አጀንዳ ፍጠር" : "Create Topic"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
