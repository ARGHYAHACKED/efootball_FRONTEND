"use client";

import { useParams } from "next/navigation";
import { TournamentDetail } from "@/components/views/tournament-detail";

export default function AppTournamentPage() {
  const { id } = useParams<{ id: string }>();
  return <TournamentDetail id={id} profileHref={(u) => `/players/${u}`} matchHref={(m) => `/app/matches/${m}`} />;
}
