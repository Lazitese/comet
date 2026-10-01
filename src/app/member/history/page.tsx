import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  History,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { formatDateTime, formatDate, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberHistoryPage() {
  const supabase = await createClient();

  // Fetch Member Almaz Kebede (MEM-1002)
  const { data: member } = await supabase
    .from("members")
    .select("id, full_name, unique_member_id")
    .eq("unique_member_id", "MEM-1002")
    .single();

  const { data: attendanceHistory } = await supabase
    .from("attendance_records")
    .select(
      `
      id,
      status,
      check_in_at,
      check_out_at,
      check_in_method,
      check_out_method,
      meeting:meetings (
        id,
        title,
        meeting_type,
        actual_start_at,
        group:groups (name)
      )
    `,
    )
    .eq("member_id", member?.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/member/dashboard"
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
        <Badge
          variant="outline"
          className="text-[10px] text-blue-300 border-blue-500/30"
        >
          PERSONAL RECORD
        </Badge>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-extrabold text-white">
          Attendance History
        </h1>
        <p className="text-xs text-slate-400">
          Personal record of verified group meetings and check-in timestamps.
        </p>
      </div>

      {/* History List */}
      <div className="space-y-3">
        {attendanceHistory && attendanceHistory.length > 0 ? (
          attendanceHistory.map((item: any) => {
            const meeting = Array.isArray(item.meeting)
              ? item.meeting[0]
              : item.meeting;
            const group = Array.isArray(meeting?.group)
              ? meeting?.group[0]
              : meeting?.group;
            return (
              <Card key={item.id} className="glass-panel border-slate-800">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-100">
                        {meeting?.title}
                      </h3>
                      <p className="text-xs text-slate-400">{group?.name}</p>
                    </div>
                    <Badge
                      status={item.status}
                      variant="status"
                      className="text-[10px]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-300 font-mono">
                    <div>
                      <span className="text-slate-500 block text-[10px] font-sans">
                        Check-In
                      </span>
                      {item.check_in_at ? formatTime(item.check_in_at) : "—"} (
                      {item.check_in_method || "Pending"})
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-sans">
                        Check-Out
                      </span>
                      {item.check_out_at ? formatTime(item.check_out_at) : "—"}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card className="glass-panel border-slate-800 p-8 text-center text-xs text-slate-500">
            <History className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-60" />
            No meeting records found yet. Scan the meeting QR code during
            sessions to build your verified record.
          </Card>
        )}
      </div>
    </div>
  );
}
