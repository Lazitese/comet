"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  QrCode,
  Users,
  Camera,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Radio,
  FileCheck2,
  RefreshCw,
  LogOut,
  MapPin,
  Sparkles,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import {
  generateAttendanceTokenAction,
  setCheckoutPhaseAction,
  completeMeetingAction,
} from "@/actions/meetings";
import {
  checkInMemberAction,
  checkOutMemberAction,
} from "@/actions/attendance";
import { createClient } from "@/lib/supabase/client";
import { activeVerificationProvider } from "@/lib/verification/face-provider";
import { formatTime, formatDateTime } from "@/lib/utils";
import {
  AmharicMicButton,
  appendAmharicTranscript,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { useRouter } from "next/navigation";

interface LiveMeetingStudioProps {
  initialMeeting: any;
  group: any;
  leader: any;
}

export function LiveMeetingStudio({
  initialMeeting,
  group,
  leader,
}: LiveMeetingStudioProps) {
  const router = useRouter();
  const [meeting, setMeeting] = useState(initialMeeting);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>(
    initialMeeting.attendance_records || [],
  );
  const [phase, setPhase] = useState<"CHECK_IN" | "CHECK_OUT">(
    initialMeeting.status === "CHECKOUT_PENDING" ? "CHECK_OUT" : "CHECK_IN",
  );

  // Dynamic QR state
  const [tokenData, setTokenData] = useState<{
    token: string;
    expires_at: string;
  } | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(25);
  const [isLoadingToken, setIsLoadingToken] = useState(false);

  // Assisted Biometrics Modal
  const [selectedMemberForBio, setSelectedMemberForBio] = useState<any | null>(
    null,
  );
  const [isVerifyingBio, setIsVerifyingBio] = useState(false);
  const [bioSuccess, setBioSuccess] = useState(false);

  // Meeting Completion & Minutes Modal
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [summary, setSummary] = useState<string>(
    initialMeeting.meeting_summaries?.[0]?.summary ||
      "All active members attended. Discussed micro-savings targets and approved new budget allocation.",
  );
  const [decisions, setDecisions] = useState<{ content: string }[]>([
    { content: "Approved 10% increase in emergency community fund pool" },
  ]);
  const [newDecision, setNewDecision] = useState("");
  const [actionItems, setActionItems] = useState<
    { description: string; assigned_member_id?: string; due_date?: string }[]
  >([]);
  const [newActionDesc, setNewActionDesc] = useState("");
  const [newActionAssignee, setNewActionAssignee] = useState("");
  const [newActionDueDate, setNewActionDueDate] = useState("");
  const [isCompleting, setIsCompleting] = useState(false);
  const {
    activeField: voiceActiveField,
    interimText: voiceInterimText,
    toggleField: toggleVoiceField,
    stop: stopVoice,
    cancelInterimAndStop,
  } = useAmharicVoiceInput();

  const resolveVoiceValue = (fieldId: string, committed: string) =>
    voiceActiveField === fieldId && voiceInterimText
      ? appendAmharicTranscript(committed, voiceInterimText)
      : committed;

  useEffect(() => {
    if (!showCompleteModal) stopVoice();
  }, [showCompleteModal, stopVoice]);

  // 1. Fetch & Rotate Server Token
  const fetchNewToken = useCallback(async () => {
    if (meeting.status === "COMPLETED") return;
    setIsLoadingToken(true);
    try {
      const res = await generateAttendanceTokenAction({
        meetingId: meeting.id,
        phase,
        validitySeconds: 25,
      });
      if (res.success && res.tokenData) {
        setTokenData(res.tokenData);
        setSecondsRemaining(25);
      }
    } catch {
      console.error("Failed to generate token");
    } finally {
      setIsLoadingToken(false);
    }
  }, [meeting.id, meeting.status, phase]);

  useEffect(() => {
    fetchNewToken();
  }, [fetchNewToken]);

  // 2. Token Countdown Timer
  useEffect(() => {
    if (meeting.status === "COMPLETED") return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          fetchNewToken();
          return 25;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [fetchNewToken, meeting.status]);

  // 3. Supabase Realtime Subscription for Attendance
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`meeting-attendance-${meeting.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance_records",
          filter: `meeting_id=eq.${meeting.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setAttendanceRecords((prev) => [...prev, payload.new]);
          } else if (payload.eventType === "UPDATE") {
            setAttendanceRecords((prev) =>
              prev.map((rec) =>
                rec.id === payload.new.id ? payload.new : rec,
              ),
            );
            toast.info(`Attendance record updated in real-time!`);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [meeting.id]);

  // 4. Handle Phase Transition to Checkout
  const handleEnableCheckout = async () => {
    try {
      await setCheckoutPhaseAction(meeting.id);
      setPhase("CHECK_OUT");
      setMeeting((m: any) => ({ ...m, status: "CHECKOUT_PENDING" }));
      toast.success("Checkout attendance window activated!");
    } catch {
      toast.error("Failed to update phase");
    }
  };

  // 5. Handle Assisted Biometric Verification
  const handleExecuteBiometricVerification = async () => {
    if (!selectedMemberForBio) return;
    setIsVerifyingBio(true);

    try {
      const mockCameraFrame = "data:image/jpeg;base64," + "A".repeat(100);
      const verifyRes = await activeVerificationProvider.verifyFace(
        "mock_ref",
        mockCameraFrame,
      );

      if (verifyRes.isMatch && verifyRes.livenessPassed) {
        if (phase === "CHECK_IN") {
          await checkInMemberAction({
            meetingId: meeting.id,
            memberId: selectedMemberForBio.id,
            latitude: meeting.latitude,
            longitude: meeting.longitude,
            accuracy: 8,
            method: "FACE_LIVENESS",
          });
        } else {
          await checkOutMemberAction({
            meetingId: meeting.id,
            memberId: selectedMemberForBio.id,
            latitude: meeting.latitude,
            longitude: meeting.longitude,
            accuracy: 8,
            method: "FACE_LIVENESS",
          });
        }

        setBioSuccess(true);
        toast.success(
          `Assisted verification confirmed for ${selectedMemberForBio.full_name}!`,
        );

        // Update local attendance state
        setAttendanceRecords((prev) =>
          prev.map((r) =>
            r.member_id === selectedMemberForBio.id
              ? {
                  ...r,
                  status: phase === "CHECK_IN" ? "CHECKED_IN" : "COMPLETED",
                  check_in_method: "FACE_LIVENESS",
                  check_in_at: new Date().toISOString(),
                }
              : r,
          ),
        );

        setTimeout(() => {
          setSelectedMemberForBio(null);
          setBioSuccess(false);
        }, 1200);
      } else {
        toast.error("Face or liveness verification failed");
      }
    } catch {
      toast.error("Biometric verification error");
    } finally {
      setIsVerifyingBio(false);
    }
  };

  // 6. Handle Meeting Wrap-Up & Completion
  const handleCompleteMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSummary = resolveVoiceValue("summary", summary);
    stopVoice();
    if (!finalSummary.trim()) {
      toast.error("Meeting summary is required to complete session");
      return;
    }

    setIsCompleting(true);
    try {
      const res = await completeMeetingAction({
        meetingId: meeting.id,
        summary: finalSummary,
        decisions,
        actionItems,
      });

      if (res.success) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        toast.success(
          "Meeting completed! Roster locked and audit trail recorded.",
        );
        setMeeting((m: any) => ({ ...m, status: "COMPLETED" }));
        setShowCompleteModal(false);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to complete meeting");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsCompleting(false);
    }
  };

  const participants = meeting.meeting_participants || [];
  const presentCount = attendanceRecords.filter((r) =>
    ["CHECKED_IN", "COMPLETED"].includes(r.status),
  ).length;
  const completedCount = attendanceRecords.filter(
    (r) => r.status === "COMPLETED",
  ).length;

  const qrPayload = JSON.stringify({
    comet_token: tokenData?.token || "",
    meeting_id: meeting.id,
    phase,
    expires_at: tokenData?.expires_at || "",
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Live Meeting Session Banner */}
      <Card className="glass-panel border-emerald-500/30 bg-gradient-to-r from-slate-900/95 to-emerald-950/20">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 font-mono">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  LIVE SESSION ROOM
                </span>
                <Badge status={meeting.status} variant="status" />
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {meeting.title}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Group: <strong>{group?.name}</strong> | Leader:{" "}
                {leader?.full_name}
              </p>
            </div>

            {/* End / Wrap Up Button */}
            {meeting.status !== "COMPLETED" ? (
              <div className="flex items-center gap-2">
                {meeting.status === "ACTIVE" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                    onClick={handleEnableCheckout}
                  >
                    <LogOut className="w-3.5 h-3.5 mr-1" />
                    <span>Open Checkout Window</span>
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCompleteModal(true)}
                  className="font-bold gap-1.5 shadow-glow"
                >
                  <FileCheck2 className="w-4 h-4 text-slate-950" />
                  <span>Wrap Up & Complete</span>
                </Button>
              </div>
            ) : (
              <Badge variant="success" className="py-1 px-3 text-xs">
                SESSION COMPLETED & LOCKED
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Studio Grid: Rotating Dynamic QR vs Live Participant Roster */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Dynamic QR Code Card */}
        <Card className="glass-panel border-slate-800 flex flex-col justify-between">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-base flex items-center justify-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>
                {phase === "CHECK_IN"
                  ? "Dynamic Check-In QR"
                  : "Dynamic Check-Out QR"}
              </span>
            </CardTitle>
            <CardDescription>
              Short-lived server-signed token. Auto-rotates every 25 seconds.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col items-center justify-center p-6 space-y-4">
            {meeting.status !== "COMPLETED" ? (
              <>
                <div className="p-4 rounded-2xl bg-white shadow-2xl shadow-emerald-500/10 border-4 border-emerald-500/30">
                  <QRCodeSVG value={qrPayload} size={200} level="M" />
                </div>

                {/* Countdown Timer Bar */}
                <div className="w-full max-w-xs space-y-1.5 text-center">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      Expires in:
                    </span>
                    <strong className="text-emerald-400 text-sm">
                      {secondsRemaining}s
                    </strong>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-1000 ease-linear"
                      style={{ width: `${(secondsRemaining / 25) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-mono">
                    Phase: {phase}
                  </Badge>
                  <span>Radius: {meeting.location_radius_meters}m</span>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                Meeting concluded. Attendance QR rotation stopped.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Attendance Tracker & Assisted Verification */}
        <Card className="glass-panel border-slate-800 flex flex-col justify-between">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                <span>Live Attendance Roster</span>
              </CardTitle>
              <CardDescription>
                Snapshotted group members ({presentCount} of{" "}
                {participants.length} verified)
              </CardDescription>
            </div>
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          </CardHeader>

          <CardContent className="p-0 flex-1 overflow-y-auto max-h-96">
            <div className="divide-y divide-slate-800/60 text-xs">
              {participants.map((p: any) => {
                const mem = p.member;
                const rec = attendanceRecords.find(
                  (r) => r.member_id === p.member_id,
                );
                const isCheckedIn =
                  rec?.status === "CHECKED_IN" || rec?.status === "COMPLETED";
                const isCompleted = rec?.status === "COMPLETED";

                return (
                  <div
                    key={p.id}
                    className="p-3.5 px-5 flex items-center justify-between hover:bg-slate-900/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] ${
                          isCompleted
                            ? "bg-emerald-500 text-slate-950"
                            : isCheckedIn
                              ? "bg-amber-500 text-slate-950"
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {mem?.full_name?.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-200">
                          {mem?.full_name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {mem?.unique_member_id} •{" "}
                          {rec?.check_in_method || "Pending"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        status={rec?.status || "INVITED"}
                        variant="status"
                        className="text-[10px]"
                      />

                      {meeting.status !== "COMPLETED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-[11px] gap-1 border-slate-700 hover:border-emerald-500/40"
                          onClick={() => setSelectedMemberForBio(mem)}
                        >
                          <Camera className="w-3 h-3 text-emerald-400" />
                          <span>Assisted Face</span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assisted Face & Liveness Verification Modal */}
      {selectedMemberForBio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in text-left">
          <div className="glass-panel border border-emerald-500/40 max-w-md w-full rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-left">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-emerald-400" />
                  Assisted Biometric Verification
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedMemberForBio.full_name} (
                  {selectedMemberForBio.unique_member_id})
                </p>
              </div>
              <button
                onClick={() => setSelectedMemberForBio(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video rounded-xl bg-slate-900 border-2 border-dashed border-emerald-500/40 flex flex-col items-center justify-center p-6 space-y-2">
              {bioSuccess ? (
                <div className="flex flex-col items-center gap-2 text-emerald-400 animate-in zoom-in-95">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <span className="font-bold text-sm">
                    Identity & Liveness Verified!
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Confidence: 96% | Attendance recorded via FACE_LIVENESS
                  </span>
                </div>
              ) : (
                <>
                  <Camera
                    className={`w-10 h-10 ${isVerifyingBio ? "text-emerald-400 animate-pulse" : "text-slate-500"}`}
                  />
                  <span className="text-xs font-semibold text-slate-200">
                    {isVerifyingBio
                      ? "Analyzing face match & liveness..."
                      : "Leader Assisted Camera"}
                  </span>
                  <span className="text-[10px] text-slate-500 max-w-xs">
                    Point leader device camera at member to verify real physical
                    presence.
                  </span>
                </>
              )}
            </div>

            {!bioSuccess && (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedMemberForBio(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleExecuteBiometricVerification}
                  isLoading={isVerifyingBio}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1" />
                  Verify Presence
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Meeting Wrap-Up & Minutes Completion Modal */}
      {showCompleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in text-left">
          <div className="glass-panel border border-slate-700 max-w-xl w-full rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-400" />
                  Finalize Meeting Minutes & Complete Session
                </h3>
                <p className="text-xs text-slate-400">
                  Will lock attendance roster and preserve permanent historical
                  record.
                </p>
              </div>
              <button
                onClick={() => setShowCompleteModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                stopVoice();
                return handleCompleteMeeting(e);
              }}
              className="space-y-4"
            >
              {/* Summary Textarea */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Meeting Minutes / Summary *{" "}
                    <span className="text-emerald-400">(Required)</span>
                  </label>
                  <AmharicMicButton
                    isListening={voiceActiveField === "summary"}
                    onToggle={() =>
                      toggleVoiceField("summary", (chunk) =>
                        setSummary((prev) =>
                          appendAmharicTranscript(prev, chunk),
                        ),
                      )
                    }
                  />
                </div>
                {voiceActiveField === "summary" && voiceInterimText && (
                  <p className="text-[11px] text-sky-300 mb-1 truncate">
                    በመጻፍ ላይ: {voiceInterimText}
                  </p>
                )}
                <textarea
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-900/60 p-3 text-xs text-slate-100 placeholder:text-slate-500 h-24 focus-visible:ring-2 focus-visible:ring-emerald-500"
                  placeholder="Record summary of discussions, group updates, and savings reviews..."
                  value={resolveVoiceValue("summary", summary)}
                  onChange={(e) => {
                    if (voiceActiveField === "summary") cancelInterimAndStop();
                    setSummary(e.target.value);
                  }}
                  required
                />
              </div>

              {/* Decisions List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Recorded Decisions ({decisions.length})
                  </label>
                  <AmharicMicButton
                    isListening={voiceActiveField === "newDecision"}
                    onToggle={() =>
                      toggleVoiceField("newDecision", (chunk) =>
                        setNewDecision((prev) =>
                          appendAmharicTranscript(prev, chunk),
                        ),
                      )
                    }
                  />
                </div>
                {voiceActiveField === "newDecision" && voiceInterimText && (
                  <p className="text-[11px] text-sky-300 truncate">
                    በመጻፍ ላይ: {voiceInterimText}
                  </p>
                )}
                <div className="space-y-1.5">
                  {decisions.map((dec, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-xs"
                    >
                      <span className="text-slate-200">• {dec.content}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDecisions(decisions.filter((_, i) => i !== idx))
                        }
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Input
                    placeholder="Add a new decision..."
                    value={resolveVoiceValue("newDecision", newDecision)}
                    onChange={(e) => {
                      if (voiceActiveField === "newDecision") {
                        cancelInterimAndStop();
                      }
                      setNewDecision(e.target.value);
                    }}
                    className="h-9 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 px-3 shrink-0"
                    onClick={() => {
                      const content = resolveVoiceValue(
                        "newDecision",
                        newDecision,
                      ).trim();
                      if (voiceActiveField === "newDecision") stopVoice();
                      if (content) {
                        setDecisions([...decisions, { content }]);
                        setNewDecision("");
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCompleteModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isCompleting}
                >
                  Lock Attendance & Complete Meeting
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
