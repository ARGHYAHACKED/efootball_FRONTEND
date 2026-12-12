"use client";

import clsx from "clsx";
import { AlertTriangle, Check, ImagePlus, ShieldCheck, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api, errorMessage, post } from "@/lib/api";
import { PLATFORM_LABEL, ago, date, humanize } from "@/lib/format";
import type { Match, MatchResult } from "@/lib/types";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Select, StatusBadge, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";

const sideName = (m: Match, i: number) => m.sides[i]?.users.map((u) => u.username).join(" & ") || "TBD";

/** Big scoreboard header for a match. */
export function Scoreboard({ m, profileHref }: { m: Match; profileHref: (u: string) => string }) {
  const latest = m.results?.[0];
  const show = m.status === "confirmed" ? [m.sides[0]?.score, m.sides[1]?.score] : latest && latest.status !== "rejected" ? [latest.scoreA, latest.scoreB] : [null, null];
  return (
    <div className="card pitch-lines relative overflow-hidden p-5 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
        <StatusBadge status={m.status} />
        <Badge tone={m.category === "casual" ? "neutral" : "accent"}>{humanize(m.category)}</Badge>
        <Badge>{PLATFORM_LABEL[m.platform] ?? m.platform}</Badge>
        {m.tournament && <Badge tone="info">{m.tournament.name}</Badge>}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
        {[0, 1].map((i) => (
          <div key={i} className={clsx("flex flex-col items-center gap-2 text-center", i === 1 && "order-3")}>
            <div className="flex -space-x-2">
              {m.sides[i]?.users.map((u) => <Avatar key={u._id} name={u.username} size={52} className="ring-2 ring-surface" />)}
            </div>
            <div className="flex flex-col gap-0.5">
              {m.sides[i]?.users.length ? m.sides[i].users.map((u) => (
                <Link key={u._id} href={profileHref(u.username)} className={clsx("text-sm font-semibold hover:text-accent", m.winnerSide === i ? "text-accent" : "text-text")}>{u.username}</Link>
              )) : <span className="text-sm text-text-3">TBD</span>}
            </div>
            {m.eloChanges?.filter((e) => m.sides[i]?.users.some((u) => u._id === String(e.user))).map((e) => (
              <span key={String(e.user)} className={clsx("text-xs font-semibold tabular", e.after >= e.before ? "text-accent" : "text-danger")}>
                {e.after >= e.before ? "+" : ""}{e.after - e.before} ELO
              </span>
            ))}
          </div>
        ))}
        <div className="order-2 text-center">
          <div className="font-display text-5xl font-bold tabular text-text sm:text-6xl">
            {show[0] ?? "–"}<span className="mx-2 text-text-3">:</span>{show[1] ?? "–"}
          </div>
          {m.penaltyWinnerSide != null && <div className="mt-1 text-xs text-text-3">{sideName(m, m.penaltyWinnerSide)} won on penalties</div>}
          {m.status !== "confirmed" && latest?.status === "pending_confirmation" && <div className="mt-1 text-xs text-warning">Awaiting confirmation</div>}
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-text-3">
        {m.confirmedAt ? `Confirmed ${date(m.confirmedAt, true)}` : m.scheduledAt ? `Scheduled ${date(m.scheduledAt, true)}` : `Created ${date(m.createdAt, true)}`}
      </p>
    </div>
  );
}

function ScoreForm({ m, onSubmit, submitLabel, extra }: {
  m: Match; submitLabel: string; extra?: React.ReactNode;
  onSubmit: (v: { scoreA: number; scoreB: number; penaltyWinnerSide: number | null; text: string }) => Promise<unknown>;
}) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [pen, setPen] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = /^\d{1,2}$/.test(a) && /^\d{1,2}$/.test(b);
  const draw = valid && a === b;
  const needsPen = draw && Boolean(m.tournamentMatch);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        try {
          await onSubmit({ scoreA: Number(a), scoreB: Number(b), penaltyWinnerSide: draw && pen !== "" ? Number(pen) : null, text: text.trim() });
          setA(""); setB(""); setPen(""); setText("");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <Field label={sideName(m, 0)} htmlFor="sa"><Input id="sa" inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="0" className="text-center text-lg font-bold" /></Field>
        <span className="pb-2.5 font-display text-xl text-text-3">:</span>
        <Field label={sideName(m, 1)} htmlFor="sb"><Input id="sb" inputMode="numeric" value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="0" className="text-center text-lg font-bold" /></Field>
      </div>
      {needsPen && (
        <Field label="Penalty shoot-out winner" hint="Knockout fixtures need a winner. Leave empty for group/league draws.">
          <Select value={pen} onChange={(e) => setPen(e.target.value)}>
            <option value="">No penalties (group / league)</option>
            <option value="0">{sideName(m, 0)}</option>
            <option value="1">{sideName(m, 1)}</option>
          </Select>
        </Field>
      )}
      {extra}
      <Field label="Notes (optional)"><Textarea rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Anything the other player or an organizer should know" /></Field>
      <Button type="submit" loading={busy} disabled={!valid} className="w-full">{submitLabel}</Button>
    </form>
  );
}

