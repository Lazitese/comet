import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { ReportDocumentClientView } from "@/components/admin/reports/report-document-client-view";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: report } = await supabase
    .from("discussion_reports")
    .select(
      `
      *,
      group:groups (
        id,
        name,
        union_name,
        woreda,
        meeting_day,
        meeting_time,
        meeting_place
      ),
      meeting:meetings (
        latitude,
        longitude
      ),
      topic:discussion_topics (
        id,
        title,
        description,
        round_name
      )
    `,
    )
    .eq("id", id)
    .single();

  if (!report) {
    notFound();
  }

  return <ReportDocumentClientView report={report} />;
}
