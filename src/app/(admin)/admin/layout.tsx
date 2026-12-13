import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminAuthProvider } from "@/features/auth/components/admin-auth-provider";
import { AdminShell } from "@/features/admin/components/admin-shell";

export const metadata: Metadata = {
  title: {
    default: "Admin Panel",
    template: "%s | Admin | A Collection",
  },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-muted/20" />}>
      <AdminAuthProvider>
        <AdminShell>{children}</AdminShell>
      </AdminAuthProvider>
    </Suspense>
  );
}
