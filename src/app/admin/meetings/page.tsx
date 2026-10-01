import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminMeetingsPage() {
  const supabase = await createClient();

  const { data: meetings } = await supabase
    .from("meetings")
    .select(
      `
      id,
      title,
      meeting_type,
      actual_start_at,
      actual_end_at,
      status,
      created_at,
      group:groups (id, name),
      leader:members!meetings_leader_id_fkey (id, full_name, unique_member_id),
      meeting_participants (id, member_id),
      attendance_records (id, status)
    `,
    )
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
            Meetings
          </h1>
          <p className="text-[13px] text-gs-text-secondary mt-0.5">
            {meetings?.length || 0} recorded sessions
          </p>
        </div>
      </div>

      {/* Dense Table */}
      <div className="rounded-lg border border-gs-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4 font-medium">Session</th>
                <th className="py-2.5 px-3 font-medium">Group</th>
                <th className="py-2.5 px-3 font-medium">Leader</th>
                <th className="py-2.5 px-3 font-medium">Date & Time</th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Attendance
                </th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border">
              {meetings && meetings.length > 0 ? (
                meetings.map((m) => {
                  const group = Array.isArray(m.group) ? m.group[0] : m.group;
                  const leader = Array.isArray(m.leader)
                    ? m.leader[0]
                    : m.leader;
                  const totalParticipants = m.meeting_participants?.length || 0;
                  const completedAttendance =
                    m.attendance_records?.filter(
                      (a: { status: string }) =>
                        a.status === "COMPLETED" || a.status === "CHECKED_IN",
                    ).length || 0;

                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-gs-text-primary">
                          {m.title}
                        </div>
                        <div className="text-[10px] text-gs-text-tertiary uppercase font-mono mt-0.5">
                          {m.meeting_type}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gs-text-primary">
                        {group?.name || "—"}
                      </td>
                      <td className="py-3 px-3 text-gs-text-secondary">
                        {leader?.full_name || "—"}
                      </td>
                      <td className="py-3 px-3 font-mono text-gs-text-secondary text-[11px]">
                        {formatDateTime(m.actual_start_at || m.created_at)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right">
                        <span className="font-medium text-gs-text-primary">
                          {completedAttendance}
                        </span>
                        <span className="text-gs-text-tertiary">
                          {" "}
                          / {totalParticipants}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={m.status} variant="status" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/meetings/${m.id}`}
                          className="text-xs text-gs-blue hover:text-blue-400 font-medium"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-gs-text-tertiary"
                  >
                    No meetings recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
