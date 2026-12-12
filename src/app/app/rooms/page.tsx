"use client";

import { Gamepad2, KeyRound, Plus, Radio } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SocketEvent, type Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { PLATFORM_LABEL } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import type { Room } from "@/lib/types";
import { PageHeader, Pagination, SearchInput, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState, Modal } from "@/components/ui/feedback";
import { Button, ButtonLink, Field, Input, Select, Skeleton } from "@/components/ui/primitives";
import { RoomCard } from "@/components/domain/cards";

export default function RoomsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"public" | "mine">("public");
  const [platform, setPlatform] = useState("");
  const [matchType, setMatchType] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [codeOpen, setCodeOpen] = useState(false);
  const q = useDebounced(search);
  const list = useApi<Paginated<Room>>(tab === "public" ? `/rooms${qs({ platform, matchType, search: q, page, limit: 18 })}` : null);
  const mine = useApi<Room[]>(tab === "mine" ? "/rooms/mine" : null);

  useSocketEvent(SocketEvent.ROOM_LIST_CHANGED, () => {
    if (tab === "public") void list.reload();
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Match rooms"
        subtitle="Join a room, share in-game room details, play, then report the score."
        actions={
          <>
            <Button variant="outline" icon={<KeyRound className="size-4" />} onClick={() => setCodeOpen(true)}>Join with code</Button>
            <ButtonLink href="/app/rooms/create" icon={<Plus className="size-4" />}>Create room</ButtonLink>
          </>
        }
      />
      <Tabs tabs={[{ value: "public" as const, label: "Open rooms" }, { value: "mine" as const, label: "My rooms" }]} value={tab} onChange={setTab} />

      {tab === "public" && (
        <>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search rooms" />
            <Select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }} aria-label="Platform">
              <option value="">All platforms</option>
              {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Select value={matchType} onChange={(e) => { setMatchType(e.target.value); setPage(1); }} aria-label="Match type">
              <option value="">All match types</option>
              <option value="friendly">Friendly</option>
              <option value="ranked">Ranked</option>
              <option value="2v2">2v2</option>
            </Select>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-text-3"><Radio className="size-3.5 text-accent" />Live: the list refreshes when rooms open or fill up.</p>
          {list.error && !list.data ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
          ) : list.data.items.length === 0 ? (
            <EmptyState icon={<Gamepad2 className="size-6" />} title="No open rooms right now" description="Start one and other players will see it instantly." action={<ButtonLink href="/app/rooms/create" icon={<Plus className="size-4" />}>Create room</ButtonLink>} />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.data.items.map((r) => <RoomCard key={r._id} room={r} href={`/app/rooms/${r._id}`} />)}</div>
              <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
            </>
          )}
        </>
      )}

      {tab === "mine" && (
        mine.error && !mine.data ? <ErrorState error={mine.error} onRetry={mine.reload} /> : !mine.data ? <Skeleton className="h-40" /> :
        mine.data.length === 0 ? <EmptyState icon={<Gamepad2 className="size-6" />} title="You haven't joined any rooms" description="Rooms you create or join appear here." /> :
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{mine.data.map((r) => <RoomCard key={r._id} room={r} href={`/app/rooms/${r._id}`} />)}</div>
      )}

      <JoinByCode open={codeOpen} onClose={() => setCodeOpen(false)} onJoined={(id) => router.push(`/app/rooms/${id}`)} />
    </div>
  );
}

function JoinByCode({ open, onClose, onJoined }: { open: boolean; onClose: () => void; onJoined: (id: string) => void }) {
  const [roomId, setRoomId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const parsed = roomId.trim().match(/([a-f0-9]{24})/i)?.[1];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Join a private room"
      description="Paste the room link (or ID) and the invite code the owner shared with you."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!parsed || !code.trim()} onClick={async () => {
            setBusy(true);
            try {
              await post(`/rooms/${parsed}/join`, { code: code.trim() });
              toast.success("Joined room");
              onJoined(parsed!);
            } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
          }}>Join</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Room link or ID"><Input value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="https://…/app/rooms/…" /></Field>
        <Field label="Invite code"><Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} /></Field>
      </div>
    </Modal>
  );
}
