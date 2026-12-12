"use client";

import { CalendarDays, Coins, Gamepad2, ListOrdered, MapPin, Settings2, ShieldCheck, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FORMAT_LABEL, PLATFORM_LABEL, date, inr, until } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { payWithRazorpay, type CheckoutOrder } from "@/lib/razorpay";
import type { Bracket, Registration, Tournament } from "@/lib/types";
import { Tabs } from "@/components/ui/data";
import { ConfirmDialog, ErrorState, Modal } from "@/components/ui/feedback";
import { Avatar, Badge, Button, ButtonLink, Card, CardHeader, Field, Input, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { BracketView } from "@/components/domain/bracket";

type Tab = "overview" | "participants" | "bracket" | "rules";

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

function RegistrationBox({ t, onChange }: { t: Tournament; onChange: () => void }) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const reg = t.viewer?.registration as Registration | null | undefined;
  const [duoOpen, setDuoOpen] = useState(false);
  const [partner, setPartner] = useState("");
  const [teamName, setTeamName] = useState("");
  const [busy, setBusy] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const full = t.registeredCount >= t.maxParticipants;
  const isDuo = t.format === "duo_knockout";

  const checkout = async (order: CheckoutOrder) => {
    try {
      await payWithRazorpay(order, { email: user?.email, name: user?.username });
      toast.success("Payment received. Your slot is being confirmed.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      onChange();
    }
  };

  const register = async () => {
    if (!user) return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    if (!user.profileCompleted) {
      toast.error("Complete your player profile before registering");
      return router.push("/app/profile/edit");
    }
    setBusy(true);
    try {
      const res = await post<{ registration: Registration; payment: CheckoutOrder | null }>(`/tournaments/${t._id}/register`, isDuo ? { partnerUsername: partner.trim(), teamName: teamName.trim() || undefined } : {});
      setDuoOpen(false);
      if (res.payment) {
        await checkout(res.payment);
      } else {
        toast.success("You're registered! Check your notifications for updates.");
        onChange();
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const retryPay = async () => {
    if (!reg) return;
    setBusy(true);
    try {
      await checkout(await post<CheckoutOrder>(`/registrations/${reg._id}/pay`));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const active = reg && (reg.status === "confirmed" || reg.status === "pending_payment");
  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <span className="label-caps">Entry</span>
        <span className="font-display text-2xl font-bold text-text">{t.entryFee ? inr(t.entryFee) : "Free"}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full bg-accent" style={{ width: `${Math.min(100, (t.registeredCount / t.maxParticipants) * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-text-3 tabular">{t.registeredCount} of {t.maxParticipants} slots filled</p>

      <div className="mt-4 space-y-2">
        {active ? (
          <>
            <div className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
              <span className="text-sm text-text-2">Your registration</span>
              <StatusBadge status={reg!.status} />
            </div>
            {reg!.status === "pending_payment" && t.status === "registration_open" && (
              <Button className="w-full" loading={busy} onClick={retryPay}>Complete payment</Button>
            )}
            {(t.status === "registration_open" || t.status === "upcoming") && (
              <Button variant="ghost" className="w-full" onClick={() => setWithdrawOpen(true)}>Withdraw</Button>
            )}
          </>
        ) : t.status === "registration_open" ? (
          <Button className="w-full" size="lg" loading={busy} disabled={full} onClick={() => (isDuo && user ? setDuoOpen(true) : register())}>
            {full ? "Tournament full" : !user ? "Sign in to register" : t.entryFee ? `Register · ${inr(t.entryFee)}` : "Register for free"}
          </Button>
        ) : (
          <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-center text-sm text-text-3">
            {t.status === "upcoming" ? `Registration opens ${date(t.registrationStart, true)}` : t.status === "completed" ? "This tournament has finished" : t.status === "cancelled" ? "This tournament was cancelled" : "Registration is closed"}
          </p>
        )}
        {reg && (reg.status === "cancelled" || reg.status === "refunded") && <p className="text-center text-xs text-text-3">Your previous registration was {reg.status}.</p>}
      </div>
      {t.status === "registration_open" && <p className="mt-3 text-center text-xs text-text-3">Registration closes {until(t.registrationDeadline)}</p>}
      {t.entryFee > 0 && <p className="mt-2 text-center text-[11px] text-text-3">Payments are processed securely by Razorpay. We never see or store your card details.</p>}

      <Modal open={duoOpen} onClose={() => setDuoOpen(false)} title="Register your 2v2 team" description="Your partner must have a completed profile and can't be registered with another team." size="sm"
        footer={<><Button variant="ghost" onClick={() => setDuoOpen(false)}>Cancel</Button><Button loading={busy} disabled={!/^[a-zA-Z0-9_]{3,20}$/.test(partner.trim())} onClick={register}>Register team</Button></>}>
        <div className="space-y-4">
          <Field label="Partner's username" required><Input value={partner} onChange={(e) => setPartner(e.target.value)} placeholder="e.g. striker_99" /></Field>
          <Field label="Team name (optional)"><Input value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={40} /></Field>
        </div>
      </Modal>
      <ConfirmDialog
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw from this tournament?"
        description={reg?.status === "confirmed" && t.entryFee ? "A refund request for your entry fee will be created automatically and reviewed by the team." : "Your slot will be released."}
        confirmLabel="Withdraw"
        danger
        onConfirm={async () => {
          try {
            const r = await post<{ refundQueued: boolean }>(`/registrations/${reg!._id}/withdraw`);
            toast.success(r.refundQueued ? "Withdrawn. Refund request submitted." : "Withdrawn");
            onChange();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </Card>
  );
}

export function TournamentDetail({ id, profileHref, matchHref }: { id: string; profileHref: (u: string) => string; matchHref?: (id: string) => string }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const t = useApi<Tournament>(`/tournaments/${id}`);
  const participants = useApi<Registration[]>(tab === "participants" ? `/tournaments/${id}/participants` : null);
  const bracket = useApi<Bracket>(tab === "bracket" ? `/tournaments/${id}/bracket` : null);

  if (t.error && !t.data) return <ErrorState error={t.error} onRetry={t.reload} />;
  if (!t.data) return <div className="space-y-4"><Skeleton className="h-56" /><Skeleton className="h-64" /></div>;
  const d = t.data;
  const winner = typeof d.winner === "object" ? d.winner : null;

  return (
    <div className="space-y-6">
      <div className="card pitch-lines relative overflow-hidden">
        {d.bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.bannerUrl} alt="" className="absolute inset-0 size-full object-cover opacity-25" />
        )}
        <div className="relative p-5 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={d.status} />
            {d.featured && <Badge tone="accent">Featured</Badge>}
            <Badge>{FORMAT_LABEL[d.format]}</Badge>
            <Badge>{PLATFORM_LABEL[d.platform]}</Badge>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-text sm:text-5xl">{d.name}</h1>
          <p className="mt-2 text-sm text-text-3">Organised by <Link href={profileHref(d.organizer.username)} className="text-text-2 hover:text-accent">{d.organizer.username}</Link> · {d.gameVersion}</p>
          {winner && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
              <Trophy className="size-4" /> Champion: <span className="font-semibold">{winner.displayName}</span>
            </div>
          )}
          {d.viewer?.canManage && (
            <div className="mt-5"><ButtonLink href={`/organizer/tournaments/${d._id}`} variant="outline" size="sm" icon={<Settings2 className="size-4" />}>Manage tournament</ButtonLink></div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <Tabs<Tab>
            tabs={[{ value: "overview", label: "Overview" }, { value: "participants", label: "Participants", count: d.registeredCount }, { value: "bracket", label: d.format === "league" ? "Fixtures & table" : "Bracket" }, { value: "rules", label: "Rules" }]}
            value={tab}
            onChange={setTab}
          />
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { icon: <Trophy className="size-4" />, label: "Prize pool", value: d.prizePool ? inr(d.prizePool) : "—" },
                  { icon: <Coins className="size-4" />, label: "Entry", value: d.entryFee ? inr(d.entryFee) : "Free" },
                  { icon: <Users className="size-4" />, label: "Slots", value: `${d.registeredCount}/${d.maxParticipants}` },
                  { icon: <CalendarDays className="size-4" />, label: "Starts", value: date(d.startDate) },
                ].map((s) => (
                  <div key={s.label} className="card p-3.5">
                    <div className="flex items-center gap-1.5 text-text-3">{s.icon}<span className="label-caps">{s.label}</span></div>
                    <div className="mt-1.5 font-display text-lg font-bold text-text tabular">{s.value}</div>
                  </div>
                ))}
              </div>
              {d.description && <Card><CardHeader title="About" /><p className="whitespace-pre-wrap text-sm leading-relaxed text-text-2">{d.description}</p></Card>}
              <div className="grid gap-5 md:grid-cols-2">
                <Card>
                  <CardHeader title="Schedule" icon={<CalendarDays className="size-4" />} />
                  <dl className="space-y-2.5 text-sm">
                    {[["Registration opens", d.registrationStart], ["Registration closes", d.registrationDeadline], ["Tournament starts", d.startDate]].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3"><dt className="text-text-3">{k}</dt><dd className="text-right text-text-2">{date(v, true)}</dd></div>
                    ))}
                  </dl>
                </Card>
                <Card>
                  <CardHeader title="Prizes" icon={<ListOrdered className="size-4" />} />
                  {d.prizeSplits?.length ? (
                    <ul className="space-y-2 text-sm">
                      {d.prizeSplits.map((p) => (
                        <li key={p.placement} className="flex justify-between"><span className="text-text-3">{ordinal(p.placement)} place</span><span className="font-semibold text-text tabular">{inr(p.amount)}</span></li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-text-3">No cash prizes for this tournament.</p>}
                  <p className="mt-3 text-[11px] text-text-3">Prize payouts are verified and approved by the platform before release.</p>
                </Card>
              </div>
              {(d.eligibility || d.minElo || d.stateRestriction) && (
                <Card>
                  <CardHeader title="Eligibility" icon={<ShieldCheck className="size-4" />} />
                  <div className="flex flex-wrap gap-2">
                    {d.minElo && <Badge tone="info">{d.minElo}+ ELO</Badge>}
                    {d.stateRestriction && <Badge tone="info"><MapPin className="size-3" />{d.stateRestriction} only</Badge>}
                    {d.format === "duo_knockout" && <Badge tone="info"><Gamepad2 className="size-3" />Teams of two</Badge>}
                  </div>
                  {d.eligibility && <p className="mt-3 whitespace-pre-wrap text-sm text-text-2">{d.eligibility}</p>}
                </Card>
              )}
            </div>
          )}
          {tab === "participants" && (
            participants.error ? <ErrorState error={participants.error} onRetry={participants.reload} compact /> :
            !participants.data ? <Skeleton className="h-60" /> :
            participants.data.length === 0 ? <p className="py-10 text-center text-sm text-text-3">No confirmed participants yet. Be the first!</p> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {participants.data.map((r) => {
                  const u = typeof r.user === "object" ? r.user : null;
                  const p = typeof r.partner === "object" ? r.partner : null;
                  return (
                    <div key={r._id} className="card flex items-center gap-3 p-3">
                      <Avatar name={r.displayName} size={34} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-text">{r.teamName ?? r.displayName}</div>
                        <div className="truncate text-xs text-text-3">
                          {u && <Link href={profileHref(u.username)} className="hover:text-accent">{u.username}</Link>}
                          {p && <> & <Link href={profileHref(p.username)} className="hover:text-accent">{p.username}</Link></>}
                        </div>
                      </div>
                      {r.finalPlacement ? <Badge tone={r.finalPlacement === 1 ? "accent" : "neutral"}>{ordinal(r.finalPlacement)}</Badge> : r.seed ? <span className="text-xs text-text-3">Seed {r.seed}</span> : null}
                      {r.eliminated && !r.finalPlacement && <Badge tone="danger">Out</Badge>}
                    </div>
                  );
                })}
              </div>
            )
          )}
          {tab === "bracket" && (
            bracket.error ? <ErrorState error={bracket.error} onRetry={bracket.reload} compact /> :
            !bracket.data ? <Skeleton className="h-80" /> :
            <BracketView bracket={bracket.data} advancePerGroup={d.advancePerGroup} highlightUser={user?.id} matchHref={matchHref} />
          )}
          {tab === "rules" && (
            <Card>{d.rules ? <div className="whitespace-pre-wrap text-sm leading-relaxed text-text-2">{d.rules}</div> : <p className="text-sm text-text-3">The organizer hasn&apos;t published specific rules. Platform fair-play rules apply.</p>}</Card>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <RegistrationBox t={d} onChange={t.reload} />
          <Card>
            <CardHeader title="Result reporting" />
            <p className="text-sm text-text-2">Play your fixture in eFootball, then submit the final score here. Your opponent confirms it; disputes are resolved by the organizer using screenshot evidence.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
