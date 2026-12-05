import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft, MapPinned } from "lucide-react";
import { formatDateTime, formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatDurationSeconds } from "@/lib/location-requests";

export const dynamic = "force-dynamic";

export default async function AdminMeetingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: meeting } = await supabase
    .from("meetings")
    .select(
      `
      *,
      group:groups (id, name),
      leader:members!meetings_leader_id_fkey (id, full_name, unique_member_id),
      meeting_summaries (*),
      meeting_decisions (*),
      meeting_action_items (*, assigned_member:members(full_name, unique_member_id)),
      meeting_participants (*, member:members(id, full_name, unique_member_id, phone_number)),
      attendance_records (*, member:members(id, full_name, unique_member_id))
    `,
    )
    .eq("id", id)
    .single();

  if (!meeting) notFound();

  const group = Array.isArray(meeting.group) ? meeting.group[0] : meeting.group;
  const leader = Array.isArray(meeting.leader)
    ? meeting.leader[0]
    : meeting.leader;
  const summary = Array.isArray(meeting.meeting_summaries)
    ? meeting.meeting_summaries[0]
    : meeting.meeting_summaries;

  const totalParticipants = meeting.meeting_participants?.length || 0;
  const completed =
    meeting.attendance_records?.filter((a: any) => a.status === "COMPLETED")
      .length || 0;
  const checkedIn =
    meeting.attendance_records?.filter((a: any) => a.status === "CHECKED_IN")
      .length || 0;
  const incomplete =
    meeting.attendance_records?.filter(
      (a: any) => a.status === "INCOMPLETE" || a.status === "CHECKOUT_PENDING",
    ).length || 0;
  const absent = totalParticipants - (completed + checkedIn + incomplete);

  const hasValidMeetingCoords =
    meeting.latitude != null &&
    meeting.longitude != null &&
    !(
      meeting.start_location_status === "GPS_UNAVAILABLE" &&
      meeting.end_location_status !== "VERIFIED" &&
      meeting.end_location_status !== "OUT_OF_RANGE"
    );
  const googleMapsUrl = hasValidMeetingCoords
    ? `https://www.google.com/maps/search/?api=1&query=${meeting.latitude},${meeting.longitude}`
    : null;

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/meetings"
          className="flex items-center gap-1.5 text-xs text-gs-text-secondary hover:text-gs-text-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Meetings</span>
        </Link>
        <Badge status={meeting.status} variant="status" />
      </div>

      {/* Meeting Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
            {meeting.title}
          </h1>
          <Badge variant="outline">{meeting.meeting_type}</Badge>
        </div>
        <p className="text-[13px] text-gs-text-secondary">
          {group?.name} · Led by {leader?.full_name}
        </p>
      </div>

      {/* Meta Strip */}
      <div className="flex flex-wrap gap-x-8 gap-y-4 py-3 border-y border-gs-border text-xs">
        <div>
          <span className="text-gs-text-tertiary block text-[11px]">Started</span>
          <span className="text-gs-text-primary font-mono whitespace-nowrap">
            {formatDateTime(meeting.actual_start_at || meeting.created_at)}
          </span>
        </div>
        <div>
          <span className="text-gs-text-tertiary block text-[11px]">Ended</span>
          <span className="text-gs-text-primary font-mono whitespace-nowrap">
            {meeting.actual_end_at
              ? formatDateTime(meeting.actual_end_at)
              : "In Progress"}
          </span>
        </div>
        {meeting.duration_seconds != null && (
          <div>
            <span className="text-gs-text-tertiary block text-[11px]">Duration</span>
            <span className="text-gs-text-primary font-mono whitespace-nowrap">
              {formatDurationSeconds(meeting.duration_seconds)}
            </span>
          </div>
        )}
        {meeting.start_location_status && (
          <div>
            <span className="text-gs-text-tertiary block text-[11px]">Start Venue Check</span>
            <span className="text-gs-text-primary font-mono whitespace-nowrap">
              {meeting.start_location_status}
              {meeting.start_location_distance_meters != null
                ? ` (${meeting.start_location_distance_meters}m)`
                : ""}
            </span>
          </div>
        )}
        {meeting.end_location_status && (
          <div>
            <span className="text-gs-text-tertiary block text-[11px]">Submit Venue Check</span>
            <span className="text-gs-text-primary font-mono whitespace-nowrap">
              {meeting.end_location_status}
              {meeting.end_location_distance_meters != null
                ? ` (${meeting.end_location_distance_meters}m)`
                : ""}
            </span>
          </div>
        )}
        
        {/* Exact GPS and Map Action */}
        <div className="flex items-center gap-4">
          <div>
            <span className="text-gs-text-tertiary block text-[11px]">Location Coordinates</span>
            <span className="text-gs-text-primary font-mono whitespace-nowrap">
              {hasValidMeetingCoords
                ? `${Number(meeting.latitude).toFixed(4)}, ${Number(meeting.longitude).toFixed(4)}`
                : "Not recorded"}
            </span>
          </div>
          {googleMapsUrl && (
            <div className="translate-y-1">
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-7 items-center justify-center rounded-md border border-gs-border bg-transparent px-3 text-[11px] font-medium transition-colors hover:bg-gs-hover gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
                  <MapPinned className="w-3.5 h-3.5 text-blue-500" />
                  ካርታ ላይ ይመልከቱ (Open in Map)
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Attendance Summary Strip */}
      <div className="flex items-center gap-6 text-xs">
        <div>
          <span className="text-2xl font-semibold text-gs-text-primary">
            {totalParticipants}
          </span>
          <span className="text-gs-text-tertiary ml-1.5">expected</span>
        </div>
        <div>
          <span className="text-2xl font-semibold text-gs-green">
            {completed + checkedIn}
          </span>
          <span className="text-gs-text-tertiary ml-1.5">present</span>
        </div>
        {incomplete > 0 && (
          <div>
            <span className="text-2xl font-semibold text-gs-yellow">
              {incomplete}
            </span>
            <span className="text-gs-text-tertiary ml-1.5">incomplete</span>
          </div>
        )}
        {absent > 0 && (
          <div>
            <span className="text-2xl font-semibold text-gs-red">{absent}</span>
            <span className="text-gs-text-tertiary ml-1.5">absent</span>
          </div>
        )}
      </div>

      {/* Summary & Decisions — two columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
            Meeting Summary
          </h2>
          <div className="p-4 rounded-lg bg-gs-surface border border-gs-border">
            <p className="text-xs text-gs-text-primary leading-relaxed whitespace-pre-wrap">
              {summary?.summary || "No summary recorded."}
            </p>
          </div>
        </div>
        <div>
          <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
            Decisions
          </h2>
          {meeting.meeting_decisions && meeting.meeting_decisions.length > 0 ? (
            <div className="space-y-1.5">
              {meeting.meeting_decisions.map((dec: any) => (
                <div
                  key={dec.id}
                  className="py-2 px-3 rounded-lg bg-gs-surface border border-gs-border text-xs text-gs-text-primary flex items-start gap-2"
                >
                  <span className="text-gs-blue mt-0.5">•</span>
                  <span>{dec.content}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-gs-surface border border-gs-border text-xs text-gs-text-tertiary">
              No decisions recorded.
            </div>
          )}
        </div>
      </div>

      {/* Action Items */}
      {meeting.meeting_action_items &&
        meeting.meeting_action_items.length > 0 && (
          <div>
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
              Action Items
            </h2>
            <div className="rounded-lg border border-gs-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                  <tr>
                    <th className="py-2 px-4 font-medium">Description</th>
                    <th className="py-2 px-3 font-medium">Assignee</th>
                    <th className="py-2 px-3 font-medium">Due</th>
                    <th className="py-2 px-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gs-border">
                  {meeting.meeting_action_items.map((ai: any) => {
                    const assignee = Array.isArray(ai.assigned_member)
                      ? ai.assigned_member[0]
                      : ai.assigned_member;
                    return (
                      <tr
                        key={ai.id}
                        className="hover:bg-gs-hover transition-colors"
                      >
                        <td className="py-2.5 px-4 text-gs-text-primary">
                          {ai.description}
                        </td>
                        <td className="py-2.5 px-3 text-gs-text-secondary">
                          {assignee ? assignee.full_name : "Unassigned"}
                        </td>
                        <td className="py-2.5 px-3 text-gs-text-secondary font-mono">
                          {formatDate(ai.due_date)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <Badge status={ai.status} variant="status" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* Live Camera Crowd Verification (if captured) */}
      {(meeting.live_verification_photo_url || meeting.detected_headcount != null) && (
        <div className="rounded-lg border border-gs-border bg-gs-surface p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest">
              Live Camera Crowd Verification
            </h2>
            <Badge
              variant={meeting.headcount_match_status === "MATCHED" ? "success" : "warning"}
            >
              {meeting.headcount_match_status || "CAPTURED"}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 rounded-md bg-gs-bg border border-gs-border">
              <span className="text-gs-text-tertiary block text-[10px]">AI Detected</span>
              <span className="font-bold text-sm text-gs-text-primary">
                {meeting.detected_headcount ?? "—"}
              </span>
            </div>
            <div className="p-2.5 rounded-md bg-gs-bg border border-gs-border">
              <span className="text-gs-text-tertiary block text-[10px]">Recorded Attendance</span>
              <span className="font-bold text-sm text-gs-text-primary">
                {meeting.recorded_attendance_count ?? "—"}
              </span>
            </div>
            <div className="p-2.5 rounded-md bg-gs-bg border border-gs-border">
              <span className="text-gs-text-tertiary block text-[10px]">Difference (±2 Normal)</span>
              <span className="font-bold text-sm text-gs-text-primary">
                {meeting.headcount_difference ?? "—"}
              </span>
            </div>
          </div>
          {meeting.live_verification_photo_url && (
            <img
              src={meeting.live_verification_photo_url}
              alt="Live Meeting Verification"
              className="w-full max-h-72 object-contain rounded-lg border border-gs-border bg-black/5"
            />
          )}
        </div>
      )}

      {/* Participant Attendance */}
      <div>
        <h2 className="text-xs font-mono font-medium text-gs-text-tertiary uppercase tracking-widest mb-3">
          Attendance ({totalParticipants} expected)
        </h2>
        <div className="rounded-lg border border-gs-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gs-surface text-gs-text-tertiary border-b border-gs-border text-[10px] font-mono uppercase tracking-wider">
                <tr>
                  <th className="py-2 px-4 font-medium">Member ID</th>
                  <th className="py-2 px-3 font-medium">Name</th>
                  <th className="py-2 px-3 font-medium">Method</th>
                  <th className="py-2 px-3 font-medium">Check-In</th>
                  <th className="py-2 px-3 font-medium">Check-Out</th>
                  <th className="py-2 px-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gs-border">
                {meeting.meeting_participants?.map((p: any) => {
                  const mem = Array.isArray(p.member) ? p.member[0] : p.member;
                  const att = meeting.attendance_records?.find(
                    (a: any) => a.member_id === p.member_id,
                  );
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-gs-hover transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono font-medium text-gs-blue">
                        {mem?.unique_member_id}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-gs-text-primary">
                        {mem?.full_name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-gs-text-secondary">
                        {att?.check_in_method || "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-gs-text-secondary">
                        {att?.check_in_at
                          ? formatDateTime(att.check_in_at)
                          : "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-gs-text-secondary">
                        {att?.check_out_at
                          ? formatDateTime(att.check_out_at)
                          : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Badge
                          status={att?.status || "INVITED"}
                          variant="status"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
