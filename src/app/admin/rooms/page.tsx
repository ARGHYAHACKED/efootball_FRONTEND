"use client";

import { Lock, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { PLATFORM_LABEL, ago, humanize } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Room } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/feedback";
import { Button, StatusBadge } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

function Rooms() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [close, setClose] = useState<Room | null>(null);
  const q = useDebounced(search);
  const data = useApi<Paginated<Room>>(`/rooms/admin/all${qs({ status, search: q, page })}`);
  const columns: Column<Room>[] = [
    { key: "t", header: "Room", cell: (r) => <span><span className="flex items-center gap-1.5 font-medium text-text">{r.visibility === "private" && <Lock className="size-3.5 text-warning" />}{r.title}</span><span className="block text-xs text-text-3">by {r.owner?.username}{r.hostAccount ? " · official host room" : ""}</span></span> },
    { key: "type", header: "Type", cell: (r) => `${humanize(r.matchType)} · ${PLATFORM_LABEL[r.platform]}` },
    { key: "p", header: "Players", cell: (r) => <span className="tabular">{r.participantCount}/{r.capacity}</span> },
    { key: "s", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "c", header: "Created", sortValue: (r) => +new Date(r.createdAt), cell: (r) => ago(r.createdAt) },
    { key: "a", header: "", cell: (r) => ["open", "full", "in_progress"].includes(r.status) ? <Button size="sm" variant="ghost" icon={<XCircle className="size-4" />} onClick={() => setClose(r)}>Close</Button> : null },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "", label: "All" }, { value: "open", label: "Open" }, { value: "full", label: "Full" }, { value: "in_progress", label: "In progress" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search room titles" className="sm:max-w-sm" />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} empty={{ title: "No rooms" }} />
      <ConfirmDialog open={!!close} onClose={() => setClose(null)} title={`Close “${close?.title}”?`} description="Participants are notified. Use this for abusive or abandoned rooms." confirmLabel="Close room" danger
        onConfirm={async () => {
          try { await post(`/rooms/${close!._id}/close`); toast.success("Room closed"); void data.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
    </div>
  );
}

export default function AdminRoomsPage() {
  return (
    <>
      <PageHeader title="Rooms" subtitle="Monitor public and private match rooms." />
      <PermissionGate perm="rooms.monitor"><Rooms /></PermissionGate>
    </>
  );
}
