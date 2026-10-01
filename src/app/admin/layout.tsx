import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminMobileBottomNav } from "@/components/admin/admin-mobile-bottom-nav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen print:h-auto print:block w-screen overflow-hidden print:overflow-visible bg-gs-bg text-gs-text-primary flex print:block antialiased selection:bg-gs-blue selection:text-white">
      {/* Desktop Persistent Constant Sidebar */}
      <AdminSidebar />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 h-full print:h-auto overflow-hidden print:overflow-visible print:block">
        <AdminHeader />
        <main className="flex-1 overflow-y-auto print:overflow-visible pb-20 md:pb-6 print:pb-0">{children}</main>
      </div>

      {/* Mobile 4-Item Fixed Bottom Navigation */}
      <AdminMobileBottomNav />
    </div>
  );
}
