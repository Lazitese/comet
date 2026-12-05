import type { SupabaseClient } from "@supabase/supabase-js";
import type { PendingLocationChangeRequest } from "@/lib/location-requests";

/**
 * Fetches pending venue location change requests safely (returns empty array if migration hasn't run yet).
 */
export async function fetchPendingLocationRequestsServer(
  supabase: SupabaseClient,
  groupId?: string,
): Promise<PendingLocationChangeRequest[]> {
  try {
    let query = supabase
      .from("location_change_requests")
      .select(
        `
        id,
        group_id,
        current_latitude,
        current_longitude,
        requested_latitude,
        requested_longitude,
        requested_accuracy,
        distance_from_current_meters,
        reason,
        status,
        created_at,
        group:groups(id, name, woreda),
        member:members(id, full_name)
      `,
      )
      .eq("status", "PENDING")
      .order("created_at", { ascending: false })
      .limit(50);

    if (groupId) {
      query = query.eq("group_id", groupId);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map((row: any) => {
      const grp = Array.isArray(row.group) ? row.group[0] : row.group;
      const mem = Array.isArray(row.member) ? row.member[0] : row.member;
      return {
        id: row.id,
        group_id: row.group_id,
        groupName: grp?.name || "የብልጽግና ቤተሰብ",
        woreda: grp?.woreda || "",
        leaderName: mem?.full_name || null,
        current_latitude: row.current_latitude,
        current_longitude: row.current_longitude,
        requested_latitude: row.requested_latitude,
        requested_longitude: row.requested_longitude,
        requested_accuracy: row.requested_accuracy,
        distance_from_current_meters: row.distance_from_current_meters,
        reason: row.reason,
        status: row.status,
        created_at: row.created_at,
      };
    });
  } catch {
    return [];
  }
}
