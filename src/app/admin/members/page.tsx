import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { MemberClientControls } from "@/components/admin/member-client-controls";

export const dynamic = "force-dynamic";

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ group_id?: string }>;
}) {
  const supabase = await createClient();
  const { group_id } = await searchParams;

  let query = supabase
    .from("members")
    .select(`
      id,
      full_name,
      unique_member_id,
      phone_number,
      status,
      created_at,
      member_group_assignments (
        id,
        assignment_type,
        starts_at,
        ends_at,
        group:groups (id, name)
      ),
      identity_enrollments (
        id,
        enrollment_type,
        status,
        enrolled_at
      )
    `)
    .order("created_at", { ascending: false });

  const { data: members } = await query;

  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, status")
    .eq("status", "ACTIVE")
    .order("name", { ascending: true });

  const { data: attendanceSummary } = await supabase
    .from("v_member_attendance_summary")
    .select("member_id, attendance_percentage");

  const attendanceMap = new Map(
    attendanceSummary?.map((a) => [a.member_id, a.attendance_percentage]) || []
  );

  const filteredMembers = group_id
    ? members?.filter((m: any) =>
        m.member_group_assignments?.some(
          (a: any) => a.ends_at === null && (Array.isArray(a.group) ? a.group[0]?.id : a.group?.id) === group_id
        )
      )
    : members;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
            Members
          </h1>
          <p className="text-[13px] text-gs-text-secondary mt-0.5">
            {filteredMembers?.length || 0} registered members
          </p>
        </div>
        <MemberClientControls groups={groups || []} />
      </div>

      {/* Dense Table */}
      <div className="rounded-lg border border-gs-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4 font-medium">Member ID</th>
                <th className="py-2.5 px-4 font-medium">Name</th>
                <th className="py-2.5 px-3 font-medium">Group</th>
                <th className="py-2.5 px-3 font-medium">Assignment</th>
                <th className="py-2.5 px-3 font-medium text-right">Attendance</th>
                <th className="py-2.5 px-3 font-medium text-center">Verification</th>
                <th className="py-2.5 px-3 font-medium text-center">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border">
              {filteredMembers && filteredMembers.length > 0 ? (
                filteredMembers.map((member) => {
                  const activeAssignment = member.member_group_assignments?.find(
                    (a: { ends_at: string | null }) => a.ends_at === null
                  );
                  const group = Array.isArray(activeAssignment?.group)
                    ? activeAssignment.group[0]
                    : activeAssignment?.group;
                  const hasFaceEnrollment = member.identity_enrollments?.some(
                    (e: { enrollment_type: string; status: string }) =>
                      e.enrollment_type === "FACE" && e.status === "ACTIVE"
                  );
                  const attendance = attendanceMap.get(member.id);

                  return (
                    <tr key={member.id} className="hover:bg-gs-hover transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-gs-blue">
                        <Link href={`/admin/members/${member.id}`} className="hover:text-blue-400">
                          {member.unique_member_id}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-medium text-gs-text-primary">
                        {member.full_name}
                      </td>
                      <td className="py-3 px-3">
                        {group ? (
                          <span className="text-gs-text-primary">{group.name}</span>
                        ) : (
                          <span className="text-gs-yellow italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {activeAssignment ? (
                          <Badge variant={activeAssignment.assignment_type === "PERMANENT" ? "secondary" : "warning"}>
                            {activeAssignment.assignment_type}
                          </Badge>
                        ) : (
                          <span className="text-gs-text-tertiary">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-right">
                        {attendance != null ? (
                          <span className={
                            attendance >= 80 ? "text-gs-green" : attendance >= 60 ? "text-gs-yellow" : "text-gs-red"
                          }>
                            {attendance}%
                          </span>
                        ) : (
                          <span className="text-gs-text-tertiary">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                          hasFaceEnrollment ? "text-gs-green" : "text-gs-text-tertiary"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            hasFaceEnrollment ? "bg-gs-green" : "bg-gs-text-tertiary"
                          }`} />
                          {hasFaceEnrollment ? "Enrolled" : "Pending"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge status={member.status} variant="status" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <MemberClientControls
                          member={member}
                          currentGroupId={group?.id}
                          groups={groups || []}
                          isTableRowAction
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gs-text-tertiary">
                    No members found.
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
