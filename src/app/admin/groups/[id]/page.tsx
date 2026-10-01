import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft, MapPin, Users, Calendar, History } from "lucide-react";
import { formatDateTime, formatDate, formatTimeCompact } from "@/lib/utils";
import { notFound } from "next/navigation";
import { GroupClientControls } from "@/components/admin/group-client-controls";

export const dynamic = "force-dynamic";

export default async function AdminGroupDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [groupResponse, membersResponse, meetingsResponse] = await Promise.all([
    supabase
      .from("groups")
      .select(
        `
        *,
        group_leadership_assignments (
          id, assignment_type, starts_at, ends_at,
          member:members (id, full_name, unique_member_id)
        ),
        meeting_schedules (*)
      `,
      )
      .eq("id", id)
      .single(),
    supabase
      .from("member_group_assignments")
      .select(
        `
        id, assignment_type, starts_at, ends_at,
        member:members (
          id, full_name, unique_member_id, phone_number, status,
          identity_enrollments (id, enrollment_type, status)
        )
      `,
      )
      .eq("group_id", id)
      .is("ends_at", null),
    supabase
      .from("meetings")
      .select(
        `
        id, title, status, meeting_type, actual_start_at,
        attendance_records (id, status),
        meeting_participants (id)
      `,
      )
      .eq("group_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!groupResponse.data) notFound();

  const group = groupResponse.data;
  const activeMembers = membersResponse.data || [];
  const recentMeetings = meetingsResponse.data || [];

  const currentLeaderAssignment = group.group_leadership_assignments?.find(
    (l: any) => l.ends_at === null,
  );
  const leader = currentLeaderAssignment
    ? Array.isArray(currentLeaderAssignment.member)
      ? currentLeaderAssignment.member[0]
      : currentLeaderAssignment.member
    : null;

  const schedules = group.meeting_schedules || [];

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      {/* Breadcrumb & Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/groups"
          className="flex items-center gap-1.5 text-xs text-gs-text-secondary hover:text-gs-text-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Groups</span>
        </Link>
        <GroupClientControls
          allMembers={[]} // We don't fetch all members here to save load time; client control will handle basic actions
          group={group}
        />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
              {group.name}
            </h1>
            <Badge status={group.status} variant="status" />
          </div>
          {group.description && (
            <p className="text-[13px] text-gs-text-secondary max-w-2xl">
              {group.description}
            </p>
          )}
        </div>
      </div>

      {/* Meta Strip */}
      <div className="flex flex-wrap gap-x-8 gap-y-4 py-3 border-y border-gs-border text-xs">
        <div>
          <span className="text-gs-text-tertiary block text-[11px] uppercase font-mono tracking-widest mb-0.5">
            Leader
          </span>
          <span className="text-gs-text-primary font-medium">
            {leader ? (
              leader.full_name
            ) : (
              <span className="text-gs-yellow italic">Unassigned</span>
            )}
          </span>
        </div>
        <div>
          <span className="text-gs-text-tertiary block text-[11px] uppercase font-mono tracking-widest mb-0.5">
            Active Members
          </span>
          <span className="text-gs-text-primary font-mono">
            {activeMembers.length}
          </span>
        </div>
        <div>
          <span className="text-gs-text-tertiary block text-[11px] uppercase font-mono tracking-widest mb-0.5">
            Location
          </span>
          <span className="text-gs-text-primary flex items-center gap-1">
            {group.default_latitude ? (
              <>
                <MapPin className="w-3 h-3 text-gs-blue" />
                {group.default_latitude.toFixed(4)},{" "}
                {group.default_longitude?.toFixed(4)}
                <span className="text-gs-text-tertiary ml-1">
                  ({group.default_location_radius_meters}m)
                </span>
              </>
            ) : (
              "Not configured"
            )}
          </span>
        </div>
        <div>
          <span className="text-gs-text-tertiary block text-[11px] uppercase font-mono tracking-widest mb-0.5">
            Created
          </span>
          <span className="text-gs-text-primary font-mono">
            {formatDate(group.created_at)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3) - Members */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2">
                <Users className="w-3.5 h-3.5" />
                Roster
              </h2>
            </div>
            <div className="rounded-lg border border-gs-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Member ID</th>
                      <th className="py-2.5 px-3 font-medium">Name</th>
                      <th className="py-2.5 px-3 font-medium text-center">
                        Type
                      </th>
                      <th className="py-2.5 px-3 font-medium text-center">
                        Enrolled
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gs-border">
                    {activeMembers.length > 0 ? (
                      activeMembers.map((a: any) => {
                        const mem = Array.isArray(a.member)
                          ? a.member[0]
                          : a.member;
                        const isEnrolled = mem?.identity_enrollments?.some(
                          (e: any) => e.status === "ACTIVE",
                        );

                        return (
                          <tr
                            key={a.id}
                            className="hover:bg-gs-hover transition-colors"
                          >
                            <td className="py-2 px-3 font-mono font-medium text-gs-blue">
                              <Link
                                href={`/admin/members/${mem.id}`}
                                className="hover:text-blue-400"
                              >
                                {mem.unique_member_id}
                              </Link>
                            </td>
                            <td className="py-2 px-3 font-medium text-gs-text-primary">
                              {mem.full_name}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <Badge
                                variant={
                                  a.assignment_type === "PERMANENT"
                                    ? "secondary"
                                    : "warning"
                                }
                              >
                                {a.assignment_type}
                              </Badge>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                                  isEnrolled
                                    ? "text-gs-green"
                                    : "text-gs-text-tertiary"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isEnrolled
                                      ? "bg-gs-green"
                                      : "bg-gs-text-tertiary"
                                  }`}
                                />
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-6 text-center text-gs-text-tertiary"
                        >
                          No active members in this group.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3) - Schedules & Recent Meetings */}
        <div className="space-y-6">
          {/* Schedules */}
          <div>
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2 mb-3">
              <Calendar className="w-3.5 h-3.5" />
              Schedules
            </h2>
            {schedules.length > 0 ? (
              <div className="space-y-2">
                {schedules.map((s: any) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-lg bg-gs-surface border border-gs-border hover:border-gs-blue/30 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-xs font-medium text-gs-text-primary">
                        {s.title}
                      </div>
                      <Badge status={s.status} variant="status" />
                    </div>
                    <div className="text-[11px] text-gs-text-secondary mt-1 flex flex-col gap-0.5">
                      <span className="font-mono">
                        {s.cron_expression || "Custom Schedule"}
                      </span>
                      <span>{s.time_zone}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-gs-surface border border-gs-border text-xs text-gs-text-tertiary text-center">
                No active schedules.
              </div>
            )}
          </div>

          {/* Recent Meetings */}
          <div>
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2 mb-3">
              <History className="w-3.5 h-3.5" />
              Recent Meetings
            </h2>
            {recentMeetings.length > 0 ? (
              <div className="space-y-1">
                {recentMeetings.map((m: any) => {
                  const total = m.meeting_participants?.length || 0;
                  const present =
                    m.attendance_records?.filter(
                      (a: any) =>
                        a.status === "COMPLETED" || a.status === "CHECKED_IN",
                    ).length || 0;
                  return (
                    <Link
                      key={m.id}
                      href={`/admin/meetings/${m.id}`}
                      className="block p-2.5 rounded-lg border border-transparent hover:bg-gs-hover hover:border-gs-border transition-colors group"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <div className="text-xs font-medium text-gs-text-primary group-hover:text-gs-blue transition-colors truncate pr-2">
                          {m.title}
                        </div>
                        <Badge
                          status={m.status}
                          variant="status"
                          className="shrink-0"
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-gs-text-tertiary font-mono">
                        <span>{formatDateTime(m.actual_start_at)}</span>
                        <span>
                          {present}/{total}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-gs-text-tertiary text-center py-4">
                No recorded meetings.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
