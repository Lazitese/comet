import { createClient } from "@/lib/supabase/server";
import { LiveMeetingStudio } from "@/components/leader/live-meeting-studio";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LeaderLiveMeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: meeting } = await supabase
    .from("meetings")
    .select(`
      *,
      group:groups (id, name),
      leader:members!meetings_leader_id_fkey (id, full_name, unique_member_id),
      meeting_participants (*, member:members(id, full_name, unique_member_id, phone_number, status)),
      attendance_records (*, member:members(id, full_name, unique_member_id)),
      meeting_summaries (*),
      meeting_decisions (*),
      meeting_action_items (*)
    `)
    .eq("id", id)
    .single();

  if (!meeting) {
    notFound();
  }

  const group = Array.isArray(meeting.group) ? meeting.group[0] : meeting.group;
  const leader = Array.isArray(meeting.leader) ? meeting.leader[0] : meeting.leader;

  return (
    <LiveMeetingStudio
      initialMeeting={meeting}
      group={group}
      leader={leader}
    />
  );
}
