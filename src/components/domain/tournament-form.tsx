"use client";

import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { INDIAN_STATES } from "@kickoff/shared";
import { errorMessage, uploadImage } from "@/lib/api";
import { FORMAT_LABEL, PLATFORM_LABEL, inr, toPaise } from "@/lib/format";
import type { Tournament } from "@/lib/types";
import { Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";

const toLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

interface State {
  name: string; description: string; bannerUrl: string; gameVersion: string; platform: string; format: string;
  maxParticipants: string; groupSize: string; advancePerGroup: string;
  registrationStart: string; registrationDeadline: string; startDate: string;
  entryFee: string; prizePool: string; prizeSplits: { placement: number; amount: string }[];
  rules: string; eligibility: string; minElo: string; stateRestriction: string;
}

function initial(t?: Tournament): State {
  const now = Date.now();
  return {
    name: t?.name ?? "", description: t?.description ?? "", bannerUrl: t?.bannerUrl ?? "", gameVersion: t?.gameVersion ?? "eFootball 2026",
    platform: t?.platform ?? "", format: t?.format ?? "knockout",
    maxParticipants: String(t?.maxParticipants ?? 16), groupSize: String(t?.groupSize ?? 4), advancePerGroup: String(t?.advancePerGroup ?? 2),
    registrationStart: toLocal(t?.registrationStart ?? new Date(now + 3600_000).toISOString()),
    registrationDeadline: toLocal(t?.registrationDeadline ?? new Date(now + 7 * 86400_000).toISOString()),
    startDate: toLocal(t?.startDate ?? new Date(now + 8 * 86400_000).toISOString()),
    entryFee: t ? String(t.entryFee / 100) : "0", prizePool: t ? String(t.prizePool / 100) : "0",
    prizeSplits: t?.prizeSplits?.map((p) => ({ placement: p.placement, amount: String(p.amount / 100) })) ?? [],
    rules: t?.rules ?? "", eligibility: t?.eligibility ?? "", minElo: t?.minElo ? String(t.minElo) : "", stateRestriction: t?.stateRestriction ?? "",
  };
}

function validate(s: State) {
  const e: Partial<Record<keyof State, string>> = {};
  if (s.name.trim().length < 4) e.name = "At least 4 characters";
  if (!s.platform) e.platform = "Select a platform";
  const max = Number(s.maxParticipants);
  if (!Number.isInteger(max) || max < 2 || max > 512) e.maxParticipants = "Between 2 and 512";
  if (s.format === "group_knockout") {
    const g = Number(s.groupSize), a = Number(s.advancePerGroup);
    if (!Number.isInteger(g) || g < 3 || g > 8) e.groupSize = "3 to 8";
    if (!Number.isInteger(a) || a < 1 || a > 4 || a >= g) e.advancePerGroup = "1-4 and less than group size";
  }
  const rs = new Date(s.registrationStart), rd = new Date(s.registrationDeadline), sd = new Date(s.startDate);
  if (isNaN(+rs)) e.registrationStart = "Required";
  if (isNaN(+rd) || rd <= rs) e.registrationDeadline = "Must be after registration opens";
  if (isNaN(+sd) || sd < rd) e.startDate = "Must be on/after the registration deadline";
  const fee = Number(s.entryFee), pool = Number(s.prizePool);
  if (!(fee >= 0) || fee > 100000) e.entryFee = "₹0 to ₹1,00,000";
  if (!(pool >= 0)) e.prizePool = "Must be 0 or more";
  const splitSum = s.prizeSplits.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  if (s.prizeSplits.some((p) => !(Number(p.amount) > 0))) e.prizeSplits = "Each prize must be more than ₹0";
  else if (splitSum > pool) e.prizeSplits = `Prize splits (${inr(toPaise(splitSum))}) exceed the prize pool`;
  if (s.minElo && !(Number(s.minElo) >= 100 && Number(s.minElo) <= 3000)) e.minElo = "100 to 3000";
  return e;
}

export function TournamentForm({ tournament, lockedFields, submitLabel, onSubmit }: {
  tournament?: Tournament; lockedFields?: { entryFee?: boolean; format?: boolean }; submitLabel: string;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [s, setS] = useState<State>(() => initial(tournament));
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const errors = touched ? validate(s) : {};
  const set = <K extends keyof State>(k: K, v: State[K]) => setS((p) => ({ ...p, [k]: v }));
  const text = (k: keyof State) => ({ value: s[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value as never) });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setTouched(true);
        const errs = validate(s);
        if (Object.keys(errs).length) return toast.error("Please fix the highlighted fields");
        setBusy(true);
        try {
          await onSubmit({
            name: s.name.trim(), description: s.description, bannerUrl: s.bannerUrl || undefined, gameVersion: s.gameVersion || undefined,
            platform: s.platform, format: s.format, maxParticipants: Number(s.maxParticipants),
            ...(s.format === "group_knockout" ? { groupSize: Number(s.groupSize), advancePerGroup: Number(s.advancePerGroup) } : {}),
            registrationStart: new Date(s.registrationStart).toISOString(), registrationDeadline: new Date(s.registrationDeadline).toISOString(), startDate: new Date(s.startDate).toISOString(),
            entryFee: toPaise(Number(s.entryFee)), prizePool: toPaise(Number(s.prizePool)),
            prizeSplits: s.prizeSplits.map((p) => ({ placement: p.placement, amount: toPaise(Number(p.amount)) })),
            rules: s.rules, eligibility: s.eligibility, minElo: s.minElo ? Number(s.minElo) : undefined, stateRestriction: s.stateRestriction || undefined,
          });
        } catch (err) {
          toast.error(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Card>
        <CardHeader title="Basics" />
        <div className="space-y-4">
          <Field label="Tournament name" required error={errors.name}><Input maxLength={120} invalid={!!errors.name} {...text("name")} /></Field>
          <Field label="Banner image" hint="Optional. JPG, PNG or WEBP up to 5 MB.">
            <div className="flex items-center gap-3">
              {s.bannerUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.bannerUrl} alt="" className="h-14 w-28 rounded-md object-cover" />
              )}
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try { set("bannerUrl", (await uploadImage(f, "banners")).url); } catch (err) { toast.error(errorMessage(err)); } finally { setUploading(false); e.target.value = ""; }
              }} />
              <Button size="sm" variant="secondary" icon={<ImagePlus className="size-4" />} loading={uploading} onClick={() => fileRef.current?.click()}>{s.bannerUrl ? "Replace" : "Upload"}</Button>
              {s.bannerUrl && <Button size="sm" variant="ghost" onClick={() => set("bannerUrl", "")}>Remove</Button>}
            </div>
          </Field>
          <Field label="Description"><Textarea rows={4} maxLength={5000} {...text("description")} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Platform" required error={errors.platform}>
              <Select invalid={!!errors.platform} {...text("platform")}>
                <option value="">Select</option>
                {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Format" required hint={lockedFields?.format ? "Locked: players have registered" : undefined}>
              <Select disabled={lockedFields?.format} {...text("format")}>
                {Object.entries(FORMAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Game version"><Input maxLength={40} {...text("gameVersion")} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={s.format === "duo_knockout" ? "Max teams" : "Max participants"} required error={errors.maxParticipants}><Input inputMode="numeric" invalid={!!errors.maxParticipants} {...text("maxParticipants")} /></Field>
            {s.format === "group_knockout" && (
              <>
                <Field label="Players per group" error={errors.groupSize}><Input inputMode="numeric" {...text("groupSize")} /></Field>
                <Field label="Advance per group" error={errors.advancePerGroup}><Input inputMode="numeric" {...text("advancePerGroup")} /></Field>
              </>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Schedule" subtitle="Times are in your local timezone (IST for most players)." />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Registration opens" required error={errors.registrationStart}><Input type="datetime-local" {...text("registrationStart")} /></Field>
          <Field label="Registration closes" required error={errors.registrationDeadline}><Input type="datetime-local" invalid={!!errors.registrationDeadline} {...text("registrationDeadline")} /></Field>
          <Field label="Tournament starts" required error={errors.startDate}><Input type="datetime-local" invalid={!!errors.startDate} {...text("startDate")} /></Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Entry & prizes" subtitle="Amounts in ₹. Entry fees are collected via Razorpay; the platform commission is deducted from collections." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Entry fee (₹)" error={errors.entryFee} hint={lockedFields?.entryFee ? "Locked: players have registered" : "0 for free entry"}><Input inputMode="decimal" disabled={lockedFields?.entryFee} {...text("entryFee")} /></Field>
          <Field label="Prize pool (₹)" error={errors.prizePool}><Input inputMode="decimal" {...text("prizePool")} /></Field>
        </div>
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-text-2">Prize distribution</span>
            <Button size="sm" variant="ghost" icon={<Plus className="size-3.5" />} disabled={s.prizeSplits.length >= 16}
              onClick={() => set("prizeSplits", [...s.prizeSplits, { placement: s.prizeSplits.length + 1, amount: "" }])}>Add place</Button>
          </div>
          {s.prizeSplits.length === 0 ? <p className="text-xs text-text-3">No placement prizes defined.</p> : (
            <div className="space-y-2">
              {s.prizeSplits.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-16 text-sm text-text-3">#{p.placement}</span>
                  <Input inputMode="decimal" placeholder="Amount (₹)" value={p.amount} onChange={(e) => set("prizeSplits", s.prizeSplits.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} />
                  <Button size="sm" variant="ghost" aria-label="Remove" icon={<Trash2 className="size-4" />} onClick={() => set("prizeSplits", s.prizeSplits.filter((_, j) => j !== i).map((x, j) => ({ ...x, placement: j + 1 })))} />
                </div>
              ))}
            </div>
          )}
          {errors.prizeSplits && <p className="mt-2 text-xs text-danger">{errors.prizeSplits}</p>}
        </div>
      </Card>

      <Card>
        <CardHeader title="Rules & eligibility" />
        <div className="space-y-4">
          <Field label="Rules"><Textarea rows={6} maxLength={10000} placeholder={"1. Match length, speed, condition settings\n2. Disconnection policy\n3. Evidence required…"} {...text("rules")} /></Field>
          <Field label="Eligibility notes"><Textarea rows={2} maxLength={2000} {...text("eligibility")} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum ELO" error={errors.minElo}><Input inputMode="numeric" placeholder="Optional" {...text("minElo")} /></Field>
            <Field label="Restrict to state">
              <Select {...text("stateRestriction")}>
                <option value="">All of India</option>
                {INDIAN_STATES.map((x) => <option key={x} value={x}>{x}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}
