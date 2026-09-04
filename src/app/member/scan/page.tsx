import { createClient } from "@/lib/supabase/server";
import { QRScannerView } from "@/components/member/qr-scanner-view";

export const dynamic = "force-dynamic";

export default async function MemberScanPage({
  searchParams,
}: {
  searchParams: Promise<{ meeting_id?: string }>;
}) {
  const { meeting_id } = await searchParams;
  const supabase = await createClient();

  // Fetch Member Almaz Kebede (MEM-1002)
  const { data: member } = await supabase
    .from("members")
    .select("id, full_name, unique_member_id")
    .eq("unique_member_id", "MEM-1002")
    .single();

  // Fetch active meeting details if available
  let activeMeeting = null;
  if (meeting_id) {
    const { data: m } = await supabase
      .from("meetings")
      .select("id, title, status, latitude, longitude, location_radius_meters")
      .eq("id", meeting_id)
      .single();
    activeMeeting = m;
  } else {
    const { data: mList } = await supabase
      .from("meetings")
      .select("id, title, status, latitude, longitude, location_radius_meters")
      .in("status", ["ACTIVE", "CHECKOUT_PENDING"])
      .limit(1);
    activeMeeting = mList?.[0] || null;
  }

  return (
    <QRScannerView
      member={member}
      activeMeeting={activeMeeting}
    />
  );
}
