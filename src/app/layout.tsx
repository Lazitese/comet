import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { DevRoleSwitcher } from "@/components/shared/dev-role-switcher";

import { LanguageProvider } from "@/contexts/language-context";
import { ResponsiveDX } from 'responsive-dx';


export const metadata: Metadata = {
  title: "GovSync — Admin Console",
  description:
    "Operational command center for tracking group meetings and member attendance.",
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
