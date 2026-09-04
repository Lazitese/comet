"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useState<"am" | "en">("en");
  const [identifier, setIdentifier] = useState("Admin");
  const [password, setPassword] = useState("••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isAm = lang === "am";

  const t = {
    am: {
      title: "እንኳን ደህና መጡ",
      subtitle: "ወደ ዳሽቦርዱ ለመግባት መረጃዎን ያስገቡ",
      idLabel: "ኢሜይል ወይም የተጠቃሚ ስም",
      idPlaceholder: "admin@govsync.org",
      pwdLabel: "የይለፍ ቃል",
      forgotPwd: "የይለፍ ቃል ረስተዋል?",
      submit: "ይግቡ",
      submitting: "በመግባት ላይ...",
      success: "ወደ ዳሽቦርድ በመግባት ላይ...",
      failed: "መግባት አልተቻለም።",
      forgotNotice: "እባክዎ የስርዓት አስተዳዳሪውን ያነጋግሩ።",
    },
    en: {
      title: "Sign in",
      subtitle: "Enter your credentials to access the admin console",
      idLabel: "Email or Username",
      idPlaceholder: "admin@govsync.org",
      pwdLabel: "Password",
      forgotPwd: "Forgot password?",
      submit: "Sign In",
      submitting: "Signing in...",
      success: "Authenticated. Redirecting...",
      failed: "Authentication failed. Please verify credentials.",
      forgotNotice: "Contact your system administrator for password reset.",
    },
  }[lang];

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

  const applyCredentials = (id: string, pwd: string = "password123") => {
    setIdentifier(id);
    setPassword(pwd);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-center items-center p-4 sm:p-6">
      {/* Language Switcher */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-20">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-gs-surface border border-gs-border">
          <button
            type="button"
            onClick={() => setLang("am")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              isAm
                ? "bg-gs-elevated text-gs-text-primary"
                : "text-gs-text-secondary hover:text-gs-text-primary"
            }`}
          >
            አማርኛ
          </button>
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              !isAm
                ? "bg-gs-elevated text-gs-text-primary"
                : "text-gs-text-secondary hover:text-gs-text-primary"
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Login Form */}
      <div className="w-full max-w-[400px] z-10">
        <div className="bg-gs-surface border border-gs-border rounded-xl p-7 sm:p-8">
          {/* Brand */}
          <div className="flex flex-col items-center mb-7">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gs-border mb-4">
              <Image
                src="/images/prosperity-party-logo.jpg"
                alt="GovSync"
                width={48}
                height={48}
                className="w-full h-full object-cover"
                priority
              />
            </div>
            <span className="text-xs font-semibold text-gs-text-secondary tracking-widest uppercase mb-1">
              GovSync
            </span>
            <h1 className="text-xl font-semibold text-gs-text-primary tracking-tight">
              {t.title}
            </h1>
            <p className="text-xs text-gs-text-secondary mt-1">
              {t.subtitle}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="identifier"
                className="text-xs font-medium text-gs-text-secondary block"
              >
                {t.idLabel}
              </label>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t.idPlaceholder}
                required
                className="w-full h-10 px-3.5 rounded-lg bg-gs-elevated text-sm text-gs-text-primary placeholder:text-gs-text-tertiary border border-gs-border focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20 transition-all duration-150 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-gs-text-secondary"
                >
                  {t.pwdLabel}
                </label>
                <button
                  type="button"
                  onClick={() => toast.info(t.forgotNotice)}
                  className="text-[11px] text-gs-text-tertiary hover:text-gs-blue transition-colors"
                >
                  {t.forgotPwd}
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full h-10 px-3.5 pr-10 rounded-lg bg-gs-elevated text-sm text-gs-text-primary placeholder:text-gs-text-tertiary border border-gs-border focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20 transition-all duration-150 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gs-text-tertiary hover:text-gs-text-secondary transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 mt-2 rounded-lg bg-gs-blue hover:bg-gs-blue-hover text-white font-medium text-sm transition-all duration-150 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>{t.submitting}</span>
                </>
              ) : (
                <span>{t.submit}</span>
              )}
            </button>
          </form>
        </div>

        {/* Dev Quick Fill */}
        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center gap-2 text-[11px] text-gs-text-tertiary">
            <span>Quick fill:</span>
            <button
              type="button"
              onClick={() => applyCredentials("admin@govsync.org", "password123")}
              className="px-2.5 py-1 rounded-md bg-gs-surface hover:bg-gs-elevated border border-gs-border text-gs-text-secondary hover:text-gs-text-primary transition-all"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => applyCredentials("coordinator@govsync.org", "password123")}
              className="px-2.5 py-1 rounded-md bg-gs-surface hover:bg-gs-elevated border border-gs-border text-gs-text-secondary hover:text-gs-text-primary transition-all"
            >
              Coordinator
            </button>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] text-gs-text-tertiary">
            <Lock className="w-3 h-3" strokeWidth={1.5} />
            <span>Secure institutional access</span>
          </div>
        </div>
      </div>
    </div>
  );
}
