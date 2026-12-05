"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ClipboardText,
  ChatTeardropText,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
  SquaresFour,
  Translate,
  UsersFour,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

export default function LoginPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const [identifier, setIdentifier] = useState("Admin");
  const [password, setPassword] = useState("••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isAm = language === "AM";

  const t = {
    AM: {
      title: "ኮሜት (COMET)",
      subtitle: "የብልጽግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ",
      tagline: "የዋና አስተዳዳሪ እና አስተባባሪዎች መቆጣጠሪያ ፖርታል",
      idLabel: "ኢሜይል ወይም የተጠቃሚ ስም",
      idPlaceholder: "admin@comet.et",
      pwdLabel: "የይለፍ ቃል",
      forgotPwd: "የይለፍ ቃል ረስተዋል?",
      submit: "ወደ ፖርታል ግባ",
      submitting: "በመግባት ላይ...",
      success: "ወደ ዳሽቦርድ በመግባት ላይ...",
      failed: "መግባት አልተቻለም።",
      forgotNotice: "እባክዎ የስርዓት አስተዳዳሪውን ያነጋግሩ።",
    },
    EN: {
      title: "COMET",
      subtitle: "Akaki Kality Sub-City Women's Wing",
      tagline: "Super Admin & Coordinator Command Portal",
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
    <div className="min-h-screen bg-[#005894] lg:bg-white flex flex-col lg:grid lg:grid-cols-2 font-sans">
      {/* Left Form Column (Desktop) / Stacked Mobile Header + White Sheet */}
      <div className="flex flex-col flex-1 min-h-screen lg:justify-between lg:px-14 lg:py-8">
        {/* Mobile Brand Royal Blue Header Band (< lg) */}
        <div className="lg:hidden bg-[#005894] text-white px-5 pt-5 pb-9">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                <Image
                  src="/images/comet-logo.png"
                  alt="COMET"
                  width={28}
                  height={28}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
              <div className="leading-tight">
                <span className="block text-base font-medium font-heading">
                  COMET Admin
                </span>
                <span className="block text-[11px] text-sky-100/80">
                  {isAm ? "ዋና አስተዳዳሪ ፖርታል" : "Super Admin Console"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLanguage(isAm ? "EN" : "AM")}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/20 bg-white/10 text-xs font-medium text-white hover:bg-white/15 transition-colors"
            >
              <Translate size={14} weight="bold" />
              <span>{isAm ? "EN" : "አማ"}</span>
            </button>
          </div>

          <div className="mt-6 space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0086D1] border border-white/15 text-[11px] text-sky-50">
              <span>{t.subtitle}</span>
            </div>
            <h1 className="text-[22px] font-medium leading-snug text-white font-heading">
              {t.title}
            </h1>
            <p className="text-xs text-sky-100/85 leading-relaxed">{t.tagline}</p>
          </div>
        </div>

        {/* Desktop Minimal Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Image
              src="/images/comet-logo.png"
              alt="COMET Logo"
              width={28}
              height={28}
              className="w-7 h-7 object-contain"
              priority
            />
            <span className="text-[19px] font-medium tracking-tight text-slate-900 font-heading">
              COMET Admin
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLanguage(isAm ? "EN" : "AM")}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-900/10 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <Translate size={14} weight="bold" className="text-[#0077BE]" />
            <span>{isAm ? "EN" : "አማ"}</span>
          </button>
        </header>

        {/* Form Card Surface */}
        <div className="flex-1 bg-white rounded-t-[24px] lg:rounded-none -mt-4 lg:mt-0 px-5 pt-6 pb-6 sm:px-10 lg:p-0 flex flex-col justify-between lg:justify-center shadow-[0_-8px_24px_rgba(0,88,148,0.16)] lg:shadow-none">
          <main className="w-full max-w-[360px] mx-auto lg:my-auto lg:py-8">
            <div className="hidden lg:block space-y-1.5">
              <h1 className="text-[26px] font-medium tracking-tight text-slate-900 font-heading">
                {t.title}
              </h1>
              <p className="text-sm text-slate-500">{t.tagline}</p>
            </div>

            <div className="lg:hidden flex items-center justify-between pb-3 mb-4 border-b border-slate-900/[0.06]">
              <span className="text-sm font-medium text-slate-900">
                {isAm ? "የአስተዳዳሪ መግቢያ" : "Administrator credentials"}
              </span>
              <span className="text-[11px] font-medium text-[#005F99] bg-[#E8F4FC] px-2 py-0.5 rounded">
                {isAm ? "ክ/ከተማ" : "Sub-City"}
              </span>
            </div>

            <form onSubmit={handleLogin} className="lg:mt-7 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[13px] font-medium text-slate-700">
                  {t.idLabel}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t.idPlaceholder}
                  className="w-full h-11 px-3.5 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white focus:ring-2 focus:ring-[#0077BE]/15 transition-colors outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[13px] font-medium text-slate-700">
                    {t.pwdLabel}
                  </label>
                  <button
                    type="button"
                    className="text-xs font-medium text-[#0077BE] hover:underline"
                    onClick={() => toast.info(t.forgotNotice)}
                  >
                    {t.forgotPwd}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-3.5 pr-10 text-sm bg-[#F5F8FC] text-slate-900 rounded-lg border border-slate-900/12 focus:border-[#0077BE] focus:bg-white focus:ring-2 focus:ring-[#0077BE]/15 transition-colors outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    aria-label="Toggle password"
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 mt-2 bg-[#0077BE] hover:bg-[#005F99] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                    <span>{t.submitting}</span>
                  </>
                ) : (
                  <>
                    <LockKey size={16} weight="bold" />
                    <span>{t.submit}</span>
                  </>
                )}
              </button>
            </form>
          </main>

          <footer className="text-center text-xs text-slate-400 pt-6 lg:hidden">
            {t.subtitle}
          </footer>
        </div>

        <footer className="hidden lg:block text-center text-xs text-slate-400 pt-4">
          {t.subtitle}
        </footer>
      </div>

      {/* Right Solid Prosperity Royal Blue Command Showcase (Desktop lg+) */}
      <div className="hidden lg:flex p-4 pl-0">
        <div className="relative w-full h-full rounded-[20px] bg-[#005894] border border-[#004878] overflow-hidden flex flex-col justify-between p-10 xl:p-11 text-white select-none">
          <div className="space-y-4 max-w-md">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0086D1] border border-white/15 text-xs font-medium text-sky-50">
              <ShieldCheck size={14} weight="fill" className="text-[#F5C451]" />
              <span>{t.subtitle}</span>
            </span>
            <h2 className="text-[28px] xl:text-[32px] font-medium tracking-tight leading-snug font-heading">
              {isAm
                ? "ሁሉንም የብልጽግና ቤተሰቦች እና የውይይት አጀንዳዎች በአንድ ማዕከል ይቆጣጠሩ"
                : "Executive oversight for sub-city families, topics, and official reports"}
            </h2>
          </div>

          {/* Executive Console Architecture Preview */}
          <div className="bg-white text-slate-900 rounded-2xl border border-white/20 overflow-hidden shadow-[0_28px_60px_-12px_rgba(0,42,74,0.5)] mt-8">
            <div className="flex min-h-[300px]">
              <div className="w-[156px] bg-[#005894] text-white p-3.5 space-y-2 border-r border-white/15 shrink-0">
                <div className="text-xs font-medium px-2 pb-2 border-b border-white/15">
                  COMET Admin
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#0086D1] text-xs font-medium">
                  <SquaresFour size={13} weight="fill" />
                  <span>Overview</span>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-sky-100/80">
                  <UsersFour size={13} />
                  <span>Families</span>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-sky-100/80">
                  <ClipboardText size={13} />
                  <span>Reports</span>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-sky-100/80">
                  <ChatTeardropText size={13} />
                  <span>Topics</span>
                </div>
              </div>

              <div className="flex-1 bg-[#F5F8FC] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-900">
                    Sub-City Command Center
                  </span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#E8F4FC] text-[#005F99]">
                    Woreda 01 – 13
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white rounded-lg border border-slate-900/[0.08] p-3">
                    <div className="text-[10px] text-slate-500">
                      Topic Briefing Docs
                    </div>
                    <div className="text-sm font-medium text-[#0077BE] mt-0.5">
                      PDF &amp; Word Ready
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-900/[0.08] p-3">
                    <div className="text-[10px] text-slate-500">
                      Live Attendance
                    </div>
                    <div className="text-sm font-medium text-emerald-700 mt-0.5 tabular-nums">
                      QR + PIN + AI Proof
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-slate-900/[0.08] p-3 space-y-2">
                  <div className="text-[11px] font-medium text-slate-900">
                    Recent Family Reports
                  </div>
                  <div className="divide-y divide-slate-100 text-[10px] text-slate-600">
                    <div className="py-1.5 flex items-center justify-between">
                      <span>Woreda 09 · Family Circle</span>
                      <span className="text-emerald-700 font-medium">
                        Submitted
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span>Woreda 04 · Women&apos;s Wing</span>
                      <span className="text-emerald-700 font-medium">
                        Submitted
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
