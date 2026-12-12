"use client";

import { PageHeader } from "@/components/ui/data";
import { PlayersDirectory } from "@/components/views/players-directory";

export default function PlayersPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Community" title="Players" subtitle="Find opponents and teammates by state, platform and rating." />
      <PlayersDirectory profileHref={(u) => `/players/${u}`} />
    </div>
  );
}
