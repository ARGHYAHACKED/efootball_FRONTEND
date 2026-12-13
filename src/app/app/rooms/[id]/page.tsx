"use client";

import { BadgeCheck, Copy, Crown, Eye, EyeOff, LogOut, MessageSquare, Pencil, Play, Send, UserMinus, UserPlus, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SocketEvent } from "@kickoff/shared";
import { del, errorMessage, get, patch, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PLATFORM_LABEL, ago, humanize } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { useSocket, useSocketEvent } from "@/lib/socket";
import type { Room } from "@/lib/types";
import { ConfirmDialog, EmptyState, ErrorState, Modal } from "@/components/ui/feedback";
import { isOfficialRoom } from "@/components/domain/cards";
import { Avatar, Badge, Button, ButtonLink, Card, CardHeader, Field, Input, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied`), () => toast.error("Couldn't copy"));
}

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const room = useApi<Room>(`/rooms/${id}`);
  const socket = useSocket();
  const [busy, setBusy] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirm, setConfirm] = useState<"leave" | "close" | { kick: string; name: string } | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!socket) return;
    socket.emit(SocketEvent.ROOM_SUBSCRIBE, id);
    return () => { socket.emit(SocketEvent.ROOM_UNSUBSCRIBE, id); };
  }, [socket, id]);
  useSocketEvent<{ _id?: string; id?: string }>(SocketEvent.ROOM_UPDATED, (r) => {
    if (!r || (r._id ?? r.id) === id) void room.reload();
  });

  const run = async (key: string, fn: () => Promise<unknown>, msg: string) => {
    setBusy(key);
    try {
      const r = await fn();
      toast.success(msg);
      await room.reload();
      return r;
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  if (room.error && !room.data) return <ErrorState error={room.error} onRetry={room.reload} />;
  if (!room.data) return <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
  const r = room.data;
  const v = r.viewer ?? { isOwner: false, isParticipant: false, isInvited: false };
  const active = ["open", "full", "in_progress"].includes(r.status);
  const teams = r.capacity === 4 ? [0, 1] : null;
  const official = isOfficialRoom(r);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={r.status} />
              <Badge tone={r.matchType === "ranked" ? "accent" : "neutral"}>{humanize(r.matchType)}</Badge>
              <Badge>{PLATFORM_LABEL[r.platform]}</Badge>
              <Badge>{r.visibility === "private" ? "Private" : "Public"}</Badge>
              {official && <Badge tone="info">Official</Badge>}
              {r.minElo ? <Badge tone="info">{r.minElo}+ ELO</Badge> : null}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-text">{r.title}</h1>
            {official ? (
              <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-text-3">
                <BadgeCheck className="size-4 text-accent" aria-hidden />
                Official room run by the KickOff Arena team · opened {ago(r.createdAt)}
              </p>
            ) : (
              <p className="mt-1 text-sm text-text-3">Hosted by {r.owner.username} · opened {ago(r.createdAt)}</p>
            )}
            {r.description && <p className="mt-3 whitespace-pre-wrap text-sm text-text-2">{r.description}</p>}
            {r.requirements && <p className="mt-2 text-xs text-text-3">Requirements: {r.requirements}</p>}
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {r.match && <ButtonLink href={`/app/matches/${r.match}`} icon={<Play className="size-4" />}>Open match</ButtonLink>}
            {!v.isParticipant && r.status === "open" && (
              r.visibility === "private" && !v.isInvited ? null :
              <Button loading={busy === "join"} icon={<UserPlus className="size-4" />} onClick={() => run("join", () => post(`/rooms/${id}/join`, {}), "You joined the room")}>Join room</Button>
            )}
            {v.isOwner && r.status === "full" && (
              <Button loading={busy === "start"} icon={<Play className="size-4" />} onClick={async () => {
                const res = (await run("start", () => post<{ matchId: string }>(`/rooms/${id}/start`), "Match started. Good luck!")) as { matchId: string } | undefined;
                if (res?.matchId) router.push(`/app/matches/${res.matchId}`);
              }}>Start match</Button>
            )}
            {v.isParticipant && !v.isOwner && (r.status === "open" || r.status === "full") && (
              <Button variant="ghost" icon={<LogOut className="size-4" />} onClick={() => setConfirm("leave")}>Leave</Button>
            )}
            {v.isOwner && active && <Button variant="danger" icon={<XCircle className="size-4" />} onClick={() => setConfirm("close")}>Close room</Button>}
          </div>
        </div>
      </div>

      {r.visibility === "private" && !v.isParticipant && !v.isInvited && r.status === "open" && (
        <Card>
          <CardHeader title="Private room" subtitle="Enter the invite code shared by the host." />
          <div className="flex gap-2">
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Invite code" maxLength={40} />
            <Button loading={busy === "join"} disabled={!code.trim()} onClick={() => run("join", () => post(`/rooms/${id}/join`, { code: code.trim() }), "You joined the room")}>Join</Button>
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader
            title={`Players · ${r.participantCount}/${r.capacity}`}
            subtitle={r.status === "open" ? "Waiting for players to join" : r.status === "full" ? (v.isOwner ? "Room is full. Start the match when everyone's ready in-game." : "Room is full. Waiting for the host to start.") : undefined}
            action={v.isParticipant && r.status === "open" ? <Button size="sm" variant="outline" icon={<Send className="size-3.5" />} onClick={() => setInviteOpen(true)}>Invite</Button> : undefined}
          />
          <div className={teams ? "grid gap-4 sm:grid-cols-2" : ""}>
            {(teams ?? [null]).map((team) => (
              <div key={String(team)} className="space-y-2">
                {teams && <div className="label-caps">Team {team === 0 ? "A" : "B"}</div>}
                {r.participants?.filter((p) => team === null || p.team === team).map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-lg bg-surface-2 px-3 py-2.5">
                    <Avatar src={p.profile?.avatarUrl} name={p.username} size={36} />
                    <div className="min-w-0 flex-1">
                      {p.officialHost ? (
                        <>
                          <span className="flex items-center gap-1.5 text-sm font-medium text-text">{p.username}<Badge tone="info">Official host</Badge></span>
                          <div className="text-xs text-text-3">KickOff Arena team account · not ranked</div>
                        </>
                      ) : (
                        <>
                          <Link href={`/players/${p.username}`} className="flex items-center gap-1.5 text-sm font-medium text-text hover:text-accent">
                            {p.username}{p.isOwner && <Crown className="size-3.5 text-warning" aria-label="Host" />}{p.id === user?.id && <span className="text-xs text-text-3">(you)</span>}
                          </Link>
                          <div className="text-xs text-text-3">{p.profile?.elo ?? "—"} ELO{p.profile?.efootballId && v.isParticipant ? ` · ID ${p.profile.efootballId}` : ""}</div>
                        </>
                      )}
                    </div>
                    {v.isOwner && !p.isOwner && (r.status === "open" || r.status === "full") && (
                      <button onClick={() => setConfirm({ kick: p.id, name: p.username })} className="rounded-md p-1.5 text-text-3 hover:bg-danger-soft hover:text-danger" aria-label={`Remove ${p.username}`}><UserMinus className="size-4" /></button>
                    )}
                  </div>
                ))}
                {Array.from({ length: Math.max(0, (teams ? r.capacity / 2 : r.capacity) - (r.participants?.filter((p) => team === null || p.team === team).length ?? 0)) }).map((_, i) => (
                  <div key={i} className="flex h-[58px] items-center justify-center rounded-lg border border-dashed border-line-strong text-xs text-text-3">Open slot</div>
                ))}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="In-game room" subtitle="Use these in eFootball to meet your opponent." action={v.isOwner && active ? <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => setEditOpen(true)}>Edit</Button> : undefined} />
            {v.isParticipant || v.isOwner ? (
              r.gameRoomId || r.gameRoomPassword ? (
                <dl className="space-y-2">
                  {r.gameRoomId && (
                    <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
                      <dt className="text-xs text-text-3">Room ID</dt>
                      <dd className="flex items-center gap-2 font-mono text-sm text-text">{r.gameRoomId}<button onClick={() => copy(r.gameRoomId!, "Room ID")} aria-label="Copy room ID" className="text-text-3 hover:text-accent"><Copy className="size-3.5" /></button></dd>
                    </div>
                  )}
                  {r.gameRoomPassword && (
                    <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
                      <dt className="text-xs text-text-3">Password</dt>
                      <dd className="flex items-center gap-2 font-mono text-sm text-text">
                        {showPw ? r.gameRoomPassword : "••••••"}
                        <button onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"} className="text-text-3 hover:text-accent">{showPw ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>
                        <button onClick={() => copy(r.gameRoomPassword!, "Password")} aria-label="Copy password" className="text-text-3 hover:text-accent"><Copy className="size-3.5" /></button>
                      </dd>
                    </div>
                  )}
                </dl>
              ) : <p className="text-sm text-text-3">{v.isOwner ? "Add your eFootball room ID and password so players can join you." : "The host hasn't added room details yet."}</p>
            ) : (
              <p className="text-sm text-text-3">{r.hasCredentials ? "Room details are visible to players after they join." : "Join to see the room details once the host adds them."}</p>
            )}
          </Card>
          {v.isOwner && r.inviteCode && (
            <Card>
              <CardHeader title="Invite code" subtitle="Share with players you want in this private room." />
              <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
                <span className="font-mono text-lg tracking-widest text-accent">{r.inviteCode}</span>
                <Button size="sm" variant="ghost" icon={<Copy className="size-3.5" />} onClick={() => copy(`${r.inviteCode}`, "Invite code")}>Copy</Button>
              </div>
            </Card>
          )}
          {(v.isParticipant || v.isOwner) && <RoomChat roomId={id} canWrite={["open", "full", "in_progress", "completed"].includes(r.status)} meId={user?.id} />}
          <Card>
            <CardHeader title="How it works" />
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-text-2">
              <li>Everyone joins, then meet in the eFootball room above.</li>
              <li>The host starts the match here once the room is full.</li>
              <li>After the game, one player submits the final score.</li>
              <li>The opponent confirms it. {r.matchType === "ranked" ? "ELO updates on confirmation." : "Casual results don't affect ELO."}</li>
            </ol>
            {official && <p className="mt-3 text-xs text-text-3">Official rooms are run by the KickOff Arena team to give you a game any time. They are always casual friendlies and never change your ELO.</p>}
          </Card>
        </div>
      </div>

      <EditCredentials open={editOpen} onClose={() => setEditOpen(false)} room={r} onSaved={room.reload} />
      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} roomId={id} />
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "leave" ? "Leave this room?" : confirm === "close" ? "Close this room?" : `Remove ${typeof confirm === "object" && confirm ? confirm.name : ""}?`}
        description={confirm === "close" ? "Players will be notified. An unplayed match will be cancelled." : undefined}
        confirmLabel={confirm === "leave" ? "Leave" : confirm === "close" ? "Close room" : "Remove"}
        danger
        onConfirm={async () => {
          try {
            if (confirm === "leave") { await post(`/rooms/${id}/leave`); toast.success("You left the room"); router.push("/app/rooms"); return; }
            if (confirm === "close") { await post(`/rooms/${id}/close`); toast.success("Room closed"); }
            else if (confirm && typeof confirm === "object") { await del(`/rooms/${id}/participants/${confirm.kick}`); toast.success("Player removed"); }
            await room.reload();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}

function EditCredentials({ open, onClose, room, onSaved }: { open: boolean; onClose: () => void; room: Room; onSaved: () => void }) {
  const [form, setForm] = useState({ gameRoomId: "", gameRoomPassword: "", description: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setForm({ gameRoomId: room.gameRoomId ?? "", gameRoomPassword: room.gameRoomPassword ?? "", description: room.description ?? "" });
  }, [open, room]);
  return (
    <Modal open={open} onClose={onClose} title="Edit room details" size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => {
        setBusy(true);
        try {
          await patch(`/rooms/${room._id}`, { gameRoomId: form.gameRoomId.trim(), gameRoomPassword: form.gameRoomPassword.trim(), description: form.description });
          toast.success("Room updated");
          onSaved();
          onClose();
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Save</Button></>}>
      <div className="space-y-4">
        <Field label="eFootball room ID"><Input value={form.gameRoomId} maxLength={40} onChange={(e) => setForm({ ...form, gameRoomId: e.target.value })} /></Field>
        <Field label="Room password"><Input value={form.gameRoomPassword} maxLength={40} onChange={(e) => setForm({ ...form, gameRoomPassword: e.target.value })} /></Field>
        <Field label="Description"><Textarea rows={3} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function InviteDialog({ open, onClose, roomId }: { open: boolean; onClose: () => void; roomId: string }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 250);
  const [results, setResults] = useState<{ id: string; username: string; avatarUrl?: string; elo?: number }[]>([]);
  const [picked, setPicked] = useState<{ id: string; username: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const friends = useApi<{ friendshipId: string; profile: { user: string; username: string; avatarUrl?: string; elo: number } }[]>(open ? "/friends" : null);

  useEffect(() => {
    if (dq.length < 2) return setResults([]);
    get<typeof results>(`/users/search?search=${encodeURIComponent(dq)}&limit=6`).then(setResults).catch(() => setResults([]));
  }, [dq]);

  const toggle = (u: { id: string; username: string }) => setPicked((p) => (p.some((x) => x.id === u.id) ? p.filter((x) => x.id !== u.id) : [...p, u]));
  const options = dq.length >= 2 ? results : (friends.data ?? []).map((f) => ({ id: f.profile.user, username: f.profile.username, avatarUrl: f.profile.avatarUrl, elo: f.profile.elo }));

  return (
    <Modal open={open} onClose={onClose} title="Invite players" description="They'll get a notification with a link to this room."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!picked.length} onClick={async () => {
        setBusy(true);
        try {
          await post(`/rooms/${roomId}/invite`, { userIds: picked.map((p) => p.id) });
          toast.success(`Invited ${picked.length} player${picked.length > 1 ? "s" : ""}`);
          setPicked([]);
          onClose();
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Send invites</Button></>}>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search players by username" />
      {picked.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{picked.map((p) => <Badge key={p.id} tone="accent">{p.username}</Badge>)}</div>}
      <div className="label-caps mb-1 mt-4">{dq.length >= 2 ? "Search results" : "Your friends"}</div>
      <div className="max-h-64 space-y-1 overflow-y-auto">
        {options.length === 0 ? <p className="py-6 text-center text-sm text-text-3">{dq.length >= 2 ? "No players found" : "Search for players to invite"}</p> : options.map((o) => (
          <button key={o.id} onClick={() => toggle(o)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-surface-2" aria-pressed={picked.some((p) => p.id === o.id)}>
            <Avatar src={o.avatarUrl} name={o.username} size={30} />
            <span className="flex-1 text-sm text-text">{o.username}</span>
            <span className="text-xs text-text-3 tabular">{o.elo ?? ""}</span>
            <span className={picked.some((p) => p.id === o.id) ? "size-4 rounded bg-accent" : "size-4 rounded border border-line-strong"} />
          </button>
        ))}
      </div>
    </Modal>
  );
}

interface ChatMessage { _id: string; body: string; createdAt: string; author?: { _id: string; username: string } }

/** Chat between the people in this room. Only the host and joined players can read or write. */
function RoomChat({ roomId, canWrite, meId }: { roomId: string; canWrite: boolean; meId?: string }) {
  const chat = useApi<ChatMessage[]>(`/rooms/${roomId}/messages`);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useSocketEvent<ChatMessage & { room: string }>(SocketEvent.ROOM_MESSAGE, (m) => {
    if (m.room !== roomId) return;
    chat.setData((list) => (list && !list.some((x) => x._id === m._id) ? [...list, m] : list));
  });
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [chat.data?.length]);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const m = await post<ChatMessage>(`/rooms/${roomId}/messages`, { body: text.trim() });
      chat.setData((list) => (list && !list.some((x) => x._id === m._id) ? [...list, m] : list));
      setText("");
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHeader title="Room chat" subtitle="Only people in this room can see these messages." />
      <div className="max-h-72 space-y-2 overflow-y-auto">
        {chat.error && !chat.data ? <ErrorState error={chat.error} onRetry={chat.reload} /> :
          !chat.data ? <Skeleton className="h-20" /> :
          chat.data.length === 0 ? <EmptyState compact icon={<MessageSquare className="size-5" />} title="No messages yet" description="Say hi and agree when to meet in eFootball." /> :
          chat.data.map((m) => {
            const mine = m.author?._id === meId;
            return (
              <div key={m._id} className={mine ? "flex justify-end" : "flex"}>
                <div className={mine ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-accent-soft/50 px-3 py-2" : "max-w-[85%] rounded-2xl rounded-tl-sm bg-surface-2 px-3 py-2"}>
                  <div className="text-[11px] text-text-3">{mine ? "You" : m.author?.username ?? "player"} · {ago(m.createdAt)}</div>
                  <p className="whitespace-pre-wrap break-words text-sm text-text">{m.body}</p>
                </div>
              </div>
            );
          })}
        <div ref={endRef} />
      </div>
      {canWrite && (
        <div className="mt-3 flex gap-2">
          <Input value={text} maxLength={1000} placeholder="Message…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void send(); } }} />
          <Button loading={busy} disabled={!text.trim()} icon={<Send className="size-4" />} onClick={send} aria-label="Send message" />
        </div>
      )}
    </Card>
  );
}
