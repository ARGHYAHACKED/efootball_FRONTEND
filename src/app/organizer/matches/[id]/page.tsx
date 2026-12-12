"use client";

import { useParams } from "next/navigation";
import { MatchDetail } from "@/components/views/match-detail";

export default function OrganizerMatchPage() {
  const { id } = useParams<{ id: string }>();
  return <MatchDetail id={id} backHref="/organizer/results" backLabel="Results" tournamentHref={(t) => `/organizer/tournaments/${t}`} />;
}
