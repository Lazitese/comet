import { createClient } from "@/lib/supabase/server";
import { TopicsClientView } from "@/components/admin/topics/topics-client-view";

export const dynamic = "force-dynamic";

export default async function AdminTopicsPage() {
  const supabase = await createClient();

  // Fetch all discussion topics
  const { data: topics } = await supabase
    .from("discussion_topics")
    .select(
      `
      *,
      discussion_reports (id, status, report_date)
    `,
    )
    .order("created_at", { ascending: false });

  return <TopicsClientView initialTopics={topics || []} />;
}
