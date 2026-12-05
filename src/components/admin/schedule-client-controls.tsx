"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, RefreshCw, X, Calendar } from "lucide-react";
import { createScheduleAction } from "@/actions/admin";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";

interface ScheduleClientControlsProps {
  groups: { id: string; name: string }[];
  schedules?: any[];
  schedule?: any;
  isTableRowAction?: boolean;
}

export function ScheduleClientControls({
  groups,
  schedules = [],
  schedule,
  isTableRowAction = false,
}: ScheduleClientControlsProps) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [groupId, setGroupId] = useState(groups[0]?.id || "");
  const [title, setTitle] = useState("Weekly Development & Savings Review");
  const [scheduleType, setScheduleType] = useState<"RECURRING" | "ONE_TIME">(
    "RECURRING",
  );
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedDay, setSelectedDay] = useState("WEDNESDAY");
  const [meetingTime, setMeetingTime] = useState("16:30");
  const {
    stop: stopVoice,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  } = useAmharicVoiceInput();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = resolveVoiceValue("scheduleTitle", title);
    stopVoice();
    setIsSubmitting(true);
    try {
      const res = await createScheduleAction({
        groupId,
        title: finalTitle,
        scheduleType,
        startDate,
        recurrenceRule: {
          frequency: "WEEKLY",
          interval: 1,
          days: [selectedDay as any],
          time: meetingTime,
        },
      });

      if (res.success) {
        toast.success("Schedule created and occurrences projected!");
        setShowModal(false);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create schedule");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegenerateAll = async () => {
    setIsGenerating(true);
    const supabase = createClient();
    try {
      let totalCreated = 0;
      for (const s of schedules) {
        const { data } = await supabase.rpc("generate_schedule_occurrences", {
          p_schedule_id: s.id,
          p_horizon_days: 60,
        });
        if (typeof data === "number") totalCreated += data;
      }
      toast.success(
        `Generation completed! ${totalCreated} new occurrences projected.`,
      );
      router.refresh();
    } catch {
      toast.error("Failed to generate occurrences");
    } finally {
      setIsGenerating(false);
    }
  };

  if (isTableRowAction && schedule) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-[11px] text-gs-text-tertiary hover:text-gs-red"
        onClick={() =>
          toast.info("Schedule modification not implemented in this demo")
        }
      >
        Archive
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        className="gap-2"
        onClick={handleRegenerateAll}
        isLoading={isGenerating}
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Generate</span>
      </Button>

      <Button size="sm" className="gap-2" onClick={() => setShowModal(true)}>
        <Plus className="w-4 h-4" />
        <span>Create Schedule</span>
      </Button>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gs-border">
              <h3 className="text-sm font-semibold text-gs-text-primary flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gs-blue" />
                Configure Schedule
              </h3>
              <button
                onClick={() => {
                  stopVoice();
                  setShowModal(false);
                }}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gs-text-secondary block mb-1">
                  Target Group *
                </label>
                <select
                  className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                  required
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <VoiceFieldLabel
                  label="Schedule Title *"
                  {...voiceLabelProps("scheduleTitle", setTitle, isSubmitting)}
                />
                <Input
                  {...voiceFieldProps(
                    "scheduleTitle",
                    title,
                    setTitle,
                    "w-full",
                  )}
                  placeholder="e.g. Weekly Review"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gs-text-secondary block mb-1">
                    Recurring Day *
                  </label>
                  <select
                    className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                  >
                    <option value="MONDAY">Monday</option>
                    <option value="TUESDAY">Tuesday</option>
                    <option value="WEDNESDAY">Wednesday</option>
                    <option value="THURSDAY">Thursday</option>
                    <option value="FRIDAY">Friday</option>
                    <option value="SATURDAY">Saturday</option>
                    <option value="SUNDAY">Sunday</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-gs-text-secondary block mb-1">
                    Time *
                  </label>
                  <Input
                    type="time"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gs-text-secondary block mb-1">
                  Start Date *
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gs-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={isSubmitting}>
                  Save & Generate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
