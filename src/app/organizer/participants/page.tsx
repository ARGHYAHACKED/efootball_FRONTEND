"use client";

import Link from "next/link";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { date } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Ref, Registration } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, type Column } from "@/components/ui/data";
import { Badge, StatusBadge } from "@/components/ui/primitives";
import { TournamentPicker } from "@/components/domain/tournament-picker";

type Row = Registration & { user: Ref; tournament: { _id: string; name: string; status: string } };

export default function ParticipantsPage() {
  const [tournament, setTournament] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const data = useApi<Paginated<Row>>(`/organizer/participants${qs({ tournament, search: q, page, limit: 30 })}`);

  const columns: Column<Row>[] = [
    { key: "p", header: "Participant", cell: (r) => <span><Link href={`/players/${r.user?.username}`} className="block font-medium text-text hover:text-accent">{r.teamName ?? r.displayName}</Link><span className="block text-xs text-text-3">{r.user?.email}</span></span> },
    { key: "t", header: "Tournament", cell: (r) => <Link href={`/organizer/tournaments/${r.tournament._id}`} className="hover:text-accent">{r.tournament.name}</Link> },
    { key: "s", header: "Registration", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "seed", header: "Seed", sortValue: (r) => r.seed ?? 999, cell: (r) => r.seed ?? "—" },
    { key: "res", header: "Standing", cell: (r) => r.finalPlacement ? <Badge tone={r.finalPlacement === 1 ? "accent" : "info"}>#{r.finalPlacement}</Badge> : r.eliminated ? <span className="text-xs text-text-3">Eliminated</span> : <span className="text-xs text-text-3">Active</span> },
    { key: "d", header: "Registered", hideOnMobile: true, sortValue: (r) => +new Date(r.createdAt), cell: (r) => date(r.createdAt) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Participants" subtitle="Everyone registered across your tournaments." />
      <div className="grid gap-2 sm:grid-cols-[1fr_280px]">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name" />
        <TournamentPicker value={tournament} onChange={(v) => { setTournament(v); setPage(1); }} />
      </div>
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} empty={{ title: "No participants yet", description: "Registrations appear once players sign up." }} />
    </div>
  );
}
