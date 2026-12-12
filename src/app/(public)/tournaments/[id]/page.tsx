"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { TournamentDetail } from "@/components/views/tournament-detail";

export default function PublicTournamentPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <TournamentDetail id={id} profileHref={(u) => `/players/${u}`} matchHref={user ? (m) => `/app/matches/${m}` : undefined} />
    </div>
  );
}
