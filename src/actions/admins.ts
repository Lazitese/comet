"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export interface AdminAccountRow {
  id: string;
  email: string;
  full_name: string;
  role: "SUPER_ADMIN" | "ADMIN";
  status: string;
  last_sign_in_at: string | null;
  created_at: string;
}

export async function manageAdminAccountAction(params: {
  email: string;
  password?: string;
  fullName: string;
  role: "SUPER_ADMIN" | "ADMIN";
}): Promise<{
  success: boolean;
  userId?: string;
  email?: string;
  role?: string;
  created?: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actor = userData.user;
    if (!actor) {
      return {
        success: false,
        error: "Please sign in on /login with a Super Admin account first.",
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", actor.id)
      .maybeSingle();

    if (profile?.role !== "SUPER_ADMIN") {
      return {
        success: false,
        error: "Only SUPER_ADMIN accounts can provision administrators.",
      };
    }

    const { data, error } = await supabase.rpc("rpc_manage_admin_account", {
      p_email: params.email,
      p_password: params.password ?? "",
      p_full_name: params.fullName,
      p_role: params.role,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    const res = data as {
      success?: boolean;
      user_id?: string;
      email?: string;
      role?: string;
      created?: boolean;
      error?: string;
    } | null;

    if (!res?.success) {
      return {
        success: false,
        error: res?.error || "Failed to save administrator account.",
      };
    }

    revalidatePath("/admin/settings");
    return {
      success: true,
      userId: res.user_id,
      email: res.email,
      role: res.role,
      created: res.created,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error provisioning admin account",
    };
  }
}
