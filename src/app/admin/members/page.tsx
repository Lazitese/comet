import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { MemberClientControls } from "@/components/admin/member-client-controls";
import {
  Plus,
  User,
  IdentificationCard,
  Phone,
  CheckCircle,
  WarningCircle,
  ArrowRight,
} from "@phosphor-icons/react/dist/ssr";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ group_id?: string }>;
}) {
  const supabase = await createClient();
  const { group_id } = await searchParams;

  let query = supabase
    .from("members")
    .select(
      `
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
        group:groups!member_group_assignments_group_id_fkey (id, name)
      ),
      identity_enrollments (
        id,
        enrollment_type,
        status,
        enrolled_at
      )
    `,
    )
    .order("created_at", { ascending: false });

  const { data: members, error: queryError } = await query;
  if (queryError) {
    console.error("MEMBERS QUERY ERROR:", JSON.stringify(queryError));
  }
  console.log("MEMBERS FETCHED:", members?.length, members);

  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, status")
    .eq("status", "ACTIVE")
    .order("name", { ascending: true });

  const { data: attendanceSummary } = await supabase
    .from("v_member_attendance_summary")
    .select("member_id, attendance_percentage");

  const attendanceMap = new Map(
    attendanceSummary?.map((a) => [a.member_id, a.attendance_percentage]) || [],
  );

  const filteredMembers = group_id
    ? members?.filter((m: any) =>
        m.member_group_assignments?.some(
          (a: any) =>
            a.ends_at === null &&
            (Array.isArray(a.group) ? a.group[0]?.id : a.group?.id) ===
              group_id,
        ),
      )
    : members;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gs-border/60 pb-6 stagger-1">
        <div>
          <h1 className="text-[28px] font-bold text-gs-text-primary tracking-tight font-benaiah">
            Members Directory
          </h1>
          <p className="text-[14px] text-gs-text-secondary mt-1">
            Manage {filteredMembers?.length || 0} registered personnel across
            all active groups.
          </p>
        </div>
        <Link
          href="/admin/members/new"
          className="inline-flex items-center gap-2 bg-gs-blue hover:bg-gs-blue-secondary text-white text-[13px] font-bold px-5 py-2.5 rounded-full transition-all shadow-[0_0_15px_rgba(10,60,110,0.2)] hover:shadow-[0_0_20px_rgba(10,60,110,0.4)]"
        >
          <Plus size={16} weight="bold" />
          <span>Register Member</span>
        </Link>
      </div>

      {/* Main Content Area */}
      {filteredMembers && filteredMembers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 stagger-2">
          {filteredMembers.map((member, i) => {
            const activeAssignment = member.member_group_assignments?.find(
              (a: { ends_at: string | null }) => a.ends_at === null,
            );
            const group = Array.isArray(activeAssignment?.group)
              ? activeAssignment.group[0]
              : activeAssignment?.group;
            const hasFaceEnrollment = member.identity_enrollments?.some(
              (e: { enrollment_type: string; status: string }) =>
                e.enrollment_type === "FACE" && e.status === "ACTIVE",
            );
            const attendance = attendanceMap.get(member.id);

            // Stagger animation cascade
            const delay = `delay-[${i * 50}ms]`;

            return (
              <div
                key={member.id}
                className={`bg-gs-surface border border-gs-border rounded-2xl p-5 card-interactive animate-slide-up flex flex-col justify-between h-full ${delay}`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gs-bg border-2 border-gs-border flex items-center justify-center text-gs-blue text-lg font-bold">
                        {member.full_name.charAt(0)}
                      </div>
                      <div>
                        <Link
                          href={`/admin/members/${member.id}`}
                          className="font-semibold text-[15px] text-gs-text-primary hover:text-gs-blue transition-colors block"
                        >
                          {member.full_name}
                        </Link>
                        <div className="text-[12px] font-mono text-gs-text-tertiary mt-0.5">
                          {member.unique_member_id}
                        </div>
                      </div>
                    </div>
                    <Badge status={member.status} variant="status" />
                  </div>

                  {/* Member Details */}
                  <div className="space-y-3 mb-6 bg-gs-bg p-3.5 rounded-xl border border-gs-border/40">
                    <div className="flex items-center gap-3 text-[13px]">
                      <IdentificationCard
                        size={18}
                        className="text-gs-text-tertiary"
                      />
                      <span className="text-gs-text-secondary w-16">
                        Group:
                      </span>
                      {group ? (
                        <span className="font-medium text-gs-text-primary truncate">
                          {group.name}
                        </span>
                      ) : (
                        <span className="text-gs-warning italic font-medium">
                          Unassigned
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[13px]">
                      <Phone size={18} className="text-gs-text-tertiary" />
                      <span className="text-gs-text-secondary w-16">
                        Phone:
                      </span>
                      <span className="font-medium text-gs-text-primary">
                        {member.phone_number || "—"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-gs-border/40">
                      <div className="flex items-center gap-1.5">
                        {hasFaceEnrollment ? (
                          <CheckCircle
                            size={16}
                            weight="fill"
                            className="text-gs-success"
                          />
                        ) : (
                          <WarningCircle
                            size={16}
                            weight="fill"
                            className="text-gs-warning"
                          />
                        )}
                        <span
                          className={`text-[12px] font-bold tracking-wide uppercase ${hasFaceEnrollment ? "text-gs-success" : "text-gs-warning"}`}
                        >
                          {hasFaceEnrollment ? "ID Enrolled" : "Pending ID"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[12px] text-gs-text-tertiary uppercase tracking-wider font-bold">
                          ATT:
                        </span>
                        <span
                          className={`text-[13px] font-mono font-bold ${
                            attendance == null
                              ? "text-gs-text-tertiary"
                              : attendance >= 80
                                ? "text-gs-success"
                                : attendance >= 60
                                  ? "text-gs-warning"
                                  : "text-gs-danger"
                          }`}
                        >
                          {attendance != null ? `${attendance}%` : "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 border-t border-gs-border flex justify-between items-center">
                  <Link
                    href={`/admin/members/${member.id}`}
                    className="text-[12px] font-bold text-gs-text-secondary hover:text-gs-blue flex items-center gap-1 transition-colors"
                  >
                    View Profile <ArrowRight size={12} weight="bold" />
                  </Link>
                  <MemberClientControls
                    member={member}
                    currentGroupId={group?.id}
                    groups={groups || []}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="stagger-2 bg-gs-surface border border-gs-border rounded-2xl p-12 flex flex-col items-center justify-center text-center animate-slide-up h-[400px]">
          <div className="w-20 h-20 bg-gs-bg rounded-full border-2 border-dashed border-gs-border flex items-center justify-center mb-6">
            <User size={32} className="text-gs-text-tertiary" />
          </div>
          <h3 className="text-xl font-bold text-gs-text-primary mb-2">
            No Members Found
          </h3>
          <p className="text-[14px] text-gs-text-secondary max-w-md mb-8">
            Your directory is currently empty. Get started by registering your
            first member into the system and assigning them to a group.
          </p>
          <Link
            href="/admin/members/new"
            className="inline-flex items-center gap-2 bg-gs-blue hover:bg-gs-blue-secondary text-white text-[14px] font-bold px-6 py-3 rounded-full transition-all shadow-lg"
          >
            <Plus size={18} weight="bold" />
            <span>Register First Member</span>
          </Link>
        </div>
      )}
    </div>
  );
}
