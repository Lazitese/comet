"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { formatEthiopianYear } from "@/lib/ethiopian-date";

export async function createTopicAction(data: {
  title: string;
  description?: string;
  roundName?: string;
  documentUrl?: string | null;
  documentName?: string | null;
  documentMimeType?: string | null;
  documentSizeBytes?: number | null;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const actorId = userData.user?.id || null;

  if (!data.title || data.title.trim() === "") {
    return { success: false, error: "Topic title is required" };
  }

  const hasDoc = Boolean(data.documentUrl);

  const { data: topic, error } = await supabase
    .from("discussion_topics")
    .insert({
      title: data.title.trim(),
      description: data.description?.trim() || null,
      round_name: data.roundName || `${formatEthiopianYear(new Date(), "am")} - ዙር 1`,
      status: "ACTIVE",
      created_by: actorId,
      document_url: data.documentUrl || null,
      document_name: data.documentName || null,
      document_mime_type: data.documentMimeType || null,
      document_size_bytes: data.documentSizeBytes ?? null,
      document_uploaded_at: hasDoc ? new Date().toISOString() : null,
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
    new_data: {
      title: topic.title,
      round: topic.round_name,
      has_document: hasDoc,
      document_name: topic.document_name,
    },
  });

  revalidatePath("/admin/topics");
  revalidatePath("/admin/dashboard");
  return { success: true, topic };
}

export async function updateTopicDocumentAction(
  topicId: string,
  doc: {
    documentUrl: string | null;
    documentName: string | null;
    documentMimeType: string | null;
    documentSizeBytes: number | null;
  },
) {
  const supabase = await createClient();
  if (!topicId) return { success: false, error: "Topic ID is required" };

  const now = new Date().toISOString();
  const { data: topic, error } = await supabase
    .from("discussion_topics")
    .update({
      document_url: doc.documentUrl,
      document_name: doc.documentName,
      document_mime_type: doc.documentMimeType,
      document_size_bytes: doc.documentSizeBytes,
      document_uploaded_at: doc.documentUrl ? now : null,
      updated_at: now,
    })
    .eq("id", topicId)
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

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
