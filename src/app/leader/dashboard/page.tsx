import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Users,
  Calendar,
  Clock,
  Play,
  Plus,
  Radio,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { LeaderDashboardControls } from "@/components/leader/leader-dashboard-controls";
import { formatDateTime, formatDate, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LeaderDashboardPage() {
  const supabase = await createClient();

  // 1. Fetch Group A (Default Demo Leader: Tigist Abebe, Addis Unity Circle)
  const { data: group } = await supabase
    .from("groups")
    .select(
      `
      id,
      name,
      description,
      status,
      group_leadership_assignments (
        id,
        ends_at,
        member:members (id, full_name, unique_member_id, phone_number)
      ),
      member_group_assignments:member_group_assignments!member_group_assignments_group_id_fkey (
        id,
        ends_at,
        member:members (id, full_name, unique_member_id, phone_number, status)
      )
    `,
    )
    .eq("name", "Addis Unity Women Circle")
    .single();

  const activeLeaderAssign = group?.group_leadership_assignments?.find(
    (la: { ends_at: string | null }) => la.ends_at === null,
  );
  const leaderMember = Array.isArray(activeLeaderAssign?.member)
    ? activeLeaderAssign.member[0]
    : activeLeaderAssign?.member;

  const activeMembers =
    group?.member_group_assignments
      ?.filter((mga: { ends_at: string | null }) => mga.ends_at === null)
      ?.map((mga: any) =>
        Array.isArray(mga.member) ? mga.member[0] : mga.member,
      ) || [];

  // 2. Fetch expected occurrences for this group
  const { data: occurrences } = await supabase
    .from("meeting_occurrences")
    .select(
      `
      id,
      expected_start_at,
      expected_end_at,
      status,
      schedule:meeting_schedules (title)
    `,
    )
    .eq("group_id", group?.id)
    .in("status", ["UPCOMING", "DUE", "ACTIVE"])
    .order("expected_start_at", { ascending: true })
    .limit(5);

  // 3. Fetch active meeting if one is currently in progress
  const { data: activeMeetings } = await supabase
    .from("meetings")
    .select(
      `
      id,
      title,
      actual_start_at,
      status,
      attendance_records (id, status),
      meeting_participants (id)
    `,
    )
    .eq("group_id", group?.id)
    .in("status", ["ACTIVE", "CHECKOUT_PENDING"])
    .order("created_at", { ascending: false });

  const currentActiveMeeting = activeMeetings?.[0];

  return (
    <div className="space-y-6">
      {/* Group & Leader Identity Banner */}
      <Card className="glass-panel border-amber-500/30 bg-gradient-to-r from-slate-900/95 to-amber-950/20">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Assigned Group
                </span>
                <Badge variant="warning">LEADER MODE</Badge>
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {group?.name || "Addis Unity Women Circle"}
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Leader:{" "}
                <strong>{leaderMember?.full_name || "Tigist Abebe"}</strong> (
                {leaderMember?.unique_member_id || "MEM-1001"})
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Active Members</div>
                <div className="text-xl font-bold text-white font-mono">
                  {activeMembers.length}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Meeting Callout if one is live */}
      {currentActiveMeeting && (
        <Card className="glass-panel border-emerald-500/40 bg-emerald-950/20 animate-pulse">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-emerald-400">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    LIVE SESSION IN PROGRESS: {currentActiveMeeting.title}
                  </span>
                  <Badge
                    status={currentActiveMeeting.status}
                    variant="status"
                  />
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Started {formatTime(currentActiveMeeting.actual_start_at)} •
                  Attendance Window Open
                </p>
              </div>
            </div>

            <Link href={`/leader/meetings/${currentActiveMeeting.id}`}>
              <Button variant="primary" size="sm" className="gap-2">
                <span>Enter Live Studio</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Start Meeting Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
        <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Expected & Scheduled Meetings</span>
        </h2>

        <LeaderDashboardControls
          groupId={group?.id || ""}
          leaderId={leaderMember?.id || ""}
          upcomingOccurrences={occurrences || []}
        />
      </div>

      {/* Occurrences List */}
      <div className="space-y-3">
        {occurrences && occurrences.length > 0 ? (
          occurrences.map((occ) => {
            const schedule = Array.isArray(occ.schedule)
              ? occ.schedule[0]
              : occ.schedule;
            return (
              <Card key={occ.id} className="glass-panel border-slate-800">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-100">
                        {schedule?.title || "Regular Weekly Meeting"}
                      </span>
                      <Badge
                        status={occ.status}
                        variant="status"
                        className="text-[10px]"
                      />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTime(occ.expected_start_at)}
                      </span>
                    </div>
                  </div>

                  <LeaderDashboardControls
                    groupId={group?.id || ""}
                    leaderId={leaderMember?.id || ""}
                    occurrenceId={occ.id}
                    occurrenceTitle={schedule?.title || "Regular Group Meeting"}
                    isSingleOccurrenceStart
                  />
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card className="glass-panel border-slate-800 p-8 text-center text-xs text-slate-500">
            No upcoming scheduled occurrences found for this group.
          </Card>
        )}
      </div>

      {/* Group Members Roster for Quick Reference */}
      <Card className="glass-panel border-slate-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            <span>Group Member Roster ({activeMembers.length} Members)</span>
          </CardTitle>
          <CardDescription>
            These members will be automatically snapshotted when you start a
            session.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-800/60 text-xs">
            {activeMembers.map((m: any) => (
              <div
                key={m.id}
                className="py-3 px-6 flex items-center justify-between hover:bg-slate-900/40"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300 text-[11px]">
                    {m.full_name?.charAt(0)}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200">
                      {m.full_name}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono ml-2">
                      {m.phone_number || "No Phone"}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-emerald-400 text-xs">
                  {m.unique_member_id}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
