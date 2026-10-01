"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function startMeetingAction(params: {
  occurrenceId?: string | null;
  groupId: string;
  leaderId: string;
  meetingType: "SCHEDULED" | "EXTRA";
  title: string;
  agenda?: string;
  latitude?: number | null;
  longitude?: number | null;
  radiusMeters?: number;
  region?: string | null;
  city?: string | null;
  subCity?: string | null;
  woreda?: string | null;
  kebele?: string | null;
  locationSource?: string | null;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { data: meetingId, error } = await supabase.rpc("rpc_start_meeting", {
    p_occurrence_id: params.occurrenceId || null,
    p_group_id: params.groupId,
    p_leader_id: params.leaderId,
    p_meeting_type: params.meetingType,
    p_title: params.title,
    p_agenda: params.agenda || null,
    p_lat: params.latitude || null,
    p_lon: params.longitude || null,
    p_radius: params.radiusMeters || 50,
    p_actor_id: actorId,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Update administrative location details if provided
  if (params.region || params.city || params.subCity || params.woreda || params.kebele) {
    await supabase.from("meetings").update({
      region: params.region || null,
      city: params.city || null,
      sub_city: params.subCity || null,
      woreda: params.woreda || null,
      kebele: params.kebele || null,
      location_source: params.locationSource || null,
      location_resolved_at: new Date().toISOString()
    }).eq("id", meetingId);
  }

  revalidatePath(`/leader/meetings/${meetingId}`);
  revalidatePath("/admin/dashboard");
  return { success: true, meetingId };
}

export async function generateAttendanceTokenAction(params: {
  meetingId: string;
  phase: "CHECK_IN" | "CHECK_OUT";
  validitySeconds?: number;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("rpc_generate_attendance_token", {
    p_meeting_id: params.meetingId,
    p_phase: params.phase,
    p_validity_seconds: params.validitySeconds || 25,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, tokenData: data };
}

export async function setCheckoutPhaseAction(meetingId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("meetings")
    .update({ status: "CHECKOUT_PENDING", updated_at: new Date().toISOString() })
    .eq("id", meetingId);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/leader/meetings/${meetingId}`);
  return { success: true };
}

export async function completeMeetingAction(params: {
  meetingId: string;
  summary: string;
  decisions?: { content: string }[];
  actionItems?: { description: string; assigned_member_id?: string; due_date?: string }[];
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { data, error } = await supabase.rpc("rpc_complete_meeting", {
    p_meeting_id: params.meetingId,
    p_summary: params.summary,
    p_decisions: params.decisions || [],
    p_action_items: params.actionItems || [],
    p_actor_id: actorId,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/leader/meetings/${params.meetingId}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/meetings");
  revalidatePath("/admin/analytics");
  return { success: true, result: data };
}
