"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserCircle,
  Users,
  Fingerprint,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  X,
  Camera,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createMemberAction } from "@/actions/admin";
import { activeVerificationProvider } from "@/lib/verification/face-provider";
import { toast } from "sonner";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";

interface Group {
  id: string;
  name: string;
}

interface MemberRegistrationWizardProps {
  groups: Group[];
}

export function MemberRegistrationWizard({
  groups,
}: MemberRegistrationWizardProps) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [uniqueMemberId, setUniqueMemberId] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || "");
  const [memberCreatedId, setMemberCreatedId] = useState<string | null>(null);

  // Biometric State
  const [isCapturing, setIsCapturing] = useState(false);
  const [enrollmentComplete, setEnrollmentComplete] = useState(false);
  const [mockCaptureProgress, setMockCaptureProgress] = useState(0);
  const {
    stop: stopVoice,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  } = useAmharicVoiceInput();

  const handleNext = () => {
    const resolvedName = resolveVoiceValue("wizardFullName", fullName);
    if (resolvedName !== fullName) setFullName(resolvedName);
    stopVoice();
    if (step === 1 && !resolvedName.trim()) {
      return toast.error("Full name is required");
    }
    if (step === 2 && !selectedGroupId) {
      return toast.error("Please select a group");
    }
    setStep((s) => s + 1);
  };

  const handleCreateMember = async () => {
    const resolvedName = resolveVoiceValue("wizardFullName", fullName);
    stopVoice();
    setIsSubmitting(true);
    try {
      const res = await createMemberAction({
        fullName: resolvedName,
        phone: phoneNumber,
        groupId: selectedGroupId,
        uniqueMemberId: uniqueMemberId.trim() || undefined,
      });

      if (res.success && res.member) {
        setMemberCreatedId(res.member.id);
        toast.success(`Member registered successfully!`);
        setStep(4); // Move to biometric step
      } else {
        toast.error(res.error || "Failed to create member");
      }
    } catch {
      toast.error("An error occurred during registration");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBiometricEnroll = async () => {
    if (!memberCreatedId) return;
    setIsCapturing(true);
    setMockCaptureProgress(0);

    // Simulate biometric capture process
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
      // In a real app, this would get a WebRTC media stream frame
      // Here we just wait for the progress to finish to simulate
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const realOrMockFrame =
        "data:image/jpeg;base64,real-base64-data-would-go-here";
      const res = await activeVerificationProvider.enrollFace(
        memberCreatedId,
        realOrMockFrame,
      );

      if (res.success) {
        setEnrollmentComplete(true);
        toast.success("Biometric enrollment successful!");
        setTimeout(() => {
          router.push("/admin/members");
          router.refresh();
        }, 1500);
      } else {
        toast.error(res.error || "Enrollment failed");
      }
    } catch {
      toast.error("Biometric engine error");
    } finally {
      setIsCapturing(false);
    }
  };

  const steps = [
    {
      id: 1,
      title: language === "AM" ? "የግል መረጃ" : "Personal Details",
      icon: UserCircle,
    },
    {
      id: 2,
      title: language === "AM" ? "ምደባ" : "Group Assignment",
      icon: Users,
    },
    {
      id: 3,
      title: language === "AM" ? "ማረጋገጫ" : "Confirmation",
      icon: CheckCircle,
    },
    {
      id: 4,
      title: language === "AM" ? "ባዮሜትሪክ" : "Biometrics",
      icon: Fingerprint,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto w-full animate-fade-in">
      {/* Wizard Header */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-gs-border">
        <div>
          <h1 className="text-2xl font-bold text-gs-text-primary tracking-tight font-benaiah">
            {language === "AM" ? "አዲስ አባል ይመዝገቡ" : "Register New Member"}
          </h1>
          <p className="text-sm text-gs-text-secondary mt-1">
            {language === "AM"
              ? "አዲስ አባል ወደ ስርዓቱ ያስገቡ።"
              : "Follow the steps to add a new member and enroll their biometrics."}
          </p>
        </div>
        <Link href="/admin/members">
          <Button
            variant="ghost"
            size="sm"
            className="text-gs-text-tertiary hover:text-gs-text-primary"
          >
            <X size={20} />
          </Button>
        </Link>
      </div>

      {/* Progress Stepper */}
      <div className="flex items-center justify-between mb-10 relative">
        <div className="absolute top-1/2 left-0 w-full h-[2px] bg-gs-border/50 -z-10 -translate-y-1/2" />
        <div
          className="absolute top-1/2 left-0 h-[2px] bg-gs-blue -z-10 -translate-y-1/2 transition-all duration-500 ease-out"
          style={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }}
        />

        {steps.map((s) => {
          const Icon = s.icon;
          const isActive = step === s.id;
          const isCompleted = step > s.id;

          return (
            <div key={s.id} className="flex flex-col items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300 ${
                  isActive
                    ? "bg-gs-blue text-white shadow-lg shadow-gs-blue/20 ring-4 ring-gs-blue/10"
                    : isCompleted
                      ? "bg-gs-success text-white ring-4 ring-gs-success/10"
                      : "bg-gs-surface border-2 border-gs-border text-gs-text-tertiary"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle size={20} weight="fill" />
                ) : (
                  <Icon size={20} weight={isActive ? "fill" : "regular"} />
                )}
              </div>
              <span
                className={`text-[11px] font-bold uppercase tracking-widest ${
                  isActive
                    ? "text-gs-blue"
                    : isCompleted
                      ? "text-gs-success"
                      : "text-gs-text-tertiary"
                }`}
              >
                {s.title}
              </span>
            </div>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="bg-gs-surface border border-gs-border/70 rounded-2xl p-8 shadow-sm card-interactive min-h-[360px] flex flex-col">
        {step === 1 && (
          <div className="flex-1 animate-slide-up">
            <h2 className="text-lg font-bold text-gs-text-primary mb-6">
              Personal Details
            </h2>
            <div className="space-y-5 max-w-lg">
              <div className="space-y-1.5">
                <VoiceFieldLabel
                  label="Full Name *"
                  labelClassName="text-[13px] font-medium text-gs-text-secondary"
                  {...voiceLabelProps("wizardFullName", setFullName, isSubmitting)}
                />
                <Input
                  placeholder="e.g. Abebe Kebede"
                  {...voiceFieldProps(
                    "wizardFullName",
                    fullName,
                    setFullName,
                    "h-11 text-base bg-gs-bg border-gs-border focus:ring-gs-blue"
                  )}
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-gs-text-secondary block">
                    Phone Number
                  </label>
                  <Input
                    placeholder="+251-911-..."
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="h-11 bg-gs-bg border-gs-border focus:ring-gs-blue"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[13px] font-medium text-gs-text-secondary block">
                    Custom Member ID (Optional)
                  </label>
                  <Input
                    placeholder="Auto-generated if empty"
                    value={uniqueMemberId}
                    onChange={(e) => setUniqueMemberId(e.target.value)}
                    className="h-11 bg-gs-bg border-gs-border focus:ring-gs-blue font-mono text-[13px]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 animate-slide-up">
            <h2 className="text-lg font-bold text-gs-text-primary mb-6">
              Group Assignment
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              {groups.map((group) => (
                <div
                  key={group.id}
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedGroupId === group.id
                      ? "border-gs-blue bg-gs-blue/5 shadow-md shadow-gs-blue/10"
                      : "border-gs-border/60 bg-gs-surface hover:border-gs-blue/30 hover:bg-gs-bg"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-full bg-gs-blue/10 flex items-center justify-center text-gs-blue font-bold text-xs">
                      {group.name.charAt(0)}
                    </div>
                    {selectedGroupId === group.id && (
                      <CheckCircle
                        size={20}
                        weight="fill"
                        className="text-gs-blue"
                      />
                    )}
                  </div>
                  <div className="font-semibold text-gs-text-primary">
                    {group.name}
                  </div>
                  <div className="text-[12px] text-gs-text-secondary mt-1">
                    Permanent assignment
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex-1 animate-slide-up">
            <h2 className="text-lg font-bold text-gs-text-primary mb-6">
              Review & Confirm
            </h2>
            <div className="bg-gs-bg border border-gs-border rounded-xl p-6 max-w-lg space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gs-border/50">
                <span className="text-[13px] text-gs-text-secondary font-medium">
                  Full Name
                </span>
                <span className="text-[14px] font-bold text-gs-text-primary">
                  {fullName}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gs-border/50">
                <span className="text-[13px] text-gs-text-secondary font-medium">
                  Phone
                </span>
                <span className="text-[14px] text-gs-text-primary">
                  {phoneNumber || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gs-border/50">
                <span className="text-[13px] text-gs-text-secondary font-medium">
                  Group
                </span>
                <span className="text-[14px] font-bold text-gs-blue">
                  {groups.find((g) => g.id === selectedGroupId)?.name}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-[13px] text-gs-text-secondary font-medium">
                  Member ID
                </span>
                <span className="text-[14px] text-gs-text-primary font-mono">
                  {uniqueMemberId || "Will be generated"}
                </span>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-slide-up py-4">
            {enrollmentComplete ? (
              <div className="flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-gs-success/10 flex items-center justify-center animate-in zoom-in duration-500">
                  <CheckCircle
                    size={40}
                    weight="fill"
                    className="text-gs-success"
                  />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gs-text-primary mb-1">
                    Enrollment Complete!
                  </h3>
                  <p className="text-[13px] text-gs-text-secondary">
                    Redirecting to members directory...
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center max-w-md w-full">
                <div className="w-16 h-16 rounded-full bg-gs-blue/10 text-gs-blue flex items-center justify-center mb-6">
                  <Fingerprint size={32} weight="bold" />
                </div>
                <h3 className="text-xl font-bold text-gs-text-primary mb-2">
                  Biometric Identity Enrollment
                </h3>
                <p className="text-[14px] text-gs-text-secondary mb-8">
                  Register a facial biometric template for this member to enable
                  secure attendance verification.
                </p>

                <div className="relative w-full max-w-[280px] aspect-[3/4] bg-gs-bg rounded-2xl border-2 border-dashed border-gs-border overflow-hidden flex flex-col items-center justify-center mb-6">
                  {isCapturing ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gs-blue/5">
                      {/* Scanning visual effect */}
                      <div className="absolute w-full h-[2px] bg-gs-blue shadow-[0_0_12px_4px_rgba(10,60,110,0.3)] animate-[scan_2s_ease-in-out_infinite]" />
                      <Camera className="w-12 h-12 text-gs-blue/30 animate-pulse" />
                      <div className="mt-6 text-gs-blue font-bold text-[14px]">
                        Scanning face...
                      </div>
                      <div className="mt-2 w-32 h-1.5 bg-gs-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gs-blue transition-all duration-300"
                          style={{ width: `${mockCaptureProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-gs-text-tertiary">
                      <UserCircle size={64} weight="light" className="mb-2" />
                      <span className="text-[12px] uppercase tracking-widest font-semibold">
                        Camera Feed
                      </span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleBiometricEnroll}
                  disabled={isCapturing}
                  className="w-full h-12 text-base font-semibold rounded-xl bg-gs-blue hover:bg-gs-blue-secondary"
                >
                  {isCapturing ? "Processing..." : "Start Camera Capture"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Wizard Footer Controls */}
        {step < 4 && (
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gs-border/50">
            <Button
              variant="ghost"
              onClick={() => (step > 1 ? setStep((s) => s - 1) : router.back())}
              className="text-gs-text-secondary hover:text-gs-text-primary gap-2"
            >
              {step > 1 ? <ArrowLeft size={16} /> : null}
              {step > 1 ? "Back" : "Cancel"}
            </Button>

            {step < 3 ? (
              <Button
                onClick={handleNext}
                className="gap-2 bg-gs-blue hover:bg-gs-blue-secondary text-white rounded-lg px-6"
              >
                Next
                <ArrowRight size={16} />
              </Button>
            ) : (
              <Button
                onClick={handleCreateMember}
                isLoading={isSubmitting}
                className="gap-2 bg-gs-success hover:bg-gs-success/90 text-white rounded-lg px-8"
              >
                Create Member
                <CheckCircle size={18} weight="bold" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Add scan animation to globals
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = `
    @keyframes scan {
      0% { top: 10%; opacity: 0; }
      10% { opacity: 1; }
      90% { opacity: 1; }
      100% { top: 90%; opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}
