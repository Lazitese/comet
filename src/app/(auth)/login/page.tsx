"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarCheck,
  ChartBar,
  Eye,
  EyeSlash,
  LockKey,
  MapPinLine,
  Microphone,
  Translate,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isAm = language === "AM";

  const t = {
    AM: {
      brand: "አቃቂ ቃሊቲ የሴቶች ክንፍ",
      sector: "ብልፅግና ፓርቲ · ክ/ከተማ የሴቶች ክንፍ ዘርፍ",
      heading: "የአስተዳዳሪ መግቢያ",
      tagline: "የአስተዳደር ኢሜይል እና የይለፍ ቃልዎን ያስገቡ",
      idLabel: "የአስተዳዳሪ ኢሜይል",
      idPlaceholder: "admin@govsync.org",
      pwdLabel: "የይለፍ ቃል",
      forgotPwd: "የይለፍ ቃል ረስተዋል?",
      submit: "ወደ ፖርታል ግባ",
      submitting: "በመግባት ላይ...",
      success: "ወደ ዳሽቦርድ በመግባት ላይ...",
      failed: "መግባት አልተቻለም። እባክዎ ኢሜይል እና የይለፍ ቃል ያረጋግጡ።",
      invalidEmail: "እባክዎ ትክክለኛ የአስተዳዳሪ ኢሜይል ያስገቡ (ምሳሌ፦ admin@govsync.org)።",
      forgotNotice: "እባክዎ የስርዓት አስተዳዳሪውን ያነጋግሩ።",
    },
    EN: {
      brand: "Akaki Kality Women's Wing",
      sector: "Prosperity Party · Sub-City Women's Wing Sector",
      heading: "Admin sign in",
      tagline: "Enter your administrator email and password",
      idLabel: "Admin email",
      idPlaceholder: "admin@govsync.org",
      pwdLabel: "Password",
      forgotPwd: "Forgot password?",
      submit: "Sign in",
      submitting: "Signing in...",
      success: "Authenticated. Redirecting...",
      failed: "Authentication failed. Please verify credentials.",
      invalidEmail: "Please enter a valid administrator email address (e.g. admin@govsync.org).",
      forgotNotice: "Contact your system administrator for password reset.",
    },
  }[language];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = identifier.trim();
    if (!trimmedId.includes("@")) {
      toast.error(t.invalidEmail);
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedId,
        password,
      });
      if (error || !data.session) {
        toast.error(error?.message || t.failed);
        return;
      }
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
      {/* Left Form Column (Desktop) / Compact Mobile Header + White Sheet */}
      <div className="flex flex-col flex-1 min-h-screen lg:justify-between lg:px-14 lg:py-8">
        {/* Mobile Compact Royal Blue Header Band (< lg) */}
        <div className="lg:hidden bg-[#005894] text-white px-5 pt-4 pb-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white p-0.5 ring-1 ring-white/30 flex items-center justify-center shrink-0 overflow-hidden">
                <Image
                  src="/images/govlogo.jpeg"
                  alt="Prosperity Party"
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-full"
                  priority
                />
              </div>
              <span className="text-sm font-medium text-white font-heading truncate">
                {t.brand}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLanguage(isAm ? "EN" : "AM")}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-white/20 bg-white/10 text-xs font-medium text-white hover:bg-white/15 transition-colors shrink-0"
            >
              <Translate size={14} weight="bold" />
              <span>{isAm ? "EN" : "አማ"}</span>
            </button>
          </div>

          <h1 className="mt-4 text-xl font-medium leading-snug text-white font-heading">
            {t.heading}
          </h1>
        </div>

        {/* Desktop Minimal Top Bar */}
        <header className="hidden lg:flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-white p-0.5 overflow-hidden shrink-0">
              <Image
                src="/images/govlogo.jpeg"
                alt="Prosperity Party"
                width={32}
                height={32}
                className="w-full h-full object-cover rounded-full"
                priority
              />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block text-[15px] font-medium tracking-tight text-slate-900 font-heading truncate">
                {t.brand}
              </span>
              <span className="block text-[11px] text-slate-500 truncate">
                {t.sector}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLanguage(isAm ? "EN" : "AM")}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-900/10 bg-white text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors shrink-0"
          >
            <Translate size={14} weight="bold" className="text-[#0077BE]" />
            <span>{isAm ? "EN" : "አማ"}</span>
          </button>
        </header>

        {/* Form Card Surface */}
        <div className="flex-1 bg-white rounded-t-[24px] lg:rounded-none -mt-3 lg:mt-0 px-5 pt-6 pb-6 sm:px-10 lg:p-0 flex flex-col justify-between lg:justify-center shadow-[0_-8px_24px_rgba(0,88,148,0.16)] lg:shadow-none">
          <main className="w-full max-w-[360px] mx-auto lg:my-auto lg:py-8">
            <div className="hidden lg:block space-y-1.5">
              <h1 className="text-[26px] font-medium tracking-tight text-slate-900 font-heading">
                {t.heading}
              </h1>
              <p className="text-sm text-slate-500">{t.tagline}</p>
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
            {t.sector}
          </footer>
        </div>

        <footer className="hidden lg:block text-center text-xs text-slate-400 pt-4">
          {t.sector}
        </footer>
      </div>

      {/* Right Solid Prosperity Royal Blue Platform Overview Panel (Desktop lg+) */}
      <div className="hidden lg:flex p-4 pl-0">
        <div className="relative w-full h-full rounded-[20px] bg-[#005894] border border-[#004878] overflow-hidden flex flex-col justify-between p-10 xl:p-11 text-white select-none">
          <svg
            aria-hidden="true"
            viewBox="0 0 320 320"
            fill="none"
            className="pointer-events-none absolute -right-16 -top-16 w-[280px] h-[280px] text-white/[0.09]"
          >
            <circle cx="160" cy="160" r="72" stroke="currentColor" strokeWidth="1" />
            <circle cx="160" cy="160" r="110" stroke="currentColor" strokeWidth="1" />
            <circle cx="160" cy="160" r="148" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="relative z-10 space-y-5 max-w-lg">
            <div className="inline-flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-1 ring-white/30 overflow-hidden shrink-0">
                <Image
                  src="/images/govlogo.jpeg"
                  alt="Prosperity Party"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover rounded-full"
                  priority
                />
              </div>
              <div className="leading-tight">
                <div className="text-xs font-medium text-white">
                  {isAm
                    ? "ብልፅግና ፓርቲ · አቃቂ ቃሊቲ ክፍለ ከተማ"
                    : "Prosperity Party · Akaki Kality Sub-City"}
                </div>
                <div className="text-[11px] text-[#FFE59A]">
                  {isAm ? "የሴቶች ክንፍ ዘርፍ" : "Women's Wing Sector"}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-[28px] xl:text-[31px] font-medium tracking-tight leading-snug font-heading">
                {isAm
                  ? "ሁሉንም ቤተሰቦችና ስብሰባዎች በአንድ ማዕከል ይምሩ"
                  : "Sub-city coordination built for verified impact"}
              </h2>
              <p className="text-sm text-sky-100/85 leading-relaxed">
                {isAm
                  ? "የብልፅግና ፓርቲ አቃቂ ቃሊቲ ክፍለ ከተማ የሴቶች ክንፍ ዘርፍ አጀንዳ፣ መገኘትና ሪፖርት መቆጣጠሪያ።"
                  : "Designed for Akaki Kality Sub-City Women's Wing Sector to publish agendas and track authentic meetings."}
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-3 my-auto py-6">
            {[
              {
                icon: CalendarCheck,
                title: isAm
                  ? "አጀንዳ፣ ሰነድና ስብሰባ ስርጭት"
                  : "Agendas & Scheduled Sessions",
                desc: isAm
                  ? "ኦፊሴላዊ አጀንዳዎችን፣ ሰነዶችንና ቀጥታ ስብሰባዎችን ወደ ሁሉም ቤተሰቦች ያስተላልፉ።"
                  : "Send discussion guides and scheduled meetings directly to Woreda family leaders.",
              },
              {
                icon: MapPinLine,
                title: isAm
                  ? "የቦታ (GPS) እና የቆይታ ሰዓት ቁጥጥር"
                  : "Venue Lock & Session Timers",
                desc: isAm
                  ? "የእያንዳንዱ ቤተሰብ ቋሚ ቦታ፣ የርቀት ፍተሻ እና ትክክለኛ የስብሰባ ቆይታ ይመዘገባሉ።"
                  : "Verify start and submission coordinates against each family's approved venue.",
              },
              {
                icon: Microphone,
                title: isAm
                  ? "የፊት ቆጠራ እና የአማርኛ ድምፅ ሪፖርት"
                  : "Headcount Proof & Voice Reports",
                desc: isAm
                  ? "የቀጥታ ካሜራ የተሳታፊዎች ቆጠራ እና በአማርኛ ድምፅ ወደ ጽሑፍ የተቀነባበሩ ሪፖርቶች።"
                  : "Inspect AI camera turnout checks paired with Amharic voice-dictated reports.",
              },
              {
                icon: ChartBar,
                title: isAm
                  ? "ወቅታዊ የወረዳና ክ/ከተማ ትንተና"
                  : "Woreda 01 – 13 Live Analytics",
                desc: isAm
                  ? "የተፈረሙ PDF ሪፖርቶችን፣ የመገኘት ምጣኔንና የኦዲት መረጃን በአንድ ቦታ ይመልከቱ።"
                  : "Track family compliance, audit trails, and printable official PDF briefs.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl bg-white/[0.07] border border-white/[0.12] px-4 py-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/15 flex items-center justify-center shrink-0 mt-0.5 text-[#FFE59A]">
                    <Icon size={18} weight="fill" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-white font-heading">
                      {item.title}
                    </div>
                    <p className="text-xs text-sky-100/80 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-sky-100/80">
            <span>
              {isAm ? "ወረዳ 01 – 13 · አቃቂ ቃሊቲ" : "Woreda 01 – 13 · Akaki Kality"}
            </span>
            <span>{isAm ? "የሴቶች ክንፍ ዘርፍ" : "Women's Wing Sector"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
