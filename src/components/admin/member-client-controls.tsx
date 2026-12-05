"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowRightLeft, Camera, X, Check, Fingerprint, Trash2 } from "lucide-react";
import {
  moveMemberAction,
  updateMemberStatusAction,
  deleteMemberAction,
} from "@/actions/admin";
import { activeVerificationProvider } from "@/lib/verification/face-provider";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MemberStatus } from "@/types/database";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";

interface MemberClientControlsProps {
  member: any;
  currentGroupId?: string;
  groups: { id: string; name: string }[];
}

export function MemberClientControls({
  member,
  currentGroupId,
  groups,
}: MemberClientControlsProps) {
  const router = useRouter();

  // Modals state
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  // Form states for move/transfer
  const [targetGroupId, setTargetGroupId] = useState(
    groups.find((g) => g.id !== currentGroupId)?.id || groups[0]?.id || "",
  );
  const [assignmentType, setAssignmentType] = useState<
    "PERMANENT" | "TEMPORARY"
  >("PERMANENT");
  const [endDate, setEndDate] = useState("");
  const [moveReason, setMoveReason] = useState("");

  // Status reason
  const [statusReason, setStatusReason] = useState("");
  const [targetStatus, setTargetStatus] = useState<MemberStatus>("SUSPENDED");

  // Biometric enrollment state
  const [isCapturing, setIsCapturing] = useState(false);
  const [enrollmentComplete, setEnrollmentComplete] = useState(false);
  const [mockCaptureProgress, setMockCaptureProgress] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const {
    stop: stopVoice,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  } = useAmharicVoiceInput();

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    const finalMoveReason = resolveVoiceValue("moveReason", moveReason);
    stopVoice();
    if (!finalMoveReason.trim())
      return toast.error("A reason is mandatory for audit logging");

    setIsSubmitting(true);
    try {
      const res = await moveMemberAction({
        memberId: member.id,
        newGroupId: targetGroupId,
        assignmentType,
        endsAt:
          assignmentType === "TEMPORARY" && endDate
            ? new Date(endDate).toISOString()
            : undefined,
        reason: finalMoveReason,
      });

      if (res.success) {
        toast.success(`Member transferred successfully!`);
        setShowMoveModal(false);
        setMoveReason("");
        router.refresh();
      } else {
        toast.error(res.error || "Transfer failed");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    const finalStatusReason = resolveVoiceValue("statusReason", statusReason);
    stopVoice();
    if (!finalStatusReason.trim()) return toast.error("Audit reason required");

    setIsSubmitting(true);
    try {
      const res = await updateMemberStatusAction(
        member.id,
        targetStatus,
        finalStatusReason,
      );
      if (res.success) {
        toast.success(`Status updated to ${targetStatus}`);
        setShowStatusModal(false);
        setStatusReason("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to update status");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMember = async () => {
    if (
      !confirm(
        `Are you sure you want to permanently delete "${member.full_name}"? This action will remove all their records and cannot be undone.`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteMemberAction(member.id);
      if (res.success) {
        toast.success("Member permanently deleted");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete member");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete member");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBiometricEnroll = async () => {
    setIsCapturing(true);
    setMockCaptureProgress(0);

    const interval = setInterval(() => {
      setMockCaptureProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 400);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const res = await activeVerificationProvider.enrollFace(
        member.id,
        "data:image/jpeg;base64,real-base64-data-would-go-here",
      );

      if (res.success) {
        setEnrollmentComplete(true);
        toast.success("Biometric face template verified!");
        setTimeout(() => {
          setShowEnrollModal(false);
          setEnrollmentComplete(false);
          router.refresh();
        }, 1200);
      } else {
        toast.error(res.error || "Enrollment failed");
      }
    } catch {
      toast.error("Biometric engine error");
    } finally {
      setIsCapturing(false);
    }
  };

  if (!member) return null;

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant="secondary"
        className="h-8 px-3 text-[12px] font-medium gap-1.5 rounded-full hover:bg-gs-bg"
        onClick={() => setShowMoveModal(true)}
      >
        <ArrowRightLeft className="w-3.5 h-3.5 text-gs-blue" />
        <span>Move</span>
      </Button>

      <Button
        size="sm"
        variant="secondary"
        className="h-8 px-3 text-[12px] font-medium gap-1.5 rounded-full hover:bg-gs-bg"
        onClick={() => setShowEnrollModal(true)}
      >
        <Fingerprint className="w-3.5 h-3.5 text-gs-text-tertiary" />
        <span>ID</span>
      </Button>

      <Button
        size="sm"
        variant="ghost"
        className="h-8 px-3 text-[12px] font-medium rounded-full text-gs-text-secondary hover:text-gs-red hover:bg-gs-red/5"
        onClick={() => {
          setTargetStatus(member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE");
          setShowStatusModal(true);
        }}
      >
        {member.status === "ACTIVE" ? "Suspend" : "Activate"}
      </Button>

      <Button
        size="sm"
        variant="ghost"
        disabled={isDeleting}
        className="h-8 px-2.5 text-[12px] font-medium rounded-full text-gs-danger hover:text-white hover:bg-gs-danger transition-colors gap-1"
        onClick={handleDeleteMember}
        title="Delete member"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete</span>
      </Button>

      {/* Transfer Modal */}
      {showMoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-gs-border">
              <div>
                <h3 className="text-[15px] font-bold text-gs-text-primary">
                  Transfer Member
                </h3>
                <p className="text-[13px] text-gs-text-secondary mt-1">
                  {member.full_name} ({member.unique_member_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setShowMoveModal(false);
                }}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMove} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-gs-text-secondary block">
                  Destination Group *
                </label>
                <select
                  className="w-full h-10 px-3 rounded-lg border border-gs-border bg-gs-bg text-[14px] text-gs-text-primary outline-none focus:border-gs-blue/50"
                  value={targetGroupId}
                  onChange={(e) => setTargetGroupId(e.target.value)}
                  required
                >
                  {groups
                    .filter((g) => g.id !== currentGroupId)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-gs-text-secondary block">
                    Type
                  </label>
                  <select
                    className="w-full h-10 px-3 rounded-lg border border-gs-border bg-gs-bg text-[14px] text-gs-text-primary outline-none focus:border-gs-blue/50"
                    value={assignmentType}
                    onChange={(e: any) => setAssignmentType(e.target.value)}
                  >
                    <option value="PERMANENT">Permanent</option>
                    <option value="TEMPORARY">Temporary</option>
                  </select>
                </div>

                {assignmentType === "TEMPORARY" && (
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-gs-text-secondary block">
                      End Date *
                    </label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required={assignmentType === "TEMPORARY"}
                      className="bg-gs-bg h-12"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <VoiceFieldLabel
                  label="Audit Reason *"
                  labelClassName="text-[13px] font-medium text-gs-text-secondary"
                  {...voiceLabelProps("moveReason", setMoveReason, isSubmitting)}
                />
                <textarea
                  {...voiceFieldProps(
                    "moveReason",
                    moveReason,
                    setMoveReason,
                    "w-full rounded-lg border border-gs-border bg-gs-bg p-3 text-[14px] text-gs-text-primary placeholder:text-gs-text-tertiary h-24 outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                  )}
                  placeholder="e.g. Member relocated to another district..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gs-border">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    stopVoice();
                    setShowMoveModal(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="bg-gs-blue hover:bg-gs-blue-secondary text-white font-semibold"
                >
                  Execute Transfer
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Biometric Enrollment Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-sm w-full rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-gs-border">
              <h3 className="text-[15px] font-bold text-gs-text-primary">
                Face Biometrics Enrollment
              </h3>
              <button
                onClick={() => setShowEnrollModal(false)}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gs-border rounded-xl bg-gs-bg gap-4">
              <div className="relative w-32 h-32 rounded-full overflow-hidden bg-gs-surface border-2 border-gs-blue flex items-center justify-center">
                {isCapturing ? (
                  <div className="absolute inset-0 bg-gs-blue/10 flex flex-col items-center justify-center">
                    <Camera className="w-8 h-8 text-gs-blue animate-pulse mb-2" />
                    <span className="text-[11px] font-mono text-gs-blue font-bold">
                      {mockCaptureProgress}%
                    </span>
                  </div>
                ) : enrollmentComplete ? (
                  <Check className="w-12 h-12 text-gs-success" />
                ) : (
                  <Camera className="w-10 h-10 text-gs-text-tertiary" />
                )}
              </div>
              <span className="text-[12px] text-gs-text-secondary text-center">
                Position face cleanly within frame for biometric vector extraction.
              </span>
              {enrollmentComplete && (
                <span className="text-xs font-semibold text-gs-success">
                  Enrolled Successfully
                </span>
              )}
            </div>

            {!enrollmentComplete && (
              <div className="flex flex-col gap-2 pt-4">
                <Button
                  onClick={handleBiometricEnroll}
                  isLoading={isCapturing}
                  className="w-full bg-gs-blue hover:bg-gs-blue-secondary font-bold h-12 text-base rounded-xl text-white"
                >
                  Capture Live Feed
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-6 shadow-2xl space-y-4 text-sm">
            <div className="flex items-center justify-between pb-4 border-b border-gs-border">
              <h3 className="text-[16px] font-bold text-gs-text-primary">
                {targetStatus === "SUSPENDED"
                  ? "Suspend Member"
                  : "Reactivate Member"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setShowStatusModal(false);
                }}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStatusChange} className="space-y-4">
              <p className="text-[14px] text-gs-text-secondary leading-relaxed">
                Adjusting status for{" "}
                <strong className="text-gs-text-primary">
                  {member.full_name}
                </strong>{" "}
                to{" "}
                <Badge
                  variant={targetStatus === "SUSPENDED" ? "danger" : "success"}
                >
                  {targetStatus}
                </Badge>
              </p>

              <div className="space-y-1.5">
                <VoiceFieldLabel
                  label="Audit Reason *"
                  labelClassName="text-[13px] font-medium text-gs-text-secondary"
                  {...voiceLabelProps("statusReason", setStatusReason, isSubmitting)}
                />
                <textarea
                  {...voiceFieldProps(
                    "statusReason",
                    statusReason,
                    setStatusReason,
                    "w-full rounded-lg border border-gs-border bg-gs-bg p-3 text-[14px] text-gs-text-primary placeholder:text-gs-text-tertiary h-24 outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                  )}
                  placeholder="Official reason for status change..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gs-border">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    stopVoice();
                    setShowStatusModal(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={targetStatus === "SUSPENDED" ? "danger" : "primary"}
                  isLoading={isSubmitting}
                  className="font-semibold px-6"
                >
                  Confirm
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
