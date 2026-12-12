"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useApi } from "@/lib/hooks";
import type { Match } from "@/lib/types";
import { ErrorState } from "@/components/ui/feedback";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { EvidencePanel, ResultPanel, Scoreboard } from "@/components/domain/match-panel";

/** Match page shared by players, organizers and admins; permissions come from `viewer` and are enforced by the API. */
export function MatchDetail({ id, backHref, backLabel, tournamentHref }: { id: string; backHref: string; backLabel: string; tournamentHref: (id: string) => string }) {
  const match = useApi<Match>(`/matches/${id}`);
  if (match.error && !match.data) return <ErrorState error={match.error} onRetry={match.reload} />;
  if (!match.data) return <div className="space-y-4"><Skeleton className="h-64" /><Skeleton className="h-72" /></div>;
  const m = match.data;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" />{backLabel}</Link>
      <Scoreboard m={m} profileHref={(u) => `/players/${u}`} />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <ResultPanel m={m} onChange={match.reload} />
        <div className="space-y-5">
          <EvidencePanel m={m} onChange={match.reload} />
          <Card>
            <CardHeader title="Players" />
            <ul className="space-y-2 text-sm">
              {m.sides.flatMap((s, i) => s.users.map((u) => {
                const prof = m.profiles?.find((p) => String(p.user) === u._id);
                return (
                  <li key={u._id} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2">
                    <span><span className="text-text">{u.username}</span> <span className="text-xs text-text-3">· Side {i === 0 ? "A" : "B"}</span></span>
                    <span className="text-xs text-text-3">{prof?.efootballId ? `ID ${prof.efootballId} · ` : ""}{prof?.elo ?? "—"} ELO</span>
                  </li>
                );
              }))}
            </ul>
            {m.tournament && <Link href={tournamentHref(m.tournament._id)} className="mt-3 inline-block text-sm text-accent hover:underline">View {m.tournament.name}</Link>}
          </Card>
        </div>
      </div>
    </div>
  );
}
