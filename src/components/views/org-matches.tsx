"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match } from "@/lib/types";
import { DataTable, Tabs, type Column } from "@/components/ui/data";
import { StatusBadge } from "@/components/ui/primitives";
import { TournamentPicker } from "@/components/domain/tournament-picker";

const names = (m: Match, i: number) => m.sides[i]?.users.map((u) => u.username).join(" & ") || "TBD";

/** Organizer match list (tournament fixtures that produced a match). */
export function OrgMatches({ statuses }: { statuses: { value: string; label: string }[] }) {
  const router = useRouter();
  const [status, setStatus] = useState(statuses[0].value);
  const [tournament, setTournament] = useState("");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<Match>>(`/organizer/matches${qs({ status, tournament, page, limit: 25 })}`);
  const columns: Column<Match>[] = [
    { key: "m", header: "Match", cell: (m) => <span className="font-medium text-text">{names(m, 0)} <span className="text-text-3">vs</span> {names(m, 1)}</span> },
    { key: "s", header: "Score", cell: (m) => <span className="font-display text-base font-bold tabular">{m.sides[0]?.score ?? "–"} : {m.sides[1]?.score ?? "–"}</span> },
    { key: "t", header: "Tournament", cell: (m) => m.tournament?.name ?? "—" },
    { key: "st", header: "Status", cell: (m) => <StatusBadge status={m.status} /> },
    { key: "d", header: "Updated", sortValue: (m) => +new Date(m.confirmedAt ?? m.createdAt), cell: (m) => date(m.scheduledAt ?? m.confirmedAt ?? m.createdAt, true) },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={statuses} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <TournamentPicker value={tournament} onChange={(v) => { setTournament(v); setPage(1); }} className="sm:max-w-sm" />
      <DataTable
        data={data.data}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        columns={columns}
        rowKey={(m) => m._id}
        onPage={setPage}
        onRowClick={(m) => router.push(`/organizer/matches/${m._id}`)}
        empty={{ title: "No matches here", description: "Tournament fixtures become matches when both sides are known." }}
      />
    </div>
  );
}
