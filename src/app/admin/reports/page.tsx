import { createClient } from "@/lib/supabase/server";
import { ReportsClientView } from "@/components/admin/reports/reports-client-view";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ topic_id?: string; woreda?: string }>;
}) {
  const { topic_id, woreda } = await searchParams;
  const supabase = await createClient();

  // Fetch reports with related family group and topic
  let query = supabase
    .from("discussion_reports")
    .select(
      `
      *,
      group:groups (
        id,
        name,
        union_name,
        woreda
      ),
      topic:discussion_topics (
        id,
        title,
        round_name
      )
    `,
    )
    .order("report_date", { ascending: false });

  if (topic_id) {
    query = query.eq("topic_id", topic_id);
  }

  const { data: reports } = await query;

  // Fetch all topics for filter dropdown
  const { data: topics } = await supabase
    .from("discussion_topics")
    .select("id, title, round_name")
    .order("created_at", { ascending: false });

  return (
    <ReportsClientView
      initialReports={reports || []}
      topics={topics || []}
      initialTopicId={topic_id}
      initialWoreda={woreda}
    />
  );
}
