import { createClient } from "@/lib/supabase/server";
import { DashboardHeader } from "@/components/admin/dashboard/dashboard-header";
import { MeetingAccountability } from "@/components/admin/dashboard/meeting-accountability";
import { GroupPerformance } from "@/components/admin/dashboard/group-performance";
import { TodayCommandArea } from "@/components/admin/dashboard/today-command-area";
import { ExceptionsCenter } from "@/components/admin/dashboard/exceptions-center";
import { OperationalActivity } from "@/components/admin/dashboard/operational-activity";
import { AttendanceParticipation } from "@/components/admin/dashboard/attendance-participation";
import { VerificationAnalytics } from "@/components/admin/dashboard/verification-analytics";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // 1. Fetch compliance summary
  const { data: complianceSummary } = await supabase
    .from("v_group_compliance_summary")
    .select("*");

  const { data: attendanceSummary } = await supabase
    .from("v_member_attendance_summary")
    .select("*");

  // Calculate top-level stats
  let expected = 0;
  let completed = 0;
  let missed = 0;
  let unrecorded = 0;
  
  if (complianceSummary) {
    expected = complianceSummary.reduce((sum, g) => sum + (g.total_expected_meetings || 0), 0);
    completed = complianceSummary.reduce((sum, g) => sum + (g.completed_meetings || 0), 0);
    unrecorded = complianceSummary.reduce((sum, g) => sum + (g.unrecorded_meetings || 0), 0);
    missed = unrecorded; // Treating unrecorded as missed for the top level summary
  }

  const meetingCompliancePercent = expected > 0 ? ((completed / expected) * 100).toFixed(1) : "—";
  
  let totalAttendancesExpected = 0;
  let totalAttendancesCompleted = 0;
  
  if (attendanceSummary) {
    totalAttendancesExpected = attendanceSummary.reduce((sum, m) => sum + (m.total_expected_meetings || 0), 0);
    totalAttendancesCompleted = attendanceSummary.reduce((sum, m) => sum + (m.completed_attendances || 0), 0);
  }
  const attendanceCompliancePercent = totalAttendancesExpected > 0 ? ((totalAttendancesCompleted / totalAttendancesExpected) * 100).toFixed(1) : "—";
  
  // 2. Fetch Recent Meeting Occurrences
  const { data: recentOccurrences } = await supabase
    .from("meeting_occurrences")
    .select(`
      id, expected_start_at, status,
      group:groups(id, name),
      meetings (
        id, status, actual_start_at,
        meeting_participants(id),
        attendance_records(id, status)
      )
    `)
    .order("expected_start_at", { ascending: false })
    .limit(30);

  // 3. Fetch Today's Meetings
  const todayStart = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
  const todayEnd = new Date(new Date().setHours(23, 59, 59, 999)).toISOString();
  const { data: todayOccurrences } = await supabase
    .from("meeting_occurrences")
    .select(`
      id, expected_start_at, status,
      group:groups(id, name),
      schedule:meeting_schedules(title),
      meetings (
        id, status, actual_start_at,
        meeting_participants(id),
        attendance_records(id, status)
      )
    `)
    .gte("expected_start_at", todayStart)
    .lte("expected_start_at", todayEnd)
    .order("expected_start_at", { ascending: true });

  // 4. Fetch Operational Activity
  const { data: recentActivity } = await supabase
    .from("audit_events")
    .select("*")
    .in("event_type", [
      "MEETING_STARTED", "MEETING_COMPLETED", "MEMBER_TRANSFERRED",
      "MEMBER_VERIFIED", "MEETING_MISSED", "MEETING_CANCELLED"
    ])
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <div className="min-h-screen bg-gs-bg text-gs-text-primary p-8 lg:p-12 font-sans animate-fade-in space-y-16 max-w-7xl mx-auto">
      
      {/* 1. OVERVIEW HERO */}
      <DashboardHeader 
        stats={{
          expected,
          completed,
          missed,
          unrecorded,
          meetingCompliancePercent,
          attendanceCompliancePercent,
          totalVerified: totalAttendancesCompleted
        }}
      />

      {/* 2. TODAY */}
      <section>
        <div className="mb-6 border-b border-gs-border/60 pb-2">
          <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Today</h2>
        </div>
        <TodayCommandArea todayOccurrences={todayOccurrences || []} />
      </section>

      {/* 3. MEETING ACCOUNTABILITY MATRIX */}
      <section>
        <div className="mb-6 border-b border-gs-border/60 pb-2 mt-8">
          <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Meeting accountability</h2>
        </div>
        <MeetingAccountability occurrences={recentOccurrences || []} />
      </section>

      {/* 4. GROUP PERFORMANCE & ATTENDANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-8">
        <section>
          <div className="mb-6 border-b border-gs-border/60 pb-2">
            <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Group performance</h2>
          </div>
          <GroupPerformance groups={complianceSummary || []} occurrences={recentOccurrences || []} />
        </section>
        
        <section>
          <div className="mb-6 border-b border-gs-border/60 pb-2">
            <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Attendance & participation</h2>
          </div>
          <AttendanceParticipation />
        </section>
      </div>

      {/* 5. VERIFICATION */}
      <section>
        <div className="mb-6 border-b border-gs-border/60 pb-2 mt-8">
          <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Verification</h2>
        </div>
        <VerificationAnalytics stats={{ totalVerified: totalAttendancesCompleted }} />
      </section>

      {/* 6. EXCEPTIONS */}
      <section>
        <div className="mb-6 border-b border-gs-border/60 pb-2 mt-8">
          <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Needs attention</h2>
        </div>
        <ExceptionsCenter occurrences={recentOccurrences || []} compliance={complianceSummary || []} />
      </section>

      {/* 7. RECENT ACTIVITY */}
      <section>
        <div className="mb-6 border-b border-gs-border/60 pb-2 mt-8">
          <h2 className="text-xl font-bold text-gs-text-primary tracking-tight font-benaiah">Recent activity</h2>
        </div>
        <OperationalActivity activity={recentActivity || []} />
      </section>

    </div>
  );
}
