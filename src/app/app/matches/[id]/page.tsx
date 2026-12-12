"use client";

import { useParams } from "next/navigation";
import { MatchDetail } from "@/components/views/match-detail";

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  return <MatchDetail id={id} backHref="/app/matches" backLabel="My matches" tournamentHref={(t) => `/app/tournaments/${t}`} />;
}
