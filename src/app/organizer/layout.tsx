"use client";

import { AppShell, RoleGuard } from "@/components/shell/app-shell";
import { ORGANIZER_NAV } from "@/components/shell/nav-config";

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard workspace="organizer">
      <AppShell sections={ORGANIZER_NAV} workspaceLabel="Organizer">{children}</AppShell>
    </RoleGuard>
  );
}
