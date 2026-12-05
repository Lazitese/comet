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

  const baseArgs = {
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
  };

  let { data: meetingId, error } = await supabase.rpc("rpc_start_meeting_v2", {
    ...baseArgs,
    p_location_name: null,
    p_accuracy: null,
  });

  if (
    error &&
    /Could not find the function|rpc_start_meeting_v2/i.test(error.message)
  ) {
    const fallback = await supabase.rpc("rpc_start_meeting", baseArgs);
    meetingId = fallback.data;
    error = fallback.error;
  }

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

const LEADER_FAMILY_ROLES = new Set([
  "የቤተሰብ ሰብሳቢ",
  "የቤተሰብ ሰባሳቢ",
  "ሰብሳቢ",
  "ም/ሰብሰብ",
  "ምክትል ሰብሳቢ",
  "ም/ሰብሳቢ",
  "ቤ/ሰብሳቢ",
  "ህ/ሰብሳቢ",
  "መ/ድ/ሰብሳቢ",
  "መ/ድ/ም/ሰብሳቢ",
]);

export async function createAdminMeetingAction(params: {
  groupId: string;
  title: string;
  agenda?: string;
  meetingType: "SCHEDULED" | "EXTRA";
  mode: "SCHEDULE" | "START_NOW";
  scheduledStartAt?: string | null;
  topicId?: string | null;
  documentUrl?: string | null;
  documentName?: string | null;
  documentMimeType?: string | null;
}): Promise<{ success: boolean; meetingId?: string; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;
    if (!actorId) {
      return {
        success: false,
        error:
          "Admin session not authenticated with Supabase. Sign in on /login with your Admin email (e.g. admin@govsync.org).",
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", actorId)
      .maybeSingle();

    if (!profile || !["SUPER_ADMIN", "ADMIN"].includes(profile.role)) {
      return {
        success: false,
        error: "Super Admin or Admin privileges required.",
      };
    }

    if (!params.groupId) {
      return { success: false, error: "Target family group is required" };
    }
    if (!params.title?.trim()) {
      return { success: false, error: "Meeting title is required" };
    }

    const { data: group } = await supabase
      .from("groups")
      .select("id, name, registered_latitude, registered_longitude, registered_radius_meters")
      .eq("id", params.groupId)
      .single();

    if (!group) {
      return { success: false, error: "Family group not found" };
    }

    // Resolve active leader from group_leadership_assignments or role_in_family
    let leaderId: string | null = null;
    let leaderAuthUserId: string | null = null;

    const { data: glaRows } = await supabase
      .from("group_leadership_assignments")
      .select("member_id, member:members(id, auth_user_id)")
      .eq("group_id", params.groupId)
      .is("ends_at", null)
      .limit(1);

    const gla = glaRows?.[0] as
      | { member_id?: string; member?: { id?: string; auth_user_id?: string | null } | Array<{ id?: string; auth_user_id?: string | null }> }
      | undefined;

    if (gla?.member_id) {
      leaderId = gla.member_id;
      const mem = Array.isArray(gla.member) ? gla.member[0] : gla.member;
      leaderAuthUserId = mem?.auth_user_id ?? null;
    } else {
      const { data: mgaRows } = await supabase
        .from("member_group_assignments")
        .select("member_id, role_in_family, member:members(id, auth_user_id)")
        .eq("group_id", params.groupId)
        .is("ends_at", null);

      for (const row of mgaRows || []) {
        if (LEADER_FAMILY_ROLES.has((row.role_in_family || "").trim())) {
          leaderId = row.member_id;
          const mem = Array.isArray(row.member) ? row.member[0] : row.member;
          leaderAuthUserId = mem?.auth_user_id ?? null;
          break;
        }
      }
    }

    if (!leaderId) {
      return {
        success: false,
        error: "No active family leader is assigned to this family group yet",
      };
    }

    const cleanTitle = params.title.trim();
    const cleanAgenda = params.agenda?.trim() || null;

    if (params.mode === "START_NOW") {
      const { data: existingActive } = await supabase
        .from("meetings")
        .select("id")
        .eq("group_id", params.groupId)
        .in("status", ["ACTIVE", "CHECKOUT_PENDING"])
        .limit(1);

      if (existingActive && existingActive.length > 0) {
        return {
          success: false,
          error: "This family already has an active meeting in progress",
        };
      }

      const startRes = await startMeetingAction({
        groupId: params.groupId,
        leaderId,
        meetingType: params.meetingType,
        title: cleanTitle,
        agenda: cleanAgenda || undefined,
        latitude: null,
        longitude: null,
        radiusMeters: group.registered_radius_meters || 120,
      });

      if (!startRes.success || !startRes.meetingId) {
        return { success: false, error: startRes.error || "Failed to start meeting" };
      }

      if (params.topicId || params.documentUrl) {
        await supabase
          .from("meetings")
          .update({
            topic_id: params.topicId || null,
            document_url: params.documentUrl || null,
            document_name: params.documentName || null,
            document_mime_type: params.documentMimeType || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", startRes.meetingId);
      }

      revalidatePath("/admin/meetings");
      revalidatePath("/admin/dashboard");
      return { success: true, meetingId: startRes.meetingId };
    }

    const scheduledAt = params.scheduledStartAt
      ? new Date(params.scheduledStartAt).toISOString()
      : new Date().toISOString();

    const { data: created, error: insertErr } = await supabase
      .from("meetings")
      .insert({
        group_id: params.groupId,
        leader_id: leaderId,
        meeting_type: params.meetingType,
        title: cleanTitle,
        agenda: cleanAgenda,
        topic_id: params.topicId || null,
        document_url: params.documentUrl || null,
        document_name: params.documentName || null,
        document_mime_type: params.documentMimeType || null,
        latitude: group.registered_latitude ?? null,
        longitude: group.registered_longitude ?? null,
        location_radius_meters: group.registered_radius_meters || 120,
        scheduled_start_at: scheduledAt,
        status: "DRAFT",
      })
      .select("id")
      .single();

    if (insertErr || !created) {
      return {
        success: false,
        error: insertErr?.message || "Failed to schedule meeting",
      };
    }

    await supabase.from("audit_events").insert({
      actor_id: actorId,
      event_type: "MEETING_SCHEDULED",
      entity_type: "meetings",
      entity_id: created.id,
      new_data: {
        group_id: params.groupId,
        leader_id: leaderId,
        title: cleanTitle,
        scheduled_start_at: scheduledAt,
      },
      reason: "Super Admin scheduled new family meeting",
    });

    if (leaderAuthUserId) {
      await supabase.from("notifications").insert({
        recipient_id: leaderAuthUserId,
        type: "MEETING_SCHEDULED",
        title: `አዲስ ስብሰባ ተይዟል — ${group.name}`,
        body: cleanTitle,
        status: "DELIVERED",
        related_entity_type: "meetings",
        related_entity_id: created.id,
        sent_at: new Date().toISOString(),
      });
    }

    revalidatePath("/admin/meetings");
    revalidatePath("/admin/dashboard");
    return { success: true, meetingId: created.id };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create meeting",
    };
  }
}