function ResultItem({ r, m }: { r: MatchResult; m: Match }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold tabular text-text">{r.scoreA} : {r.scoreB}</span>
        <StatusBadge status={r.status} />
      </div>
      <p className="mt-1 text-xs text-text-3">
        Submitted by <span className="text-text-2">{r.submittedBy?.username}</span> ({sideName(m, r.submitterSide)}) · {ago(r.createdAt)}
      </p>
      {r.penaltyWinnerSide != null && <p className="mt-1 text-xs text-text-2">Penalties: {sideName(m, r.penaltyWinnerSide)}</p>}
      {r.notes && <p className="mt-2 text-sm text-text-2">“{r.notes}”</p>}
      {r.disputeReason && (
        <p className="mt-2 rounded-md bg-danger-soft px-2.5 py-1.5 text-xs text-danger">Disputed by {r.respondedBy?.username}: {r.disputeReason}</p>
      )}
      {r.resolutionNote && <p className="mt-2 text-xs text-text-3">Resolution ({r.resolvedBy?.username}): {r.resolutionNote}</p>}
    </div>
  );
}

/** Result workflow: submit, confirm, dispute, evidence, and (for staff) resolve / verified entry. */
export function ResultPanel({ m, onChange }: { m: Match; onChange: () => void }) {
  const viewer = m.viewer ?? { side: null, canModerate: false, isParticipant: false };
  const pending = m.results?.find((r) => r.status === "pending_confirmation");
  const disputed = m.results?.find((r) => r.status === "disputed");
  const open = pending ?? disputed;
  const canSubmit = viewer.isParticipant && ["awaiting_result", "rejected", "scheduled"].includes(m.status) && !open && m.sides.every((s) => s.users.length);
  const canRespond = pending && viewer.side != null && viewer.side !== pending.submitterSide;
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      onChange();
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  return (
    <Card>
      <CardHeader title="Match result" subtitle="Scores are entered manually by the players and verified by the opponent." />
      <div className="space-y-4">
        {m.status === "confirmed" && (
          <div className="flex items-center gap-2 rounded-lg bg-accent-soft px-3 py-2.5 text-sm text-accent"><ShieldCheck className="size-4" />Final result confirmed{m.category !== "casual" ? " and ratings updated" : ""}.</div>
        )}
        {m.status === "cancelled" && <p className="text-sm text-text-3">This match was cancelled.</p>}

        {canRespond && (
          <div className="rounded-lg border border-warning/40 bg-warning-soft p-3">
            <p className="text-sm text-text">
              <span className="font-semibold">{pending.submittedBy?.username}</span> reported <span className="font-display text-base font-bold">{pending.scoreA} : {pending.scoreB}</span>. Is this correct?
            </p>
            <p className="mt-1 text-xs text-text-3">If you don&apos;t respond, the result is confirmed automatically after the confirmation window.</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" icon={<Check className="size-4" />} loading={confirming} onClick={async () => {
                setConfirming(true);
                await act(() => post(`/results/${pending._id}/confirm`), "Result confirmed").catch(() => {});
                setConfirming(false);
              }}>Confirm</Button>
              <Button size="sm" variant="danger" icon={<AlertTriangle className="size-4" />} onClick={() => setDisputeOpen(true)}>Dispute</Button>
            </div>
          </div>
        )}
        {pending && viewer.side === pending.submitterSide && (
          <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-sm text-text-2">Waiting for your opponent to confirm the score you submitted.</p>
        )}
        {disputed && (
          <p className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">This result is under dispute. {viewer.canModerate ? "Review the evidence and resolve it." : "An organizer or admin will review the evidence."}</p>
        )}

        {canSubmit && (
          <ScoreForm
            m={m}
            submitLabel="Submit result"
            onSubmit={(v) => act(() => post(`/matches/${m._id}/results`, { scoreA: v.scoreA, scoreB: v.scoreB, penaltyWinnerSide: v.penaltyWinnerSide, notes: v.text || undefined }), "Result submitted. Your opponent has been notified.")}
          />
        )}

        {viewer.canModerate && m.status !== "confirmed" && m.status !== "cancelled" && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {open && <Button size="sm" variant="outline" icon={<ShieldCheck className="size-4" />} onClick={() => setResolveOpen(true)}>Resolve submitted result</Button>}
            {!open && <Button size="sm" variant="outline" onClick={() => setResolveOpen(true)}>Record verified result</Button>}
          </div>
        )}

        {m.results && m.results.length > 0 && (
          <div className="space-y-2">
            <div className="label-caps">History</div>
            {m.results.map((r) => <ResultItem key={r._id} r={r} m={m} />)}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={disputeOpen}
        onClose={() => setDisputeOpen(false)}
        title="Dispute this result"
        description="Explain what actually happened. Upload screenshots as evidence below; an organizer or admin will review."
        confirmLabel="Submit dispute"
        danger
        requireReason
        reasonLabel="What's wrong with this score?"
        onConfirm={(reason) => act(() => post(`/results/${pending!._id}/dispute`, { reason }), "Dispute raised")}
      />

      <Modal open={resolveOpen} onClose={() => setResolveOpen(false)} title={open ? "Resolve result" : "Record verified result"} description={open ? `Submitted: ${open.scoreA} : ${open.scoreB}` : "Enter the final score after verifying it with both players."}>
        {open ? (
          <ResolveForm resultId={open._id} m={m} onDone={() => { setResolveOpen(false); onChange(); }} />
        ) : (
          <ScoreForm
            m={m}
            submitLabel="Record and confirm"
            onSubmit={(v) => act(() => post(`/matches/${m._id}/results/verified`, { scoreA: v.scoreA, scoreB: v.scoreB, penaltyWinnerSide: v.penaltyWinnerSide, note: v.text || undefined }), "Verified result recorded").then(() => setResolveOpen(false))}
          />
        )}
      </Modal>
    </Card>
  );
}

