"use client";

import clsx from "clsx";
import { Crown, Flame, Info } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { INDIAN_STATES, type Paginated } from "@kickoff/shared";
import { useAuth } from "@/lib/auth";
import { qs } from "@/lib/api";
import { PLATFORM_LABEL } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { DataTable, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { Avatar, Select } from "@/components/ui/primitives";

type Scope = "overall" | "weekly" | "monthly" | "state" | "friends" | "tournament";

interface Row {
  _id: string;
  user: string;
  username: string;
  fullName?: string;
  avatarUrl?: string;
  state?: string;
  platform?: string;
  elo: number;
  eloGain?: number;
  tournamentsWon?: number;
  tournamentsPlayed?: number;
  currentStreak?: number;
  competitive?: { played: number; wins: number; draws: number; losses: number };
  winRate: number;
  rank: number;
}

function RankCell({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <span className={clsx("inline-flex size-7 items-center justify-center rounded-md font-display text-sm font-bold",
        rank === 1 ? "bg-accent text-accent-ink" : "bg-surface-3 text-text")}>
        {rank === 1 ? <Crown className="size-4" /> : rank}
      </span>
    );
  }
  return <span className="inline-block w-7 text-center text-text-3 tabular">{rank}</span>;
}

export function LeaderboardView({ profileHref }: { profileHref: (username: string) => string }) {
  const { user } = useAuth();
  const [scope, setScope] = useState<Scope>("overall");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const q = useDebounced(search, 300);
  const data = useApi<Paginated<Row> & { period?: { from: string; to: string } }>(
    `/leaderboard${qs({ scope, state: scope === "state" || scope === "weekly" || scope === "monthly" ? state : undefined, page, limit: 25, search: scope === "overall" || scope === "state" ? q : undefined })}`,
  );

  const periodic = scope === "weekly" || scope === "monthly";
  const columns: Column<Row>[] = [
    { key: "rank", header: "Rank", cell: (r) => <RankCell rank={r.rank} />, className: "w-16" },
    {
      key: "player", header: "Player", cell: (r) => (
        <Link href={profileHref(r.username)} className="flex items-center gap-3 hover:text-accent">
          <Avatar src={r.avatarUrl} name={r.username} size={32} />
          <span className="min-w-0">
            <span className={clsx("block truncate font-medium", r.user === user?.id ? "text-accent" : "text-text")}>{r.username}{r.user === user?.id && " (you)"}</span>
            <span className="block truncate text-xs text-text-3">{[r.state, r.platform && PLATFORM_LABEL[r.platform]].filter(Boolean).join(" · ")}</span>
          </span>
        </Link>
      ),
    },
    periodic
      ? { key: "gain", header: "ELO gained", sortValue: (r) => r.eloGain ?? 0, cell: (r) => <span className={clsx("font-semibold tabular", (r.eloGain ?? 0) >= 0 ? "text-accent" : "text-danger")}>{(r.eloGain ?? 0) >= 0 ? "+" : ""}{r.eloGain}</span> }
      : { key: "elo", header: "ELO", sortValue: (r) => r.elo, cell: (r) => <span className="font-display text-base font-bold text-text tabular">{r.elo}</span> },
    { key: "record", header: periodic ? "Record (period)" : "W-D-L", cell: (r) => <span className="tabular">{r.competitive ? `${r.competitive.wins}-${r.competitive.draws}-${r.competitive.losses}` : "—"}</span> },
    { key: "wr", header: "Win rate", sortValue: (r) => r.winRate, cell: (r) => <span className="tabular">{r.winRate ?? 0}%</span> },
    { key: "titles", header: "Titles", sortValue: (r) => r.tournamentsWon ?? 0, hideOnMobile: true, cell: (r) => <span className="tabular">{r.tournamentsWon ?? 0}</span> },
    ...(!periodic
      ? [{ key: "streak", header: "Streak", hideOnMobile: true, cell: (r: Row) => (r.currentStreak ?? 0) >= 2 ? <span className="inline-flex items-center gap-1 text-warning tabular"><Flame className="size-3.5" />{r.currentStreak}</span> : <span className="text-text-3">—</span> } as Column<Row>]
      : []),
  ];

  const tabs: { value: Scope; label: string }[] = [
    { value: "overall", label: "Overall" },
    { value: "weekly", label: "This week" },
    { value: "monthly", label: "This month" },
    { value: "state", label: "By state" },
    { value: "tournament", label: "Tournament titles" },
    ...(user ? [{ value: "friends" as Scope, label: "Friends" }] : []),
  ];

  return (
    <div className="space-y-4">
      <Tabs tabs={tabs} value={scope} onChange={(s) => { setScope(s); setPage(1); }} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {(scope === "overall" || scope === "state") && <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search players" className="sm:max-w-xs" />}
        {(scope === "state" || periodic) && (
          <Select value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} className="sm:w-56" aria-label="State">
            <option value="">{scope === "state" ? "Select a state" : "All states"}</option>
            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        )}
        <p className="text-xs text-text-3 sm:ml-auto">
          {periodic ? "ELO gained from confirmed ranked & tournament matches." : scope === "tournament" ? "Ranked by verified tournament titles." : "Only confirmed ranked & tournament matches affect ELO. Casual games are tracked separately."}
        </p>
      </div>
      {scope === "overall" && !q && data.data && data.data.total === 0 ? <ExamplePreview /> : (
      <DataTable
        data={scope === "state" && !state ? [] : data.data}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        columns={columns}
        rowKey={(r) => r._id}
        onPage={setPage}
        empty={{
          title: scope === "state" && !state ? "Pick a state" : scope === "friends" ? "No friends ranked yet" : "No ranked players yet",
          description: scope === "state" && !state ? "See the top players from your state." : scope === "friends" ? "Add friends to compare ratings." : "Play ranked matches to appear here.",
        }}
      />
      )}
    </div>
  );
}

