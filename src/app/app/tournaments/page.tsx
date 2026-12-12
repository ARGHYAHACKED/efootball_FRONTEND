"use client";

import { PageHeader } from "@/components/ui/data";
import { ButtonLink } from "@/components/ui/primitives";
import { TournamentsBrowser } from "@/components/views/tournaments-browser";

export default function AppTournamentsPage() {
  return (
    <>
      <PageHeader title="Tournaments" subtitle="Enter organised competitions. Paid entries are confirmed only after verified payment." actions={<ButtonLink href="/app/my-tournaments" variant="outline">My tournaments</ButtonLink>} />
      <TournamentsBrowser hrefFor={(t) => `/app/tournaments/${t._id}`} />
    </>
  );
}
