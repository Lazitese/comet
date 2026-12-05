import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import {
  AdminMeetingsClientView,
  type AdminGroupOption,
  type AdminMeetingRow,
  type AdminTopicOption,
} from "@/components/admin/meetings/admin-meetings-client-view";

export const dynamic = "force-dynamic";

const LEADER_FAMILY_ROLES = new Set([
  "የቤተሰብ ሰብሳቢ",
  "የቤተሰብ ሰባሳቢ",
  "ሰብሳቢ",
  "ም/ሰብሰብ",
  "ምክትል ሰብሳቢ",
  "ም/ሰብሳቢ",
  "ቤ/ሰብሳቢ",
  "ህ/ሰብሳቢ",
  "መ/ድ/ሰብሳቢ",
  "መ/ድ/ም/ሰብሳቢ",
]);

export default async function AdminMeetingsPage() {
  const supabase = await createClient();

  const [userRes, meetingsRes, groupsRes, glaRes, mgaRes, topicsRes] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("meetings")
        .select(
          `
        id,
        title,
        meeting_type,
        actual_start_at,
        actual_end_at,
        scheduled_start_at,
        duration_seconds,
        document_name,
        status,
        created_at,
        group:groups (id, name),
        leader:members!meetings_leader_id_fkey (id, full_name, unique_member_id),
        meeting_participants (id, member_id),
        attendance_records (id, status)
      `,
        )
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("groups")
        .select("id, name, woreda, registered_latitude, registered_longitude")
        .eq("status", "ACTIVE")
        .order("name", { ascending: true }),
      supabase
        .from("group_leadership_assignments")
        .select("group_id, member:members(full_name)")
        .is("ends_at", null),
      supabase
        .from("member_group_assignments")
        .select("group_id, role_in_family, member:members(full_name)")
        .is("ends_at", null),
      supabase
        .from("discussion_topics")
        .select("id, title, description, document_url, document_name, document_mime_type")
        .eq("status", "ACTIVE")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  let isAdminAuthenticated = false;
  const authUser = userRes.data.user;
  if (authUser) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authUser.id)
      .maybeSingle();
    isAdminAuthenticated = Boolean(
      profile && ["SUPER_ADMIN", "ADMIN"].includes(profile.role),
    );
  }

  const leaderByGroup = new Map<string, string>();
  for (const row of glaRes.data || []) {
    const mem = Array.isArray(row.member) ? row.member[0] : row.member;
    if (row.group_id && mem?.full_name && !leaderByGroup.has(row.group_id)) {
      leaderByGroup.set(row.group_id, mem.full_name);
    }
  }
  for (const row of mgaRes.data || []) {
    if (!row.group_id || leaderByGroup.has(row.group_id)) continue;
    if (!LEADER_FAMILY_ROLES.has((row.role_in_family || "").trim())) continue;
    const mem = Array.isArray(row.member) ? row.member[0] : row.member;
    if (mem?.full_name) {
      leaderByGroup.set(row.group_id, mem.full_name);
    }
  }

  const meetings: AdminMeetingRow[] = (meetingsRes.data || []).map((m: any) => {
    const group = Array.isArray(m.group) ? m.group[0] : m.group;
    const leader = Array.isArray(m.leader) ? m.leader[0] : m.leader;
    const totalParticipants = m.meeting_participants?.length || 0;
    const completedAttendance =
      m.attendance_records?.filter(
        (a: { status: string }) =>
          a.status === "COMPLETED" || a.status === "CHECKED_IN",
      ).length || 0;

    return {
      id: m.id,
      title: m.title,
      meeting_type: m.meeting_type,
      actual_start_at: m.actual_start_at,
      actual_end_at: m.actual_end_at,
      scheduled_start_at: m.scheduled_start_at,
      duration_seconds: m.duration_seconds,
      document_name: m.document_name,
      status: m.status,
      created_at: m.created_at,
      groupName: group?.name || "—",
      leaderName: leader?.full_name || "—",
      totalParticipants,
      completedAttendance,
    };
  });

  const groups: AdminGroupOption[] = (groupsRes.data || []).map((g: any) => ({
    id: g.id,
    name: g.name,
    woreda: g.woreda ?? null,
    leaderName: leaderByGroup.get(g.id) ?? null,
    hasRegisteredVenue:
      g.registered_latitude != null && g.registered_longitude != null,
  }));

  const topics: AdminTopicOption[] = (topicsRes.data || []) as AdminTopicOption[];

  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading meetings...</div>}>
      <AdminMeetingsClientView
        meetings={meetings}
        groups={groups}
        topics={topics}
        isAdminAuthenticated={isAdminAuthenticated}
      />
    </Suspense>
  );
}
