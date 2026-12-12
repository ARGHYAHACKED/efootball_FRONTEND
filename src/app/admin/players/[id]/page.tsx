"use client";

import { ArrowLeft, Ban, ExternalLink, PauseCircle, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ROLE_RANK, type Role } from "@kickoff/shared";
import { errorMessage, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PLATFORM_LABEL, ago, date, humanize, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match, Profile, Transaction } from "@/lib/types";
import { ErrorState, Modal } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";
import { MatchRow } from "@/components/domain/cards";
import { PermissionGate } from "@/components/shell/permission-gate";

interface Detail {
  user: { _id: string; email: string; username: string; role: Role; status: string; statusReason?: string; suspendedUntil?: string; emailVerified: boolean; lastLoginAt?: string; createdAt: string; failedLoginAttempts?: number };
  profile: Profile | null;
  matches: Match[];
  tournaments: { _id: string; name: string; status: string; startDate: string }[];
  payments: Transaction[];
  reportsAgainst: { _id: string; reason: string; details?: string; status: string; reporter?: { username: string }; createdAt: string }[];
  activeSessions: number;
}

function PlayerDetail() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const d = useApi<Detail>(`/admin/users/${id}`);
  const [action, setAction] = useState<null | "suspended" | "banned" | "active">(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("7");
  const [busy, setBusy] = useState(false);

  if (d.error && !d.data) return <ErrorState error={d.error} onRetry={d.reload} />;
  if (!d.data) return <Skeleton className="h-96" />;
  const { user, profile } = d.data;
  const canAct = me && user._id !== me.id && ROLE_RANK[user.role] < ROLE_RANK[me.role];

  return (
    <div className="space-y-5">
      <Link href="/admin/players" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" />Players</Link>
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar src={profile?.avatarUrl} name={user.username} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-text">{user.username}</h1>
            <StatusBadge status={user.status} />
            <Badge>{user.role.replace("_", " ")}</Badge>
            {user.emailVerified ? <Badge tone="success">Email verified</Badge> : <Badge tone="warning">Unverified</Badge>}
          </div>
          <p className="text-sm text-text-3">{user.email} · joined {date(user.createdAt)} · last login {user.lastLoginAt ? ago(user.lastLoginAt) : "never"} · {d.data.activeSessions} active session{d.data.activeSessions === 1 ? "" : "s"}</p>
          {user.status !== "active" && <p className="mt-2 text-sm text-warning">{humanize(user.status)}{user.suspendedUntil ? ` until ${date(user.suspendedUntil, true)}` : ""}{user.statusReason ? `: ${user.statusReason}` : ""}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/players/${user.username}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] text-text-2 hover:bg-surface-2"><ExternalLink className="size-4" />Public profile</Link>
          {canAct && user.status === "active" && (
            <>
              <Button size="sm" variant="outline" icon={<PauseCircle className="size-4" />} onClick={() => { setAction("suspended"); setReason(""); }}>Suspend</Button>
              <Button size="sm" variant="danger" icon={<Ban className="size-4" />} onClick={() => { setAction("banned"); setReason(""); }}>Ban</Button>
            </>
          )}
          {canAct && user.status !== "active" && <Button size="sm" icon={<PlayCircle className="size-4" />} onClick={() => { setAction("active"); setReason(""); }}>Reinstate</Button>}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Player profile" />
          {!profile ? <p className="text-sm text-text-3">No player profile.</p> : (
            <dl className="space-y-2 text-sm">
              {[
                ["Name", profile.fullName], ["State", profile.state], ["Platform", profile.platform && PLATFORM_LABEL[profile.platform]], ["eFootball ID", profile.efootballId],
                ["ELO", `${profile.elo} (peak ${profile.peakElo})`], ["Competitive", `${profile.competitive?.wins ?? 0}W ${profile.competitive?.draws ?? 0}D ${profile.competitive?.losses ?? 0}L`],
                ["Casual", `${profile.casual?.wins ?? 0}W ${profile.casual?.draws ?? 0}D ${profile.casual?.losses ?? 0}L`], ["Titles", profile.tournamentsWon],
              ].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-3"><dt className="text-text-3">{k}</dt><dd className="text-right text-text-2">{v ?? "—"}</dd></div>)}
            </dl>
          )}
        </Card>
        <Card padded={false} className="lg:col-span-2">
          <div className="p-4 pb-2"><CardHeader title="Recent matches" /></div>
          <div className="px-1 pb-2">{d.data.matches.length === 0 ? <p className="px-4 pb-4 text-sm text-text-3">No matches.</p> : d.data.matches.map((m) => <MatchRow key={m._id} m={m} me={user._id} href={`/admin/matches/${m._id}`} />)}</div>
        </Card>
        <Card>
          <CardHeader title={`Reports against (${d.data.reportsAgainst.length})`} />
          {d.data.reportsAgainst.length === 0 ? <p className="text-sm text-text-3">No reports.</p> : (
            <ul className="space-y-2">{d.data.reportsAgainst.map((r) => (
              <li key={r._id} className="rounded-lg bg-surface-2 p-2.5 text-sm">
                <div className="flex items-center justify-between"><span className="text-text">{humanize(r.reason)}</span><StatusBadge status={r.status} /></div>
                <div className="text-xs text-text-3">by {r.reporter?.username ?? "—"} · {ago(r.createdAt)}</div>
                {r.details && <p className="mt-1 text-xs text-text-2">{r.details}</p>}
              </li>
            ))}</ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Payments" />
          {d.data.payments.length === 0 ? <p className="text-sm text-text-3">No payments.</p> : (
            <ul className="space-y-2 text-sm">{d.data.payments.map((p) => (
              <li key={p._id} className="flex items-center justify-between gap-2"><span className="truncate text-text-2">{p.tournament?.name ?? "—"}</span><span className="tabular">{inr(p.amount)}</span><StatusBadge status={p.status} /></li>
            ))}</ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Organized tournaments" />
          {d.data.tournaments.length === 0 ? <p className="text-sm text-text-3">None.</p> : (
            <ul className="space-y-2 text-sm">{d.data.tournaments.map((t) => (
              <li key={t._id} className="flex items-center justify-between gap-2"><Link href={`/admin/tournaments?search=${encodeURIComponent(t.name)}`} className="truncate text-text-2 hover:text-accent">{t.name}</Link><StatusBadge status={t.status} /></li>
            ))}</ul>
          )}
        </Card>
      </div>

      <Modal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action === "active" ? `Reinstate ${user.username}` : action === "banned" ? `Ban ${user.username}` : `Suspend ${user.username}`}
        description={action === "active" ? "The account regains full access immediately." : "All of the user's sessions are signed out immediately. The user is notified with your reason."}
        size="sm"
        footer={<><Button variant="ghost" onClick={() => setAction(null)}>Cancel</Button><Button variant={action === "active" ? "primary" : "danger"} loading={busy} disabled={action !== "active" && reason.trim().length < 3} onClick={async () => {
          setBusy(true);
          try {
            await post(`/admin/users/${user._id}/status`, { status: action, reason: reason.trim() || undefined, days: action === "suspended" ? Number(days) : undefined });
            toast.success(action === "active" ? "Account reinstated" : action === "banned" ? "Account banned" : "Account suspended");
            setAction(null);
            void d.reload();
          } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Confirm</Button></>}
      >
        <div className="space-y-4">
          {action === "suspended" && (
            <Field label="Duration">
              <Select value={days} onChange={(e) => setDays(e.target.value)}>
                {[1, 3, 7, 14, 30, 90].map((n) => <option key={n} value={n}>{n} day{n > 1 ? "s" : ""}</option>)}
              </Select>
            </Field>
          )}
          <Field label={action === "active" ? "Note (optional)" : "Reason"} required={action !== "active"}>
            {action === "active" ? <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} /> : <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="e.g. Repeated fake result submissions (report #…)" />}
          </Field>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminPlayerPage() {
  return <PermissionGate perm="users.manage"><PlayerDetail /></PermissionGate>;
}
