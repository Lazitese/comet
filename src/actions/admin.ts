"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { MemberStatus, RecurrenceRule } from "@/types/database";

export async function createMemberAction(formData: {
  fullName: string;
  phone?: string;
  groupId?: string;
  uniqueMemberId?: string;
  grandfatherName?: string;
  gender?: string;
  age?: number;
  ethnicity?: string;
  membershipYear?: string;
  membershipLevel?: string;
  roleInFamily?: string;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  // Generate unique member ID if not provided (e.g. MEM-4012)
  const uniqueId =
    formData.uniqueMemberId ||
    `MEM-${Math.floor(1000 + Math.random() * 9000)}`;

  // 1. Insert Member
  const { data: member, error: memErr } = await supabase
    .from("members")
    .insert({
      full_name: formData.fullName,
      grandfather_name: formData.grandfatherName || null,
      gender: formData.gender || null,
      age: formData.age || null,
      ethnicity: formData.ethnicity || null,
      membership_year: formData.membershipYear || null,
      membership_level: formData.membershipLevel || null,
      unique_member_id: uniqueId,
      phone_number: formData.phone || null,
      status: "ACTIVE",
    })
    .select()
    .single();

  if (memErr) {
    return { success: false, error: memErr.message };
  }

  // 2. Assign to Group if selected
  if (formData.groupId) {
    const { error: assignErr } = await supabase
      .from("member_group_assignments")
      .insert({
        member_id: member.id,
        group_id: formData.groupId,
        assignment_type: "PERMANENT",
        starts_at: new Date().toISOString(),
        created_by: actorId,
      });

    if (assignErr) {
      return { success: false, error: assignErr.message };
    }
  }

  // 3. Log Audit Event
  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "MEMBER_CREATED",
    entity_type: "members",
    entity_id: member.id,
    new_data: { full_name: formData.fullName, unique_id: uniqueId, group_id: formData.groupId },
    reason: "Administrator registered new member in establishment registry",
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/groups");
  return { success: true, member };
}

export async function moveMemberAction(params: {
  memberId: string;
  newGroupId: string;
  assignmentType: "PERMANENT" | "TEMPORARY";
  endsAt?: string;
  reason: string;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  // 1. Get current active assignment
  const { data: currAssign } = await supabase
    .from("member_group_assignments")
    .select("id, group_id")
    .eq("member_id", params.memberId)
    .is("ends_at", null)
    .single();

  const prevGroupId = currAssign?.group_id || null;

  // 2. Terminate current assignment
  if (currAssign) {
    await supabase
      .from("member_group_assignments")
      .update({ ends_at: new Date().toISOString() })
      .eq("id", currAssign.id);
  }

  // 3. Create new assignment
  const { error: newAssignErr } = await supabase
    .from("member_group_assignments")
    .insert({
      member_id: params.memberId,
      group_id: params.newGroupId,
      assignment_type: params.assignmentType,
      starts_at: new Date().toISOString(),
      ends_at: params.endsAt || null,
      previous_group_id: prevGroupId,
      created_by: actorId,
    });

  if (newAssignErr) {
    return { success: false, error: newAssignErr.message };
  }

  // 4. Record Audit Event
  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "MEMBER_MOVED",
    entity_type: "members",
    entity_id: params.memberId,
    previous_data: { previous_group_id: prevGroupId },
    new_data: {
      new_group_id: params.newGroupId,
      assignment_type: params.assignmentType,
      ends_at: params.endsAt,
    },
    reason: params.reason || "Member transferred by administrator",
  });

  revalidatePath("/admin/members");
  revalidatePath("/admin/groups");
  return { success: true };
}

export async function updateMemberStatusAction(
  memberId: string,
  newStatus: MemberStatus,
  reason: string
) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { error } = await supabase
    .from("members")
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq("id", memberId);

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: newStatus === "SUSPENDED" ? "MEMBER_SUSPENDED" : "MEMBER_STATUS_CHANGED",
    entity_type: "members",
    entity_id: memberId,
    new_data: { status: newStatus },
    reason,
  });

  revalidatePath("/admin/members");
  return { success: true };
}

