"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { date, humanize } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match } from "@/lib/types";
import { DataTable, PageHeader, SegmentedControl, Tabs, type Column } from "@/components/ui/data";
import { Badge, StatusBadge } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

const names = (m: Match, i: number) => m.sides[i]?.users.map((u) => u.username).join(" & ") || "TBD";

function Matches() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<Match>>(`/matches/admin/all${qs({ status, category, page, limit: 25 })}`);
  const columns: Column<Match>[] = [
    { key: "m", header: "Match", cell: (m) => <span className="font-medium text-text">{names(m, 0)} <span className="text-text-3">vs</span> {names(m, 1)}</span> },
    { key: "s", header: "Score", cell: (m) => <span className="font-display text-base font-bold tabular">{m.sides[0]?.score ?? "–"} : {m.sides[1]?.score ?? "–"}</span> },
    { key: "c", header: "Category", cell: (m) => <Badge tone={m.category === "casual" ? "neutral" : "accent"}>{humanize(m.category)}</Badge> },
    { key: "src", header: "Source", hideOnMobile: true, cell: (m) => m.tournament?.name ?? (typeof m.room === "object" ? m.room.title : "Room") },
    { key: "st", header: "Status", cell: (m) => <StatusBadge status={m.status} /> },
    { key: "d", header: "Date", sortValue: (m) => +new Date(m.confirmedAt ?? m.createdAt), cell: (m) => date(m.confirmedAt ?? m.createdAt, true) },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "", label: "All" }, { value: "awaiting_result", label: "Awaiting result" }, { value: "pending_confirmation", label: "Pending" }, { value: "disputed", label: "Disputed" }, { value: "confirmed", label: "Confirmed" }, { value: "cancelled", label: "Cancelled" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <SegmentedControl options={[{ value: "", label: "All" }, { value: "competitive", label: "Ranked" }, { value: "tournament", label: "Tournament" }, { value: "casual", label: "Casual" }]} value={category} onChange={(c) => { setCategory(c); setPage(1); }} />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(m) => m._id} onPage={setPage} onRowClick={(m) => router.push(`/admin/matches/${m._id}`)} empty={{ title: "No matches" }} />
    </div>
  );
}

export default function AdminMatchesPage() {
  return (
    <>
      <PageHeader title="Matches" subtitle="Every match on the platform. Open one to review results and evidence." />
      <PermissionGate perm="disputes.resolve"><Matches /></PermissionGate>
    </>
  );
}
