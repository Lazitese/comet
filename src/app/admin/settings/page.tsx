import { Settings, Shield, Bell, Smartphone, Globe, Key } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import type { AdminAccountRow } from "@/actions/admins";
import { AdminAccountsPanel } from "@/components/admin/settings/admin-accounts-panel";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const authUser = userData.user;

  let isSuperAdmin = false;
  let adminAccounts: AdminAccountRow[] = [];

  if (authUser) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authUser.id)
      .maybeSingle();

    isSuperAdmin = profile?.role === "SUPER_ADMIN";
    if (isSuperAdmin) {
      const { data: rows } = await supabase.rpc("rpc_list_admin_accounts");
      if (Array.isArray(rows)) {
        adminAccounts = rows as AdminAccountRow[];
      }
    }
  }

  return (
    <div className="space-y-8 max-w-4xl animate-fade-in">
      <div>
        <h1 className="text-[22px] font-semibold text-gs-text-primary tracking-tight">
          Settings
        </h1>
        <p className="text-[13px] text-gs-text-secondary mt-0.5">
          Super Admin account management, system configuration, and security
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Sidebar Nav */}
        <div className="space-y-1">
          {[
            { name: "Super Admins", href: "#super-admins", icon: Shield, active: true },
            { name: "General", href: "#organization", icon: Settings, active: false },
            { name: "Security", href: "#verification", icon: Key, active: false },
            { name: "Notifications", href: "#organization", icon: Bell, active: false },
            { name: "Devices", href: "#verification", icon: Smartphone, active: false },
            { name: "Localization", href: "#organization", icon: Globe, active: false },
          ].map((item) => (
            <a
              key={item.name}
              href={item.href}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 ${
                item.active
                  ? "bg-gs-blue/10 text-gs-text-primary border-l-2 border-gs-blue -ml-px"
                  : "text-gs-text-secondary hover:text-gs-text-primary hover:bg-white/[0.03]"
              }`}
            >
              <item.icon
                className={`w-4 h-4 ${item.active ? "text-gs-blue" : "text-gs-text-tertiary"}`}
              />
              {item.name}
            </a>
          ))}
        </div>

        {/* Settings Content */}
        <div className="md:col-span-2 space-y-6">
          <AdminAccountsPanel
            accounts={adminAccounts}
            isSuperAdmin={isSuperAdmin}
            currentEmail={authUser?.email ?? null}
          />

          <div
            id="organization"
            className="p-5 rounded-xl bg-gs-surface border border-gs-border space-y-6"
          >
            <div>
              <h3 className="text-sm font-medium text-gs-text-primary mb-1">
                Organization
              </h3>
              <p className="text-xs text-gs-text-secondary mb-4">
                Primary identity and operational region.
              </p>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-medium text-gs-text-tertiary uppercase tracking-wider mb-1.5 block">
                      Organization Name
                    </label>
                    <input
                      type="text"
                      defaultValue="Akaki Kality Sub-City Women's Wing Sector"
                      className="w-full h-9 px-3 rounded-lg bg-gs-elevated border border-gs-border text-sm text-gs-text-primary focus:border-gs-blue outline-none"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-gs-text-tertiary uppercase tracking-wider mb-1.5 block">
                      Region
                    </label>
                    <input
                      type="text"
                      defaultValue="Addis Ababa"
                      className="w-full h-9 px-3 rounded-lg bg-gs-elevated border border-gs-border text-sm text-gs-text-primary focus:border-gs-blue outline-none"
                      readOnly
                    />
                  </div>
                </div>
              </div>
            </div>

            <div id="verification" className="pt-6 border-t border-gs-border">
              <h3 className="text-sm font-medium text-gs-text-primary mb-1">
                Attendance Verification
              </h3>
              <p className="text-xs text-gs-text-secondary mb-4">
                Configure primary methods for identity verification during
                check-ins.
              </p>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-gs-elevated border border-gs-border">
                  <div>
                    <div className="text-sm font-medium text-gs-text-primary flex items-center gap-2">
                      Facial Recognition
                      <Badge variant="status" status="ACTIVE" />
                    </div>
                    <div className="text-[11px] text-gs-text-secondary mt-0.5">
                      Primary verification method for mobile check-in
                    </div>
                  </div>
                  <div className="w-10 h-5 bg-gs-blue rounded-full relative">
                    <div className="w-3 h-3 bg-white rounded-full absolute top-1 right-1" />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-gs-elevated border border-gs-border">
                  <div>
                    <div className="text-sm font-medium text-gs-text-primary flex items-center gap-2">
                      GPS Geofencing
                      <Badge variant="status" status="ACTIVE" />
                    </div>
                    <div className="text-[11px] text-gs-text-secondary mt-0.5">
                      Enforce minimum radius for meeting locations
                    </div>
                  </div>
                  <div className="w-10 h-5 bg-gs-blue rounded-full relative">
                    <div className="w-3 h-3 bg-white rounded-full absolute top-1 right-1" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-gs-border">
              <h3 className="text-sm font-medium text-gs-text-primary mb-1">
                System Health
              </h3>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="p-3 rounded-lg bg-gs-elevated border border-gs-border">
                  <div className="text-[10px] font-mono text-gs-text-tertiary uppercase tracking-widest mb-1">
                    API Status
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-gs-green" />
                    <span className="text-xs text-gs-text-primary font-medium">
                      Operational
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-gs-elevated border border-gs-border">
                  <div className="text-[10px] font-mono text-gs-text-tertiary uppercase tracking-widest mb-1">
                    Database
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-gs-green" />
                    <span className="text-xs text-gs-text-primary font-medium">
                      Connected
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