/** Example rows shown only while nobody is ranked yet. Clearly marked: these are not real players. */
const EXAMPLE_ROWS = [
  { rank: 1, name: "Example player A", state: "Kerala", elo: 1248, record: "14-2-3", wr: 74 },
  { rank: 2, name: "Example player B", state: "West Bengal", elo: 1193, record: "11-4-4", wr: 58 },
  { rank: 3, name: "Example player C", state: "Maharashtra", elo: 1142, record: "9-3-5", wr: 53 },
  { rank: 4, name: "Example player D", state: "Karnataka", elo: 1087, record: "7-2-6", wr: 47 },
  { rank: 5, name: "Example player E", state: "Delhi", elo: 1031, record: "5-3-6", wr: 36 },
];

function ExamplePreview() {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5 rounded-lg border border-info/30 bg-info-soft px-4 py-3 text-sm text-text-2">
        <Info className="mt-0.5 size-4 shrink-0 text-info" />
        <span><strong className="text-text">Example preview, not real players.</strong> This is how the ladder will look. Real rankings appear here after the first confirmed ranked match: open a ranked room to be the first.</span>
      </div>
      <div className="pointer-events-none select-none overflow-x-auto rounded-lg border border-dashed border-line-strong opacity-60" aria-label="Example leaderboard (not real players)">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-2/60">
              {["Rank", "Player", "ELO", "W-D-L", "Win rate"].map((h) => <th key={h} className="label-caps px-4 py-2.5 text-left font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_ROWS.map((r) => (
              <tr key={r.rank} className="border-b border-line last:border-0">
                <td className="px-4 py-3"><RankCell rank={r.rank} /></td>
                <td className="px-4 py-3">
                  <span className="block font-medium text-text">{r.name} <span className="ml-1 rounded bg-surface-3 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-text-3">Example</span></span>
                  <span className="block text-xs text-text-3">{r.state}</span>
                </td>
                <td className="px-4 py-3 font-display text-base font-bold text-text tabular">{r.elo}</td>
                <td className="px-4 py-3 tabular text-text-2">{r.record}</td>
                <td className="px-4 py-3 tabular text-text-2">{r.wr}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
