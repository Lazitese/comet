"use client";

import Link from "next/link";
import {
  CaretRight,
  ShieldCheck,
  Fingerprint,
  MapPin,
  Users,
} from "@phosphor-icons/react";
import { useLanguage } from "@/contexts/language-context";

interface VerificationAnalyticsProps {
  stats: {
    totalVerifications: number;
    totalEnrollments: number;
    totalAttendanceRecords: number;
    totalMembers: number;
    totalGroups: number;
  };
}

export function VerificationAnalytics({ stats }: VerificationAnalyticsProps) {
  const { t, language } = useLanguage();

  const hasActivity =
    stats.totalVerifications > 0 || stats.totalAttendanceRecords > 0;

  return (
    <div className="w-full">
      <div className="text-[13px] text-gs-text-secondary font-medium pb-4 border-b border-gs-border uppercase tracking-widest mb-6 flex justify-between items-end">
        <span>{t("dashboard.verification.title")}</span>
      </div>

      {/* System Readiness Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-gs-bg p-4 rounded-lg border border-gs-border/60">
          <div className="flex items-center gap-2 mb-2">
            <Users size={14} weight="bold" className="text-gs-blue" />
            <div className="text-[11px] text-gs-text-secondary uppercase tracking-widest font-bold">
              {t("dashboard.overview.total_members")}
            </div>
          </div>
          <div className="text-xl font-semibold text-gs-text-primary">
            {stats.totalMembers}
          </div>
        </div>
        <div className="bg-gs-bg p-4 rounded-lg border border-gs-border/60">
          <div className="flex items-center gap-2 mb-2">
            <Fingerprint size={14} weight="bold" className="text-gs-blue" />
            <div className="text-[11px] text-gs-text-secondary uppercase tracking-widest font-bold">
              {language === "AM" ? "ምዝገባ" : "Enrollments"}
            </div>
          </div>
          <div className="text-xl font-semibold text-gs-text-primary">
            {stats.totalEnrollments}
          </div>
        </div>
        <div className="bg-gs-bg p-4 rounded-lg border border-gs-border/60">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck size={14} weight="bold" className="text-gs-success" />
            <div className="text-[11px] text-gs-text-secondary uppercase tracking-widest font-bold">
              {language === "AM" ? "ማረጋገጫዎች" : "Verifications"}
            </div>
          </div>
          <div className="text-xl font-semibold text-gs-text-primary">
            {stats.totalVerifications}
          </div>
        </div>
        <div
          className={`p-4 rounded-lg border ${stats.totalAttendanceRecords > 0 ? "bg-gs-success/5 border-gs-success/20" : "bg-gs-bg border-gs-border/60"}`}
        >
          <div className="flex items-center gap-2 mb-2">
            <MapPin
              size={14}
              weight="bold"
              className={
                stats.totalAttendanceRecords > 0
                  ? "text-gs-success"
                  : "text-gs-text-tertiary"
              }
            />
            <div className="text-[11px] text-gs-text-secondary uppercase tracking-widest font-bold">
              {language === "AM" ? "የመገኘት መዝገብ" : "Attendance Records"}
            </div>
          </div>
          <div className="text-xl font-semibold text-gs-text-primary">
            {stats.totalAttendanceRecords}
          </div>
        </div>
      </div>

      {/* Verification Pipeline Status */}
      <div className="mb-6">
        <div className="flex items-center justify-between bg-gs-bg rounded-lg border border-gs-border/60 p-4">
          <div className="flex flex-col items-center text-center flex-1">
            <div className="text-[10px] font-bold text-gs-text-secondary uppercase tracking-widest mb-1">
              {t("dashboard.verification.check_in")}
            </div>
            <div className="text-lg font-semibold text-gs-text-primary">
              {stats.totalAttendanceRecords}
            </div>
          </div>

          <div className="flex justify-center px-1">
            <CaretRight size={16} className="text-gs-border" />
          </div>

          <div className="flex flex-col items-center text-center flex-1">
            <div className="text-[10px] font-bold text-gs-text-secondary uppercase tracking-widest mb-1">
              GPS
            </div>
            <div className="text-lg font-semibold text-gs-text-primary">
              {stats.totalVerifications}
            </div>
          </div>

          <div className="flex justify-center px-1">
            <CaretRight size={16} className="text-gs-border" />
          </div>

          <div className="flex flex-col items-center text-center flex-1">
            <div className="text-[10px] font-bold text-gs-text-secondary uppercase tracking-widest mb-1">
              {language === "AM" ? "ባዮ" : "BIO"}
            </div>
            <div className="text-lg font-semibold text-gs-text-primary">
              {stats.totalEnrollments}
            </div>
          </div>

          <div className="flex justify-center px-1">
            <CaretRight size={16} className="text-gs-border" />
          </div>

          <div className="flex flex-col items-center text-center flex-1">
            <div className="text-[10px] font-bold text-gs-blue uppercase tracking-widest mb-1">
              {language === "AM" ? "ተረጋግጧል" : "VERIFIED"}
            </div>
            <div className="text-lg font-semibold text-gs-blue">
              {stats.totalAttendanceRecords}
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      {!hasActivity ? (
        <div className="bg-gs-bg/70 border border-gs-border/40 rounded-lg p-5 text-center">
          <div className="w-10 h-10 rounded-full bg-gs-blue/10 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck size={20} weight="bold" className="text-gs-blue" />
          </div>
          <h3 className="text-[13px] font-semibold text-gs-text-primary mb-1">
            {language === "AM" ? "ስርዓቱ ዝግጁ ነው" : "System Ready"}
          </h3>
          <p className="text-[12px] text-gs-text-secondary max-w-xs mx-auto">
            {language === "AM"
              ? "የማረጋገጫ ስርዓቱ ዝግጁ ነው። ስብሰባዎች ሲጀምሩ የጂፒኤስ እና ባዮሜትሪክ ማረጋገጫ ይጀምራል።"
              : "Verification pipeline is configured and ready. GPS & biometric validation will activate when meetings begin."}
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-gs-success font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-gs-success" />
              GPS Ready
            </span>
            <span className="flex items-center gap-1.5 text-gs-success font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-gs-success" />
              {language === "AM" ? "ባዮሜትሪክ ዝግጁ" : "Biometrics Ready"}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-gs-success/5 border border-gs-success/20 rounded-lg p-4">
          <div className="flex items-center gap-2 text-[13px] text-gs-success font-semibold">
            <ShieldCheck size={16} weight="bold" />
            {language === "AM"
              ? "ማረጋገጫ ስርዓቱ በመስራት ላይ"
              : "Verification Pipeline Active"}
          </div>
          <p className="text-[12px] text-gs-text-secondary mt-1">
            {language === "AM"
              ? `${stats.totalVerifications} ማረጋገጫዎች ተካሂደዋል።`
              : `${stats.totalVerifications} verifications processed.`}
          </p>
        </div>
      )}
    </div>
  );
}
