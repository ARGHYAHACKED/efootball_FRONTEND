"use client";

import { Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { INDIAN_STATES, type Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { PLATFORM_LABEL } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Profile } from "@/lib/types";
import { Pagination, SearchInput } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Avatar, Select, Skeleton } from "@/components/ui/primitives";

export function PlayersDirectory({ profileHref }: { profileHref: (u: string) => string }) {
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");
  const [platform, setPlatform] = useState("");
  const [sort, setSort] = useState("elo");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const data = useApi<Paginated<Profile>>(`/profiles${qs({ search: q, state, platform, sort, page, limit: 24 })}`);

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by username or name" />
        <Select value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} aria-label="State">
          <option value="">All states</option>
          {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }} aria-label="Platform">
          <option value="">All platforms</option>
          {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="elo">Highest ELO</option>
          <option value="wins">Most titles</option>
          <option value="newest">Newest</option>
        </Select>
      </div>
      {data.error && !data.data ? <ErrorState error={data.error} onRetry={data.reload} /> : !data.data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : data.data.items.length === 0 ? (
        <EmptyState icon={<Users className="size-6" />} title="No players found" description="Try a different search or filter." />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.items.map((p) => (
              <Link key={p._id} href={profileHref(p.username)} className="card flex items-center gap-3 p-4 transition-colors hover:border-accent/50">
                <Avatar src={p.avatarUrl} name={p.username} size={46} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-text">{p.username}</div>
                  <div className="truncate text-xs text-text-3">{[p.state, p.platform && PLATFORM_LABEL[p.platform]].filter(Boolean).join(" · ") || "—"}</div>
                  <div className="mt-1 text-xs text-text-3 tabular">
                    {p.competitive?.wins ?? 0}W {p.competitive?.draws ?? 0}D {p.competitive?.losses ?? 0}L
                    {(p.tournamentsWon ?? 0) > 0 && <span className="ml-2 text-accent">🏆 {p.tournamentsWon}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-bold text-text tabular">{p.elo}</div>
                  <div className="label-caps">ELO</div>
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}
