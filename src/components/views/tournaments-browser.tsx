"use client";

import { Trophy } from "lucide-react";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { FORMAT_LABEL, PLATFORM_LABEL } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Tournament } from "@/lib/types";
import { Pagination, SearchInput, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Select, Skeleton } from "@/components/ui/primitives";
import { TournamentCard } from "@/components/domain/cards";

type StatusTab = "" | "registration_open" | "upcoming" | "ongoing" | "completed";

export function TournamentsBrowser({ hrefFor }: { hrefFor: (t: Tournament) => string }) {
  const [status, setStatus] = useState<StatusTab>("");
  const [platform, setPlatform] = useState("");
  const [format, setFormat] = useState("");
  const [fee, setFee] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const data = useApi<Paginated<Tournament>>(`/tournaments${qs({ status, platform, format, fee, search: q, page, limit: 12 })}`);
  const reset = () => setPage(1);

  return (
    <div className="space-y-4">
      <Tabs
        tabs={[
          { value: "" as StatusTab, label: "All" },
          { value: "registration_open", label: "Registration open" },
          { value: "upcoming", label: "Upcoming" },
          { value: "ongoing", label: "Live" },
          { value: "completed", label: "Completed" },
        ]}
        value={status}
        onChange={(v) => { setStatus(v); reset(); }}
      />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <SearchInput value={search} onChange={(v) => { setSearch(v); reset(); }} placeholder="Search tournaments" />
        <Select value={platform} onChange={(e) => { setPlatform(e.target.value); reset(); }} aria-label="Platform">
          <option value="">All platforms</option>
          {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={format} onChange={(e) => { setFormat(e.target.value); reset(); }} aria-label="Format">
          <option value="">All formats</option>
          {Object.entries(FORMAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={fee} onChange={(e) => { setFee(e.target.value); reset(); }} aria-label="Entry fee">
          <option value="">Free & paid</option>
          <option value="free">Free entry</option>
          <option value="paid">Paid entry</option>
        </Select>
      </div>
      {data.error && !data.data ? (
        <ErrorState error={data.error} onRetry={data.reload} />
      ) : !data.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72" />)}</div>
      ) : data.data.items.length === 0 ? (
        <EmptyState icon={<Trophy className="size-6" />} title="No tournaments match these filters" description="Try another status or platform." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.data.items.map((t) => <TournamentCard key={t._id} t={t} href={hrefFor(t)} />)}
          </div>
          <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}
