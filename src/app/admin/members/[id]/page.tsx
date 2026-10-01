import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Phone,
  Calendar,
  Fingerprint,
} from "lucide-react";
import { formatDateTime, formatDate, formatTimeCompact } from "@/lib/utils";
import { notFound } from "next/navigation";
import { MemberClientControls } from "@/components/admin/member-client-controls";

export const dynamic = "force-dynamic";

export default async function AdminMemberDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [memberResponse, attendanceResponse] = await Promise.all([
    supabase
      .from("members")
      .select(
        `
        *,
        member_group_assignments (
          id, assignment_type, starts_at, ends_at,
          group:groups (id, name, status)
        ),
        identity_enrollments (id, enrollment_type, status, enrolled_at)
      `,
      )
      .eq("id", id)
      .single(),
    supabase
      .from("attendance_records")
      .select(
        `
        id, status, check_in_at, check_out_at, check_in_method,
        meeting:meetings (id, title, actual_start_at, status)
      `,
      )
      .eq("member_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (!memberResponse.data) notFound();

  const member = memberResponse.data;
  const attendanceHistory = attendanceResponse.data || [];

  const activeAssignment = member.member_group_assignments?.find(
    (a: any) => a.ends_at === null,
  );
  const activeGroup = activeAssignment
    ? Array.isArray(activeAssignment.group)
      ? activeAssignment.group[0]
      : activeAssignment.group
    : null;

  const hasFaceEnrollment = member.identity_enrollments?.some(
    (e: any) => e.enrollment_type === "FACE" && e.status === "ACTIVE",
  );

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      {/* Breadcrumb & Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/members"
          className="flex items-center gap-1.5 text-xs text-gs-text-secondary hover:text-gs-text-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Members</span>
        </Link>
        <MemberClientControls
          member={member}
          currentGroupId={activeGroup?.id}
          groups={[]} // Could pass groups here, but omitting for brevity. The control handles individual actions.
        />
      </div>

      <div className="flex items-start gap-5">
        <div className="w-16 h-16 rounded-full bg-gs-elevated border border-gs-border flex items-center justify-center text-xl font-semibold text-gs-text-primary">
          {member.full_name
            .split(" ")
            .map((n: string) => n[0])
            .join("")
            .substring(0, 2)}
        </div>
        <div className="pt-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
              {member.full_name}
            </h1>
            <Badge status={member.status} variant="status" />
          </div>
          <div className="flex items-center gap-4 text-xs text-gs-text-secondary">
            <span className="font-mono text-gs-blue font-medium">
              {member.unique_member_id}
            </span>
            {member.phone_number && (
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-gs-text-tertiary" />
                {member.phone_number}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Profile Card */}
        <div>
          <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2 mb-3">
            <Building2 className="w-3.5 h-3.5" />
            Current Assignment
          </h2>
          <div className="p-4 rounded-xl bg-gs-surface border border-gs-border space-y-4">
            {activeAssignment ? (
              <>
                <div>
                  <div className="text-[10px] text-gs-text-tertiary uppercase tracking-wider mb-1">
                    Group
                  </div>
                  <Link
                    href={`/admin/groups/${activeGroup.id}`}
                    className="text-sm font-medium text-gs-blue hover:text-blue-400 transition-colors"
                  >
                    {activeGroup.name}
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[10px] text-gs-text-tertiary uppercase tracking-wider mb-1">
                      Type
                    </div>
                    <Badge
                      variant={
                        activeAssignment.assignment_type === "PERMANENT"
                          ? "secondary"
                          : "warning"
                      }
                    >
                      {activeAssignment.assignment_type}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-[10px] text-gs-text-tertiary uppercase tracking-wider mb-1">
                      Since
                    </div>
                    <div className="text-xs text-gs-text-primary font-mono">
                      {formatDate(activeAssignment.starts_at)}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-gs-text-tertiary py-2 text-center">
                Member is not currently assigned to any group.
              </div>
            )}
          </div>
        </div>

        {/* Identity & Security */}
        <div>
          <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2 mb-3">
            <Fingerprint className="w-3.5 h-3.5" />
            Identity Verification
          </h2>
          <div className="p-4 rounded-xl bg-gs-surface border border-gs-border space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-gs-text-primary">
                  Biometric Enrollment
                </div>
                <div className="text-[11px] text-gs-text-secondary mt-0.5">
                  Face recognition template
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-1 rounded-md ${
                  hasFaceEnrollment
                    ? "bg-gs-green/10 text-gs-green"
                    : "bg-gs-elevated text-gs-text-tertiary"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    hasFaceEnrollment ? "bg-gs-green" : "bg-gs-text-tertiary"
                  }`}
                />
                {hasFaceEnrollment ? "Active" : "Not Enrolled"}
              </span>
            </div>
            {hasFaceEnrollment && (
              <div className="text-[11px] text-gs-text-tertiary border-t border-gs-border pt-3">
                Enrolled on{" "}
                {formatDate(
                  member.identity_enrollments.find(
                    (e: any) =>
                      e.enrollment_type === "FACE" && e.status === "ACTIVE",
                  )?.enrolled_at,
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Attendance History */}
      <div>
        <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest flex items-center gap-2 mb-3 mt-4">
          <Calendar className="w-3.5 h-3.5" />
          Recent Attendance
        </h2>
        <div className="rounded-lg border border-gs-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Meeting</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Time In</th>
                  <th className="py-2.5 px-3 font-medium">Method</th>
                  <th className="py-2.5 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border">
                {attendanceHistory.length > 0 ? (
                  attendanceHistory.map((record: any) => {
                    const meeting = Array.isArray(record.meeting)
                      ? record.meeting[0]
                      : record.meeting;
                    return (
                      <tr
                        key={record.id}
                        className="hover:bg-gs-hover transition-colors"
                      >
                        <td className="py-2.5 px-4 font-medium text-gs-text-primary">
                          <Link
                            href={`/admin/meetings/${meeting.id}`}
                            className="hover:text-gs-blue"
                          >
                            {meeting.title}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-gs-text-secondary">
                          {formatDate(meeting.actual_start_at)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-gs-text-secondary">
                          {record.check_in_at
                            ? formatTimeCompact(record.check_in_at)
                            : "—"}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-gs-text-tertiary">
                          {record.check_in_method || "—"}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <Badge status={record.status} variant="status" />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-gs-text-tertiary"
                    >
                      No recent attendance records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
