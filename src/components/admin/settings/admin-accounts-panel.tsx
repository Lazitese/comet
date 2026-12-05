"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/language-context";
import { formatDateTime } from "@/lib/utils";
import {
  manageAdminAccountAction,
  type AdminAccountRow,
} from "@/actions/admins";
import {
  VoiceFieldLabel,
  useAmharicVoiceInput,
} from "@/components/shared/amharic-voice-mic";

interface AdminAccountsPanelProps {
  accounts: AdminAccountRow[];
  isSuperAdmin: boolean;
  currentEmail: string | null;
}

export function AdminAccountsPanel({
  accounts,
  isSuperAdmin,
  currentEmail,
}: AdminAccountsPanelProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const isAm = language === "AM";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"SUPER_ADMIN" | "ADMIN">("SUPER_ADMIN");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const {
    stop: stopVoice,
    resolveVoiceValue,
    voiceLabelProps,
    voiceFieldProps,
  } = useAmharicVoiceInput();

  const resetForm = () => {
    stopVoice();
    setFullName("");
    setEmail("");
    setRole("SUPER_ADMIN");
    setPassword("");
    setIsEditingExisting(false);
  };

  const handleSelectForUpdate = (acc: AdminAccountRow) => {
    stopVoice();
    setFullName(acc.full_name);
    setEmail(acc.email);
    setRole(acc.role);
    setPassword("");
    setIsEditingExisting(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalFullName = resolveVoiceValue("adminFullName", fullName);
    stopVoice();
    if (!isSuperAdmin) {
      toast.error(
        isAm
          ? "ይህን ተግባር ለመፈጸም በSUPER_ADMIN መለያ መግባት ያስፈልጋል።"
          : "Sign in with a SUPER_ADMIN account first.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await manageAdminAccountAction({
        email,
        password,
        fullName: finalFullName,
        role,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to provision account");
        return;
      }

      toast.success(
        res.created
          ? isAm
            ? `አዲስ ${res.role} መለያ (${res.email}) ተፈጥሯል!`
            : `New ${res.role} account created (${res.email})!`
          : isAm
            ? `የአስተዳዳሪ መለያ (${res.email}) ተዘምኗል!`
            : `Administrator account updated (${res.email})!`,
      );
      resetForm();
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="super-admins"
      className="p-5 rounded-xl bg-gs-surface border border-gs-border space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-gs-text-primary flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0077BE]" />
            <span>
              {isAm
                ? "የዋና አስተዳዳሪዎች (Super Admin) አስተዳደር"
                : "Super Admin & Administrator Accounts"}
            </span>
          </h3>
          <p className="text-xs text-gs-text-secondary mt-1">
            {isAm
              ? "አዲስ ዋና አስተዳዳሪ ወይም አስተዳዳሪ መለያ ይፍጠሩ ወይም የይለፍ ቃል ያድሱ።"
              : "Provision new SUPER_ADMIN or ADMIN accounts and rotate credentials."}
          </p>
        </div>

        {currentEmail && (
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-gs-elevated border border-gs-border text-gs-text-secondary">
            {currentEmail}
          </span>
        )}
      </div>

      {!isSuperAdmin && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isAm
                ? "አዲስ ዋና አስተዳዳሪ ለመፍጠር መጀመሪያ በSUPER_ADMIN ኢሜይል (/login) ይግቡ።"
                : "Sign in on /login with a SUPER_ADMIN email to view and provision admin accounts."}
            </span>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0 transition-colors"
          >
            {isAm ? "ወደ መግቢያ ሂድ" : "Go to Login"}
          </Link>
        </div>
      )}

      {isSuperAdmin && (
        <>
          {/* Existing Admin Accounts */}
          <div className="space-y-2">
            {accounts.length === 0 ? (
              <div className="text-xs text-gs-text-tertiary py-3">
                {isAm
                  ? "ምንም የተመዘገቡ አስተዳዳሪዎች የሉም።"
                  : "No administrator accounts found."}
              </div>
            ) : (
              <div className="divide-y divide-gs-border rounded-lg border border-gs-border overflow-hidden bg-gs-elevated">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gs-text-primary">
                          {acc.full_name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            acc.role === "SUPER_ADMIN"
                              ? "bg-[#0077BE]/15 text-[#005894]"
                              : "bg-slate-200/70 text-slate-700"
                          }`}
                        >
                          {acc.role}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-gs-text-secondary mt-0.5 truncate">
                        {acc.email}
                      </div>
                      <div className="text-[10px] text-gs-text-tertiary mt-0.5">
                        {isAm ? "መጨረሻ የገባበት፦ " : "Last sign in: "}
                        {acc.last_sign_in_at
                          ? formatDateTime(acc.last_sign_in_at)
                          : isAm
                            ? "ገና አልገባም"
                            : "Never signed in"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectForUpdate(acc)}
                      className="h-8 px-3 rounded-lg border border-gs-border bg-gs-surface hover:bg-[#E8F4FC] text-[11px] font-medium text-[#005894] inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{isAm ? "አርም / የይለፍ ቃል ቀይር" : "Edit / Reset Password"}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Provision / Update Form */}
          <form
            onSubmit={handleSubmit}
            className="pt-4 border-t border-gs-border space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-gs-text-primary flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-[#0077BE]" />
                <span>
                  {isEditingExisting
                    ? isAm
                      ? "የአስተዳዳሪ መለያ አዘምን"
                      : "Update Administrator Account"
                    : isAm
                      ? "አዲስ ዋና አስተዳዳሪ ፍጠር"
                      : "Create New Super Admin"}
                </span>
              </h4>
              {isEditingExisting && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] text-[#0077BE] hover:underline cursor-pointer"
                >
                  {isAm ? "ወደ አዲስ መፍጠር ተመለስ" : "Switch to create new"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <VoiceFieldLabel
                  label={isAm ? "ሙሉ ስም *" : "Full Name *"}
                  labelClassName="block text-[11px] font-medium text-gs-text-secondary"
                  {...voiceLabelProps("adminFullName", setFullName, submitting)}
                />
                <input
                  type="text"
                  required
                  {...voiceFieldProps(
                    "adminFullName",
                    fullName,
                    setFullName,
                    "w-full h-9 px-3 rounded-lg bg-gs-elevated border border-gs-border text-xs text-gs-text-primary focus:border-[#0077BE] outline-none"
                  )}
                  placeholder={isAm ? "ምሳሌ፦ የሴቶች ክንፍ ዋና አስተዳዳሪ" : "e.g. Women's Wing Director"}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gs-text-secondary mb-1">
                  {isAm ? "ኢሜይል *" : "Email Address *"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={isEditingExisting}
                  placeholder="newadmin@akaki-women.et"
                  className={`w-full h-9 px-3 rounded-lg border border-gs-border text-xs text-gs-text-primary focus:border-[#0077BE] outline-none ${
                    isEditingExisting ? "bg-slate-100" : "bg-gs-elevated"
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gs-text-secondary mb-1">
                  {isAm ? "ሚና (Role)" : "Role"}
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as "SUPER_ADMIN" | "ADMIN")
                  }
                  className="w-full h-9 px-3 rounded-lg bg-gs-elevated border border-gs-border text-xs text-gs-text-primary focus:border-[#0077BE] outline-none"
                >
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gs-text-secondary mb-1">
                  {isEditingExisting
                    ? isAm
                      ? "አዲስ የይለፍ ቃል (አማራጭ፣ ቢያንስ 8 ፊደል)"
                      : "New Password (optional, min 8 chars)"
                    : isAm
                      ? "የይለፍ ቃል * (ቢያንስ 8 ፊደል)"
                      : "Password * (min 8 chars)"}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={!isEditingExisting}
                    minLength={isEditingExisting && !password ? undefined : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-9 pl-3 pr-9 rounded-lg bg-gs-elevated border border-gs-border text-xs text-gs-text-primary focus:border-[#0077BE] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gs-text-tertiary hover:text-gs-text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-lg bg-[#0077BE] hover:bg-[#005F99] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                <span>
                  {isEditingExisting
                    ? isAm
                      ? "መለያ አዘምን"
                      : "Save Changes"
                    : isAm
                      ? "ዋና አስተዳዳሪ ፍጠር"
                      : "Create Super Admin"}
                </span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
