"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createFamilyAction(data: {
  name: string;
  unionName?: string;
  woreda?: string;
  subcity?: string;
  familyType?: string;
  meetingDay?: string;
  meetingTime?: string;
  meetingPlace?: string;
  sebsabiName?: string;
  sebsabiPhone?: string;
  sebsabiPassword?: string;
}) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;

    if (!data.name || data.name.trim() === "") {
      return { success: false, error: "Family name is required" };
    }

    // 1. Insert Group (Family)
    const { data: group, error: groupErr } = await supabase
      .from("groups")
      .insert({
        name: data.name.trim(),
        union_name: data.unionName || "ህብረት 1 (አቃቂ ቃሊቲ)",
        woreda: data.woreda || "ወረዳ 04",
        subcity: data.subcity || "አዲስ አበባ",
        family_type: data.familyType || "ሴት መኖሪያ",
        meeting_day: data.meetingDay || "ማክሰኞ",
        meeting_time: data.meetingTime || "10:00 ሰዓት",
        meeting_place: data.meetingPlace || "የቀበሌ መሰብሰቢያ አዳራሽ",
        status: "ACTIVE",
      })
      .select()
      .single();

    if (groupErr) {
      console.error("Group insert error:", groupErr);
      return { success: false, error: groupErr.message };
    }

    // 2. If Sebsabi info provided, create Sebsabi Member, Auth user, and Leader assignment
    const password = data.sebsabiPassword?.trim() || "comet@2026";
    let leaderCredentials = null;

    if (data.sebsabiName && data.sebsabiName.trim() !== "") {
      if (data.sebsabiPhone && data.sebsabiPhone.trim() !== "") {
        // Create full Auth User + Profile + Member + Group leadership via RPC
        const { data: credResult, error: credErr } = await supabase.rpc(
          "create_or_update_leader_credentials",
          {
            p_phone: data.sebsabiPhone.trim(),
            p_password: password,
            p_full_name: data.sebsabiName.trim(),
            p_group_id: group.id,
            p_woreda: data.woreda || "ወረዳ 04",
          }
        );

        if (credErr) {
          console.warn("RPC create_or_update_leader_credentials note:", credErr.message);
          // Fallback: Still create the Sebsabi member in public.members & link them to the family
          const uniqueId = `LEAD-${Math.floor(1000 + Math.random() * 9000)}`;
          const { data: sebsabi } = await supabase
            .from("members")
            .insert({
              full_name: data.sebsabiName.trim(),
              unique_member_id: uniqueId,
              phone_number: data.sebsabiPhone.trim(),
              woreda: data.woreda || "ወረዳ 04",
              gender: "F",
              status: "ACTIVE",
            })
            .select()
            .single();

          if (sebsabi) {
            await supabase.from("member_group_assignments").insert({
              member_id: sebsabi.id,
              group_id: group.id,
              assignment_type: "PERMANENT",
              role_in_family: "የቤተሰብ ሰብሳቢ",
              created_by: actorId,
            });
            await supabase.from("group_leadership_assignments").insert({
              member_id: sebsabi.id,
              group_id: group.id,
              assigned_by: actorId,
            });
          }
        }
        

          leaderCredentials = {
            phone: data.sebsabiPhone.trim(),
            password,
            fullName: data.sebsabiName.trim(),
          };
        
      } else {
        // Name without phone
        const uniqueId = `LEAD-${Math.floor(1000 + Math.random() * 9000)}`;
        const { data: sebsabi } = await supabase
          .from("members")
          .insert({
            full_name: data.sebsabiName.trim(),
            unique_member_id: uniqueId,
            phone_number: null,
            woreda: data.woreda || "ወረዳ 04",
            gender: "F",
            status: "ACTIVE",
          })
          .select()
          .single();

        if (sebsabi) {
          await supabase.from("member_group_assignments").insert({
            member_id: sebsabi.id,
            group_id: group.id,
            assignment_type: "PERMANENT",
            created_by: actorId,
          });
          await supabase.from("group_leadership_assignments").insert({
            member_id: sebsabi.id,
            group_id: group.id,
            assigned_by: actorId,
          });
        }
      }
    }

    // Non-blocking Audit
    try {
      await supabase.from("audit_events").insert({
        actor_id: actorId,
        event_type: "FAMILY_CREATED",
        entity_type: "groups",
        entity_id: group.id,
        new_data: { name: group.name, union: group.union_name, woreda: group.woreda },
      });
    } catch (auditErr) {
      console.warn("Audit logging failed:", auditErr);
    }

    revalidatePath("/admin/families");
    revalidatePath("/admin/dashboard");
    return { success: true, group, credentials: leaderCredentials };
  } catch (err: any) {
    console.error("createFamilyAction error:", err);
    return { success: false, error: err?.message || "Failed to create family" };
  }
}

