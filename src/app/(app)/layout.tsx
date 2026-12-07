"use client";

import AuthGate from "@/components/AuthGate";
import Nav from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="pb-[calc(84px+env(safe-area-inset-bottom))]">{children}</div>
      <Nav />
    </AuthGate>
  );
}
