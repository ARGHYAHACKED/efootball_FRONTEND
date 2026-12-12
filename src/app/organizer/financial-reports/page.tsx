"use client";

import { Gift, IndianRupee, Percent, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { date, humanize, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Prize } from "@/lib/types";
import { DataTable, PageHeader, StatCard, type Column } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Card, CardHeader, StatusBadge } from "@/components/ui/primitives";

interface FinanceRow { _id: string; tournament: { _id: string; name: string; status: string; entryFee: number; prizePool: number; registeredCount: number }; gross: number; refunded: number; commission: number; net: number; payments: number }
interface Finance { totals: { gross: number; refunded: number; commission: number; net: number }; tournaments: FinanceRow[]; prizes: Record<string, number> }

export default function FinancialReportsPage() {
  const fin = useApi<Finance>("/organizer/finance");
  const [page, setPage] = useState(1);
  const prizes = useApi<Paginated<Prize>>(`/organizer/prizes?page=${page}`);
  if (fin.error && !fin.data) return <ErrorState error={fin.error} onRetry={fin.reload} />;
  const t = fin.data?.totals;

  const cols: Column<FinanceRow>[] = [
    { key: "t", header: "Tournament", cell: (r) => <Link href={`/organizer/tournaments/${r.tournament._id}`} className="font-medium text-text hover:text-accent">{r.tournament.name}</Link> },
    { key: "s", header: "Status", cell: (r) => <StatusBadge status={r.tournament.status} /> },
    { key: "p", header: "Payments", sortValue: (r) => r.payments, cell: (r) => <span className="tabular">{r.payments}</span> },
    { key: "g", header: "Gross", sortValue: (r) => r.gross, cell: (r) => <span className="tabular">{inr(r.gross)}</span> },
    { key: "r", header: "Refunded", sortValue: (r) => r.refunded, cell: (r) => <span className="tabular">{inr(r.refunded)}</span> },
    { key: "c", header: "Commission", sortValue: (r) => r.commission, cell: (r) => <span className="tabular">{inr(r.commission)}</span> },
    { key: "n", header: "Net", sortValue: (r) => r.net, cell: (r) => <span className="font-semibold text-text tabular">{inr(r.net)}</span> },
  ];
  const prizeCols: Column<Prize>[] = [
    { key: "t", header: "Tournament", cell: (p) => p.tournament?.name ?? "—" },
    { key: "w", header: "Winner", cell: (p) => `#${p.placement} · ${p.recipient?.username ?? "—"}` },
    { key: "a", header: "Amount", cell: (p) => <span className="tabular">{inr(p.amount)}</span> },
    { key: "s", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "ref", header: "Payout ref.", hideOnMobile: true, cell: (p) => p.payoutReference ?? "—" },
    { key: "d", header: "Requested", hideOnMobile: true, cell: (p) => date(p.createdAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Financial reports" subtitle="Entry fee collections from verified Razorpay payments, net of refunds and platform commission." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Gross collected" value={inr(t?.gross ?? 0)} loading={!t} icon={<IndianRupee className="size-4" />} />
        <StatCard label="Refunded" value={inr(t?.refunded ?? 0)} loading={!t} icon={<Undo2 className="size-4" />} />
        <StatCard label="Platform commission" value={inr(t?.commission ?? 0)} loading={!t} icon={<Percent className="size-4" />} />
        <StatCard label="Net" value={inr(t?.net ?? 0)} loading={!t} tone="accent" icon={<IndianRupee className="size-4" />} />
      </div>
      <Card>
        <CardHeader title="By tournament" />
        <DataTable data={fin.data?.tournaments} loading={fin.loading} columns={cols} rowKey={(r) => r._id} empty={{ title: "No paid entries yet", description: "Free tournaments don't generate collections." }} />
      </Card>
      <Card>
        <CardHeader title="Prize payouts" icon={<Gift className="size-4" />} subtitle={fin.data && Object.keys(fin.data.prizes).length ? Object.entries(fin.data.prizes).map(([k, v]) => `${humanize(k)} ${inr(v)}`).join(" · ") : "Request payouts from a completed tournament's Prizes tab."} />
        <DataTable data={prizes.data} loading={prizes.loading} error={prizes.error} onRetry={prizes.reload} columns={prizeCols} rowKey={(p) => p._id} onPage={setPage} empty={{ title: "No prize payouts yet" }} />
      </Card>
    </div>
  );
}
