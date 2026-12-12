"use client";

import { AppShell, RoleGuard } from "@/components/shell/app-shell";
import { ADMIN_NAV } from "@/components/shell/nav-config";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard workspace="admin">
      <AppShell sections={ADMIN_NAV} workspaceLabel="Admin">{children}</AppShell>
    </RoleGuard>
  );
}
