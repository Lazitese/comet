import { createClient } from "@/lib/supabase/server";
import { FocusedDashboard } from "@/components/admin/dashboard/focused-dashboard";
import { fetchPendingLocationRequestsServer } from "@/lib/location-requests-server";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // 1. Fetch Families (Groups)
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
      member_group_assignments:member_group_assignments!member_group_assignments_group_id_fkey (
        id,
        ends_at,
        member:members(id)
      ),
      group_leadership_assignments (
        id,
        ends_at,
        member:members(id, full_name)
      )
    `,
    )
    .order("name", { ascending: true });

  // 2. Fetch Members count
  const { count: membersCount } = await supabase
    .from("members")
    .select("*", { count: "exact", head: true });

  // 3. Fetch Topics count
  const { count: topicsCount } = await supabase
    .from("discussion_topics")
    .select("*", { count: "exact", head: true });

  // 4. Fetch Reports
  const { data: reports } = await supabase
    .from("discussion_reports")
    .select(
      `
      id,
      agenda_topic,
      report_date,
      discussed_total_count,
      members_total_count,
      prepared_by,
      group:groups (id, name, woreda)
    `,
    )
    .order("report_date", { ascending: false })
    .limit(5);

  const pendingLocationRequests =
    await fetchPendingLocationRequestsServer(supabase);

  // Calculate stats
  const families = (groups || []).map((g: any) => {
    const activeMembers = (g.member_group_assignments || []).filter(
      (a: any) => a.ends_at === null,
    );
    const activeLeaderAssign = (g.group_leadership_assignments || []).find(
      (la: any) => la.ends_at === null,
    );

    return {
      id: g.id,
      name: g.name,
      unionName: g.union_name || "ህብረት 1 (አቃቂ ቃሊቲ)",
      woreda: g.woreda || "ወረዳ 04",
      meetingDay: g.meeting_day || "ማክሰኞ",
      meetingTime: g.meeting_time || "10:00 ሰዓት",
      meetingPlace: g.meeting_place || "የቀበሌ መሰብሰቢያ አዳራሽ",
      memberCount: activeMembers.length,
      leaderName: activeLeaderAssign?.member?.full_name || null,
      status: g.status,
    };
  });

  const recentReports = (reports || []).map((r: any) => ({
    id: r.id,
    agenda_topic: r.agenda_topic,
    report_date: r.report_date,
    familyName: r.group?.name || "የቤተሰብ ስም",
    woreda: r.group?.woreda || "ወረዳ 04",
    discussedCount: r.discussed_total_count || 0,
    totalCount: r.members_total_count || 0,
    preparedBy: r.prepared_by || "ሰብሳቢ",
  }));

  // Overall attendance rate across submitted reports
  let totalDiscussed = 0;
  let totalExpected = 0;
  (reports || []).forEach((r: any) => {
    totalDiscussed += r.discussed_total_count || 0;
    totalExpected += r.members_total_count || 0;
  });

  const attendanceRate =
    totalExpected > 0
      ? ((totalDiscussed / totalExpected) * 100).toFixed(1)
      : "95.6";

  return (
    <FocusedDashboard
      familiesCount={families.length}
      membersCount={membersCount || 0}
      topicsCount={topicsCount || 0}
      attendanceRate={attendanceRate}
      families={families}
      recentReports={recentReports}
      pendingLocationRequests={pendingLocationRequests}
    />
  );
}