export async function createGroupAction(params: { name: string; description?: string; subcity?: string; woreda?: string; unionName?: string; familyType?: string; }) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { data: group, error } = await supabase
    .from("groups")
    .insert({
      name: params.name,
      description: params.description || null,
      subcity: params.subcity || null,
      woreda: params.woreda || null,
      union_name: params.unionName || null,
      family_type: params.familyType || null,
      status: "ACTIVE",
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "GROUP_CREATED",
    entity_type: "groups",
    entity_id: group.id,
    new_data: { name: params.name },
    reason: "New group created by administrator",
  });

  revalidatePath("/admin/groups");
  return { success: true, group };
}

export async function archiveGroupAction(groupId: string, reason: string) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { error } = await supabase
    .from("groups")
    .update({ status: "ARCHIVED", updated_at: new Date().toISOString() })
    .eq("id", groupId);

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "GROUP_ARCHIVED",
    entity_type: "groups",
    entity_id: groupId,
    new_data: { status: "ARCHIVED" },
    reason,
  });

  revalidatePath("/admin/groups");
  return { success: true };
}

export async function assignGroupLeaderAction(groupId: string, memberId: string, reason?: string) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  // 1. Terminate current leadership
  await supabase
    .from("group_leadership_assignments")
    .update({ ends_at: new Date().toISOString() })
    .eq("group_id", groupId)
    .is("ends_at", null);

  // 2. Insert new leadership
  const { error } = await supabase
    .from("group_leadership_assignments")
    .insert({
      group_id: groupId,
      member_id: memberId,
      starts_at: new Date().toISOString(),
      assigned_by: actorId,
    });

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "LEADER_ASSIGNED",
    entity_type: "groups",
    entity_id: groupId,
    new_data: { leader_member_id: memberId },
    reason: reason || "Group leader assigned by administrator",
  });

  revalidatePath("/admin/groups");
  revalidatePath("/admin/members");
  return { success: true };
}

export async function createScheduleAction(params: {
  groupId: string;
  title: string;
  scheduleType: "ONE_TIME" | "RECURRING";
  startDate: string;
  endDate?: string;
  recurrenceRule: RecurrenceRule;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  const { data: sched, error } = await supabase
    .from("meeting_schedules")
    .insert({
      group_id: params.groupId,
      title: params.title,
      schedule_type: params.scheduleType,
      start_date: params.startDate,
      end_date: params.endDate || null,
      recurrence_rule: params.recurrenceRule,
      status: "ACTIVE",
      created_by: actorId,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };

  // Idempotently generate occurrences
  await supabase.rpc("generate_schedule_occurrences", {
    p_schedule_id: sched.id,
    p_horizon_days: 60,
  });

  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "SCHEDULE_CREATED",
    entity_type: "meeting_schedules",
    entity_id: sched.id,
    new_data: { title: params.title, group_id: params.groupId },
    reason: "New meeting schedule configured",
  });

  revalidatePath("/admin/schedules");
  return { success: true, schedule: sched };
}

export async function deleteMemberAction(memberId: string) {
  try {
    const supabase = await createClient();
    if (!memberId) return { success: false, error: "Member ID is required" };

    // Clean up dependent child rows
    await supabase.from("group_leadership_assignments").delete().eq("member_id", memberId);
    await supabase.from("member_group_assignments").delete().eq("member_id", memberId);
    await supabase.from("attendance_records").delete().eq("member_id", memberId);
    await supabase.from("identity_enrollments").delete().eq("member_id", memberId);

    const { error } = await supabase.from("members").delete().eq("id", memberId);
    if (error) {
      console.error("deleteMemberAction error:", error);
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/members");
    revalidatePath("/admin/families");
    revalidatePath("/admin/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteMemberAction exception:", err);
    return { success: false, error: err?.message || "Failed to delete member" };
  }
}
