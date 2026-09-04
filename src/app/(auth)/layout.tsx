import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gs-bg text-gs-text-primary antialiased">
      {children}
    </div>
  );
}
