"use client";

import { ArrowLeft, Ban, ExternalLink, Gift, Lock, Play, Send, UserMinus, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { del, errorMessage, get, patch, post, qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FORMAT_LABEL, PLATFORM_LABEL, date, inr } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Bracket, Fixture, Prize, Ref, Registration, Tournament, Transaction } from "@/lib/types";
import { DataTable, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, ErrorState, Modal } from "@/components/ui/feedback";
import { Avatar, Badge, Button, ButtonLink, Card, CardHeader, Field, Input, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { BracketView } from "@/components/domain/bracket";
import { TournamentForm } from "@/components/domain/tournament-form";

type Tab = "overview" | "registrations" | "bracket" | "edit" | "team" | "prizes";

export default function ManageTournamentPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const t = useApi<Tournament>(`/tournaments/${id}`);
  const [confirm, setConfirm] = useState<null | "submit" | "close" | "start" | "cancel">(null);

  if (t.error && !t.data) return <ErrorState error={t.error} onRetry={t.reload} />;
  if (!t.data) return <div className="space-y-4"><Skeleton className="h-40" /><Skeleton className="h-80" /></div>;
  const d = t.data;
  if (!d.viewer?.canManage) return <ErrorState error={new Error("You don't manage this tournament.")} />;
  const isOwner = d.organizer._id === user?.id || user?.role === "admin" || user?.role === "super_admin";
  const editable = ["draft", "pending_approval", "upcoming", "registration_open", "registration_closed"].includes(d.status) && !d.bracketGenerated;
  const canStart = !d.bracketGenerated && ["registration_open", "registration_closed", "upcoming"].includes(d.status);

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      await t.reload();
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/organizer/tournaments" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" />Tournaments</Link>
      <div className="card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={d.status} />
              <Badge>{FORMAT_LABEL[d.format]}</Badge>
              <Badge>{PLATFORM_LABEL[d.platform]}</Badge>
              {d.featured && <Badge tone="accent">Featured</Badge>}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-text">{d.name}</h1>
            <p className="mt-1 text-sm text-text-3">{d.registeredCount}/{d.maxParticipants} registered · starts {date(d.startDate, true)} · {d.entryFee ? `${inr(d.entryFee)} entry` : "Free entry"}</p>
            {d.status === "draft" && d.rejectionReason && (
              <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">Changes requested by the platform: {d.rejectionReason}</p>
            )}
            {d.status === "pending_approval" && <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">Waiting for admin approval. You'll be notified when it's reviewed.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/tournaments/${d._id}`} variant="ghost" size="sm" icon={<ExternalLink className="size-4" />}>Public page</ButtonLink>
            {d.status === "draft" && <Button size="sm" icon={<Send className="size-4" />} onClick={() => setConfirm("submit")}>Submit for approval</Button>}
            {(d.status === "registration_open" || d.status === "upcoming") && <Button size="sm" variant="outline" icon={<Lock className="size-4" />} onClick={() => setConfirm("close")}>Close registration</Button>}
            {canStart && <Button size="sm" icon={<Play className="size-4" />} onClick={() => setConfirm("start")}>Start & generate bracket</Button>}
            {!["completed", "cancelled"].includes(d.status) && isOwner && <Button size="sm" variant="danger" icon={<Ban className="size-4" />} onClick={() => setConfirm("cancel")}>Cancel</Button>}
          </div>
        </div>
      </div>

      <Tabs<Tab>
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "registrations", label: "Registrations", count: d.registeredCount },
          { value: "bracket", label: "Bracket & schedule" },
          ...(editable ? [{ value: "edit" as Tab, label: "Edit details" }] : []),
          ...(isOwner ? [{ value: "team" as Tab, label: "Co-managers" }] : []),
          ...(d.status === "completed" && d.prizePool > 0 ? [{ value: "prizes" as Tab, label: "Prizes" }] : []),
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "overview" && <Overview t={d} />}
      {tab === "registrations" && <Registrations t={d} onChange={t.reload} />}
      {tab === "bracket" && <BracketTab t={d} />}
      {tab === "edit" && editable && (
        <div className="max-w-3xl">
          <TournamentForm
            tournament={d}
            lockedFields={{ entryFee: d.registeredCount > 0, format: d.registeredCount > 0 }}
            submitLabel="Save changes"
            onSubmit={async (body) => {
              await patch(`/tournaments/${d._id}`, body);
              toast.success("Tournament updated");
              await t.reload();
              setTab("overview");
            }}
          />
        </div>
      )}
      {tab === "team" && <Managers t={d} onChange={t.reload} />}
      {tab === "prizes" && <Prizes t={d} />}

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={{ submit: "Submit for approval?", close: "Close registration?", start: "Start the tournament?", cancel: "Cancel this tournament?" }[confirm ?? "submit"]}
        description={{
          submit: "An admin reviews the details before registration opens. You can still edit while it's in review.",
          close: "No new players can register. You can start the tournament afterwards.",
          start: "Seeds confirmed participants by ELO, generates the bracket and creates first-round matches. Pending payments are not included. This can't be undone.",
          cancel: "All participants are notified. Paid entries get refund requests queued automatically for admin processing.",
        }[confirm ?? "submit"]}
        confirmLabel={{ submit: "Submit", close: "Close registration", start: "Start tournament", cancel: "Cancel tournament" }[confirm ?? "submit"]}
        danger={confirm === "cancel"}
        requireReason={confirm === "cancel"}
        reasonLabel="Reason shown to participants"
        onConfirm={async (reason) => {
          if (confirm === "submit") await act(() => post(`/tournaments/${d._id}/submit`), "Submitted");
          if (confirm === "close") await act(() => post(`/tournaments/${d._id}/close-registration`), "Registration closed");
          if (confirm === "start") { await act(() => post(`/tournaments/${d._id}/start`), "Bracket generated. Good luck to everyone!"); setTab("bracket"); }
          if (confirm === "cancel") await act(() => post(`/tournaments/${d._id}/cancel`, { reason }), "Tournament cancelled");
        }}
      />
    </div>
  );
}

