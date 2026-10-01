"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function deleteReportAction(reportId: string) {
  try {
    const supabase = await createClient();
    if (!reportId) return { success: false, error: "Report ID is required" };

    const { error } = await supabase
      .from("discussion_reports")
      .delete()
      .eq("id", reportId);

    if (error) {
      console.error("deleteReportAction error:", error);
      return { success: false, error: error.message };
    }

    revalidatePath("/admin/reports");
    revalidatePath("/admin/families");
    revalidatePath("/admin/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteReportAction exception:", err);
    return { success: false, error: err?.message || "Failed to delete report" };
  }
}
