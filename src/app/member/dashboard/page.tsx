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
  QrCode,
  Calendar,
  CheckCircle2,
  Clock,
  Building2,
  User,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { formatDateTime, formatDate, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberDashboardPage() {
  const supabase = await createClient();

  // Fetch Member: Almaz Kebede (MEM-1002, Addis Unity Circle)
  const { data: member } = await supabase
    .from("members")
    .select(
      `
      id,
      full_name,
      unique_member_id,
      phone_number,
      status,
      member_group_assignments (
        id,
        assignment_type,
        starts_at,
        ends_at,
        group:groups (id, name)
      ),
      attendance_records (
        id,
        status,
        check_in_at,
        check_out_at
      )
    `,
    )
    .eq("unique_member_id", "MEM-1002")
    .single();

  const activeAssign = member?.member_group_assignments?.find(
    (a: { ends_at: string | null }) => a.ends_at === null,
  );
  const group = Array.isArray(activeAssign?.group)
    ? activeAssign.group[0]
    : activeAssign?.group;

  // Next upcoming meeting occurrence for this group
  const { data: upcomingOccurrences } = await supabase
    .from("meeting_occurrences")
    .select(
      `
      id,
      expected_start_at,
      status,
      schedule:meeting_schedules (title)
    `,
    )
    .eq("group_id", group?.id)
    .in("status", ["UPCOMING", "DUE", "ACTIVE"])
    .order("expected_start_at", { ascending: true })
    .limit(1);

  const nextOccurrence = upcomingOccurrences?.[0];

  // Active meeting in progress
  const { data: activeMeetings } = await supabase
    .from("meetings")
    .select("id, title, status, latitude, longitude, location_radius_meters")
    .eq("group_id", group?.id)
    .in("status", ["ACTIVE", "CHECKOUT_PENDING"])
    .limit(1);

  const activeMeeting = activeMeetings?.[0];

  const records = member?.attendance_records || [];
  const completedCount = records.filter((r) => r.status === "COMPLETED").length;
  const attendanceRate =
    records.length > 0
      ? Math.round((completedCount / records.length) * 100)
      : 100;

  return (
    <div className="space-y-4">
      {/* Profile Card */}
      <Card className="glass-panel border-blue-500/30 bg-gradient-to-r from-slate-900/90 to-blue-950/20">
        <CardContent className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center font-bold text-blue-300 text-lg">
              {member?.full_name?.charAt(0) || "A"}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-base text-white">
                  {member?.full_name || "Almaz Kebede"}
                </h1>
                <Badge
                  variant="outline"
                  className="text-[10px] text-blue-300 border-blue-500/30"
                >
                  {member?.unique_member_id || "MEM-1002"}
                </Badge>
              </div>
              <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                <Building2 className="w-3 h-3 text-slate-400" />
                {group?.name || "Addis Unity Women Circle"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Live Session Alert */}
      {activeMeeting ? (
        <Card className="glass-panel border-emerald-500/40 bg-emerald-950/25 animate-pulse">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                MEETING IN SESSION NOW
              </span>
              <Badge status={activeMeeting.status} variant="status" />
            </div>
            <p className="font-bold text-sm text-white">
              {activeMeeting.title}
            </p>
            <p className="text-xs text-slate-300">
              The leader is currently broadcasting the attendance QR code. Scan
              now with your camera to confirm your physical presence.
            </p>
            <Link
              href={`/member/scan?meeting_id=${activeMeeting.id}`}
              className="block"
            >
              <Button
                variant="primary"
                className="w-full gap-2 shadow-glow font-bold"
              >
                <QrCode className="w-4 h-4 text-slate-950" />
                <span>Scan Attendance QR</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Link href="/member/scan" className="block">
          <Button
            variant="primary"
            className="w-full py-6 text-base font-bold gap-2 shadow-glow"
          >
            <QrCode className="w-5 h-5 text-slate-950" />
            <span>Open Attendance Scanner</span>
          </Button>
        </Link>
      )}

      {/* Next Expected Meeting */}
      <Card className="glass-panel border-slate-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">
            Next Scheduled Meeting
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {nextOccurrence ? (
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
              <div className="font-bold text-white text-sm">
                {(nextOccurrence.schedule as any)?.title ||
                  "Weekly Group Meeting"}
              </div>
              <div className="flex items-center gap-2 text-amber-300 font-mono text-xs">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatDateTime(nextOccurrence.expected_start_at)}</span>
              </div>
            </div>
          ) : (
            <p className="text-slate-500 italic">
              No upcoming meetings scheduled.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Personal Attendance Scorecard */}
      <Card className="glass-panel border-slate-800">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">
            Personal Attendance Scorecard
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">Attendance Rate</div>
              <div className="text-xl font-bold text-emerald-400 mt-0.5">
                {attendanceRate}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">
                Verified Sessions
              </div>
              <div className="text-xl font-bold text-white mt-0.5">
                {completedCount}
              </div>
            </div>
          </div>

          <Link href="/member/history" className="block">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1 border-slate-800"
            >
              <span>View Attendance History</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
