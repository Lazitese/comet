"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeSlash, LockKey } from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

export default function LoginPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const [identifier, setIdentifier] = useState("Admin");
  const [password, setPassword] = useState("••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const t = {
    AM: {
      title: "ኮሜት (COMET)",
      subtitle: "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ",
      tagline: "የስብሰባ እና ተሳትፎ መከታተያ ቴክኖሎጂ",
      idLabel: "ኢሜይል ወይም የተጠቃሚ ስም",
      idPlaceholder: "admin@comet.et",
      pwdLabel: "የይለፍ ቃል",
      forgotPwd: "የይለፍ ቃል ረስተዋል?",
      submit: "ይግቡ",
      submitting: "በመግባት ላይ...",
      success: "ወደ ዳሽቦርድ በመግባት ላይ...",
      failed: "መግባት አልተቻለም።",
      forgotNotice: "እባክዎ የስርዓት አስተዳዳሪውን ያነጋግሩ።",
    },
    EN: {
      title: "COMET",
      subtitle: "Prosperity Party Akaki Kality Sub-City Women's Wing",
      tagline: "Coordination & Meeting Execution Technology",
      idLabel: "Email or ID",
      idPlaceholder: "admin@comet.et",
      pwdLabel: "Password",
      forgotPwd: "Forgot password?",
      submit: "Sign in",
      submitting: "Signing in...",
      success: "Authenticated. Redirecting...",
      failed: "Authentication failed. Please verify credentials.",
      forgotNotice: "Contact your system administrator for password reset.",
    },
  }[language];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 350));
      router.push("/admin/dashboard");
      toast.success(t.success);
    } catch {
      toast.error(t.failed);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-center items-center p-6 bg-gs-bg font-sans">
      {/* Language Switcher */}
      <div className="absolute top-8 right-8 z-20">
        <div className="flex items-center bg-gs-surface rounded-md p-0.5 border border-gs-border shadow-sm">
          <button
            onClick={() => setLanguage("EN")}
            className={`px-3 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
              language === "EN" 
                ? "bg-gs-bg text-gs-blue shadow-sm" 
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage("AM")}
            className={`px-3 py-1 text-[11px] font-semibold rounded-sm transition-colors font-hibur ${
              language === "AM" 
                ? "bg-gs-bg text-gs-blue shadow-sm" 
                : "text-gs-text-tertiary hover:text-gs-text-secondary"
            }`}
          >
            አማ
          </button>
        </div>
      </div>

      {/* Login Form */}
      <div className="w-full max-w-[390px] z-10">
        <div className="bg-gs-surface border border-gs-border rounded-xl p-8 sm:p-10 shadow-sm">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white p-1 border border-gs-border/80 shadow-xs flex items-center justify-center">
              <Image
                src="/images/prosperity-party-seeklogo.png"
                alt="Prosperity Party - COMET"
                width={60}
                height={60}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <h1 className="text-2xl font-black text-gs-blue font-benaiah tracking-tight">
              {t.title}
            </h1>
            <p className="text-[12px] font-semibold text-gs-blue-secondary mt-1 leading-snug">
              {t.subtitle}
            </p>
            <p className="text-[11px] text-gs-text-secondary mt-1 font-medium">
              {t.tagline}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
                {t.idLabel}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t.idPlaceholder}
                className="w-full h-10 px-3 text-[13px] bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:bg-gs-surface focus:ring-2 focus:ring-gs-blue/10 transition-all outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-gs-text-secondary uppercase tracking-wider">
                  {t.pwdLabel}
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-3 pr-10 text-[13px] bg-gs-bg text-gs-text-primary rounded-md border border-gs-border focus:border-gs-blue/40 focus:bg-gs-surface focus:ring-2 focus:ring-gs-blue/10 transition-all outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gs-text-tertiary hover:text-gs-text-secondary transition-colors"
                >
                  {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 mt-2 bg-gs-blue text-white text-[13px] font-semibold rounded-md hover:bg-gs-blue-hover focus:ring-4 focus:ring-gs-blue/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  {t.submitting}
                </>
              ) : (
                <>
                  <LockKey size={16} weight="bold" />
                  {t.submit}
                </>
              )}
            </button>
          </form>
        </div>
        
        <div className="text-center mt-6">
          <button 
            className="text-[12px] text-gs-text-tertiary hover:text-gs-text-secondary transition-colors"
            onClick={() => toast.info(t.forgotNotice)}
          >
            {t.forgotPwd}
          </button>
        </div>
      </div>
    </div>
  );
}
