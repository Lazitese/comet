import { createClient } from "@/lib/supabase/client";

export const MAX_TOPIC_DOC_BYTES = 25 * 1024 * 1024; // 25 MB

export function formatDocBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function uploadTopicDocToStorage(file: File) {
  if (file.size > MAX_TOPIC_DOC_BYTES) {
    throw new Error("Document must be 25 MB or smaller");
  }
  const supabase = createClient();
  const ext = file.name.includes(".") ? `.${file.name.split(".").pop()}` : "";
  const safeBase = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .slice(0, 48);
  const path = `topics/${Date.now()}-${safeBase || "document"}${ext}`;

  const { error } = await supabase.storage
    .from("topic-documents")
    .upload(path, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from("topic-documents").getPublicUrl(path);
  return {
    documentUrl: data.publicUrl,
    documentName: file.name,
    documentMimeType: file.type || "application/octet-stream",
    documentSizeBytes: file.size,
  };
}
