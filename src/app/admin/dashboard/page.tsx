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

  // 1. Fetch compliance summary (group-level)
  const { data: complianceSummary } = await supabase
    .from("v_group_compliance_summary")
    .select("*");

  // 2. Fetch member attendance summary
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
    missed = unrecorded;
  }

  const meetingCompliancePercent = expected > 0 ? ((completed / expected) * 100).toFixed(1) : "0.0";
  
  let totalAttendancesExpected = 0;
  let totalAttendancesCompleted = 0;
  
  if (attendanceSummary) {
    totalAttendancesExpected = attendanceSummary.reduce((sum, m) => sum + (m.total_expected_meetings || 0), 0);
    totalAttendancesCompleted = attendanceSummary.reduce((sum, m) => sum + (m.completed_attendances || 0), 0);
  }
  const attendanceCompliancePercent = totalAttendancesExpected > 0 ? ((totalAttendancesCompleted / totalAttendancesExpected) * 100).toFixed(1) : "0.0";
  
  // 3. Fetch Recent Meeting Occurrences (30 most recent)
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

  // 4. Fetch Today's Meetings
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

  // 5. Fetch Operational Activity
  const { data: recentActivity } = await supabase
    .from("audit_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  // 6. Fetch real verification & enrollment stats
  const { count: verificationCount } = await supabase
    .from("verification_events")
    .select("*", { count: "exact", head: true });

  const { count: enrollmentCount } = await supabase
    .from("identity_enrollments")
    .select("*", { count: "exact", head: true });

  const { count: attendanceRecordCount } = await supabase
    .from("attendance_records")
    .select("*", { count: "exact", head: true });

  // 7. Fetch meeting schedules for frequency info
  const { data: schedules } = await supabase
    .from("meeting_schedules")
    .select("id, title, frequency, group_id");

  // Group allocations from compliance summary
  const groupQuotas = (complianceSummary || []).map((g) => ({
    id: g.group_id,
    name: g.group_name.replace(" Group", "").replace(" Initiative", "").replace(" Women Circle", ""),
    fullName: g.group_name,
    expected: g.total_expected_meetings || 0,
    completed: g.completed_meetings || 0,
    pending: Math.max(0, (g.total_expected_meetings || 0) - (g.completed_meetings || 0)),
    compliance: Number(g.compliance_percentage || 0),
  }));

  // Weekly occurrence pipeline across cycle weeks
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthLabel = monthNames[currentMonth];

  const weekDistribution = [
    { week: `W1 (${monthLabel} 1-7)`, scheduled: 0, completed: 0 },
    { week: `W2 (${monthLabel} 8-14)`, scheduled: 0, completed: 0 },
    { week: `W3 (${monthLabel} 15-21)`, scheduled: 0, completed: 0 },
    { week: `W4 (${monthLabel} 22-${new Date(currentYear, currentMonth + 1, 0).getDate()})`, scheduled: 0, completed: 0 },
  ];

  // Only count occurrences that fall in current month
  const currentMonthOccurrences = (recentOccurrences || []).filter(occ => {
    const d = new Date(occ.expected_start_at);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  currentMonthOccurrences.forEach((occ) => {
    const d = new Date(occ.expected_start_at);
    const day = d.getDate();
    let idx = 0;
    if (day > 21) idx = 3;
    else if (day > 14) idx = 2;
    else if (day > 7) idx = 1;

    weekDistribution[idx].scheduled += 1;
    if (occ.status === "COMPLETED" || occ.meetings?.[0]?.status === "COMPLETED") {
      weekDistribution[idx].completed += 1;
    }
  });

  // If no occurrences found in weekly distribution but we know expected meetings
  const totalInWeeks = weekDistribution.reduce((sum, w) => sum + w.scheduled, 0);
  if (totalInWeeks === 0 && expected > 0) {
    const base = Math.floor(expected / 4);
    const remainder = expected % 4;
    weekDistribution[0].scheduled = base + (remainder > 0 ? 1 : 0);
    weekDistribution[1].scheduled = base + (remainder > 1 ? 1 : 0);
    weekDistribution[2].scheduled = base + (remainder > 2 ? 1 : 0);
    weekDistribution[3].scheduled = base;
  }

  // Build member roster with real attendance data  
  const memberRoster = (attendanceSummary || []).map(m => ({
    id: m.member_id,
    name: m.full_name,
    memberId: m.unique_member_id,
    groupName: m.current_group_name,
    groupId: m.current_group_id,
    totalExpected: m.total_expected_meetings || 0,
    completedAttendances: m.completed_attendances || 0,
    absences: m.absences || 0,
    attendancePercent: Number(m.attendance_percentage || 100),
    status: m.member_status,
  }));

  // Verification stats from real data
  const verificationStats = {
    totalVerifications: verificationCount || 0,
    totalEnrollments: enrollmentCount || 0,
    totalAttendanceRecords: attendanceRecordCount || 0,
    totalMembers: attendanceSummary?.length || 0,
    totalGroups: complianceSummary?.length || 0,
  };

  return (
    <div className="min-h-screen bg-gs-bg text-gs-text-primary p-8 lg:p-12 font-sans animate-fade-in max-w-[1600px] mx-auto">
      
      {/* 1. OVERVIEW HERO */}
      <DashboardHeader 
        stats={{
          expected,
          completed,
          missed,
          unrecorded,
          meetingCompliancePercent,
          attendanceCompliancePercent,
          totalVerified: totalAttendancesCompleted,
          totalGroups: complianceSummary?.length || 0,
          totalMembers: attendanceSummary?.length || 0,
          groupQuotas,
          weekDistribution,
          schedules: schedules || [],
          enrollmentCount: enrollmentCount || 0,
        }}
      />

      {/* COMPOSED WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        
        {/* LEFT COLUMN: Operations & Timeline */}
        <div className="xl:col-span-8 space-y-12">
          
          {/* TODAY */}
          <section>
            <TodayCommandArea todayOccurrences={todayOccurrences || []} />
          </section>

          {/* MEETING ACCOUNTABILITY MATRIX */}
          <section>
            <MeetingAccountability occurrences={recentOccurrences || []} />
          </section>

          {/* GROUP PERFORMANCE */}
          <section>
            <GroupPerformance groups={complianceSummary || []} occurrences={recentOccurrences || []} />
          </section>
        </div>
        
        {/* RIGHT COLUMN: Exceptions, Verification & Activity */}
        <div className="xl:col-span-4 space-y-12">
          
          {/* EXCEPTIONS INBOX */}
          <section>
            <ExceptionsCenter occurrences={recentOccurrences || []} compliance={complianceSummary || []} />
          </section>

          {/* VERIFICATION PIPELINE */}
          <section>
            <VerificationAnalytics stats={verificationStats} />
          </section>

          {/* PARTICIPATION */}
          <section>
            <AttendanceParticipation members={memberRoster} />
          </section>

          {/* RECENT ACTIVITY */}
          <section>
            <OperationalActivity activity={recentActivity || []} />
          </section>
          
        </div>
      </div>

    </div>
  );
}
