export interface PendingLocationChangeRequest {
  id: string;
  group_id: string;
  groupName: string;
  woreda: string;
  leaderName: string | null;
  current_latitude: number | null;
  current_longitude: number | null;
  requested_latitude: number;
  requested_longitude: number;
  requested_accuracy: number | null;
  distance_from_current_meters: number | null;
  reason: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  created_at: string;
}

/**
 * Formats seconds as HH:MM:SS for report and meeting timing display.
 */
export function formatDurationSeconds(totalSeconds?: number | null): string | null {
  if (totalSeconds == null || Number.isNaN(totalSeconds)) return null;
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600)
    .toString()
    .padStart(2, "0");
  const m = Math.floor((safe % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const s = (safe % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}
