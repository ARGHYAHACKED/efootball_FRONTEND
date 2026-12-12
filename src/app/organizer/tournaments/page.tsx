"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { FORMAT_LABEL, date, inr } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Tournament } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { Badge, ButtonLink, StatusBadge } from "@/components/ui/primitives";

type Status = "" | "draft" | "pending_approval" | "registration_open" | "ongoing" | "completed";

export default function OrganizerTournaments() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const data = useApi<Paginated<Tournament>>(`/tournaments/managed${qs({ status, search: q, page })}`);

  const columns: Column<Tournament>[] = [
    { key: "name", header: "Tournament", cell: (t) => <span><span className="block font-medium text-text">{t.name}</span><span className="block text-xs text-text-3">{FORMAT_LABEL[t.format]}{t.featured && " · Featured"}</span></span> },
    { key: "status", header: "Status", cell: (t) => <span className="flex flex-col items-start gap-1"><StatusBadge status={t.status} />{t.rejectionReason && t.status === "draft" && <Badge tone="danger">Changes requested</Badge>}</span> },
    { key: "start", header: "Starts", sortValue: (t) => +new Date(t.startDate), cell: (t) => date(t.startDate) },
    { key: "slots", header: "Slots", sortValue: (t) => t.registeredCount, cell: (t) => <span className="tabular">{t.registeredCount}/{t.maxParticipants}</span> },
    { key: "fee", header: "Entry", cell: (t) => (t.entryFee ? inr(t.entryFee) : "Free") },
    { key: "pool", header: "Prize pool", hideOnMobile: true, cell: (t) => (t.prizePool ? inr(t.prizePool) : "—") },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Tournaments" subtitle="Tournaments you own or help manage." actions={<ButtonLink href="/organizer/tournaments/create" icon={<Plus className="size-4" />}>New tournament</ButtonLink>} />
      <Tabs<Status>
        tabs={[{ value: "", label: "All" }, { value: "draft", label: "Drafts" }, { value: "pending_approval", label: "In review" }, { value: "registration_open", label: "Registration open" }, { value: "ongoing", label: "Live" }, { value: "completed", label: "Completed" }]}
        value={status}
        onChange={(s) => { setStatus(s); setPage(1); }}
      />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search your tournaments" className="sm:max-w-sm" />
      <DataTable
        data={data.data}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        columns={columns}
        rowKey={(t) => t._id}
        onPage={setPage}
        onRowClick={(t) => router.push(`/organizer/tournaments/${t._id}`)}
        empty={{ title: "No tournaments yet", description: "Create a draft, then submit it for approval.", action: <ButtonLink href="/organizer/tournaments/create">Create tournament</ButtonLink> }}
      />
    </div>
  );
}
