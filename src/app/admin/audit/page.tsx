import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const supabase = await createClient();

  const { data: auditEvents } = await supabase
    .from("audit_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
          Audit Log
        </h1>
        <p className="text-[13px] text-gs-text-secondary mt-0.5">
          System events and administrative actions
        </p>
      </div>

      {/* Dense Table */}
      <div className="rounded-lg border border-gs-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4 font-medium">Timestamp</th>
                <th className="py-2.5 px-3 font-medium">Action</th>
                <th className="py-2.5 px-3 font-medium">Entity Type</th>
                <th className="py-2.5 px-3 font-medium">Entity ID</th>
                <th className="py-2.5 px-4 font-medium">Reason / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gs-border">
              {auditEvents && auditEvents.length > 0 ? (
                auditEvents.map((event) => {
                  const isError =
                    event.event_type.includes("FAILED") ||
                    event.event_type.includes("ERROR");
                  return (
                    <tr
                      key={event.id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-gs-text-secondary">
                        {formatDateTime(event.created_at)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono font-medium ${
                            isError
                              ? "bg-gs-red/10 text-gs-red"
                              : "bg-gs-blue/10 text-gs-blue"
                          }`}
                        >
                          {event.event_type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-gs-text-primary">
                        {event.entity_type}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[10px] text-gs-text-tertiary">
                        {event.entity_id}
                      </td>
                      <td className="py-2.5 px-4 text-gs-text-secondary truncate max-w-sm">
                        {event.reason || "—"}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-gs-text-tertiary"
                  >
                    No audit events recorded.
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
