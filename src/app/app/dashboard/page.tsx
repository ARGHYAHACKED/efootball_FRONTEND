"use client";

import { AlertCircle, ArrowRight, Flame, Gamepad2, Medal, Plus, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type { Paginated } from "@kickoff/shared";
import { useAuth } from "@/lib/auth";
import { date, until } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match, Profile, Registration, Room, Tournament } from "@/lib/types";
import { PageHeader, StatCard } from "@/components/ui/data";
import { Badge, ButtonLink, Card, CardHeader, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { MatchRow, PlayerRow, RoomCard } from "@/components/domain/cards";
import { ChartCard, TrendChart } from "@/components/charts/charts";

export default function PlayerDashboard() {
  const { user } = useAuth();
  const me = useApi<Profile>("/profiles/me");
  const recent = useApi<Match[]>("/profiles/me/recent-matches");
  const pending = useApi<Paginated<Match>>("/matches?status=pending_confirmation&limit=5");
  const awaiting = useApi<Paginated<Match>>("/matches?status=awaiting_result&limit=5");
  const disputed = useApi<Paginated<Match>>("/matches?status=disputed&limit=5");
  const myRooms = useApi<Room[]>("/rooms/mine");
  const regs = useApi<Paginated<Registration>>("/registrations/mine?limit=20");
  const recommended = useApi<Profile[]>("/profiles/me/recommended");
  const openTournaments = useApi<Paginated<Tournament>>("/tournaments?status=registration_open&limit=3");

  const actionItems = [...(awaiting.data?.items ?? []), ...(pending.data?.items ?? []), ...(disputed.data?.items ?? [])];
  const upcoming = (regs.data?.items ?? []).filter((r) => {
    const t = r.tournament as Tournament;
    return r.status !== "cancelled" && r.status !== "refunded" && t && ["registration_open", "registration_closed", "upcoming", "ongoing"].includes(t.status);
  });
  const activeRooms = (myRooms.data ?? []).filter((r) => ["open", "full", "in_progress"].includes(r.status));

  const eloTrend = useMemo(() => {
    if (!recent.data || !user) return [];
    return recent.data
      .filter((m) => m.status === "confirmed" && m.eloChanges?.some((e) => String(e.user) === user.id))
      .map((m) => ({ date: m.confirmedAt ?? m.createdAt, elo: m.eloChanges!.find((e) => String(e.user) === user.id)!.after }))
      .sort((a, b) => +new Date(a.date) - +new Date(b.date));
  }, [recent.data, user]);

  const p = me.data;
  return (
    <div className="stagger space-y-6">
      <PageHeader
        eyebrow={date(new Date())}
        title={`Hey ${user?.username}`}
        subtitle="Your matches, rooms and tournaments at a glance."
        actions={
          <>
            <ButtonLink href="/app/rooms" variant="outline" icon={<Gamepad2 className="size-4" />}>Find a match</ButtonLink>
            <ButtonLink href="/app/rooms/create" icon={<Plus className="size-4" />}>Create room</ButtonLink>
          </>
        }
      />

      {p?.completion && p.completion.percent < 100 && (
        <div className="card flex flex-col gap-3 border-warning/40 p-4 sm:flex-row sm:items-center">
          <AlertCircle className="size-5 shrink-0 text-warning" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-text">Your profile is {p.completion.percent}% complete</div>
            <div className="text-xs text-text-3">{p.profileCompleted ? "Add the rest so opponents can find you" : "Complete it to join ranked rooms and tournaments"}: {p.completion.missing.join(", ")}</div>
          </div>
          <ButtonLink href="/app/profile/edit" size="sm">Complete profile</ButtonLink>
        </div>
      )}

      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="ELO rating" value={p?.elo ?? "—"} loading={!p} icon={<Medal className="size-4" />} tone="accent" hint={p ? `Peak ${p.peakElo}` : undefined} />
        <StatCard label="National rank" value={p?.rank ? `#${p.rank}` : "—"} loading={!p} icon={<Trophy className="size-4" />} hint={p?.rank ? "Overall ladder" : "Play ranked to get ranked"} />
        <StatCard label="Win rate" value={p ? `${p.competitiveWinRate ?? 0}%` : "—"} loading={!p} hint={p ? `${p.competitive?.played ?? 0} competitive games` : undefined} />
        <StatCard label="Streak" value={p?.currentStreak ?? 0} loading={!p} icon={<Flame className="size-4" />} tone={(p?.currentStreak ?? 0) >= 3 ? "warning" : "default"} hint={p ? `Best ${p.bestStreak}` : undefined} />
      </div>

      {actionItems.length > 0 && (
        <Card padded={false} className="border-warning/40">
          <div className="p-4 pb-2"><CardHeader title="Needs your attention" subtitle="Submit or confirm these results to keep your record accurate." icon={<AlertCircle className="size-4 text-warning" />} /></div>
          <div className="px-1 pb-2">{actionItems.map((m) => <MatchRow key={m._id} m={m} me={user?.id} href={`/app/matches/${m._id}`} />)}</div>
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="stagger space-y-5">
          <ChartCard
            title="Rating trend"
            subtitle="Your ELO after each recent confirmed competitive match"
            table={{ columns: ["Date", "ELO"], rows: eloTrend.map((r) => [date(r.date), r.elo]) }}
          >
            {!recent.data ? <Skeleton className="h-[220px]" /> : eloTrend.length < 2 ? (
              <p className="flex h-[220px] items-center justify-center text-center text-sm text-text-3">Play at least two ranked matches to see your trend.</p>
            ) : <TrendChart data={eloTrend} x="date" y="elo" label="ELO" />}
          </ChartCard>

          <Card padded={false}>
            <div className="p-4 pb-2"><CardHeader title="Recent matches" action={<Link href="/app/matches" className="text-xs text-accent hover:underline">All matches</Link>} /></div>
            <div className="px-1 pb-2">
              {!recent.data ? <div className="p-4"><Skeleton className="h-40" /></div> : recent.data.length === 0 ? (
                <div className="px-4 pb-4 text-sm text-text-3">No matches yet. <Link href="/app/rooms" className="text-accent hover:underline">Join a room</Link> to play your first.</div>
              ) : recent.data.slice(0, 6).map((m) => <MatchRow key={m._id} m={m} me={user?.id} href={`/app/matches/${m._id}`} />)}
            </div>
          </Card>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Your active rooms</h2>
              <Link href="/app/rooms" className="text-xs text-accent hover:underline">Browse rooms</Link>
            </div>
            {!myRooms.data ? <Skeleton className="h-32" /> : activeRooms.length === 0 ? (
              <div className="card flex items-center justify-between gap-3 p-4 text-sm text-text-3">
                You&apos;re not in any room.
                <ButtonLink href="/app/rooms/create" size="sm" variant="outline" icon={<Plus className="size-4" />}>Create one</ButtonLink>
              </div>
            ) : <div className="grid gap-3 md:grid-cols-2">{activeRooms.map((r) => <RoomCard key={r._id} room={r} href={`/app/rooms/${r._id}`} />)}</div>}
          </div>
        </div>

        <div className="stagger space-y-5">
          <Card>
            <CardHeader title="My tournaments" action={<Link href="/app/my-tournaments" className="text-xs text-accent hover:underline">View all</Link>} />
            {!regs.data ? <Skeleton className="h-24" /> : upcoming.length === 0 ? (
              <p className="text-sm text-text-3">No upcoming tournaments.</p>
            ) : (
              <ul className="stagger space-y-2">
                {upcoming.slice(0, 4).map((r) => {
                  const t = r.tournament as Tournament;
                  return (
                    <li key={r._id}>
                      <Link href={`/app/tournaments/${t._id}`} className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2.5 hover:bg-surface-3">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-text">{t.name}</span>
                          <span className="block text-xs text-text-3">{t.status === "ongoing" ? "In progress" : `Starts ${until(t.startDate)}`}</span>
                        </span>
                        <StatusBadge status={r.status} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Open for registration" action={<Link href="/app/tournaments" className="text-xs text-accent hover:underline">Browse</Link>} />
            {!openTournaments.data ? <Skeleton className="h-24" /> : openTournaments.data.items.length === 0 ? <p className="text-sm text-text-3">Nothing open right now.</p> : (
              <ul className="stagger space-y-2">
                {openTournaments.data.items.map((t) => (
                  <li key={t._id}>
                    <Link href={`/app/tournaments/${t._id}`} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-2">
                      <Trophy className="size-4 shrink-0 text-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-text">{t.name}</span>
                        <span className="block text-xs text-text-3">{t.registeredCount}/{t.maxParticipants} · closes {until(t.registrationDeadline)}</span>
                      </span>
                      {t.entryFee === 0 && <Badge tone="accent">Free</Badge>}
                      <ArrowRight className="size-4 text-text-3 group-hover:text-accent" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card padded={false}>
            <div className="p-4 pb-2"><CardHeader title="Players near your level" subtitle="Same state or similar rating" icon={<Users className="size-4" />} /></div>
            <div className="px-1 pb-2">
              {!recommended.data ? <div className="p-4"><Skeleton className="h-32" /></div> : recommended.data.length === 0 ? (
                <p className="px-4 pb-4 text-sm text-text-3">Complete your profile to get recommendations.</p>
              ) : recommended.data.slice(0, 5).map((r) => <PlayerRow key={r._id} p={r} href={`/players/${r.username}`} />)}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
