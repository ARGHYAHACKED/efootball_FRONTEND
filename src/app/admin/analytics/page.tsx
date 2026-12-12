"use client";

import { useState } from "react";
import { PLATFORM_LABEL, date, humanize, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, SegmentedControl } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/primitives";
import { BreakdownBars, ChartCard, TrendChart } from "@/components/charts/charts";
import { PermissionGate } from "@/components/shell/permission-gate";

type Breakdown = { label: string; value: number }[];
interface Breakdowns { tournamentsByStatus: Breakdown; matchesByCategory: Breakdown; playersByState: Breakdown; playersByPlatform: Breakdown; eloDistribution: Breakdown }

function Analytics() {
  const [days, setDays] = useState("30");
  const ts = useApi<{ date: string; signups: number; matches: number; revenue: number }[]>(`/analytics/timeseries?days=${days}`);
  const b = useApi<Breakdowns>("/analytics/breakdowns");
  const table = (rows: Breakdown, fmt: (s: string) => string = humanize) => ({ columns: ["Group", "Count"], rows: rows.map((r) => [fmt(r.label), r.value]) });

  if ((ts.error && !ts.data) || (b.error && !b.data)) return <ErrorState error={ts.error ?? b.error} onRetry={() => { void ts.reload(); void b.reload(); }} />;
  return (
    <div className="space-y-5">
      <SegmentedControl options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "365", label: "1 year" }]} value={days} onChange={setDays} />
      <div className="grid gap-5 lg:grid-cols-3">
        {([
          ["signups", "New players", (v: number) => String(v)],
          ["matches", "Matches", (v: number) => String(v)],
          ["revenue", "Platform commission", (v: number) => inr(v, { compact: true })],
        ] as const).map(([key, title, fmt]) => (
          <ChartCard key={key} title={title} subtitle={`Per day, last ${days} days`} table={ts.data ? { columns: ["Date", title], rows: ts.data.map((r) => [date(r.date), fmt(r[key])]) } : undefined}>
            {!ts.data ? <Skeleton className="h-[200px]" /> : <TrendChart data={ts.data} x="date" y={key} label={title} format={fmt} height={200} />}
          </ChartCard>
        ))}
      </div>
      {!b.data ? <Skeleton className="h-80" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <ChartCard title="Players by state" subtitle="Top states by registered players" table={table(b.data.playersByState, (s) => s)}>
            <BreakdownBars data={b.data.playersByState} label="Players" />
          </ChartCard>
          <ChartCard title="Players by platform" table={table(b.data.playersByPlatform, (s) => PLATFORM_LABEL[s] ?? s)}>
            <BreakdownBars data={b.data.playersByPlatform} label="Players" labelFormat={(s) => PLATFORM_LABEL[s] ?? humanize(s)} />
          </ChartCard>
          <ChartCard title="ELO distribution" table={table(b.data.eloDistribution, (s) => s)}>
            <BreakdownBars data={b.data.eloDistribution} label="Players" />
          </ChartCard>
          <ChartCard title="Matches by category" table={table(b.data.matchesByCategory)}>
            <BreakdownBars data={b.data.matchesByCategory} label="Matches" labelFormat={humanize} />
          </ChartCard>
          <ChartCard title="Tournaments by status" table={table(b.data.tournamentsByStatus)}>
            <BreakdownBars data={b.data.tournamentsByStatus} label="Tournaments" labelFormat={humanize} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader title="Analytics" subtitle="Growth, engagement and community breakdowns." />
      <PermissionGate perm="analytics.view"><Analytics /></PermissionGate>
    </>
  );
}
