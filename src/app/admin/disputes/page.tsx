"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { ago, humanize } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match, Ref } from "@/lib/types";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { Badge, StatusBadge } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

interface DisputeRow { _id: string; match: Match; submittedBy: Ref; respondedBy?: Ref; scoreA: number; scoreB: number; status: string; disputeReason?: string; createdAt: string; updatedAt: string }
const names = (m: Match, i: number) => m?.sides?.[i]?.users.map((u) => u.username).join(" & ") || "TBD";

function Disputes() {
  const router = useRouter();
  const [status, setStatus] = useState("disputed");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<DisputeRow>>(`/admin/disputes${qs({ status, page })}`);
  const columns: Column<DisputeRow>[] = [
    { key: "m", header: "Match", cell: (r) => <span><span className="block font-medium text-text">{names(r.match, 0)} vs {names(r.match, 1)}</span><span className="block text-xs text-text-3">{r.match?.tournament?.name ?? humanize(r.match?.category)}</span></span> },
    { key: "s", header: "Reported score", cell: (r) => <span className="font-display text-base font-bold tabular">{r.scoreA} : {r.scoreB}</span> },
    { key: "by", header: "Submitted by", cell: (r) => r.submittedBy?.username },
    { key: "why", header: "Dispute", cell: (r) => r.disputeReason ? <span className="line-clamp-2 max-w-xs text-text-2">{r.respondedBy?.username}: {r.disputeReason}</span> : <span className="text-text-3">—</span> },
    { key: "c", header: "Type", hideOnMobile: true, cell: (r) => <Badge tone={r.match?.category === "casual" ? "neutral" : "accent"}>{humanize(r.match?.category)}</Badge> },
    { key: "st", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "u", header: "Updated", sortValue: (r) => +new Date(r.updatedAt), cell: (r) => ago(r.updatedAt) },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "disputed", label: "Disputed" }, { value: "pending_confirmation", label: "Pending confirmation" }, { value: "confirmed", label: "Resolved: confirmed" }, { value: "rejected", label: "Resolved: rejected" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} onRowClick={(r) => router.push(`/admin/matches/${r.match?._id}`)} empty={{ title: status === "disputed" ? "No open disputes" : "Nothing here", description: "Open a match to review evidence and resolve it." }} />
    </div>
  );
}

export default function AdminDisputesPage() {
  return (
    <>
      <PageHeader title="Disputes" subtitle="Results contested by the opposing player. Review the evidence, then confirm, correct or reject." />
      <PermissionGate perm="disputes.resolve"><Disputes /></PermissionGate>
    </>
  );
}
