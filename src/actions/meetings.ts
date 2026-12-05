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

function normalizeAddisTimestamp(raw?: string | null): string {
  if (!raw) return new Date().toISOString();
  const trimmed = raw.trim();
  const hasExplicitOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalizedInput = hasExplicitOffset
    ? trimmed
    : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)
      ? `${trimmed}+03:00`
      : trimmed;
  const parsed = new Date(normalizedInput);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
}

export interface CreateAdminMeetingResult {
  success: boolean;
  meetingId?: string;
  createdCount?: number;
  skippedActiveCount?: number;
  skippedNoLeaderCount?: number;
  error?: string;
}

export async function createAdminMeetingAction(params: {
  groupId?: string;
  groupIds?: string[];
  title: string;
  agenda?: string;
  meetingType: "SCHEDULED" | "EXTRA";
  mode: "SCHEDULE" | "START_NOW";
  scheduledStartAt?: string | null;
  topicId?: string | null;
  documentUrl?: string | null;
  documentName?: string | null;
  documentMimeType?: string | null;
}): Promise<CreateAdminMeetingResult> {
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

    const requestedGroupIds = Array.from(
      new Set(
        (params.groupIds && params.groupIds.length > 0
          ? params.groupIds
          : params.groupId
            ? [params.groupId]
            : []
        ).filter(Boolean),
      ),
    );

    if (requestedGroupIds.length === 0) {
      return {
        success: false,
        error: "Select at least one family group",
      };
    }
    if (!params.title?.trim()) {
      return { success: false, error: "Meeting title is required" };
    }

    const { data: groups, error: groupsErr } = await supabase
      .from("groups")
      .select(
        "id, name, registered_latitude, registered_longitude, registered_radius_meters",
      )
      .in("id", requestedGroupIds);

    if (groupsErr || !groups || groups.length === 0) {
      return {
        success: false,
        error: groupsErr?.message || "Target family groups not found",
      };
    }

    // Resolve active leaders for all selected groups in two bulk queries
    const leaderByGroup = new Map<
      string,
      { leaderId: string; leaderAuthUserId: string | null }
    >();

    const { data: glaRows } = await supabase
      .from("group_leadership_assignments")
      .select("group_id, member_id, member:members(id, auth_user_id)")
      .in("group_id", requestedGroupIds)
      .is("ends_at", null);

    for (const raw of glaRows || []) {
      const row = raw as {
        group_id?: string;
        member_id?: string;
        member?:
          | { id?: string; auth_user_id?: string | null }
          | Array<{ id?: string; auth_user_id?: string | null }>;
      };
      if (!row.group_id || !row.member_id || leaderByGroup.has(row.group_id)) {
        continue;
      }
      const mem = Array.isArray(row.member) ? row.member[0] : row.member;
      leaderByGroup.set(row.group_id, {
        leaderId: row.member_id,
        leaderAuthUserId: mem?.auth_user_id ?? null,
      });
    }

    const missingAfterGla = requestedGroupIds.filter(
      (id) => !leaderByGroup.has(id),
    );
    if (missingAfterGla.length > 0) {
      const { data: mgaRows } = await supabase
        .from("member_group_assignments")
        .select(
          "group_id, member_id, role_in_family, member:members(id, auth_user_id)",
        )
        .in("group_id", missingAfterGla)
        .is("ends_at", null);

      for (const raw of mgaRows || []) {
        const row = raw as {
          group_id?: string;
          member_id?: string;
          role_in_family?: string | null;
          member?:
            | { id?: string; auth_user_id?: string | null }
            | Array<{ id?: string; auth_user_id?: string | null }>;
        };
        if (
          !row.group_id ||
          !row.member_id ||
          leaderByGroup.has(row.group_id)
        ) {
          continue;
        }
        if (!LEADER_FAMILY_ROLES.has((row.role_in_family || "").trim())) {
          continue;
        }
        const mem = Array.isArray(row.member) ? row.member[0] : row.member;
        leaderByGroup.set(row.group_id, {
          leaderId: row.member_id,
          leaderAuthUserId: mem?.auth_user_id ?? null,
        });
      }
    }

    const eligibleGroups = groups.filter((g) => leaderByGroup.has(g.id));
    const skippedNoLeaderCount = groups.length - eligibleGroups.length;

    if (eligibleGroups.length === 0) {
      return {
        success: false,
        error: "No active family leader is assigned to the selected groups",
      };
    }

    const cleanTitle = params.title.trim();
    const cleanAgenda = params.agenda?.trim() || null;

    if (params.mode === "START_NOW") {
      const { data: activeRows } = await supabase
        .from("meetings")
        .select("group_id")
        .in(
          "group_id",
          eligibleGroups.map((g) => g.id),
        )
        .in("status", ["ACTIVE", "CHECKOUT_PENDING"]);

      const alreadyActiveIds = new Set(
        (activeRows || []).map((r: { group_id: string }) => r.group_id),
      );
      const groupsToStart = eligibleGroups.filter(
        (g) => !alreadyActiveIds.has(g.id),
      );
      const skippedActiveCount = eligibleGroups.length - groupsToStart.length;

      if (groupsToStart.length === 0) {
        return {
          success: false,
          error:
            requestedGroupIds.length === 1
              ? "This family already has an active meeting in progress"
              : "All selected families already have active meetings in progress",
        };
      }

      const startedIds: string[] = [];
      const startedNotifications: Array<{
        recipient_id: string;
        type: string;
        title: string;
        body: string;
        status: string;
        related_entity_type: string;
        related_entity_id: string;
        sent_at: string;
      }> = [];
      const errors: string[] = [];

      const BATCH_SIZE = 8;
      for (let i = 0; i < groupsToStart.length; i += BATCH_SIZE) {
        const chunk = groupsToStart.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(
          chunk.map(async (group) => {
            const resolved = leaderByGroup.get(group.id)!;
            const startRes = await startMeetingAction({
              groupId: group.id,
              leaderId: resolved.leaderId,
              meetingType: params.meetingType,
              title: cleanTitle,
              agenda: cleanAgenda || undefined,
              latitude: null,
              longitude: null,
              radiusMeters: group.registered_radius_meters || 120,
            });
            return { group, resolved, startRes };
          }),
        );

        for (const { group, resolved, startRes } of results) {
          if (startRes.success && startRes.meetingId) {
            startedIds.push(startRes.meetingId);
            if (resolved.leaderAuthUserId) {
              startedNotifications.push({
                recipient_id: resolved.leaderAuthUserId,
                type: "MEETING_STARTED",
                title: `ስብሰባ በአስተዳዳሪ ተጀምሯል — ${group.name}`,
                body: cleanTitle,
                status: "DELIVERED",
                related_entity_type: "meetings",
                related_entity_id: startRes.meetingId,
                sent_at: new Date().toISOString(),
              });
            }
          } else if (startRes.error) {
            errors.push(`${group.name}: ${startRes.error}`);
          }
        }
      }

      if (startedIds.length === 0) {
        return {
          success: false,
          error: errors[0] || "Failed to start meeting",
        };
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
          .in("id", startedIds);
      }

      if (startedNotifications.length > 0) {
        await supabase.from("notifications").insert(startedNotifications);
      }

      revalidatePath("/admin/meetings");
      revalidatePath("/admin/dashboard");
      return {
        success: true,
        meetingId: startedIds[0],
        createdCount: startedIds.length,
        skippedActiveCount,
        skippedNoLeaderCount,
      };
    }

    const scheduledAt = normalizeAddisTimestamp(params.scheduledStartAt);
    const meetingPayloads = eligibleGroups.map((group) => ({
      group_id: group.id,
      leader_id: leaderByGroup.get(group.id)!.leaderId,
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
    }));

    const { data: createdRows, error: insertErr } = await supabase
      .from("meetings")
      .insert(meetingPayloads)
      .select("id, group_id");

    if (insertErr || !createdRows || createdRows.length === 0) {
      return {
        success: false,
        error: insertErr?.message || "Failed to schedule meetings",
      };
    }

    const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
    const auditPayloads = createdRows.map((row) => ({
      actor_id: actorId,
      event_type: "MEETING_SCHEDULED",
      entity_type: "meetings",
      entity_id: row.id,
      new_data: {
        group_id: row.group_id,
        leader_id: leaderByGroup.get(row.group_id)?.leaderId,
        title: cleanTitle,
        scheduled_start_at: scheduledAt,
      },
      reason:
        createdRows.length > 1
          ? `Super Admin scheduled meeting across ${createdRows.length} family groups`
          : "Super Admin scheduled new family meeting",
    }));

    const nowIso = new Date().toISOString();
    const notificationPayloads = createdRows
      .map((row) => {
        const leaderAuthUserId =
          leaderByGroup.get(row.group_id)?.leaderAuthUserId ?? null;
        if (!leaderAuthUserId) return null;
        return {
          recipient_id: leaderAuthUserId,
          type: "MEETING_SCHEDULED",
          title: `አዲስ ስብሰባ ተይዟል — ${groupNameById.get(row.group_id) || ""}`,
          body: cleanTitle,
          status: "DELIVERED",
          related_entity_type: "meetings",
          related_entity_id: row.id,
          sent_at: nowIso,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    await Promise.all([
      supabase.from("audit_events").insert(auditPayloads),
      notificationPayloads.length > 0
        ? supabase.from("notifications").insert(notificationPayloads)
        : Promise.resolve({ error: null }),
    ]);

    revalidatePath("/admin/meetings");
    revalidatePath("/admin/dashboard");
    return {
      success: true,
      meetingId: createdRows[0].id,
      createdCount: createdRows.length,
      skippedActiveCount: 0,
      skippedNoLeaderCount,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create meeting",
    };
  }
}
