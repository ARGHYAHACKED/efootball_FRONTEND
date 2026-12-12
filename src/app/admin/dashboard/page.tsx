"use client";

import { AlertTriangle, CreditCard, Flag, Gamepad2, Gavel, IndianRupee, Swords, Trophy, UserCog, Users, UserX } from "lucide-react";
import Link from "next/link";
import { date, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { ChartCard, TrendChart } from "@/components/charts/charts";
import { useCan } from "@/components/shell/permission-gate";

interface Overview {
  totalPlayers: number; activePlayers: number; totalMatches: number; activeRooms: number; totalTournaments: number; pendingApprovals: number;
  paymentVolume: number; refunded: number; platformRevenue: number; pendingDisputes: number; openReports: number; pendingOrganizerApps: number; restrictedAccounts: number;
}

export default function AdminDashboard() {
  const can = useCan();
  const o = useApi<Overview>("/analytics/overview");
  const ts = useApi<{ date: string; signups: number; matches: number; revenue: number }[]>(can("analytics.view") ? "/analytics/timeseries?days=30" : null);
  if (o.error && !o.data) return <ErrorState error={o.error} onRetry={o.reload} />;
  const d = o.data;

  const queues = [
    { label: "Tournaments awaiting approval", value: d?.pendingApprovals, href: "/admin/tournaments?status=pending_approval", icon: <Trophy className="size-4" />, perm: "tournaments.manage" as const },
    { label: "Open disputes", value: d?.pendingDisputes, href: "/admin/disputes", icon: <Gavel className="size-4" />, perm: "disputes.resolve" as const },
    { label: "Open reports", value: d?.openReports, href: "/admin/reports", icon: <Flag className="size-4" />, perm: "community.moderate" as const },
    { label: "Organizer applications", value: d?.pendingOrganizerApps, href: "/admin/organizers", icon: <UserCog className="size-4" />, perm: "organizers.manage" as const },
  ].filter((q) => can(q.perm));

  return (
    <div className="stagger space-y-6">
      <PageHeader title="Platform overview" subtitle="Moderation queues and key metrics." />
      {queues.length > 0 && (
        <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {queues.map((q) => (
            <Link key={q.label} href={q.href} className={`card flex items-center gap-3 p-4 transition-colors hover:border-accent/50 ${q.value ? "border-warning/40" : ""}`}>
              <span className={q.value ? "text-warning" : "text-text-3"}>{q.icon}</span>
              <span className="flex-1 text-sm text-text-2">{q.label}</span>
              {d ? <span className="font-display text-2xl font-bold tabular text-text">{q.value ?? 0}</span> : <Skeleton className="h-7 w-8" />}
            </Link>
          ))}
        </div>
      )}
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Players" value={d?.totalPlayers ?? 0} loading={!d} icon={<Users className="size-4" />} hint={d ? `${d.activePlayers} active in the last 30 days` : undefined} />
        <StatCard label="Matches" value={d?.totalMatches ?? 0} loading={!d} icon={<Swords className="size-4" />} hint="Confirmed results" />
        <StatCard label="Open rooms" value={d?.activeRooms ?? 0} loading={!d} icon={<Gamepad2 className="size-4" />} />
        <StatCard label="Tournaments" value={d?.totalTournaments ?? 0} loading={!d} icon={<Trophy className="size-4" />} />
        <StatCard label="Payment volume" value={inr(d?.paymentVolume ?? 0)} loading={!d} icon={<CreditCard className="size-4" />} />
        <StatCard label="Refunded" value={inr(d?.refunded ?? 0)} loading={!d} icon={<AlertTriangle className="size-4" />} />
        <StatCard label="Platform revenue" value={inr(d?.platformRevenue ?? 0)} loading={!d} icon={<IndianRupee className="size-4" />} tone="accent" />
        <StatCard label="Restricted accounts" value={d?.restrictedAccounts ?? 0} loading={!d} icon={<UserX className="size-4" />} tone={(d?.restrictedAccounts ?? 0) > 0 ? "warning" : "default"} />
      </div>
      {can("analytics.view") ? (
        <div className="stagger grid gap-5 lg:grid-cols-2">
          <ChartCard title="New players" subtitle="Sign-ups per day, last 30 days" table={ts.data ? { columns: ["Date", "Sign-ups"], rows: ts.data.map((r) => [date(r.date), r.signups]) } : undefined}>
            {!ts.data ? <Skeleton className="h-[220px]" /> : <TrendChart data={ts.data} x="date" y="signups" label="Sign-ups" />}
          </ChartCard>
          <ChartCard title="Matches played" subtitle="Matches created per day, last 30 days" table={ts.data ? { columns: ["Date", "Matches"], rows: ts.data.map((r) => [date(r.date), r.matches]) } : undefined}>
            {!ts.data ? <Skeleton className="h-[220px]" /> : <TrendChart data={ts.data} x="date" y="matches" label="Matches" />}
          </ChartCard>
        </div>
      ) : (
        <Card><CardHeader title="Trends" /><p className="text-sm text-text-3">Charts need the “View analytics” permission.</p></Card>
      )}
    </div>
  );
}
