"use client";

import { useParams } from "next/navigation";
import { MatchDetail } from "@/components/views/match-detail";

export default function AdminMatchPage() {
  const { id } = useParams<{ id: string }>();
  return <MatchDetail id={id} backHref="/admin/disputes" backLabel="Disputes" tournamentHref={(t) => `/tournaments/${t}`} />;
}
