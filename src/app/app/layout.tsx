"use client";

import { BarChart3, Gamepad2, Home, MessagesSquare, Trophy } from "lucide-react";
import { AppShell, RoleGuard } from "@/components/shell/app-shell";
import { PLAYER_NAV } from "@/components/shell/nav-config";

const TABS = [
  { href: "/app/dashboard", label: "Home", icon: <Home className="size-5" /> },
  { href: "/app/rooms", label: "Rooms", icon: <Gamepad2 className="size-5" /> },
  { href: "/app/tournaments", label: "Compete", icon: <Trophy className="size-5" /> },
  { href: "/app/leaderboard", label: "Ranks", icon: <BarChart3 className="size-5" /> },
  { href: "/app/community", label: "Social", icon: <MessagesSquare className="size-5" /> },
];

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard workspace="player">
      <AppShell sections={PLAYER_NAV} workspaceLabel="Player" mobileTabs={TABS}>{children}</AppShell>
    </RoleGuard>
  );
}