function ResolveForm({ resultId, m, onDone }: { resultId: string; m: Match; onDone: () => void }) {
  const [mode, setMode] = useState<"confirm" | "correct" | "reject">("confirm");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await post(`/results/${resultId}/resolve`, body);
      toast.success(body.action === "reject" ? "Result rejected; players can resubmit" : "Result confirmed");
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <Select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Resolution">
        <option value="confirm">Confirm the submitted score</option>
        <option value="correct">Confirm with a corrected score</option>
        <option value="reject">Reject (players must resubmit)</option>
      </Select>
      {mode === "correct" ? (
        <ScoreForm m={m} submitLabel="Confirm corrected score" onSubmit={(v) => submit({ action: "confirm", scoreA: v.scoreA, scoreB: v.scoreB, penaltyWinnerSide: v.penaltyWinnerSide, note: v.text || undefined })} />
      ) : (
        <>
          <Field label="Resolution note"><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Visible to both players" /></Field>
          <Button className="w-full" variant={mode === "reject" ? "danger" : "primary"} loading={busy} onClick={() => submit({ action: mode, note: note.trim() || undefined })}>
            {mode === "reject" ? "Reject result" : "Confirm result"}
          </Button>
        </>
      )}
    </div>
  );
}

export function EvidencePanel({ m, onChange }: { m: Match; onChange: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const canUpload = (m.viewer?.isParticipant || m.viewer?.canModerate) && m.status !== "confirmed" && m.status !== "cancelled";

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return toast.error("Screenshots must be under 5 MB");
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return toast.error("Upload a PNG, JPG or WEBP image");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (caption.trim()) fd.append("caption", caption.trim());
      await api(`/matches/${m._id}/evidence`, { method: "POST", body: fd });
      toast.success("Screenshot uploaded");
      setCaption("");
      onChange();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Card>
      <CardHeader title="Evidence" subtitle="Final-score screenshots from eFootball. Max 6 per player." icon={<ImagePlus className="size-4" />} />
      {m.evidence?.length ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {m.evidence.map((e) => (
            <button key={e._id} onClick={() => setPreview(e.url)} className="group overflow-hidden rounded-lg border border-line text-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.url} alt={e.caption ?? "Match evidence"} className="aspect-video w-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
              <div className="px-2 py-1.5 text-[11px] text-text-3">{e.uploadedBy?.username} · {ago(e.createdAt)}</div>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-text-3">No screenshots uploaded yet.</p>
      )}
      {canUpload && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption (optional)" maxLength={200} />
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <Button variant="secondary" icon={<Upload className="size-4" />} loading={busy} onClick={() => fileRef.current?.click()}>Upload screenshot</Button>
        </div>
      )}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setPreview(null)}>
          <button className="absolute right-4 top-4 rounded-full bg-surface-2 p-2 text-text" aria-label="Close preview"><X className="size-5" /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Evidence" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </Card>
  );
}
