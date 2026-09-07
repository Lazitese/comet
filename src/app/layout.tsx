import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { DevRoleSwitcher } from "@/components/shared/dev-role-switcher";

import { LanguageProvider } from "@/contexts/language-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
        className={`${geistSans.variable} ${geistMono.variable} font-sans min-h-screen bg-gs-bg text-gs-text-primary antialiased`}
        suppressHydrationWarning
      >
        <LanguageProvider>
          {children}
          <Toaster position="top-right" richColors theme="dark" />
        </LanguageProvider>
      </body>
    </html>
  );
}
