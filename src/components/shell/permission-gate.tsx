"use client";

import { ShieldOff } from "lucide-react";
import type { ReactNode } from "react";
import type { AdminPermission } from "@kickoff/shared";
import { useAuth } from "@/lib/auth";
import { PERMISSION_LABEL } from "@/lib/format";
import { EmptyState } from "@/components/ui/feedback";

export function useCan() {
  const { user } = useAuth();
  return (perm: AdminPermission) => Boolean(user && (user.role === "super_admin" || (user.role === "admin" && user.permissions.includes(perm))));
}

/** UX-only gate: the API enforces the same permission on every request. */
export function PermissionGate({ perm, children }: { perm: AdminPermission; children: ReactNode }) {
  const can = useCan();
  if (!can(perm)) {
    return (
      <EmptyState
        icon={<ShieldOff className="size-6" />}
        title="Permission required"
        description={`This section needs the “${PERMISSION_LABEL[perm] ?? perm}” permission. Ask a super admin to grant it.`}
      />
    );
  }
  return <>{children}</>;
}
