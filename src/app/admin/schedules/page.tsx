import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ScheduleClientControls } from "@/components/admin/schedule-client-controls";

export const dynamic = "force-dynamic";

export default async function AdminSchedulesPage() {
  const supabase = await createClient();

  const { data: schedules } = await supabase
    .from("meeting_schedules")
    .select(
      `
      id,
      title,
      schedule_type,
      cron_expression,
      time_zone,
      status,
      created_at,
      group:groups (id, name, status)
    `,
    )
    .order("created_at", { ascending: false });

  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, status")
    .eq("status", "ACTIVE")
    .order("name", { ascending: true });

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
            Schedules
          </h1>
          <p className="text-[13px] text-gs-text-secondary mt-0.5">
            {schedules?.length || 0} active meeting configurations
          </p>
        </div>
        <ScheduleClientControls groups={groups || []} />
      </div>

      {/* Dense Table */}
      <div className="rounded-lg border border-gs-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4 font-medium">Title</th>
                <th className="py-2.5 px-3 font-medium">Group</th>
                <th className="py-2.5 px-3 font-medium text-center">Type</th>
                <th className="py-2.5 px-3 font-medium">Cron / Recurrence</th>
                <th className="py-2.5 px-3 font-medium">Timezone</th>
                <th className="py-2.5 px-3 font-medium text-center">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border">
              {schedules && schedules.length > 0 ? (
                schedules.map((schedule) => {
                  const group = Array.isArray(schedule.group)
                    ? schedule.group[0]
                    : schedule.group;
                  return (
                    <tr
                      key={schedule.id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-gs-text-primary">
                        {schedule.title}
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          href={`/admin/groups/${group?.id}`}
                          className="text-gs-text-primary hover:text-gs-blue transition-colors"
                        >
                          {group?.name}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant="outline">
                          {schedule.schedule_type}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 font-mono text-gs-text-secondary">
                        {schedule.cron_expression || "Custom"}
                      </td>
                      <td className="py-3 px-3 font-mono text-[10px] text-gs-text-tertiary">
                        {schedule.time_zone}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge status={schedule.status} variant="status" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <ScheduleClientControls
                          schedule={schedule}
                          groups={groups || []}
                          isTableRowAction
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-gs-text-tertiary"
                  >
                    No schedules defined.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
