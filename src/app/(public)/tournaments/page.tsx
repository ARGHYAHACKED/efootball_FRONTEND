"use client";

import { PageHeader } from "@/components/ui/data";
import { TournamentsBrowser } from "@/components/views/tournaments-browser";

export default function PublicTournamentsPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <PageHeader eyebrow="Compete" title="Tournaments" subtitle="Organised eFootball tournaments from approved organizers across India." />
      <TournamentsBrowser hrefFor={(t) => `/tournaments/${t._id}`} />
    </div>
  );
}