function Overview({ t }: { t: Tournament }) {
  const steps = ["draft", "pending_approval", "registration_open", "registration_closed", "ongoing", "completed"];
  const idx = t.status === "upcoming" ? 2 : steps.indexOf(t.status);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader title="Lifecycle" />
        {t.status === "cancelled" ? <p className="text-sm text-danger">Cancelled{t.cancelledReason ? `: ${t.cancelledReason}` : ""}</p> : (
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={i < idx ? "size-2.5 rounded-full bg-accent" : i === idx ? "size-2.5 rounded-full bg-accent ring-4 ring-accent/20" : "size-2.5 rounded-full bg-surface-3"} />
                <span className={i <= idx ? "text-text" : "text-text-3"}>{s === "registration_open" && t.status === "upcoming" ? "Upcoming (registration not yet open)" : s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <Card>
        <CardHeader title="Key dates & money" />
        <dl className="space-y-2.5 text-sm">
          {[
            ["Registration opens", date(t.registrationStart, true)],
            ["Registration closes", date(t.registrationDeadline, true)],
            ["Starts", date(t.startDate, true)],
            ["Entry fee", t.entryFee ? inr(t.entryFee) : "Free"],
            ["Prize pool", t.prizePool ? inr(t.prizePool) : "—"],
            ["Eligibility", [t.minElo && `${t.minElo}+ ELO`, t.stateRestriction].filter(Boolean).join(" · ") || "Open"],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-text-3">{k}</dt><dd className="text-right text-text-2">{v}</dd></div>)}
        </dl>
      </Card>
    </div>
  );
}

type OrgReg = Registration & { user: Ref; partner?: Ref; transaction?: Transaction };

function Registrations({ t, onChange }: { t: Tournament; onChange: () => void }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [remove, setRemove] = useState<OrgReg | null>(null);
  const data = useApi<Paginated<OrgReg>>(`/tournaments/${t._id}/registrations${qs({ status, page, limit: 50 })}`);
  const columns: Column<OrgReg>[] = [
    { key: "seed", header: "Seed", sortValue: (r) => r.seed ?? 999, cell: (r) => <span className="tabular text-text-3">{r.seed ?? "—"}</span> },
    { key: "player", header: "Player / team", cell: (r) => <span><span className="block font-medium text-text">{r.teamName ?? r.displayName}</span><span className="block text-xs text-text-3">{r.user?.username}{r.partner ? ` & ${r.partner.username}` : ""} · {r.user?.email}</span></span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "pay", header: "Payment", cell: (r) => r.transaction ? <span className="text-xs"><StatusBadge status={r.transaction.status} /> <span className="ml-1 tabular text-text-3">{inr(r.transaction.amount)}</span></span> : <span className="text-xs text-text-3">{t.entryFee ? "—" : "Free"}</span> },
    { key: "date", header: "Registered", sortValue: (r) => +new Date(r.createdAt), cell: (r) => date(r.createdAt) },
    {
      key: "act", header: "", cell: (r) => !t.bracketGenerated && (r.status === "confirmed" || r.status === "pending_payment")
        ? <Button size="sm" variant="ghost" icon={<UserMinus className="size-4" />} onClick={() => setRemove(r)}>Remove</Button> : null,
    },
  ];
  return (
    <div className="space-y-4">
      <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="sm:w-56" aria-label="Status">
        <option value="">All statuses</option>
        <option value="confirmed">Confirmed</option>
        <option value="pending_payment">Pending payment</option>
        <option value="cancelled">Cancelled</option>
        <option value="refunded">Refunded</option>
      </Select>
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} empty={{ title: "No registrations yet" }} />
      <ConfirmDialog
        open={!!remove}
        onClose={() => setRemove(null)}
        title={`Remove ${remove?.displayName}?`}
        description="The player is notified with your reason. A paid entry gets a refund request queued automatically."
        confirmLabel="Remove participant"
        danger
        requireReason
        onConfirm={async (reason) => {
          try {
            await del(`/registrations/${remove!._id}`, { reason });
            toast.success("Participant removed");
            void data.reload();
            onChange();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}

function BracketTab({ t }: { t: Tournament }) {
  const bracket = useApi<Bracket>(`/tournaments/${t._id}/bracket`);
  const [fixture, setFixture] = useState<Fixture | null>(null);
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  if (bracket.error && !bracket.data) return <ErrorState error={bracket.error} onRetry={bracket.reload} />;
  if (!bracket.data) return <Skeleton className="h-80" />;
  return (
    <Card>
      <CardHeader title="Bracket" subtitle="Click a fixture to open its match and verify results. Use “Set time” to schedule fixtures; both players are notified." />
      <BracketView bracket={bracket.data} advancePerGroup={t.advancePerGroup} matchHref={(m) => `/organizer/matches/${m}`} onSchedule={(f) => { setFixture(f); setWhen(""); }} />
      <Modal open={!!fixture} onClose={() => setFixture(null)} title="Schedule fixture" description={fixture ? `${fixture.sideA?.displayName ?? "TBD"} vs ${fixture.sideB?.displayName ?? "TBD"}` : undefined} size="sm"
        footer={<><Button variant="ghost" onClick={() => setFixture(null)}>Cancel</Button><Button loading={busy} disabled={!when} onClick={async () => {
          setBusy(true);
          try {
            await patch(`/tournaments/fixtures/${fixture!._id}/schedule`, { scheduledAt: new Date(when).toISOString() });
            toast.success("Fixture scheduled");
            setFixture(null);
            void bracket.reload();
          } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Save</Button></>}>
        <Field label="Kick-off time"><Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
      </Modal>
    </Card>
  );
}

function Managers({ t, onChange }: { t: Tournament; onChange: () => void }) {
  const current = (t.managers ?? []).filter((m): m is Ref => typeof m === "object");
  const [list, setList] = useState<{ id: string; username: string }[]>(current.map((m) => ({ id: m._id, username: m.username })));
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 250);
  const [results, setResults] = useState<{ id: string; username: string; avatarUrl?: string }[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (dq.length < 2) return setResults([]);
    get<{ id: string; username: string; avatarUrl?: string }[]>(`/users/search?search=${encodeURIComponent(dq)}&limit=6`).then(setResults).catch(() => setResults([]));
  }, [dq]);
  return (
    <Card className="max-w-2xl">
      <CardHeader title="Co-managers" subtitle="Approved organizers who can manage registrations, schedule fixtures and verify results for this tournament." />
      <div className="flex flex-wrap gap-2">
        {list.length === 0 ? <p className="text-sm text-text-3">No co-managers.</p> : list.map((m) => (
          <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 py-1 pl-1 pr-2 text-sm">
            <Avatar name={m.username} size={22} />{m.username}
            <button aria-label={`Remove ${m.username}`} onClick={() => setList((l) => l.filter((x) => x.id !== m.id))} className="text-text-3 hover:text-danger"><X className="size-3.5" /></button>
          </span>
        ))}
      </div>
      <div className="mt-4">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organizers by username" />
        {results.length > 0 && (
          <div className="mt-2 space-y-1">
            {results.filter((r) => !list.some((l) => l.id === r.id)).map((r) => (
              <button key={r.id} onClick={() => { setList((l) => [...l, r]); setQ(""); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2">
                <UserPlus className="size-4 text-accent" />{r.username}
              </button>
            ))}
          </div>
        )}
      </div>
      <Button className="mt-4" loading={busy} onClick={async () => {
        setBusy(true);
        try { await post(`/tournaments/${t._id}/managers`, { userIds: list.map((l) => l.id) }); toast.success("Co-managers updated"); onChange(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
      }}>Save co-managers</Button>
    </Card>
  );
}

function Prizes({ t }: { t: Tournament }) {
  const prizes = useApi<Paginated<Prize>>("/organizer/prizes?limit=100");
  const [busy, setBusy] = useState(false);
  const mine = (prizes.data?.items ?? []).filter((p) => p.tournament?._id === t._id);
  return (
    <Card>
      <CardHeader
        title="Prize distribution"
        subtitle="Request payouts for the final standings. The platform verifies and releases each prize."
        icon={<Gift className="size-4" />}
        action={<Button size="sm" loading={busy} disabled={mine.some((p) => p.status !== "rejected")} onClick={async () => {
          setBusy(true);
          try { await post(`/organizer/tournaments/${t._id}/prizes`); toast.success("Prize payouts requested"); void prizes.reload(); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>Request payouts</Button>}
      />
      {!prizes.data ? <Skeleton className="h-24" /> : mine.length === 0 ? <p className="text-sm text-text-3">No payouts requested yet.</p> : (
        <ul className="divide-y divide-line">
          {mine.map((p) => (
            <li key={p._id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="w-10 text-text-3">#{p.placement}</span>
              <span className="flex-1 text-text">{p.recipient?.username}</span>
              <span className="font-semibold tabular text-text">{inr(p.amount)}</span>
              <StatusBadge status={p.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
