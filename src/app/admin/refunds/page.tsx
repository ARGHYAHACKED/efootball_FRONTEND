"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { ago, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Refund, Transaction } from "@/lib/types";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { Modal } from "@/components/ui/feedback";
import { Button, Field, StatusBadge, Textarea } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

function Refunds() {
  const [status, setStatus] = useState("requested");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<Refund | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const data = useApi<Paginated<Refund>>(`/payments/admin/refunds${qs({ status, page })}`);

  const decide = async (action: "approve" | "reject") => {
    setBusy(action);
    try {
      await post(`/payments/admin/refunds/${review!._id}/review`, { action, note: note.trim() || undefined });
      toast.success(action === "approve" ? "Refund approved and sent to Razorpay" : "Refund rejected");
      setReview(null);
      void data.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(null); }
  };

  const columns: Column<Refund>[] = [
    { key: "u", header: "Player", cell: (r) => r.user?.username ?? "—" },
    { key: "t", header: "Tournament", cell: (r) => r.tournament?.name ?? "—" },
    { key: "a", header: "Amount", sortValue: (r) => r.amount, cell: (r) => <span className="font-semibold tabular text-text">{inr(r.amount)}</span> },
    { key: "r", header: "Reason", cell: (r) => <span className="line-clamp-2 max-w-xs">{r.reason}</span> },
    { key: "s", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "d", header: "Requested", sortValue: (r) => +new Date(r.createdAt), cell: (r) => ago(r.createdAt) },
    { key: "x", header: "", cell: (r) => <Button size="sm" variant={r.status === "requested" ? "primary" : "ghost"} onClick={() => { setReview(r); setNote(""); }}>{r.status === "requested" ? "Review" : "View"}</Button> },
  ];
  const tx = review && typeof review.transaction === "object" ? (review.transaction as Transaction) : null;

  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "requested", label: "Requested" }, { value: "approved", label: "Approved" }, { value: "processed", label: "Processed" }, { value: "rejected", label: "Rejected" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} empty={{ title: status === "requested" ? "No refund requests waiting" : "Nothing here" }} />
      <Modal open={!!review} onClose={() => setReview(null)} title={`Refund ${review ? inr(review.amount) : ""}`} description={review ? `${review.user?.username} · ${review.tournament?.name ?? ""}` : undefined} size="sm"
        footer={review?.status === "requested" ? <><Button variant="danger" loading={busy === "reject"} onClick={() => decide("reject")}>Reject</Button><Button loading={busy === "approve"} onClick={() => decide("approve")}>Approve & refund</Button></> : undefined}>
        {review && (
          <div className="space-y-3 text-sm">
            <div><div className="label-caps mb-1">Reason</div><p className="text-text-2">{review.reason}</p></div>
            {tx && <p className="text-xs text-text-3">Original payment {inr(tx.amount)} · {tx.razorpayPaymentId ?? "no payment ID"} · {tx.status}</p>}
            {review.status === "requested" ? (
              <>
                <Field label="Note (sent to the player)"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} /></Field>
                <p className="text-xs text-text-3">Approving issues the refund through Razorpay to the original payment method. The transaction and registration update when Razorpay confirms.</p>
              </>
            ) : review.reviewNote && <p className="text-text-2">Note: {review.reviewNote} {review.reviewedBy && `(${review.reviewedBy.username})`}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminRefundsPage() {
  return (
    <>
      <PageHeader title="Refunds" subtitle="Every refund is reviewed before money moves." />
      <PermissionGate perm="refunds.manage"><Refunds /></PermissionGate>
    </>
  );
}
