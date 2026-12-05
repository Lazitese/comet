import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { DevRoleSwitcher } from "@/components/shared/dev-role-switcher";
import { LanguageProvider } from "@/contexts/language-context";
import { ResponsiveDX } from "responsive-dx";

export const metadata: Metadata = {
  title: "አቃቂ ቃሊቲ ክ/ከተማ የሴቶች ክንፍ — የብልጽግና ፓርቲ አስተዳደር ፖርታል",
  description:
    "Akaki Kality Sub-City Prosperity Party Women's Wing Sector — Official Meeting Coordination, Attendance Verification & Reporting Portal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans min-h-screen bg-gs-bg text-gs-text-primary antialiased"
        suppressHydrationWarning
      >
        <LanguageProvider>
          {children}
          <Toaster position="top-right" richColors theme="dark" />
        </LanguageProvider>
        <ResponsiveDX />
      </body>
    </html>
  );
}
