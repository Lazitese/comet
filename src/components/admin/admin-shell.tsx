"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";

/**
 * Client workspace shell coordinating desktop sidebar persistence and the mobile
 * hamburger navigation drawer.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer when navigating between admin routes.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <div className="h-screen print:h-auto w-screen overflow-hidden print:overflow-visible bg-gs-bg text-gs-text-primary flex print:block antialiased selection:bg-gs-blue selection:text-white">
      <AdminSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full print:h-auto overflow-hidden print:overflow-visible print:block">
        <AdminHeader
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 overflow-y-auto print:overflow-visible pb-6 print:pb-0">
          {children}
        </main>
      </div>
    </div>
  );
}
