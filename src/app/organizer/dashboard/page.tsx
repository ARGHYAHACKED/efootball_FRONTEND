"use client";

import { AlertCircle, CalendarClock, FileEdit, IndianRupee, Plus, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { date, humanize, inr, until } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { PageHeader, StatCard } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { ButtonLink, Card, CardHeader, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { BreakdownBars, ChartCard, ColumnChart } from "@/components/charts/charts";

interface Dashboard {
  totals: { tournaments: number; active: number; upcoming: number; completed: number; drafts: number; participants: number; pendingResults: number; revenue: number; gross: number };
  statusBreakdown: { status: string; count: number }[];
  registrationTrend: { date: string; count: number }[];
  upcoming: { _id: string; name: string; maxParticipants: number; startDate: string; entryFee: number; status: string; registeredCount: number }[];
}

export default function OrganizerDashboard() {
  const d = useApi<Dashboard>("/organizer/dashboard");
  if (d.error && !d.data) return <ErrorState error={d.error} onRetry={d.reload} />;
  const t = d.data?.totals;
  return (
    <div className="stagger space-y-6">
      <PageHeader
        title="Organizer overview"
        subtitle="Your tournaments, participants and collections."
        actions={<ButtonLink href="/organizer/tournaments/create" icon={<Plus className="size-4" />}>New tournament</ButtonLink>}
      />
      {t && t.pendingResults > 0 && (
        <Link href="/organizer/results" className="card flex items-center gap-3 border-warning/40 p-4 hover:border-warning">
          <AlertCircle className="size-5 text-warning" />
          <span className="flex-1 text-sm text-text"><span className="font-semibold">{t.pendingResults}</span> match result{t.pendingResults > 1 ? "s" : ""} need review (pending or disputed).</span>
          <span className="text-sm text-accent">Review</span>
        </Link>
      )}
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Tournaments" value={t?.tournaments ?? 0} loading={!t} icon={<Trophy className="size-4" />} hint={t ? `${t.active} live · ${t.upcoming} upcoming · ${t.drafts} drafts` : undefined} />
        <StatCard label="Participants" value={t?.participants ?? 0} loading={!t} icon={<Users className="size-4" />} hint="Confirmed registrations" />
        <StatCard label="Completed" value={t?.completed ?? 0} loading={!t} icon={<CalendarClock className="size-4" />} />
        <StatCard label="Net collections" value={inr(t?.revenue ?? 0)} loading={!t} icon={<IndianRupee className="size-4" />} tone="accent" hint={t ? `Gross ${inr(t.gross)} after commission & refunds` : undefined} />
      </div>
      <div className="stagger grid gap-5 lg:grid-cols-2">
        <ChartCard title="Registrations" subtitle="Confirmed entries per day across your tournaments" table={d.data ? { columns: ["Date", "Registrations"], rows: d.data.registrationTrend.map((r) => [date(r.date), r.count]) } : undefined}>
          {!d.data ? <Skeleton className="h-[200px]" /> : d.data.registrationTrend.length === 0 ? <p className="flex h-[200px] items-center justify-center text-sm text-text-3">No registrations yet.</p> : <ColumnChart data={d.data.registrationTrend} x="date" y="count" label="Registrations" />}
        </ChartCard>
        <ChartCard title="Tournaments by status" table={d.data ? { columns: ["Status", "Count"], rows: d.data.statusBreakdown.map((r) => [humanize(r.status), r.count]) } : undefined}>
          {!d.data ? <Skeleton className="h-[200px]" /> : d.data.statusBreakdown.length === 0 ? <p className="flex h-[200px] items-center justify-center text-sm text-text-3">Create your first tournament.</p> : (
            <BreakdownBars data={d.data.statusBreakdown.map((s) => ({ label: s.status, value: s.count }))} label="Tournaments" labelFormat={humanize} />
          )}
        </ChartCard>
      </div>
      <Card>
        <CardHeader title="Upcoming & open" action={<Link href="/organizer/tournaments" className="text-xs text-accent hover:underline">All tournaments</Link>} />
        {!d.data ? <Skeleton className="h-32" /> : d.data.upcoming.length === 0 ? (
          <div className="flex items-center justify-between gap-3 text-sm text-text-3">No upcoming tournaments. <ButtonLink href="/organizer/tournaments/create" size="sm" variant="outline" icon={<FileEdit className="size-4" />}>Create one</ButtonLink></div>
        ) : (
          <ul className="divide-y divide-line">
            {d.data.upcoming.map((u) => (
              <li key={u._id}>
                <Link href={`/organizer/tournaments/${u._id}`} className="flex items-center gap-4 py-3 hover:text-accent">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-text">{u.name}</div>
                    <div className="text-xs text-text-3">Starts {date(u.startDate, true)} ({until(u.startDate)}) · {u.entryFee ? inr(u.entryFee) : "Free"}</div>
                  </div>
                  <span className="text-sm text-text-2 tabular">{u.registeredCount}/{u.maxParticipants}</span>
                  <StatusBadge status={u.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
