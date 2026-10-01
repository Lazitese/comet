"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createTopicAction(data: {
  title: string;
  description?: string;
  roundName?: string;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  if (!data.title || data.title.trim() === "") {
    return { success: false, error: "Topic title is required" };
  }

  const { data: topic, error } = await supabase
    .from("discussion_topics")
    .insert({
      title: data.title.trim(),
      description: data.description?.trim() || null,
      round_name: data.roundName || "2018 ዓ.ም - ዙር 1",
      status: "ACTIVE",
      created_by: actorId,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  // Audit log
  await supabase.from("audit_events").insert({
    actor_id: actorId,
    event_type: "TOPIC_CREATED",
    entity_type: "discussion_topics",
    entity_id: topic.id,
    new_data: { title: topic.title, round: topic.round_name },
  });

  revalidatePath("/admin/topics");
  revalidatePath("/admin/dashboard");
  return { success: true, topic };
}

export async function toggleTopicStatusAction(topicId: string, currentStatus: string) {
  const supabase = await createClient();
  const newStatus = currentStatus === "ACTIVE" ? "ARCHIVED" : "ACTIVE";

  const { error } = await supabase
    .from("discussion_topics")
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq("id", topicId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/admin/topics");
  return { success: true, newStatus };
}

export async function deleteTopicAction(topicId: string) {
  try {
    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData.user?.id || null;

    if (!topicId) return { success: false, error: "Topic ID is required" };

    // Nullify or clean up linked discussion reports if any
    await supabase.from("discussion_reports").update({ topic_id: null }).eq("topic_id", topicId);

    const { error } = await supabase.from("discussion_topics").delete().eq("id", topicId);
    if (error) {
      console.error("deleteTopicAction error:", error);
      return { success: false, error: error.message };
    }

    try {
      await supabase.from("audit_events").insert({
        actor_id: actorId,
        event_type: "TOPIC_DELETED",
        entity_type: "discussion_topics",
        entity_id: topicId,
        reason: "Agenda topic deleted by administrator",
      });
    } catch (_) {}

    revalidatePath("/admin/topics");
    revalidatePath("/admin/dashboard");
    return { success: true };
  } catch (err: any) {
    console.error("deleteTopicAction exception:", err);
    return { success: false, error: err?.message || "Failed to delete topic" };
  }
}
