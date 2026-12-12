"use client";

import { GitBranch } from "lucide-react";
import { useState } from "react";
import { useApi } from "@/lib/hooks";
import type { Bracket } from "@/lib/types";
import { PageHeader } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { ButtonLink, Card, Skeleton } from "@/components/ui/primitives";
import { BracketView } from "@/components/domain/bracket";
import { TournamentPicker } from "@/components/domain/tournament-picker";

export default function BracketsPage() {
  const [id, setId] = useState("");
  const bracket = useApi<Bracket>(id ? `/tournaments/${id}/bracket` : null);
  return (
    <div className="space-y-5">
      <PageHeader title="Brackets" subtitle="Live brackets and tables for tournaments you manage." actions={id ? <ButtonLink href={`/organizer/tournaments/${id}`} variant="outline">Manage & schedule</ButtonLink> : undefined} />
      <TournamentPicker value={id} onChange={setId} allowAll={false} className="sm:max-w-sm" filter={(t) => Boolean(t.bracketGenerated)} />
      {!id ? (
        <EmptyState icon={<GitBranch className="size-6" />} title="Select a tournament" description="Only tournaments that have started have brackets. Start one from its manage page." />
      ) : bracket.error && !bracket.data ? <ErrorState error={bracket.error} onRetry={bracket.reload} /> : !bracket.data ? <Skeleton className="h-96" /> : (
        <Card><BracketView bracket={bracket.data} matchHref={(m) => `/organizer/matches/${m}`} /></Card>
      )}
    </div>
  );
}
