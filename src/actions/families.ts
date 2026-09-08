"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createFamilyAction(data: {
  name: string;
  unionName: string;
  woreda: string;
  meetingDay: string;
  meetingTime: string;
  meetingPlace: string;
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
    const password = data.sebsabiPassword?.trim() || "Govsync@2026";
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
          console.warn("RPC create_or_update_leader_credentials warning:", credErr.message);
          // Fallback to table insert if RPC fails
          const uniqueId = `LEAD-${Math.floor(1000 + Math.random() * 9000)}`;
          const { data: sebsabi } = await supabase
            .from("members")
            .insert({
              full_name: data.sebsabiName.trim(),
              unique_member_id: uniqueId,
              phone_number: data.sebsabiPhone || null,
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
        } else {
          leaderCredentials = {
            phone: data.sebsabiPhone.trim(),
            password,
            fullName: data.sebsabiName.trim(),
          };
        }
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
    const newPassword = data.newPassword?.trim() || "Govsync@2026";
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
  phone?: string;
  woreda?: string;
  gender?: "M" | "F";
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
        unique_member_id: uniqueId,
        phone_number: data.phone || null,
        woreda: data.woreda || "ወረዳ 04",
        gender: data.gender || "F",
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
      created_by: actorId,
    });

    if (assignErr) {
      return { success: false, error: assignErr.message };
    }

    // If designated leader
    if (data.isLeader) {
      // End any current leader assignment
      await supabase
        .from("group_leadership_assignments")
        .update({ ends_at: new Date().toISOString() })
        .eq("group_id", data.groupId)
        .is("ends_at", null);

      await supabase.from("group_leadership_assignments").insert({
        member_id: member.id,
        group_id: data.groupId,
        assigned_by: actorId,
      });
    }

    revalidatePath(`/admin/families/${data.groupId}`);
    revalidatePath("/admin/families");
    return { success: true, member };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to add member" };
  }
}
