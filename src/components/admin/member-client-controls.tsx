"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, ArrowRightLeft, Camera, X, Check } from "lucide-react";
import { createMemberAction, moveMemberAction, updateMemberStatusAction } from "@/actions/admin";
import { activeVerificationProvider } from "@/lib/verification/face-provider";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MemberStatus } from "@/types/database";

interface MemberClientControlsProps {
  member?: any;
  currentGroupId?: string;
  groups: { id: string; name: string }[];
  isTableRowAction?: boolean;
}

export function MemberClientControls({
  member,
  currentGroupId,
  groups,
  isTableRowAction = false,
}: MemberClientControlsProps) {
  const router = useRouter();

  // Modals state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  // Form states for register
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || "");
  const [uniqueMemberId, setUniqueMemberId] = useState("");

  // Form states for move/transfer
  const [targetGroupId, setTargetGroupId] = useState(
    groups.find((g) => g.id !== currentGroupId)?.id || groups[0]?.id || ""
  );
  const [assignmentType, setAssignmentType] = useState<"PERMANENT" | "TEMPORARY">("PERMANENT");
  const [endDate, setEndDate] = useState("");
  const [moveReason, setMoveReason] = useState("");

  // Status reason
  const [statusReason, setStatusReason] = useState("");
  const [targetStatus, setTargetStatus] = useState<MemberStatus>("SUSPENDED");

  // Biometric enrollment state
  const [isCapturing, setIsCapturing] = useState(false);
  const [enrollmentComplete, setEnrollmentComplete] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return toast.error("Full name is required");

    setIsSubmitting(true);
    try {
      const res = await createMemberAction({
        fullName,
        phone: phoneNumber,
        groupId: selectedGroupId,
        uniqueMemberId: uniqueMemberId.trim() || undefined,
      });

      if (res.success) {
        toast.success(`Member "${fullName}" enrolled successfully!`);
        setShowRegisterModal(false);
        setFullName("");
        setPhoneNumber("");
        setUniqueMemberId("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create member");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    if (!moveReason.trim()) return toast.error("A reason is mandatory for audit logging");

    setIsSubmitting(true);
    try {
      const res = await moveMemberAction({
        memberId: member.id,
        newGroupId: targetGroupId,
        assignmentType,
        endsAt: assignmentType === "TEMPORARY" && endDate ? new Date(endDate).toISOString() : undefined,
        reason: moveReason,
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
    if (!statusReason.trim()) return toast.error("Audit reason required");

    setIsSubmitting(true);
    try {
      const res = await updateMemberStatusAction(member.id, targetStatus, statusReason);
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

  const handleBiometricEnroll = async () => {
    setIsCapturing(true);
    try {
      const mockImageFrame = "data:image/jpeg;base64," + "A".repeat(100);
      const res = await activeVerificationProvider.enrollFace(member.id, mockImageFrame);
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

  if (isTableRowAction && member) {
    return (
      <div className="flex items-center justify-end gap-2">
        <Button
          size="sm"
          variant="secondary"
          className="h-7 px-2 text-[11px] gap-1"
          onClick={() => setShowMoveModal(true)}
          title="Transfer Member"
        >
          <ArrowRightLeft className="w-3 h-3 text-gs-blue" />
          <span>Move</span>
        </Button>

        <Button
          size="sm"
          variant="secondary"
          className="h-7 px-2 text-[11px] gap-1"
          onClick={() => setShowEnrollModal(true)}
          title="Identity Face Enrollment"
        >
          <Camera className="w-3 h-3 text-gs-text-tertiary" />
          <span>ID</span>
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-[11px] text-gs-text-tertiary hover:text-gs-red"
          onClick={() => {
            setTargetStatus(member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE");
            setShowStatusModal(true);
          }}
        >
          {member.status === "ACTIVE" ? "Suspend" : "Activate"}
        </Button>

        {/* Transfer Modal */}
        {showMoveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
            <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-gs-border">
                <div>
                  <h3 className="text-sm font-semibold text-gs-text-primary">Transfer Member</h3>
                  <p className="text-xs text-gs-text-secondary">{member.full_name} ({member.unique_member_id})</p>
                </div>
                <button onClick={() => setShowMoveModal(false)} className="text-gs-text-tertiary hover:text-gs-text-primary p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleMove} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gs-text-secondary block">Target Group *</label>
                  <select
                    className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                    value={targetGroupId}
                    onChange={(e) => setTargetGroupId(e.target.value)}
                    required
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id} disabled={g.id === currentGroupId}>
                        {g.name} {g.id === currentGroupId ? "(Current)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-gs-text-secondary block">Type</label>
                    <select
                      className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                      value={assignmentType}
                      onChange={(e) => setAssignmentType(e.target.value as any)}
                    >
                      <option value="PERMANENT">Permanent</option>
                      <option value="TEMPORARY">Temporary</option>
                    </select>
                  </div>

                  {assignmentType === "TEMPORARY" && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gs-text-secondary block">End Date *</label>
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        required={assignmentType === "TEMPORARY"}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gs-text-secondary block">Audit Reason *</label>
                  <textarea
                    className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary placeholder:text-gs-text-tertiary h-20 outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                    placeholder="e.g. Member relocated..."
                    value={moveReason}
                    onChange={(e) => setMoveReason(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gs-border">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowMoveModal(false)}>Cancel</Button>
                  <Button type="submit" size="sm" isLoading={isSubmitting}>Execute Transfer</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Biometric Enrollment Modal */}
        {showEnrollModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
            <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-center text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-gs-border text-left">
                <div>
                  <h3 className="text-sm font-semibold text-gs-text-primary flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-gs-blue" />
                    Identity Face Enrollment
                  </h3>
                  <p className="text-xs text-gs-text-secondary">{member.full_name}</p>
                </div>
                <button onClick={() => setShowEnrollModal(false)} className="text-gs-text-tertiary hover:text-gs-text-primary p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative aspect-video rounded-lg bg-gs-elevated border border-gs-border flex flex-col items-center justify-center p-5 overflow-hidden">
                {enrollmentComplete ? (
                  <div className="flex flex-col items-center gap-2 text-gs-green animate-in zoom-in-95">
                    <div className="w-10 h-10 rounded-full bg-gs-green/10 border border-gs-green/30 flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <span className="font-semibold text-xs text-gs-green">Enrolled Successfully</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gs-text-secondary">
                    <Camera className={`w-8 h-8 ${isCapturing ? "text-gs-blue animate-pulse" : "text-gs-text-tertiary"}`} />
                    <span className="text-xs font-medium text-gs-text-primary">
                      {isCapturing ? "Processing..." : "Live Enrollment"}
                    </span>
                  </div>
                )}
              </div>

              {!enrollmentComplete && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowEnrollModal(false)}>Close</Button>
                  <Button size="sm" onClick={handleBiometricEnroll} isLoading={isCapturing}>Capture</Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Status Change Modal */}
        {showStatusModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
            <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-gs-border">
                <h3 className="text-sm font-semibold text-gs-text-primary">
                  {targetStatus === "SUSPENDED" ? "Suspend Member" : "Reactivate Member"}
                </h3>
                <button onClick={() => setShowStatusModal(false)} className="text-gs-text-tertiary hover:text-gs-text-primary p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleStatusChange} className="space-y-3.5">
                <p className="text-xs text-gs-text-secondary">
                  Adjusting status for <strong className="text-gs-text-primary">{member.full_name}</strong> to{" "}
                  <Badge variant={targetStatus === "SUSPENDED" ? "danger" : "success"}>
                    {targetStatus}
                  </Badge>
                </p>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gs-text-secondary block">Audit Reason *</label>
                  <textarea
                    className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary placeholder:text-gs-text-tertiary h-20 outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                    placeholder="Official reason..."
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gs-border">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowStatusModal(false)}>Cancel</Button>
                  <Button type="submit" variant={targetStatus === "SUSPENDED" ? "danger" : "primary"} size="sm" isLoading={isSubmitting}>Confirm</Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <Button onClick={() => setShowRegisterModal(true)} size="sm" className="gap-1.5">
        <Plus className="w-3.5 h-3.5" />
        <span>Register Member</span>
      </Button>

      {/* Register Member Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gs-border">
              <h3 className="text-sm font-semibold text-gs-text-primary">Register New Member</h3>
              <button onClick={() => setShowRegisterModal(false)} className="text-gs-text-tertiary hover:text-gs-text-primary p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gs-text-secondary block">Full Name *</label>
                <Input
                  placeholder="e.g. Bethlehem Haile"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gs-text-secondary block">Phone Number</label>
                  <Input
                    placeholder="+251-911-..."
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gs-text-secondary block">Member ID</label>
                  <Input
                    placeholder="Auto-generated"
                    value={uniqueMemberId}
                    onChange={(e) => setUniqueMemberId(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-gs-text-secondary block">Initial Group</label>
                <select
                  className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary outline-none focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                >
                  <option value="">-- Leave Unassigned --</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gs-border">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowRegisterModal(false)}>Cancel</Button>
                <Button type="submit" size="sm" isLoading={isSubmitting}>Register Member</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
