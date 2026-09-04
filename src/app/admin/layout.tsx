import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";
import { LanguageProvider } from "@/contexts/language-context";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LanguageProvider>
      <div className="min-h-screen bg-gs-bg text-gs-text-primary flex antialiased selection:bg-gs-blue selection:text-white">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          <AdminHeader />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </LanguageProvider>
  );
}
