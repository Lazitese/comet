"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  CaretDown,
  CalendarDots,
  UsersThree,
  ShieldCheck,
  CheckCircle,
  ArrowUpRight,
  ChartBar,
  CalendarCheck,
  Fingerprint,
  MapPin,
  Users,
} from "@phosphor-icons/react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { useLanguage } from "@/contexts/language-context";
import {
  formatEthiopianDate,
  formatEthiopianMonthYear,
} from "@/lib/ethiopian-date";

export interface GroupQuota {
  id: string;
  name: string;
  fullName: string;
  expected: number;
  completed: number;
  pending: number;
  compliance: number;
}

export interface WeekDist {
  week: string;
  scheduled: number;
  completed: number;
}

interface DashboardHeaderProps {
  stats: {
    expected: number;
    completed: number;
    missed: number;
    unrecorded: number;
    meetingCompliancePercent: string | number;
    attendanceCompliancePercent: string | number;
    totalVerified: number;
    totalGroups?: number;
    totalMembers?: number;
    groupQuotas?: GroupQuota[];
    weekDistribution?: WeekDist[];
    schedules?: any[];
    enrollmentCount?: number;
  };
}

export function DashboardHeader({ stats }: DashboardHeaderProps) {
  const { t, language } = useLanguage();
  const ethLang = language === "AM" ? "am" : "en";
  const [mounted, setMounted] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const total = stats.expected || 0;
  const completed = stats.completed || 0;
  const pending = Math.max(0, total - completed);
  const completedPct = total > 0 ? (completed / total) * 100 : 0;

  // Calculate per-group average from real data
  const totalGroups = stats.totalGroups || 0;
  const perGroupAvg = totalGroups > 0 ? Math.round(total / totalGroups) : 0;

  // Real Group Quotas from Database
  const groupQuotasData = useMemo(() => {
    if (stats.groupQuotas && stats.groupQuotas.length > 0) {
      return stats.groupQuotas;
    }
    return [];
  }, [stats.groupQuotas]);

  // Real Weekly Occurrence Pipeline
  const weeklyCadenceData = useMemo(() => {
    if (stats.weekDistribution && stats.weekDistribution.length > 0) {
      return stats.weekDistribution;
    }
    return [];
  }, [stats.weekDistribution]);

  // Enrollment readiness ratio from real data
  const enrolledCount = stats.enrollmentCount || 0;
  const totalMembers = stats.totalMembers || 0;
  const enrollmentPct =
    totalMembers > 0 ? Math.round((enrolledCount / totalMembers) * 100) : 0;

  // Donut data for overview
  const donutData = useMemo(() => {
    if (total === 0) return [{ name: "none", value: 1, color: "#D9D9D6" }];
    const result = [];
    if (completed > 0)
      result.push({ name: "completed", value: completed, color: "#2D9D78" });
    if (pending > 0)
      result.push({ name: "pending", value: pending, color: "#1783C1" });
    return result;
  }, [total, completed, pending]);

  // Group color palette (deterministic)
  const groupColors = ["#0077BE", "#005894", "#2D9D78", "#C4880D", "#0086D1"];

  // Custom Tooltip for Group Quotas
  const CustomGroupTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-gs-surface/95 backdrop-blur-sm border border-gs-border shadow-xl rounded-xl p-3 text-[12px] min-w-[170px]">
          <div className="font-bold text-gs-blue text-[13px] mb-1.5 pb-1 border-b border-gs-border/50">
            {data.fullName || data.name}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-gs-text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gs-blue-secondary" />
                {t("dashboard.overview.scheduled_label")}:
              </span>
              <span className="font-bold text-gs-text-primary">
                {data.expected}
              </span>
            </div>
            <div className="flex items-center justify-between text-gs-text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-gs-success" />
                {t("dashboard.overview.completed_label")}:
              </span>
              <span className="font-bold text-gs-text-primary">
                {data.completed}
              </span>
            </div>
            <div className="flex items-center justify-between text-gs-text-secondary pt-1 border-t border-gs-border/40 text-[11px]">
              <span>{t("dashboard.overview.upcoming_pending")}:</span>
              <span className="text-gs-blue font-semibold">{data.pending}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Weekly Cadence
  const CustomWeekTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-gs-surface/95 backdrop-blur-sm border border-gs-border shadow-xl rounded-xl p-3 text-[12px] min-w-[160px]">
          <div className="font-mono text-gs-text-tertiary uppercase text-[10px] tracking-wider mb-1">
            {data.week}
          </div>
          <div className="text-base font-bold text-gs-blue mb-1">
            {data.scheduled}{" "}
            <span className="text-[12px] font-medium text-gs-text-secondary">
              {t("dashboard.performance.meetings").toLowerCase()}
            </span>
          </div>
          <div className="text-[11px] text-gs-text-secondary flex items-center justify-between pt-1 border-t border-gs-border/40">
            <span>{t("dashboard.hero.completed")}:</span>
            <span className="font-semibold text-gs-success">
              {data.completed}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="pb-10 border-b border-gs-border mb-10">
      {/* 1. TOP EXECUTIVE APP BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
        <div>
          {/* Breadcrumb / Telemetry Pulse */}
          <div className="flex items-center gap-2.5 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-gs-blue/10 text-gs-blue border border-gs-blue/20">
              <span className="w-1.5 h-1.5 rounded-full bg-gs-blue animate-pulse" />
              {t("dashboard.overview.badge")}
            </span>
            <span className="text-gs-border">·</span>
            <span
              className="text-gs-text-secondary text-[12px] font-medium font-mono"
              suppressHydrationWarning
            >
              {formatEthiopianDate(new Date(), {
                lang: ethLang,
                showWeekday: true,
                includeEra: true,
              })}
            </span>
          </div>

          <h1 className="text-2xl lg:text-3xl font-bold text-gs-blue tracking-tight font-benaiah">
            {t("dashboard.hero.title")}
          </h1>
          <p className="text-gs-text-secondary text-[14px] mt-1 max-w-2xl">
            {t("dashboard.overview.subtitle")}
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
              className="flex items-center gap-2 bg-gs-blue hover:bg-gs-blue-secondary text-white px-5 py-2.5 rounded-lg font-semibold text-[13px] transition-all duration-200 shadow-sm hover:shadow active:scale-[0.98]"
            >
              <Plus size={16} weight="bold" />
              <span>{t("action.create")}</span>
              <CaretDown
                size={14}
                weight="bold"
                className={`transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-gs-surface border border-gs-border rounded-xl shadow-xl z-30 py-1.5 animate-fade-in divide-y divide-gs-border/40">
                <div className="py-1">
                  <Link
                    href="/admin/meetings"
                    className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-gs-text-primary hover:bg-gs-bg hover:text-gs-blue transition-colors"
                  >
                    <span>{t("action.create_meeting")}</span>
                    <ArrowUpRight size={14} className="text-gs-text-tertiary" />
                  </Link>
                  <Link
                    href="/admin/schedules"
                    className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-gs-text-primary hover:bg-gs-bg hover:text-gs-blue transition-colors"
                  >
                    <span>{t("action.create_schedule")}</span>
                    <ArrowUpRight size={14} className="text-gs-text-tertiary" />
                  </Link>
                </div>
                <div className="py-1">
                  <Link
                    href="/admin/groups"
                    className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-gs-text-primary hover:bg-gs-bg hover:text-gs-blue transition-colors"
                  >
                    <span>{t("action.create_group")}</span>
                    <ArrowUpRight size={14} className="text-gs-text-tertiary" />
                  </Link>
                  <Link
                    href="/admin/members"
                    className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-gs-text-primary hover:bg-gs-bg hover:text-gs-blue transition-colors"
                  >
                    <span>{t("action.create_member")}</span>
                    <ArrowUpRight size={14} className="text-gs-text-tertiary" />
                  </Link>
                </div>
                <div className="py-1">
                  <Link
                    href="/admin/settings"
                    className="flex items-center justify-between px-4 py-2 text-[13px] font-medium text-gs-text-primary hover:bg-gs-bg hover:text-gs-blue transition-colors"
                  >
                    <span>{t("action.create_leader")}</span>
                    <ArrowUpRight size={14} className="text-gs-text-tertiary" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. EXECUTIVE BENTO KPI METRICS (4 TRUTHFUL CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* CARD 1: MEETINGS THIS MONTH */}
        <div className="bg-gs-surface border border-gs-border/70 rounded-xl p-5 card-interactive stagger-1">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gs-blue/10 flex items-center justify-center text-gs-blue">
                <CalendarDots size={18} weight="bold" />
              </div>
              <span className="text-[11px] font-bold text-gs-text-secondary uppercase tracking-wider">
                {t("dashboard.overview.meetings_scheduled")}
              </span>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gs-bg border border-gs-border/50 text-gs-text-secondary">
              {t("dashboard.overview.this_month")}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <div className="text-3xl font-extrabold text-gs-blue tracking-tight">
                {total}
              </div>
              <div className="text-[12px] text-gs-text-secondary mt-1">
                {total} {t("dashboard.overview.scheduled_desc")}
              </div>
            </div>

            {/* Donut mini-chart */}
            <div className="relative w-12 h-12 flex items-center justify-center">
              {mounted ? (
                <ResponsiveContainer width={48} height={48}>
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={14}
                      outerRadius={20}
                      strokeWidth={0}
                      startAngle={90}
                      endAngle={-270}
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-12 h-12 rounded-full bg-gs-bg/60 animate-pulse" />
              )}
              <span className="absolute text-[9px] font-bold text-gs-text-primary">
                {completedPct.toFixed(0)}%
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gs-border/40 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-gs-success font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-gs-success" />
              {completed} {t("dashboard.hero.completed")}
            </span>
            <span className="inline-flex items-center gap-1.5 text-gs-blue-secondary font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-gs-blue-secondary" />
              {pending} {t("dashboard.overview.upcoming_pending")}
            </span>
          </div>
        </div>

        {/* CARD 2: GROUP CADENCE ALLOCATION — computed from real data */}
        <div className="bg-gs-surface border border-gs-border/70 rounded-xl p-5 card-interactive stagger-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gs-blue/10 flex items-center justify-center text-gs-blue">
                <CalendarCheck size={18} weight="bold" />
              </div>
              <span className="text-[11px] font-bold text-gs-text-secondary uppercase tracking-wider">
                {t("dashboard.overview.allocated_rate")}
              </span>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gs-blue/10 text-gs-blue font-semibold border border-gs-blue/20">
              {t("dashboard.overview.on_schedule")}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <div className="text-3xl font-extrabold text-gs-text-primary tracking-tight">
                {perGroupAvg}{" "}
                <span className="text-sm font-semibold text-gs-text-secondary">
                  / {t("dashboard.performance.group").toLowerCase()}
                </span>
              </div>
              <div className="text-[12px] text-gs-text-secondary mt-1">
                {totalGroups} {t("dashboard.overview.active_groups")}
              </div>
            </div>

            {/* Group avatar stack from real data */}
            <div className="flex -space-x-1.5">
              {groupQuotasData.slice(0, 4).map((g, i) => (
                <div
                  key={g.id}
                  className="w-7 h-7 rounded-full text-white flex items-center justify-center text-[10px] font-bold border-2 border-white shadow-xs"
                  style={{
                    backgroundColor: groupColors[i % groupColors.length],
                  }}
                  title={`${g.fullName} (${g.expected})`}
                >
                  {g.name.charAt(0)}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gs-border/40 flex items-center justify-between text-[11px] text-gs-text-secondary">
            <span className="inline-flex items-center gap-1 font-medium text-gs-text-primary">
              <ChartBar size={13} className="text-gs-blue" />
              <span>
                {totalGroups} {t("dashboard.overview.active_groups")} · {total}{" "}
                {t("dashboard.overview.sessions_total")}
              </span>
            </span>
          </div>
        </div>

        {/* CARD 3: ORGANIZATIONAL ACCOUNTABILITY */}
        <div className="bg-gs-surface border border-gs-border/70 rounded-xl p-5 card-interactive stagger-3">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gs-blue/10 flex items-center justify-center text-gs-blue">
                <ShieldCheck size={18} weight="bold" />
              </div>
              <span className="text-[11px] font-bold text-gs-text-secondary uppercase tracking-wider">
                {t("dashboard.overview.accountability_score")}
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gs-blue/10 text-gs-blue border border-gs-blue/20">
              {completed > 0
                ? t("status.healthy")
                : t("dashboard.overview.status_pending")}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <div className="text-3xl font-extrabold text-gs-blue tracking-tight">
                {stats.meetingCompliancePercent}%
              </div>
              <div className="text-[12px] text-gs-text-secondary mt-1">
                {completed} / {total}{" "}
                {t("dashboard.today.completed").toLowerCase()}
              </div>
            </div>
          </div>

          {/* Stacked Progress Track */}
          <div className="mt-4 pt-3 border-t border-gs-border/40">
            <div className="h-2 w-full bg-gs-bg rounded-full overflow-hidden flex border border-gs-border/40">
              {completedPct > 0 ? (
                <div
                  style={{ width: `${completedPct}%` }}
                  className="bg-gs-success transition-all duration-500"
                />
              ) : (
                <div
                  style={{ width: "100%" }}
                  className="bg-gs-blue-secondary/40"
                />
              )}
            </div>
          </div>
        </div>

        {/* CARD 4: MEMBER & ENROLLMENT READINESS — real data */}
        <div className="bg-gs-surface border border-gs-border/70 rounded-xl p-5 card-interactive stagger-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gs-success/10 flex items-center justify-center text-gs-success">
                <Users size={18} weight="bold" />
              </div>
              <span className="text-[11px] font-bold text-gs-text-secondary uppercase tracking-wider">
                {t("dashboard.overview.total_members")}
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gs-success/10 text-gs-success border border-gs-success/20">
              {totalMembers > 0
                ? t("status.healthy")
                : t("dashboard.overview.status_pending")}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <div className="text-3xl font-extrabold text-gs-text-primary tracking-tight">
                {totalMembers}
              </div>
              <div className="text-[12px] text-gs-text-secondary mt-1">
                {enrolledCount > 0
                  ? `${enrolledCount} ${t("dashboard.overview.biometric_gps").toLowerCase()}`
                  : t("dashboard.overview.readiness_status")}
              </div>
            </div>

            <div className="w-8 h-8 rounded-full bg-gs-success/10 border border-gs-success/30 flex items-center justify-center text-gs-success">
              <CheckCircle size={18} weight="bold" />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gs-border/40 flex items-center justify-between text-[11px] text-gs-text-secondary">
            <span className="inline-flex items-center gap-1 text-gs-success font-medium">
              <MapPin size={14} weight="bold" />
              <span>
                {enrolledCount > 0
                  ? `${enrollmentPct}% enrolled`
                  : `${totalMembers} ${t("dashboard.overview.total_members").toLowerCase()}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-gs-text-primary">
              {totalGroups} {t("dashboard.performance.group").toLowerCase()}s
            </span>
          </div>
        </div>
      </div>

      {/* 3. VISUAL CHARTS ROW: GROUP QUOTAS & WEEKLY CADENCE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CHART 1: GROUP MEETING ALLOCATION & QUOTAS (6 COLS) */}
        <div className="lg:col-span-6 bg-gs-surface border border-gs-border/70 rounded-xl p-6 shadow-xs card-interactive flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gs-border/40 mb-4">
              <div>
                <h3 className="text-[13px] font-bold text-gs-blue uppercase tracking-wider">
                  {t("dashboard.overview.group_quotas")}
                </h3>
                <p className="text-[11px] text-gs-text-secondary mt-0.5">
                  {t("dashboard.overview.group_quotas_desc")}
                </p>
              </div>
              <span className="text-[11px] font-mono text-gs-blue bg-gs-blue/10 px-2.5 py-1 rounded-md border border-gs-blue/20 font-semibold">
                {totalGroups} {t("dashboard.performance.group")}
              </span>
            </div>

            {/* Recharts Bar Chart: Group Allocation */}
            <div className="h-[210px] w-full relative my-2">
              {mounted && groupQuotasData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={groupQuotasData}
                    margin={{ top: 15, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{
                        fontSize: 11,
                        fill: "#73777C",
                        fontFamily: "inherit",
                      }}
                      axisLine={{ stroke: "#D9D9D6", strokeWidth: 1 }}
                      tickLine={false}
                      dy={8}
                    />
                    <YAxis
                      domain={[
                        0,
                        (dataMax: number) => Math.max(dataMax + 2, 10),
                      ]}
                      tick={{
                        fontSize: 11,
                        fill: "#73777C",
                        fontFamily: "inherit",
                      }}
                      axisLine={false}
                      tickLine={false}
                      dx={-4}
                    />
                    <RechartsTooltip content={<CustomGroupTooltip />} />
                    <Bar
                      dataKey="expected"
                      name={t("dashboard.overview.scheduled_label")}
                      fill="#1783C1"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    >
                      {groupQuotasData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={groupColors[index % groupColors.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full bg-gs-bg/60 rounded-lg flex items-center justify-center text-gs-text-tertiary text-[13px]">
                  {groupQuotasData.length === 0
                    ? t("dashboard.hero.empty.title")
                    : ""}
                </div>
              )}
            </div>
          </div>

          {/* Group Quota Breakdown Cards */}
          {groupQuotasData.length > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-4 border-t border-gs-border/40 mt-2">
              {groupQuotasData.map((g) => (
                <div
                  key={g.id}
                  className="bg-gs-bg/70 rounded-lg p-2.5 text-center border border-gs-border/40"
                >
                  <div className="text-[11px] font-bold text-gs-text-primary truncate mb-0.5">
                    {g.name}
                  </div>
                  <div className="text-base font-extrabold text-gs-blue">
                    {g.expected}{" "}
                    <span className="text-[10px] font-normal text-gs-text-secondary">
                      {t("dashboard.performance.meetings").toLowerCase()}
                    </span>
                  </div>
                  <div className="text-[10px] text-gs-success font-medium mt-0.5">
                    {g.completed} {t("dashboard.hero.completed")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CHART 2: WEEKLY OCCURRENCE TIMELINE CADENCE (6 COLS) */}
        <div className="lg:col-span-6 bg-gs-surface border border-gs-border/70 rounded-xl p-6 shadow-xs card-interactive flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gs-border/40 gap-2 mb-4">
              <div>
                <h3 className="text-[13px] font-bold text-gs-blue uppercase tracking-wider">
                  {t("dashboard.overview.timeline_cadence")}
                </h3>
                <p className="text-[11px] text-gs-text-secondary mt-0.5">
                  {t("dashboard.overview.timeline_cadence_desc")}
                </p>
              </div>

              {/* Benchmarks Pill */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-gs-blue bg-gs-blue/10 px-2.5 py-1 rounded-md border border-gs-blue/20">
                  <CalendarDots size={13} weight="bold" />
                  <span>
                    {total} {t("dashboard.overview.sessions_total")}
                  </span>
                </div>
                <div
                  className="text-[11px] font-mono text-gs-text-secondary bg-gs-bg px-2 py-1 rounded border border-gs-border/50"
                  suppressHydrationWarning
                >
                  {formatEthiopianMonthYear(new Date(), ethLang)}
                </div>
              </div>
            </div>

            {/* Recharts Bar Chart: Weekly Distribution */}
            <div className="h-[210px] w-full relative my-2">
              {mounted && weeklyCadenceData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyCadenceData}
                    margin={{ top: 15, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="week"
                      tick={{
                        fontSize: 11,
                        fill: "#73777C",
                        fontFamily: "inherit",
                      }}
                      axisLine={{ stroke: "#D9D9D6", strokeWidth: 1 }}
                      tickLine={false}
                      dy={8}
                    />
                    <YAxis
                      domain={[
                        0,
                        (dataMax: number) => Math.max(dataMax + 2, 8),
                      ]}
                      tick={{
                        fontSize: 11,
                        fill: "#73777C",
                        fontFamily: "inherit",
                      }}
                      axisLine={false}
                      tickLine={false}
                      dx={-4}
                    />
                    <RechartsTooltip content={<CustomWeekTooltip />} />
                    <Bar
                      dataKey="scheduled"
                      name={t("dashboard.overview.scheduled_label")}
                      fill="#005894"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    >
                      {weeklyCadenceData.map((entry, index) => {
                        // Highlight weeks with completions
                        const hasCompleted = entry.completed > 0;
                        return (
                          <Cell
                            key={`week-${index}`}
                            fill={
                              hasCompleted
                                ? "#2D9D78"
                                : index % 2 === 0
                                  ? "#0077BE"
                                  : "#005894"
                            }
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full bg-gs-bg/60 rounded-lg flex items-center justify-center text-gs-text-tertiary text-[13px]">
                  {weeklyCadenceData.length === 0
                    ? t("dashboard.hero.empty.title")
                    : ""}
                </div>
              )}
            </div>
          </div>

          {/* Area Chart Footer Info */}
          <div className="pt-4 border-t border-gs-border/40 mt-2 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gs-text-secondary">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-gs-blue inline-block" />
                <span className="font-medium text-gs-text-primary">
                  {t("dashboard.overview.scheduled_label")}
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-gs-success inline-block" />
                <span>{t("dashboard.overview.completed_label")}</span>
              </span>
            </div>
            <span
              className="font-mono text-[10px] text-gs-text-tertiary"
              suppressHydrationWarning
            >
              {formatEthiopianDate(new Date(), {
                lang: ethLang,
                includeEra: true,
              })}{" "}
              · {t("dashboard.overview.readiness_status")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
