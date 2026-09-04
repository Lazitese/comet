import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Plus, ArrowRight } from "lucide-react";
import { formatTimeCompact, formatDateCompact, formatRelativeTime } from "@/lib/utils";
import { AnalyticsCharts } from "@/components/admin/analytics-charts";
import { format, isToday, isTomorrow } from "date-fns";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [
    { count: totalGroups },
    { count: totalMembers },
    { data: complianceSummary },
    { data: activeMeetings },
    { data: todayOccurrences },
    { data: upcomingOccurrences },
    { data: recentAudits },
  ] = await Promise.all([
    supabase.from("groups").select("*", { count: "exact", head: true }).eq("status", "ACTIVE"),
    supabase.from("members").select("*", { count: "exact", head: true }).eq("status", "ACTIVE"),
    supabase.from("v_group_compliance_summary").select("*"),
    supabase
      .from("meetings")
      .select(`
        id, title, status, actual_start_at,
        group:groups (name),
        attendance_records (id, status),
        meeting_participants (id)
      `)
      .in("status", ["ACTIVE", "CHECKOUT_PENDING"])
      .order("created_at", { ascending: false }),
    supabase
      .from("meeting_occurrences")
      .select(`
        id, expected_start_at, status,
        group:groups (id, name),
        schedule:meeting_schedules (title)
      `)
      .gte("expected_start_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString())
      .lte("expected_start_at", new Date(new Date().setHours(23, 59, 59, 999)).toISOString())
      .order("expected_start_at", { ascending: true }),
    supabase
      .from("meeting_occurrences")
      .select(`
        id, expected_start_at, status,
        group:groups (id, name),
        schedule:meeting_schedules (title)
      `)
      .in("status", ["DUE", "UPCOMING"])
      .order("expected_start_at", { ascending: true })
      .limit(8),
    supabase
      .from("audit_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  // Compute metrics from real data
  let totalExpected = 0;
  let totalCompleted = 0;
  let totalUnrecorded = 0;
  let overallCompliance = 0;
  let groupsNeedingAttention = 0;

  if (complianceSummary && complianceSummary.length > 0) {
    totalExpected = complianceSummary.reduce((a, c) => a + (c.total_expected_meetings || 0), 0);
    totalCompleted = complianceSummary.reduce((a, c) => a + (c.completed_meetings || 0), 0);
    totalUnrecorded = complianceSummary.reduce((a, c) => a + (c.unrecorded_meetings || 0), 0);
    overallCompliance = totalExpected > 0 ? Math.round((totalCompleted / totalExpected) * 100) : 0;
    groupsNeedingAttention = complianceSummary.filter(
      (g) => (g.unrecorded_meetings || 0) > 0 || (g.compliance_percentage || 0) < 75
    ).length;
  }

  const todayCount = todayOccurrences?.length || 0;
  const activeCount = activeMeetings?.length || 0;
  const completedToday = todayOccurrences?.filter((o) => o.status === "COMPLETED").length || 0;
  const upcomingToday = todayOccurrences?.filter((o) => o.status === "UPCOMING" || o.status === "DUE").length || 0;

  const currentDate = format(new Date(), "EEEE, MMMM d, yyyy");

  // Group upcoming by day
  const groupedUpcoming: Record<string, typeof upcomingOccurrences> = {};
  upcomingOccurrences?.forEach((occ) => {
    const d = new Date(occ.expected_start_at);
    let label = format(d, "EEEE, MMM d");
    if (isToday(d)) label = "Today";
    else if (isTomorrow(d)) label = "Tomorrow";
    if (!groupedUpcoming[label]) groupedUpcoming[label] = [];
    groupedUpcoming[label]!.push(occ);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header — section, not card */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight flex items-baseline gap-2.5">
            Overview
            <span className="text-sm font-normal text-gs-text-secondary font-hibur tracking-normal">አጠቃላይ እይታ</span>
          </h1>
          <p className="text-[13px] text-gs-text-secondary mt-0.5">
            Operational status across all groups
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gs-text-tertiary hidden sm:block">
            {currentDate}
          </span>
          <Link href="/admin/meetings">
            <button className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-gs-blue hover:bg-gs-blue-hover text-white text-xs font-medium transition-all active:scale-[0.98]">
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>New Meeting</span>
            </button>
          </Link>
        </div>
      </div>

      {/* TODAY — strongest element */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
            Today
          </h2>
          <span className="text-xs text-gs-text-tertiary">
            {todayCount} scheduled · {activeCount} active · {completedToday} completed · {upcomingToday} upcoming
          </span>
        </div>

        {/* Active Meeting Banner */}
        {activeMeetings && activeMeetings.length > 0 ? (
          <div className="p-4 rounded-xl bg-gs-surface border border-gs-border border-l-2 border-l-gs-blue">
            {activeMeetings.map((meeting) => {
              const group = Array.isArray(meeting.group) ? meeting.group[0] : meeting.group;
              const totalParts = meeting.meeting_participants?.length || 0;
              const present = meeting.attendance_records?.filter(
                (a: { status: string }) => a.status === "CHECKED_IN" || a.status === "COMPLETED"
              ).length || 0;
              const pct = totalParts > 0 ? Math.round((present / totalParts) * 100) : 0;

              return (
                <div key={meeting.id} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-gs-blue animate-pulse-blue" />
                      <span className="text-[10px] font-mono font-medium text-gs-blue uppercase tracking-wider">
                        Active
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gs-text-primary truncate">
                        {group?.name} — {meeting.title}
                      </div>
                      <div className="text-xs text-gs-text-secondary">
                        Started {formatTimeCompact(meeting.actual_start_at)} · {present} / {totalParts} present
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-24">
                      <div className="flex items-center justify-between text-[10px] text-gs-text-tertiary mb-1">
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gs-elevated overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gs-blue transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={`/admin/meetings/${meeting.id}`}
                      className="text-xs text-gs-blue hover:text-blue-400 font-medium whitespace-nowrap"
                    >
                      View meeting →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-gs-surface border border-gs-border">
            <div className="text-xs text-gs-text-tertiary">
              No active meetings right now.
              {upcomingOccurrences && upcomingOccurrences.length > 0 && (
                <span className="text-gs-text-secondary">
                  {" "}Next: {(Array.isArray(upcomingOccurrences[0].group) ? upcomingOccurrences[0].group[0] : upcomingOccurrences[0].group)?.name} at {formatTimeCompact(upcomingOccurrences[0].expected_start_at)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Operational Summary Strip — no cards, typography only */}
      <div className="flex flex-wrap items-start gap-8 py-4 border-y border-gs-border">
        <div>
          <div className="text-[10px] font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-2">
            Meetings
          </div>
          <div className="flex items-baseline gap-6">
            <div>
              <span className="text-2xl font-semibold text-gs-text-primary">{totalExpected || "—"}</span>
              <span className="text-xs text-gs-text-tertiary ml-1.5">expected</span>
            </div>
            <div>
              <span className="text-2xl font-semibold text-gs-text-primary">{totalCompleted || "—"}</span>
              <span className="text-xs text-gs-text-tertiary ml-1.5">completed</span>
            </div>
            <div>
              <span className={`text-2xl font-semibold ${totalUnrecorded > 0 ? "text-gs-yellow" : "text-gs-text-primary"}`}>
                {totalUnrecorded}
              </span>
              <span className="text-xs text-gs-text-tertiary ml-1.5">unrecorded</span>
            </div>
          </div>
        </div>
        <div className="w-px h-12 bg-gs-border hidden sm:block" />
        <div>
          <div className="text-[10px] font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-2">
            Attendance
          </div>
          <div className="flex items-baseline gap-6">
            <div>
              <span className="text-2xl font-semibold text-gs-text-primary">{overallCompliance || "—"}%</span>
              <span className="text-xs text-gs-text-tertiary ml-1.5">overall</span>
            </div>
            {groupsNeedingAttention > 0 && (
              <div>
                <span className="text-2xl font-semibold text-gs-yellow">{groupsNeedingAttention}</span>
                <span className="text-xs text-gs-text-tertiary ml-1.5">groups need attention</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column (3/5) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Meeting Compliance */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
                Meeting Compliance
              </h2>
              <span className="text-xs text-gs-text-tertiary">This month</span>
            </div>
            <div className="flex items-end gap-6 mb-3">
              <span className="text-4xl font-semibold text-gs-text-primary tracking-tight">
                {overallCompliance || "—"}%
              </span>
              {overallCompliance > 0 && (
                <span className="text-xs text-gs-green font-medium mb-1.5">
                  Completion rate
                </span>
              )}
            </div>
            <div className="h-32">
              <AnalyticsCharts
                groupCompliance={complianceSummary || []}
                memberAttendance={[]}
                compact
              />
            </div>
          </div>

          {/* Group Health — dense table, no card */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
                Group Health
              </h2>
              <Link
                href="/admin/groups"
                className="text-xs text-gs-blue hover:text-blue-400 font-medium inline-flex items-center gap-1"
              >
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="rounded-lg border border-gs-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                  <tr>
                    <th className="py-2 px-3 font-medium">Group</th>
                    <th className="py-2 px-3 font-medium text-right">Meetings</th>
                    <th className="py-2 px-3 font-medium text-right">Attendance</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gs-border">
                  {complianceSummary && complianceSummary.length > 0 ? (
                    complianceSummary.map((g) => {
                      const healthy = (g.compliance_percentage || 0) >= 75 && (g.unrecorded_meetings || 0) === 0;
                      const critical = (g.compliance_percentage || 0) < 50;
                      const statusLabel = healthy ? "Healthy" : critical ? "Critical" : "Attention";
                      const statusDot = healthy
                        ? "bg-gs-green"
                        : critical
                        ? "bg-gs-red"
                        : "bg-gs-yellow";
                      const statusText = healthy
                        ? "text-gs-green"
                        : critical
                        ? "text-gs-red"
                        : "text-gs-yellow";

                      return (
                        <tr
                          key={g.group_id}
                          className="hover:bg-gs-hover transition-colors cursor-pointer"
                        >
                          <td className="py-2.5 px-3 font-medium text-gs-text-primary">
                            <Link href={`/admin/groups/${g.group_id}`} className="hover:text-gs-blue">
                              {g.group_name}
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-gs-text-secondary text-right">
                            {g.completed_meetings} / {g.total_expected_meetings}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right">
                            <span className={
                              (g.compliance_percentage || 0) >= 75
                                ? "text-gs-text-primary"
                                : (g.compliance_percentage || 0) >= 50
                                ? "text-gs-yellow"
                                : "text-gs-red"
                            }>
                              {g.compliance_percentage}%
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${statusText}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                              {statusLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-gs-text-tertiary">
                        No compliance data. Create groups and schedules to begin tracking.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Needs Attention */}
          {complianceSummary && complianceSummary.some((g) => (g.unrecorded_meetings || 0) > 0 || (g.compliance_percentage || 0) < 75) && (
            <div>
              <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
                Needs Attention
              </h2>
              <div className="space-y-1">
                {complianceSummary
                  .filter((g) => (g.unrecorded_meetings || 0) > 0 || (g.compliance_percentage || 0) < 75)
                  .map((g) => (
                    <div
                      key={g.group_id}
                      className="py-2.5 px-3 rounded-lg border-l-2 border-l-gs-yellow bg-gs-surface/50 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-medium text-gs-text-primary">
                          {g.group_name}
                        </div>
                        <div className="text-[11px] text-gs-text-tertiary mt-0.5">
                          {(g.unrecorded_meetings || 0) > 0
                            ? `${g.unrecorded_meetings} meeting${(g.unrecorded_meetings || 0) > 1 ? "s" : ""} not recorded`
                            : `Attendance at ${g.compliance_percentage}%`}
                        </div>
                      </div>
                      <Link
                        href={`/admin/groups/${g.group_id}`}
                        className="text-[11px] text-gs-blue hover:text-blue-400 font-medium shrink-0"
                      >
                        View →
                      </Link>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (2/5) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Meetings — timeline */}
          <div>
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
              Upcoming
            </h2>
            {Object.keys(groupedUpcoming).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(groupedUpcoming).map(([day, occs]) => (
                  <div key={day}>
                    <div className="text-[11px] font-medium text-gs-text-secondary mb-1.5">
                      {day}
                    </div>
                    <div className="space-y-1">
                      {occs!.map((occ) => {
                        const group = Array.isArray(occ.group) ? occ.group[0] : occ.group;
                        const sched = Array.isArray(occ.schedule) ? occ.schedule[0] : occ.schedule;
                        return (
                          <div
                            key={occ.id}
                            className="flex items-center gap-3 py-1.5 px-2 rounded-md hover:bg-gs-hover transition-colors"
                          >
                            <span className="text-xs font-mono text-gs-text-tertiary w-10 shrink-0">
                              {formatTimeCompact(occ.expected_start_at)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-gs-text-primary truncate">
                                {group?.name}
                              </div>
                              <div className="text-[11px] text-gs-text-tertiary truncate">
                                {sched?.title || "Scheduled meeting"}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center">
                <div className="text-xs text-gs-text-tertiary mb-2">
                  No upcoming meetings scheduled.
                </div>
                <Link
                  href="/admin/schedules"
                  className="text-xs text-gs-blue hover:text-blue-400 font-medium"
                >
                  Create a schedule →
                </Link>
              </div>
            )}
          </div>

          {/* Recent Activity — timeline */}
          <div>
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
              Recent Activity
            </h2>
            {recentAudits && recentAudits.length > 0 ? (
              <div className="space-y-0.5">
                {recentAudits.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 py-2 px-2 rounded-md hover:bg-gs-hover transition-colors"
                  >
                    <div className="mt-1.5 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-gs-blue block" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gs-text-primary truncate">
                          {event.event_type.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c: string) => c.toUpperCase())}
                        </span>
                        <span className="text-[10px] font-mono text-gs-text-tertiary shrink-0">
                          {formatTimeCompact(event.created_at)}
                        </span>
                      </div>
                      <div className="text-[11px] text-gs-text-tertiary truncate mt-0.5">
                        {event.reason || `${event.entity_type} updated`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-gs-text-tertiary">
                No recent activity
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
