"use client";

import { Receipt, ShieldCheck, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post } from "@/lib/api";
import { date, humanize, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Prize, Refund, Transaction } from "@/lib/types";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";
import { Button, Skeleton, StatusBadge } from "@/components/ui/primitives";

type Tab = "payments" | "refunds" | "prizes";

function ReceiptModal({ id, onClose }: { id: string; onClose: () => void }) {
  const r = useApi<Transaction & { refunds: Refund[]; registration?: { status: string; displayName: string } }>(`/payments/${id}`);
  return (
    <Modal open onClose={onClose} title="Payment receipt" size="sm" footer={<Button variant="ghost" onClick={() => window.print()}>Print</Button>}>
      {!r.data ? <Skeleton className="h-48" /> : (
        <dl className="space-y-2.5 text-sm">
          {[
            ["Tournament", r.data.tournament?.name ?? "—"],
            ["Amount", inr(r.data.amount)],
            ["Status", humanize(r.data.status)],
            ["Paid on", date(r.data.paidAt, true)],
            ["Method", r.data.method ? humanize(r.data.method) : "—"],
            ["Order ID", r.data.razorpayOrderId ?? "—"],
            ["Payment ID", r.data.razorpayPaymentId ?? "—"],
            ["Receipt no.", r.data.receipt ?? r.data._id],
            ["Registration", r.data.registration ? humanize(r.data.registration.status) : "—"],
            ...(r.data.refundedAmount ? [["Refunded", inr(r.data.refundedAmount)]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-line pb-2 last:border-0">
              <dt className="text-text-3">{k}</dt><dd className="break-all text-right font-mono text-[13px] text-text">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </Modal>
  );
}

export default function PaymentsPage() {
  const [tab, setTab] = useState<Tab>("payments");
  const [page, setPage] = useState(1);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [refundFor, setRefundFor] = useState<Transaction | null>(null);
  const tx = useApi<Paginated<Transaction>>(tab === "payments" ? `/payments/history?page=${page}` : null);
  const refunds = useApi<Paginated<Refund>>(tab === "refunds" ? `/payments/refunds/mine?page=${page}` : null);
  const prizes = useApi<Paginated<Prize>>(tab === "prizes" ? `/payments/prizes/mine?page=${page}` : null);

  const txCols: Column<Transaction>[] = [
    { key: "t", header: "Tournament", cell: (t) => t.tournament ? <Link href={`/app/tournaments/${t.tournament._id}`} className="font-medium text-text hover:text-accent">{t.tournament.name}</Link> : "—" },
    { key: "amt", header: "Amount", sortValue: (t) => t.amount, cell: (t) => <span className="font-semibold text-text tabular">{inr(t.amount)}</span> },
    { key: "st", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
    { key: "d", header: "Date", sortValue: (t) => +new Date(t.paidAt ?? t.createdAt), cell: (t) => date(t.paidAt ?? t.createdAt, true) },
    {
      key: "a", header: "", cell: (t) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={<Receipt className="size-3.5" />} onClick={() => setReceipt(t._id)}>Receipt</Button>
          {t.status === "paid" && <Button size="sm" variant="ghost" icon={<Undo2 className="size-3.5" />} onClick={() => setRefundFor(t)}>Refund</Button>}
        </div>
      ),
    },
  ];
  const refundCols: Column<Refund>[] = [
    { key: "t", header: "Tournament", cell: (r) => r.tournament?.name ?? "—" },
    { key: "amt", header: "Amount", cell: (r) => <span className="tabular">{inr(r.amount)}</span> },
    { key: "reason", header: "Reason", cell: (r) => <span className="line-clamp-2 max-w-xs">{r.reason}</span> },
    { key: "st", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "note", header: "Note", hideOnMobile: true, cell: (r) => r.reviewNote ?? "—" },
    { key: "d", header: "Requested", cell: (r) => date(r.createdAt) },
  ];
  const prizeCols: Column<Prize>[] = [
    { key: "t", header: "Tournament", cell: (p) => p.tournament?.name ?? "—" },
    { key: "pl", header: "Placement", cell: (p) => `#${p.placement}` },
    { key: "amt", header: "Prize", cell: (p) => <span className="font-semibold text-accent tabular">{inr(p.amount)}</span> },
    { key: "st", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "ref", header: "Payout ref.", hideOnMobile: true, cell: (p) => p.payoutReference ?? "—" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Payments" subtitle="Entry fee payments, refunds and prize payouts." />
      <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3 text-xs text-text-3">
        <ShieldCheck className="size-4 shrink-0 text-accent" />
        Payments are processed by Razorpay. KickOff Arena never stores card numbers, CVV or UPI PINs. Prize payouts are verified and released by the platform team.
      </div>
      <Tabs<Tab> tabs={[{ value: "payments", label: "Payments" }, { value: "refunds", label: "Refunds" }, { value: "prizes", label: "Prizes" }]} value={tab} onChange={(t) => { setTab(t); setPage(1); }} />
      {tab === "payments" && <DataTable data={tx.data} loading={tx.loading} error={tx.error} onRetry={tx.reload} columns={txCols} rowKey={(t) => t._id} onPage={setPage} empty={{ title: "No payments yet", description: "Paid tournament entries appear here." }} />}
      {tab === "refunds" && <DataTable data={refunds.data} loading={refunds.loading} error={refunds.error} onRetry={refunds.reload} columns={refundCols} rowKey={(r) => r._id} onPage={setPage} empty={{ title: "No refund requests" }} />}
      {tab === "prizes" && <DataTable data={prizes.data} loading={prizes.loading} error={prizes.error} onRetry={prizes.reload} columns={prizeCols} rowKey={(p) => p._id} onPage={setPage} empty={{ title: "No prizes yet", description: "Win a tournament with a prize pool to see payouts here." }} />}

      {receipt && <ReceiptModal id={receipt} onClose={() => setReceipt(null)} />}
      <ConfirmDialog
        open={!!refundFor}
        onClose={() => setRefundFor(null)}
        title="Request a refund"
        description={refundFor ? `${inr(refundFor.amount)} for ${refundFor.tournament?.name ?? "this entry"}. Refunds are reviewed by the platform team and aren't available after the tournament starts.` : undefined}
        confirmLabel="Submit request"
        requireReason
        reasonLabel="Why do you need a refund?"
        onConfirm={async (reason) => {
          try {
            await post(`/payments/${refundFor!._id}/refund-request`, { reason });
            toast.success("Refund requested");
            setTab("refunds");
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}
