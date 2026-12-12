"use client";

import { PageHeader } from "@/components/ui/data";
import { LeaderboardView } from "@/components/views/leaderboard-view";

export default function AppLeaderboardPage() {
  return (
    <>
      <PageHeader title="Leaderboard" subtitle="Built from confirmed competitive results only." />
      <LeaderboardView profileHref={(u) => `/players/${u}`} />
    </>
  );
}
