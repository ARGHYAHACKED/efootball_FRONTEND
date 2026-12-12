"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { ago, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Prize } from "@/lib/types";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { Modal } from "@/components/ui/feedback";
import { Button, Field, Input, Select, StatusBadge, Textarea } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

function Prizes() {
  const [status, setStatus] = useState("requested");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Prize | null>(null);
  const [form, setForm] = useState({ note: "", payoutReference: "", payoutMethod: "upi" });
  const [busy, setBusy] = useState<string | null>(null);
  const data = useApi<Paginated<Prize>>(`/payments/admin/prizes${qs({ status, page })}`);

  const act = async (action: "approve" | "reject" | "mark_paid") => {
    if (action === "mark_paid" && !form.payoutReference.trim()) return toast.error("Enter the payout reference (UTR / transaction ID)");
    setBusy(action);
    try {
      await post(`/payments/admin/prizes/${open!._id}/review`, {
        action, note: form.note.trim() || undefined,
        ...(action === "mark_paid" ? { payoutReference: form.payoutReference.trim(), payoutMethod: form.payoutMethod } : {}),
      });
      toast.success(action === "approve" ? "Prize approved" : action === "reject" ? "Prize rejected" : "Marked as paid; winner notified");
      setOpen(null);
      void data.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(null); }
  };

  const columns: Column<Prize>[] = [
    { key: "t", header: "Tournament", cell: (p) => p.tournament?.name ?? "—" },
    { key: "w", header: "Winner", cell: (p) => <span>#{p.placement} · <span className="text-text">{p.recipient?.username}</span></span> },
    { key: "a", header: "Amount", sortValue: (p) => p.amount, cell: (p) => <span className="font-semibold tabular text-accent">{inr(p.amount)}</span> },
    { key: "s", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "r", header: "Requested by", hideOnMobile: true, cell: (p) => p.requestedBy?.username ?? "—" },
    { key: "d", header: "Requested", sortValue: (p) => +new Date(p.createdAt), cell: (p) => ago(p.createdAt) },
    { key: "x", header: "", cell: (p) => <Button size="sm" variant={["requested", "approved"].includes(p.status) ? "primary" : "ghost"} onClick={() => { setOpen(p); setForm({ note: "", payoutReference: "", payoutMethod: "upi" }); }}>{p.status === "requested" ? "Review" : p.status === "approved" ? "Record payout" : "View"}</Button> },
  ];

  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "requested", label: "Requested" }, { value: "approved", label: "Approved (to pay)" }, { value: "paid", label: "Paid" }, { value: "rejected", label: "Rejected" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(p) => p._id} onPage={setPage} empty={{ title: "No prize payouts here" }} />
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${inr(open.amount)} to ${open.recipient?.username}` : ""} description={open ? `${open.tournament?.name} · placement #${open.placement}` : undefined} size="sm"
        footer={open?.status === "requested" ? (
          <><Button variant="danger" loading={busy === "reject"} onClick={() => act("reject")}>Reject</Button><Button loading={busy === "approve"} onClick={() => act("approve")}>Approve</Button></>
        ) : open?.status === "approved" ? (
          <><Button variant="danger" loading={busy === "reject"} onClick={() => act("reject")}>Reject</Button><Button loading={busy === "mark_paid"} onClick={() => act("mark_paid")}>Mark as paid</Button></>
        ) : undefined}>
        {open && (
          <div className="space-y-3 text-sm">
            <p className="text-xs text-text-3">Verify the final standings and the winner&apos;s identity before approving. Payouts are made outside the platform (bank/UPI); record the reference here once sent.</p>
            {open.status === "approved" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Payout method">
                  <Select value={form.payoutMethod} onChange={(e) => setForm({ ...form, payoutMethod: e.target.value })}>
                    <option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option>
                  </Select>
                </Field>
                <Field label="Reference (UTR)" required><Input value={form.payoutReference} maxLength={100} onChange={(e) => setForm({ ...form, payoutReference: e.target.value })} /></Field>
              </div>
            )}
            {["requested", "approved"].includes(open.status) ? (
              <Field label="Note"><Textarea rows={2} maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
            ) : (
              <dl className="space-y-1.5">
                <div className="flex justify-between"><dt className="text-text-3">Approved by</dt><dd>{open.approvedBy?.username ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-text-3">Reference</dt><dd>{open.payoutReference ?? "—"}</dd></div>
                {open.note && <div className="flex justify-between gap-3"><dt className="text-text-3">Note</dt><dd className="text-right">{open.note}</dd></div>}
              </dl>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminPrizesPage() {
  return (
    <>
      <PageHeader title="Prize payouts" subtitle="Two-step release: approve after verifying standings, then record the payout reference." />
      <PermissionGate perm="prizes.manage"><Prizes /></PermissionGate>
    </>
  );
}
