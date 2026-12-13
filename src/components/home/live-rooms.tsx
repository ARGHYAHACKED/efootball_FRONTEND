"use client";

import { ArrowRight, Gamepad2, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SocketEvent, type Paginated } from "@kickoff/shared";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import type { Room } from "@/lib/types";
import { RoomCard } from "@/components/domain/cards";
import { Tabs } from "@/components/ui/data";
import { ButtonLink, Skeleton } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

type Kind = "all" | "1v1" | "2v2";

/** Home page: open match rooms anyone can join right now, with their details. */
export function LiveRooms() {
  const { user } = useAuth();
  const [kind, setKind] = useState<Kind>("all");
  const rooms = useApi<Paginated<Room>>("/rooms?status=open&limit=30");
  useSocketEvent(SocketEvent.ROOM_LIST_CHANGED, () => void rooms.reload());

  const all = rooms.data?.items ?? [];
  const oneVsOne = all.filter((r) => r.capacity === 2);
  const twoVsTwo = all.filter((r) => r.capacity === 4);
  const shown = (kind === "1v1" ? oneVsOne : kind === "2v2" ? twoVsTwo : all).slice(0, 6);

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-6">
      <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-caps mb-1.5 flex items-center gap-2">
            <span className="live-dot relative size-1.5 rounded-full bg-accent text-accent" />
            Live now
          </div>
          <h2 className="font-display text-3xl font-bold text-text">Match rooms open right now</h2>
          <p className="mt-1.5 text-sm text-text-3">Join a room, meet your opponent in eFootball with the room ID shown after you join, and record the score.</p>
        </div>
        <Link href="/app/rooms" className="group hidden items-center gap-1 text-sm text-accent hover:underline sm:flex">
          All rooms <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </Reveal>

      <Tabs
        className="mb-5"
        value={kind}
        onChange={setKind}
        tabs={[
          { value: "all", label: "All rooms", count: rooms.data ? all.length : undefined },
          { value: "1v1", label: "1v1", count: rooms.data ? oneVsOne.length : undefined },
          { value: "2v2", label: "2v2", count: rooms.data ? twoVsTwo.length : undefined },
        ]}
      />

      {!rooms.data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : shown.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <Gamepad2 className="size-6 text-text-3" />
          <p className="text-sm text-text-3">No {kind === "all" ? "" : `${kind} `}rooms are open right now. Open one and players get notified.</p>
          <ButtonLink href={user ? "/app/rooms/create" : "/register"} icon={<Plus className="size-4" />}>{user ? "Open a room" : "Create free account"}</ButtonLink>
        </div>
      ) : (
        <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => <RoomCard key={r._id} room={r} href={`/app/rooms/${r._id}`} />)}
        </div>
      )}

      <div className="mt-4 sm:hidden">
        <Link href="/app/rooms" className="inline-flex items-center gap-1 text-sm text-accent">All rooms <ArrowRight className="size-4" /></Link>
      </div>
    </section>
  );
}
