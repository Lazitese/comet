"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function reviewLocationChangeRequestAction(params: {
  requestId: string;
  groupId?: string;
  decision: "APPROVE" | "REJECT";
  unlockOnly?: boolean;
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(
      "rpc_review_location_change_request",
      {
        p_request_id: params.requestId,
        p_decision: params.decision,
        p_notes: params.notes?.trim() || null,
        p_unlock_only: Boolean(params.unlockOnly),
      },
    );

    if (error) return { success: false, error: error.message };
    const res = data as { success?: boolean; error?: string } | null;
    if (res && res.success === false) {
      return { success: false, error: res.error || "Review failed" };
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/families");
    if (params.groupId) {
      revalidatePath(`/admin/families/${params.groupId}`);
    }
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to review request",
    };
  }
}

export async function resetGroupLocationLockAction(
  groupId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(
      "rpc_reset_group_location_lock",
      { p_group_id: groupId },
    );

    if (error) return { success: false, error: error.message };
    const res = data as { success?: boolean; error?: string } | null;
    if (res && res.success === false) {
      return { success: false, error: res.error || "Failed to unlock venue" };
    }

    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/families");
    revalidatePath(`/admin/families/${groupId}`);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to unlock venue",
    };
  }
}
