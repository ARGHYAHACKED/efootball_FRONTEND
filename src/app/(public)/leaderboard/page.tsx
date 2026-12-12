"use client";

import { PageHeader } from "@/components/ui/data";
import { LeaderboardView } from "@/components/views/leaderboard-view";

export default function PublicLeaderboardPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Rankings" title="Leaderboard" subtitle="India's eFootball ladder, built from verified competitive results." />
      <LeaderboardView profileHref={(u) => `/players/${u}`} />
    </div>
  );
}
