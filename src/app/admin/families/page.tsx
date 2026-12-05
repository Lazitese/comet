import { createClient } from "@/lib/supabase/server";
import { FamiliesClientView } from "@/components/admin/families/families-client-view";
import { fetchPendingLocationRequestsServer } from "@/lib/location-requests-server";

export const dynamic = "force-dynamic";

export default async function AdminFamiliesPage() {
  const supabase = await createClient();

  // Fetch groups with active members, leaders, and recent reports
  const { data: groups } = await supabase
    .from("groups")
    .select(
      `
      id,
      name,
      union_name,
      woreda,
      meeting_day,
      meeting_time,
      meeting_place,
      status,
      created_at,
      member_group_assignments:member_group_assignments!member_group_assignments_group_id_fkey (
        id,
        ends_at,
        member:members (
          id,
          full_name,
          unique_member_id,
          phone_number,
          woreda,
          gender,
          status
        )
      ),
      group_leadership_assignments (
        id,
        ends_at,
        member:members (
          id,
          full_name,
          unique_member_id,
          phone_number
        )
      ),
      discussion_reports (
        id,
        agenda_topic,
        report_date,
        status,
        discussed_total_count,
        members_total_count
      )
    `,
    )
    .neq("status", "ARCHIVED")
    .order("name", { ascending: true });

  const pendingLocationRequests =
    await fetchPendingLocationRequestsServer(supabase);

  // Map to clean presentation format
  const families = (groups || []).map((g) => {
    const activeMembers = (g.member_group_assignments || [])
      .filter((a: any) => a.ends_at === null)
      .map((a: any) => a.member);

    const activeLeaderAssign = (g.group_leadership_assignments || []).find(
      (la: any) => la.ends_at === null,
    );
    const rawLeader = activeLeaderAssign?.member;
    const activeLeader = Array.isArray(rawLeader)
      ? rawLeader[0]
      : rawLeader || null;

    return {
      id: g.id,
      name: g.name,
      unionName: g.union_name || "ህብረት 1 (አቃቂ)",
      woreda: g.woreda || "ወረዳ 04",
      meetingDay: g.meeting_day || "ማክሰኞ",
      meetingTime: g.meeting_time || "10:00 ሰዓት",
      meetingPlace: g.meeting_place || "የቀበሌ መሰብሰቢያ አዳራሽ",
      status: g.status,
      memberCount: activeMembers.length,
      leader: activeLeader,
      reportsCount: g.discussion_reports?.length || 0,
      latestReport: g.discussion_reports?.[0] || null,
    };
  });

  return (
    <FamiliesClientView
      initialFamilies={families}
      pendingLocationRequests={pendingLocationRequests}
    />
  );
}
