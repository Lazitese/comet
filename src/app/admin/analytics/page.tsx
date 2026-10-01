import { createClient } from "@/lib/supabase/server";
import { AnalyticsCharts } from "@/components/admin/analytics-charts";
import { Search } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const supabase = await createClient();

  const [complianceResponse, attendanceResponse] = await Promise.all([
    supabase.from("v_group_compliance_summary").select("*"),
    supabase.from("v_member_attendance_summary").select("*"),
  ]);

  const groupCompliance = complianceResponse.data || [];
  const memberAttendance = attendanceResponse.data || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
          Analytics
        </h1>
        <p className="text-[13px] text-gs-text-secondary mt-0.5">
          Organizational compliance and member attendance insights
        </p>
      </div>

      {/* Main Charts */}
      <AnalyticsCharts
        groupCompliance={groupCompliance}
        memberAttendance={memberAttendance}
      />

      {/* Bottom Data Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
              Top Performing Groups
            </h2>
          </div>
          <div className="rounded-lg border border-gs-border overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Group Name</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Compliance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border">
                {groupCompliance
                  .sort(
                    (a, b) =>
                      (b.compliance_percentage || 0) -
                      (a.compliance_percentage || 0),
                  )
                  .slice(0, 5)
                  .map((g) => (
                    <tr
                      key={g.group_id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-gs-text-primary">
                        {g.group_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-gs-green text-right">
                        {g.compliance_percentage}%
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
              Groups Needing Attention
            </h2>
          </div>
          <div className="rounded-lg border border-gs-border overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Group Name</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Compliance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border">
                {groupCompliance
                  .filter(
                    (g) =>
                      (g.compliance_percentage || 0) < 75 ||
                      (g.unrecorded_meetings || 0) > 0,
                  )
                  .sort(
                    (a, b) =>
                      (a.compliance_percentage || 0) -
                      (b.compliance_percentage || 0),
                  )
                  .slice(0, 5)
                  .map((g) => (
                    <tr
                      key={g.group_id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-gs-text-primary">
                        {g.group_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-gs-red text-right flex flex-col items-end">
                        <span>{g.compliance_percentage}%</span>
                        {(g.unrecorded_meetings || 0) > 0 && (
                          <span className="text-[10px] text-gs-yellow">
                            {g.unrecorded_meetings} unrecorded
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                {groupCompliance.filter(
                  (g) =>
                    (g.compliance_percentage || 0) < 75 ||
                    (g.unrecorded_meetings || 0) > 0,
                ).length === 0 && (
                  <tr>
                    <td
                      colSpan={2}
                      className="py-8 text-center text-gs-text-tertiary"
                    >
                      All groups are operating within healthy parameters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