export async function resetLeaderPasswordAction(data: {
  phone: string;
  newPassword?: string;
}) {
  try {
    const supabase = await createClient();
    const newPassword = data.newPassword?.trim() || "comet@2026";
    if (!data.phone || data.phone.trim() === "") {
      return { success: false, error: "ስልክ ቁጥር ያስፈልጋል (Phone is required)" };
    }

    const { data: res, error } = await supabase.rpc("reset_leader_password", {
      p_phone: data.phone.trim(),
      p_new_password: newPassword,
    });

    if (error) {
      console.error("reset_leader_password RPC error:", error);
      return { success: false, error: error.message };
    }

    if (res && res.success === false) {
      return { success: false, error: res.error || "Failed to reset password" };
    }

    revalidatePath("/admin/families");
    return { success: true, phone: data.phone, newPassword };
  } catch (err: any) {
    console.error("resetLeaderPasswordAction error:", err);
    return { success: false, error: err?.message || "Failed to reset password" };
  }
}

export async function addMemberToFamilyAction(data: {
  groupId: string;
  fullName: string;
  grandfatherName?: string;
  phone?: string;
  woreda?: string;
  gender?: string;
  age?: number;
  ethnicity?: string;
  educationLevel?: string;
  educationType?: string;
  monthlyFee?: number;
  membershipYear?: string;
  membershipLevel?: string;
  roleInFamily?: string;
  isLeader?: boolean;
}) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;

    if (!data.fullName || data.fullName.trim() === "") {
      return { success: false, error: "Member name is required" };
    }

    const uniqueId = `MEM-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data: member, error: memErr } = await supabase
      .from("members")
      .insert({
        full_name: data.fullName.trim(),
        grandfather_name: data.grandfatherName?.trim() || null,
        unique_member_id: uniqueId,
        phone_number: data.phone?.trim() || null,
        woreda: data.woreda?.trim() || "ወረዳ 04",
        gender: data.gender || "F",
        age: data.age || null,
        ethnicity: data.ethnicity?.trim() || null,
        education_level: data.educationLevel?.trim() || null,
        education_type: data.educationType?.trim() || null,
        monthly_fee: data.monthlyFee || 6,
        membership_year: data.membershipYear?.trim() || null,
        membership_level: data.membershipLevel?.trim() || null,
        status: "ACTIVE",
      })
      .select()
      .single();

    if (memErr) {
      return { success: false, error: memErr.message };
    }

    // Group assignment
    const { error: assignErr } = await supabase.from("member_group_assignments").insert({
      member_id: member.id,
      group_id: data.groupId,
      assignment_type: "PERMANENT",
      role_in_family: data.roleInFamily || "አባል",
      created_by: actorId,
    });

    if (assignErr) {
      return { success: false, error: assignErr.message };
    }

    // If designated leader or deputy leader (ሰብሳቢ / ም/ሰብሰብ)
    const isLeaderRole =
      data.isLeader ||
      data.roleInFamily === "ሰብሳቢ" ||
      data.roleInFamily === "የቤተሰብ ሰብሳቢ" ||
      data.roleInFamily === "ም/ሰብሰብ" ||
      data.roleInFamily === "ምክትል ሰብሳቢ" ||
      data.roleInFamily === "ም/ሰብሳቢ";

    if (isLeaderRole) {
      await supabase.from("group_leadership_assignments").insert({
        member_id: member.id,
        group_id: data.groupId,
        assigned_by: actorId,
      });

      // If they have a phone number, provision their login credentials with default password
      if (data.phone && data.phone.trim() !== "") {
        try {
          await supabase.rpc("create_or_update_leader_credentials", {
            p_phone: data.phone.trim(),
            p_password: "comet@2026",
            p_full_name: data.fullName.trim(),
            p_group_id: data.groupId,
            p_woreda: data.woreda || "ወረዳ 04",
          });
        } catch (rpcErr) {
          console.warn("Auto-provision leader credentials warning:", rpcErr);
        }
      }
    }

    revalidatePath(`/admin/families/${data.groupId}`);
    revalidatePath("/admin/families");
    return { success: true, member };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to add member" };
  }
}

export async function removeMemberFromFamilyAction(memberId: string, groupId: string) {
  try {
    const supabase = await createClient();
    if (!memberId || !groupId) return { success: false, error: "Member ID and Group ID are required" };

    // 1. Remove leadership assignment if any
    await supabase
      .from("group_leadership_assignments")
      .delete()
      .eq("member_id", memberId)
      .eq("group_id", groupId);

    // 2. Remove group assignment
    const { error } = await supabase
      .from("member_group_assignments")
      .delete()
      .eq("member_id", memberId)
      .eq("group_id", groupId);

    if (error) {
      console.error("removeMemberFromFamilyAction error:", error);
      return { success: false, error: error.message };
    }

    revalidatePath(`/admin/families/${groupId}`);
    revalidatePath("/admin/families");
    revalidatePath("/admin/members");
    return { success: true };
  } catch (err: any) {
    console.error("removeMemberFromFamilyAction exception:", err);
    return { success: false, error: err?.message || "Failed to remove member from family" };
  }
}

export async function updateFamilyAction(data: {
  id: string;
  name: string;
  unionName?: string;
  woreda?: string;
  subcity?: string;
  familyType?: string;
  meetingDay?: string;
  meetingTime?: string;
  meetingPlace?: string;
  status?: string;
}) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;

    if (!data.id) return { success: false, error: "Family ID is required" };

    const updatePayload: Record<string, any> = {
      name: data.name.trim(),
      updated_at: new Date().toISOString(),
    };
    if (data.unionName !== undefined) updatePayload.union_name = data.unionName;
    if (data.woreda !== undefined) updatePayload.woreda = data.woreda;
    if (data.subcity !== undefined) updatePayload.subcity = data.subcity;
    if (data.familyType !== undefined) updatePayload.family_type = data.familyType;
    if (data.meetingDay !== undefined) updatePayload.meeting_day = data.meetingDay;
    if (data.meetingTime !== undefined) updatePayload.meeting_time = data.meetingTime;
    if (data.meetingPlace !== undefined) updatePayload.meeting_place = data.meetingPlace;
    if (data.status !== undefined) updatePayload.status = data.status;

    const { data: updated, error } = await supabase
      .from("groups")
      .update(updatePayload)
      .eq("id", data.id)
      .select()
      .single();

    if (error) {
      console.error("updateFamilyAction error:", error);
      return { success: false, error: error.message };
    }

    try {
      await supabase.from("audit_events").insert({
        actor_id: actorId,
        event_type: "FAMILY_UPDATED",
        entity_type: "groups",
        entity_id: data.id,
        new_data: updatePayload,
      });
    } catch (_) {}

    revalidatePath("/admin/families");
    revalidatePath(`/admin/families/${data.id}`);
    return { success: true, group: updated };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to update family" };
  }
}

export async function deleteFamilyAction(familyId: string, reason?: string) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;

    if (!familyId) return { success: false, error: "Family ID is required" };

    // Try hard delete via RPC first
    const { error: rpcErr } = await supabase.rpc("hard_delete_family", { p_group_id: familyId });

    if (rpcErr) {
      console.warn("hard_delete_family RPC failed or missing, performing safe cascade cleanup:", rpcErr.message);
      // Clean up linked tables directly
      await supabase.from("group_leadership_assignments").delete().eq("group_id", familyId);
      await supabase.from("member_group_assignments").delete().eq("group_id", familyId);
      await supabase.from("discussion_reports").delete().eq("group_id", familyId);
      await supabase.from("meetings").delete().eq("group_id", familyId);
      
      const { error: delErr } = await supabase.from("groups").delete().eq("id", familyId);
      if (delErr) {
        // If hard delete is blocked by foreign keys, mark as ARCHIVED
        console.warn("Delete blocked by foreign key, archiving:", delErr.message);
        await supabase.from("groups").update({ status: "ARCHIVED", updated_at: new Date().toISOString() }).eq("id", familyId);
      }
    }

    try {
      await supabase.from("audit_events").insert({
        actor_id: actorId,
        event_type: "FAMILY_DELETED",
        entity_type: "groups",
        entity_id: familyId,
        reason: reason || "Family removed by administrator",
      });
    } catch (_) {}

    revalidatePath("/admin/families");
    revalidatePath("/admin/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteFamilyAction error:", err);
    return { success: false, error: err?.message || "Failed to delete family" };
  }
}
