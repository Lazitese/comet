import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { FamilyDetailClientView } from "@/components/admin/families/family-detail-client-view";
import { fetchPendingLocationRequestsServer } from "@/lib/location-requests-server";

export const dynamic = "force-dynamic";

export default async function FamilyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Fetch group
  const { data: group } = await supabase
    .from("groups")
    .select(
      `
      *,
      member_group_assignments:member_group_assignments!member_group_assignments_group_id_fkey (
        id,
        ends_at,
        created_at,
        role_in_family,
        member:members (
          id,
          full_name,
          grandfather_name,
          unique_member_id,
          phone_number,
          woreda,
          gender,
          age,
          ethnicity,
          membership_year,
          membership_level,
          status
        )
      ),
      group_leadership_assignments (
        id,
        ends_at,
        member_id,
        member:members (
          id,
          full_name,
          unique_member_id,
          phone_number,
          woreda
        )
      ),
      discussion_reports (
        id,
        agenda_topic,
        report_date,
        status,
        discussed_total_count,
        members_total_count,
        families_discussed,
        prepared_by,
        topic:discussion_topics (id, title, round_name)
      )
    `,
    )
    .eq("id", id)
    .single();

  if (!group) {
    notFound();
  }

  const pendingLocationRequests = await fetchPendingLocationRequestsServer(
    supabase,
    id,
  );

  // Extract active members & leader
  const activeAssignments = (group.member_group_assignments || []).filter(
    (a: any) => a.ends_at === null,
  );
  const members = activeAssignments.map((a: any) => ({ ...a.member, role_in_family: a.role_in_family || 'አባል' }));

  const activeLeaderAssign = (group.group_leadership_assignments || []).find(
    (la: any) => la.ends_at === null,
  );
  const leader = activeLeaderAssign?.member || null;

  return (
    <FamilyDetailClientView
      group={group}
      members={members}
      leader={leader}
      reports={group.discussion_reports || []}
      pendingLocationRequests={pendingLocationRequests}
    />
  );
}
