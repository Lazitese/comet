import { createClient } from "@/lib/supabase/server";
import { MemberRegistrationWizard } from "@/components/admin/member-registration-wizard";

export const dynamic = "force-dynamic";

export default async function NewMemberPage() {
  const supabase = await createClient();

  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, status")
    .eq("status", "ACTIVE")
    .order("name", { ascending: true });

  return (
    <div className="min-h-screen bg-gs-bg p-6 lg:p-12 font-sans flex flex-col pt-16 lg:pt-24">
      <MemberRegistrationWizard groups={groups || []} />
    </div>
  );
}
