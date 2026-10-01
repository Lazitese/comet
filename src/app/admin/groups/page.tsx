import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { GroupClientControls } from "@/components/admin/group-client-controls";

export const dynamic = "force-dynamic";

export default async function AdminGroupsPage() {
  const supabase = await createClient();

  const { data: groups } = await supabase
    .from("groups")
    .select(
      `
      id,
      name,
      description,
      status,
      created_at,
      member_group_assignments:member_group_assignments!member_group_assignments_group_id_fkey (id, member_id, ends_at),
      group_leadership_assignments (
        id, ends_at,
        member:members (id, full_name, unique_member_id)
      )
    `,
    )
    .order("created_at", { ascending: false });

  const { data: complianceSummary } = await supabase
    .from("v_group_compliance_summary")
    .select("*");

  const { data: allMembers } = await supabase
    .from("members")
    .select("id, full_name, unique_member_id")
    .eq("status", "ACTIVE")
    .order("full_name");

  const complianceMap = new Map(
    complianceSummary?.map((c) => [c.group_id, c]) || [],
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
            ቡድኖች
          </h1>
          <p className="text-[13px] text-gs-text-secondary mt-0.5">
            {groups?.length || 0} ቡድኖች
          </p>
        </div>
        <GroupClientControls allMembers={allMembers || []} />
      </div>

      {/* Dense table */}
      <div className="rounded-lg border border-gs-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4 font-medium">ቡድን</th>
                <th className="py-2.5 px-3 font-medium">መሪ</th>
                <th className="py-2.5 px-3 font-medium text-right">አባላት</th>
                <th className="py-2.5 px-3 font-medium text-right">ተገዢነት</th>
                <th className="py-2.5 px-3 font-medium text-center">ሁኔታ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border">
              {groups && groups.length > 0 ? (
                groups.map((group) => {
                  const activeMembers =
                    group.member_group_assignments?.filter(
                      (a: { ends_at: string | null }) => a.ends_at === null,
                    ).length || 0;
                  const currentLeaderAssignment =
                    group.group_leadership_assignments?.find(
                      (l: { ends_at: string | null }) => l.ends_at === null,
                    );
                  const leader = currentLeaderAssignment
                    ? Array.isArray(currentLeaderAssignment.member)
                      ? currentLeaderAssignment.member[0]
                      : currentLeaderAssignment.member
                    : null;
                  const compliance = complianceMap.get(group.id);

                  return (
                    <tr
                      key={group.id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/groups/${group.id}`}
                          className="font-medium text-gs-text-primary hover:text-gs-blue transition-colors"
                        >
                          {group.name}
                        </Link>
                        {group.description && (
                          <div className="text-[11px] text-gs-text-tertiary mt-0.5 truncate max-w-xs">
                            {group.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-gs-text-secondary">
                        {leader ? (
                          leader.full_name
                        ) : (
                          <span className="text-gs-yellow italic">ያልተመደበ</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-gs-text-secondary text-right">
                        {activeMembers}
                      </td>
                      <td className="py-3 px-3 font-mono text-right">
                        {compliance ? (
                          <span
                            className={
                              (compliance.compliance_percentage || 0) >= 75
                                ? "text-gs-text-primary"
                                : (compliance.compliance_percentage || 0) >= 50
                                  ? "text-gs-yellow"
                                  : "text-gs-red"
                            }
                          >
                            {compliance.compliance_percentage}%
                          </span>
                        ) : (
                          <span className="text-gs-text-tertiary">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            group.status === "ACTIVE"
                              ? "text-gs-green"
                              : "text-gs-text-tertiary"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              group.status === "ACTIVE"
                                ? "bg-gs-green"
                                : "bg-gs-text-tertiary"
                            }`}
                          />
                          {group.status === "ACTIVE" ? "ንቁ" : "ያልተሰራ"}
                        </span>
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
                    እስካሁን ምንም ቡድኖች አልተፈጠሩም።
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
