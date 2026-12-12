"use client";

import { Check, ExternalLink, Star, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { FORMAT_LABEL, PLATFORM_LABEL, date, inr } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Tournament } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";
import { Badge, Button, ButtonLink, StatusBadge } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

function AdminTournaments() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<Tournament | null>(null);
  const [reject, setReject] = useState(false);
  const [cancel, setCancel] = useState<Tournament | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounced(search);
  const data = useApi<Paginated<Tournament>>(`/tournaments/admin/all${qs({ status, search: q, page })}`);

  const approve = async () => {
    setBusy(true);
    try {
      await post(`/tournaments/${review!._id}/review`, { action: "approve" });
      toast.success("Tournament approved");
      setReview(null);
      void data.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const columns: Column<Tournament>[] = [
    { key: "n", header: "Tournament", cell: (t) => <span><span className="block font-medium text-text">{t.name}</span><span className="block text-xs text-text-3">by {t.organizer?.username} · {FORMAT_LABEL[t.format]}</span></span> },
    { key: "s", header: "Status", cell: (t) => <span className="flex items-center gap-1.5"><StatusBadge status={t.status} />{t.featured && <Star className="size-3.5 fill-accent text-accent" aria-label="Featured" />}</span> },
    { key: "d", header: "Starts", sortValue: (t) => +new Date(t.startDate), cell: (t) => date(t.startDate) },
    { key: "r", header: "Slots", cell: (t) => <span className="tabular">{t.registeredCount}/{t.maxParticipants}</span> },
    { key: "f", header: "Entry / pool", hideOnMobile: true, cell: (t) => <span className="tabular">{t.entryFee ? inr(t.entryFee) : "Free"} / {t.prizePool ? inr(t.prizePool) : "—"}</span> },
    {
      key: "a", header: "", cell: (t) => (
        <div className="flex justify-end gap-1">
          {t.status === "pending_approval" ? <Button size="sm" onClick={() => setReview(t)}>Review</Button> : <Button size="sm" variant="ghost" onClick={() => setReview(t)}>Details</Button>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <Tabs
        tabs={[{ value: "", label: "All" }, { value: "pending_approval", label: "Awaiting approval" }, { value: "registration_open", label: "Open" }, { value: "ongoing", label: "Live" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }]}
        value={status}
        onChange={(s) => { setStatus(s); setPage(1); }}
      />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search tournaments" className="sm:max-w-sm" />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(t) => t._id} onPage={setPage} empty={{ title: "No tournaments" }} />

      <Modal open={!!review && !reject} onClose={() => setReview(null)} title={review?.name ?? ""} description={review ? `${FORMAT_LABEL[review.format]} · ${PLATFORM_LABEL[review.platform]} · by ${review.organizer.username}` : undefined} size="lg"
        footer={review && (
          <>
            <ButtonLink href={`/organizer/tournaments/${review._id}`} variant="ghost" icon={<ExternalLink className="size-4" />}>Manage</ButtonLink>
            {!["completed", "cancelled"].includes(review.status) && <Button variant="danger" onClick={() => { setCancel(review); setReview(null); }}>Cancel tournament</Button>}
            {["registration_open", "upcoming", "ongoing"].includes(review.status) && (
              <Button variant="outline" icon={<Star className="size-4" />} onClick={async () => {
                try { await post(`/tournaments/${review._id}/featured`, { featured: !review.featured }); toast.success(review.featured ? "Removed from featured" : "Featured on the home page"); setReview(null); void data.reload(); } catch (err) { toast.error(errorMessage(err)); }
              }}>{review.featured ? "Unfeature" : "Feature"}</Button>
            )}
            {review.status === "pending_approval" && <><Button variant="danger" icon={<X className="size-4" />} onClick={() => setReject(true)}>Request changes</Button><Button icon={<Check className="size-4" />} loading={busy} onClick={approve}>Approve</Button></>}
          </>
        )}>
        {review && (
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <dl className="space-y-2">
              {[
                ["Registration", `${date(review.registrationStart, true)} → ${date(review.registrationDeadline, true)}`],
                ["Starts", date(review.startDate, true)],
                ["Capacity", review.maxParticipants],
                ["Entry fee", review.entryFee ? inr(review.entryFee) : "Free"],
                ["Prize pool", review.prizePool ? inr(review.prizePool) : "—"],
                ["Prize splits", review.prizeSplits?.map((p) => `#${p.placement} ${inr(p.amount)}`).join(", ") || "—"],
                ["Eligibility", [review.minElo && `${review.minElo}+ ELO`, review.stateRestriction].filter(Boolean).join(" · ") || "Open"],
              ].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-3"><dt className="text-text-3">{k}</dt><dd className="text-right text-text-2">{v}</dd></div>)}
            </dl>
            <div className="space-y-3">
              {review.description && <div><div className="label-caps mb-1">Description</div><p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-text-2">{review.description}</p></div>}
              {review.rules && <div><div className="label-caps mb-1">Rules</div><p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-text-2">{review.rules}</p></div>}
              {review.prizeSplits && review.prizeSplits.reduce((a, p) => a + p.amount, 0) > review.prizePool && <Badge tone="danger">Splits exceed pool</Badge>}
              <Link href={`/tournaments/${review._id}`} className="inline-block text-accent hover:underline">Open public page</Link>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={reject && !!review} onClose={() => setReject(false)} title="Request changes" description="The tournament returns to draft and the organizer sees your reason." confirmLabel="Send back to organizer" danger requireReason
        onConfirm={async (reason) => {
          try { await post(`/tournaments/${review!._id}/review`, { action: "reject", reason }); toast.success("Sent back to organizer"); setReject(false); setReview(null); void data.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} title={`Cancel ${cancel?.name}?`} description="Participants are notified and paid entries get refund requests queued." confirmLabel="Cancel tournament" danger requireReason
        onConfirm={async (reason) => {
          try { await post(`/tournaments/${cancel!._id}/cancel`, { reason }); toast.success("Tournament cancelled"); void data.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
    </div>
  );
}

export default function AdminTournamentsPage() {
  return (
    <>
      <PageHeader title="Tournaments" subtitle="Approve submissions, feature events and intervene when needed." />
      <PermissionGate perm="tournaments.manage"><AdminTournaments /></PermissionGate>
    </>
  );
}
