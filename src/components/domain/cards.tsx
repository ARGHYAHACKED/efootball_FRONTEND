"use client";

import clsx from "clsx";
import { BadgeCheck, CalendarDays, Clock, Coins, Gamepad2, Lock, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { FORMAT_LABEL, PLATFORM_LABEL, date, humanize, inr, until } from "@/lib/format";
import type { Match, Profile, Room, Tournament } from "@/lib/types";
import { Avatar, Badge, StatusBadge } from "@/components/ui/primitives";

/** Rooms run by the platform's own host accounts, never presented as an ordinary player. */
export const isOfficialRoom = (room: Pick<Room, "officialHost" | "hostAccount">) => Boolean(room.officialHost || room.hostAccount);

export function RoomCard({ room, href }: { room: Room; href: string }) {
  const full = room.participantCount >= room.capacity;
  const official = isOfficialRoom(room);
  return (
    <Link href={href} className="card card-hover group flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {room.visibility === "private" && <Lock className="size-3.5 shrink-0 text-warning" aria-label="Private" />}
            <h3 className="truncate font-semibold text-text group-hover:text-accent">{room.title}</h3>
          </div>
          {official ? (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-accent"><BadgeCheck className="size-3.5" aria-hidden />Official KickOff Arena room</p>
          ) : (
            <p className="mt-0.5 text-xs text-text-3">by {room.owner?.username}</p>
          )}
        </div>
        <StatusBadge status={room.status} />
      </div>
      {room.description && <p className="mt-3 line-clamp-2 text-sm text-text-2">{room.description}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {official && <Badge tone="info">Official</Badge>}
        {room.capacity === 2 && <Badge>1v1</Badge>}
        <Badge tone={room.matchType === "ranked" ? "accent" : "neutral"}>{humanize(room.matchType)}</Badge>
        <Badge>{PLATFORM_LABEL[room.platform] ?? room.platform}</Badge>
        {room.minElo ? <Badge tone="info">{room.minElo}+ ELO</Badge> : null}
        {room.status === "open" && room.expiresAt && new Date(room.expiresAt).getTime() > Date.now() && (
          <span className="flex items-center gap-1 text-xs text-text-3" title="The room closes by itself if nobody joins">
            <Clock className="size-3.5" /> closes {until(room.expiresAt)}
          </span>
        )}
        <span className={clsx("ml-auto flex items-center gap-1 text-xs tabular", full ? "text-warning" : "text-text-2")}>
          <Users className="size-3.5" />
          {room.participantCount}/{room.capacity}
        </span>
      </div>
    </Link>
  );
}

export function TournamentCard({ t, href }: { t: Tournament; href: string }) {
  const fill = Math.min(100, Math.round((t.registeredCount / t.maxParticipants) * 100));
  return (
    <Link href={href} className="card card-hover group flex flex-col overflow-hidden">
      <div className="pitch-lines relative h-28 border-b border-line bg-surface-2">
        {t.bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.bannerUrl} alt="" className="absolute inset-0 size-full object-cover opacity-70" loading="lazy" />
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <StatusBadge status={t.status} />
          {t.featured && <Badge tone="accent">Featured</Badge>}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-accent backdrop-blur">
          <Trophy className="size-3.5" />
          {t.prizePool ? inr(t.prizePool) : "No cash prize"}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-bold leading-snug text-text group-hover:text-accent">{t.name}</h3>
        <p className="mt-0.5 text-xs text-text-3">{FORMAT_LABEL[t.format]} · {PLATFORM_LABEL[t.platform]} · by {t.organizer?.username}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-text-2"><CalendarDays className="size-3.5 text-text-3" />{date(t.startDate)}</div>
          <div className="flex items-center gap-1.5 text-text-2"><Coins className="size-3.5 text-text-3" />{t.entryFee ? inr(t.entryFee) : "Free entry"}</div>
        </div>
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-text-3">{t.status === "registration_open" ? `Closes ${until(t.registrationDeadline)}` : "Slots"}</span>
            <span className="text-text-2 tabular">{t.registeredCount}/{t.maxParticipants}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-accent" style={{ width: `${fill}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}

/** Compact match line: "A 3 – 1 B", from the viewer's perspective when `me` is given. */
export function MatchRow({ m, me, href }: { m: Match; me?: string; href: string }) {
  const [a, b] = m.sides;
  const mySide = me ? m.sides.findIndex((s) => s.users.some((u) => String(u._id ?? u) === me)) : -1;
  const outcome =
    m.status !== "confirmed" || mySide < 0 ? null : m.winnerSide == null ? "D" : m.winnerSide === mySide ? "W" : "L";
  const elo = me ? m.eloChanges?.find((e) => String(e.user) === me) : undefined;
  const delta = elo ? elo.after - elo.before : null;
  const names = (i: number) => m.sides[i]?.users.map((u) => u.username).join(" & ") || "TBD";
  return (
    <Link href={href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2">
      {outcome ? (
        <span className={clsx("flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-bold",
          outcome === "W" ? "bg-accent-soft text-accent" : outcome === "L" ? "bg-danger-soft text-danger" : "bg-surface-3 text-text-2")}>
          {outcome}
        </span>
      ) : (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface-3"><Gamepad2 className="size-3.5 text-text-3" /></span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm">
          <span className={clsx("truncate", m.winnerSide === 0 ? "text-text font-medium" : "text-text-2")}>{names(0)}</span>
          <span className="shrink-0 font-display text-base font-bold tabular text-text">
            {a?.score ?? "–"} : {b?.score ?? "–"}
          </span>
          <span className={clsx("truncate", m.winnerSide === 1 ? "text-text font-medium" : "text-text-2")}>{names(1)}</span>
        </div>
        <div className="mt-0.5 truncate text-xs text-text-3">
          {m.tournament?.name ?? humanize(m.category)} · {PLATFORM_LABEL[m.platform] ?? m.platform} · {date(m.confirmedAt ?? m.createdAt)}
        </div>
      </div>
      {delta != null ? (
        <span className={clsx("text-xs font-semibold tabular", delta >= 0 ? "text-accent" : "text-danger")}>{delta >= 0 ? "+" : ""}{delta}</span>
      ) : (
        m.status !== "confirmed" && <StatusBadge status={m.status} />
      )}
    </Link>
  );
}

export function PlayerRow({ p, href, right }: { p: Profile; href: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-2">
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar src={p.avatarUrl} name={p.username} size={36} />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-text">{p.username}</div>
          <div className="truncate text-xs text-text-3">{[p.fullName, p.state, p.platform && PLATFORM_LABEL[p.platform]].filter(Boolean).join(" · ")}</div>
        </div>
      </Link>
      {right ?? <span className="text-sm font-semibold text-text tabular">{p.elo}</span>}
    </div>
  );
}
