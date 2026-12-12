"use client";

import { Check, UserX, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { ago, date } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import { DataTable, PageHeader, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";
import { Button, Field, StatusBadge, Textarea } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

interface Application { _id: string; user: { _id: string; username: string; email: string; createdAt: string }; organizationName: string; experience: string; socialLinks?: string; contactPhone: string; status: string; reviewNote?: string; reviewedBy?: { username: string }; createdAt: string }
interface Organizer { _id: string; username: string; email: string; status: string; createdAt: string; lastLoginAt?: string; stats?: { total: number; completed: number; participants: number } }

function Applications() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<Application | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const data = useApi<Paginated<Application>>(`/organizer/applications${qs({ status, page })}`);

  const decide = async (action: "approve" | "reject") => {
    setBusy(action);
    try {
      await post(`/organizer/applications/${review!._id}/review`, { action, note: note.trim() || undefined });
      toast.success(action === "approve" ? `${review!.user.username} is now an organizer` : "Application rejected");
      setReview(null);
      void data.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(null); }
  };

  const columns: Column<Application>[] = [
    { key: "u", header: "Applicant", cell: (a) => <span><Link href={`/players/${a.user?.username}`} className="block font-medium text-text hover:text-accent">{a.user?.username}</Link><span className="block text-xs text-text-3">{a.user?.email}</span></span> },
    { key: "o", header: "Organization", cell: (a) => a.organizationName },
    { key: "s", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
    { key: "d", header: "Applied", sortValue: (a) => +new Date(a.createdAt), cell: (a) => ago(a.createdAt) },
    { key: "a", header: "", cell: (a) => <Button size="sm" variant={a.status === "pending" ? "primary" : "ghost"} onClick={() => { setReview(a); setNote(""); }}>{a.status === "pending" ? "Review" : "View"}</Button> },
  ];

  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "pending", label: "Pending" }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(a) => a._id} onPage={setPage} empty={{ title: status === "pending" ? "No pending applications" : "Nothing here" }} />
      <Modal open={!!review} onClose={() => setReview(null)} title={`Application · ${review?.organizationName ?? ""}`} description={review ? `${review.user.username} · applied ${date(review.createdAt)} · account since ${date(review.user.createdAt)}` : undefined}
        footer={review?.status === "pending" ? <><Button variant="danger" icon={<X className="size-4" />} loading={busy === "reject"} onClick={() => decide("reject")}>Reject</Button><Button icon={<Check className="size-4" />} loading={busy === "approve"} onClick={() => decide("approve")}>Approve</Button></> : undefined}>
        {review && (
          <div className="space-y-4 text-sm">
            <div><div className="label-caps mb-1">Experience</div><p className="whitespace-pre-wrap text-text-2">{review.experience}</p></div>
            {review.socialLinks && <div><div className="label-caps mb-1">Links</div><p className="break-all text-text-2">{review.socialLinks}</p></div>}
            <div><div className="label-caps mb-1">Contact</div><p className="text-text-2">{review.contactPhone}</p></div>
            {review.status === "pending" ? (
              <Field label="Note to applicant (optional)"><Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} /></Field>
            ) : review.reviewNote && <div><div className="label-caps mb-1">Review note</div><p className="text-text-2">{review.reviewNote} {review.reviewedBy && `· ${review.reviewedBy.username}`}</p></div>}
          </div>
        )}
      </Modal>
    </div>
  );
}

function ActiveOrganizers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revoke, setRevoke] = useState<Organizer | null>(null);
  const q = useDebounced(search);
  const data = useApi<Paginated<Organizer>>(`/admin/organizers${qs({ search: q, page })}`);
  const columns: Column<Organizer>[] = [
    { key: "u", header: "Organizer", cell: (o) => <span><Link href={`/admin/players/${o._id}`} className="block font-medium text-text hover:text-accent">{o.username}</Link><span className="block text-xs text-text-3">{o.email}</span></span> },
    { key: "s", header: "Status", cell: (o) => <StatusBadge status={o.status} /> },
    { key: "t", header: "Tournaments", sortValue: (o) => o.stats?.total ?? 0, cell: (o) => <span className="tabular">{o.stats?.total ?? 0} ({o.stats?.completed ?? 0} completed)</span> },
    { key: "p", header: "Participants", sortValue: (o) => o.stats?.participants ?? 0, cell: (o) => <span className="tabular">{o.stats?.participants ?? 0}</span> },
    { key: "l", header: "Last login", hideOnMobile: true, cell: (o) => (o.lastLoginAt ? ago(o.lastLoginAt) : "—") },
    { key: "a", header: "", cell: (o) => <Button size="sm" variant="ghost" icon={<UserX className="size-4" />} onClick={() => setRevoke(o)}>Revoke</Button> },
  ];
  return (
    <div className="space-y-4">
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search organizers" className="sm:max-w-sm" />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(o) => o._id} onPage={setPage} empty={{ title: "No organizers yet" }} />
      <ConfirmDialog open={!!revoke} onClose={() => setRevoke(null)} title={`Revoke organizer access for ${revoke?.username}?`} description="They return to a player account. Existing tournaments stay but they can't manage new ones." confirmLabel="Revoke access" danger requireReason
        onConfirm={async (reason) => {
          try { await post(`/admin/organizers/${revoke!._id}/revoke`, { reason }); toast.success("Organizer access revoked"); void data.reload(); } catch (err) { toast.error(errorMessage(err)); throw err; }
        }} />
    </div>
  );
}

export default function AdminOrganizersPage() {
  const [tab, setTab] = useState<"apps" | "active">("apps");
  return (
    <>
      <PageHeader title="Organizers" subtitle="Review applications and manage organizer access." />
      <PermissionGate perm="organizers.manage">
        <div className="space-y-5">
          <Tabs tabs={[{ value: "apps" as const, label: "Applications" }, { value: "active" as const, label: "Active organizers" }]} value={tab} onChange={setTab} />
          {tab === "apps" ? <Applications /> : <ActiveOrganizers />}
        </div>
      </PermissionGate>
    </>
  );
}
