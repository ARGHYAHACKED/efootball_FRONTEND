"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { ago, humanize } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { Modal } from "@/components/ui/feedback";
import { Badge, Button, Field, Select, StatusBadge, Textarea } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

interface Report {
  _id: string; reporter?: { username: string }; targetType: "user" | "post" | "comment"; targetId: string; targetUser?: { _id: string; username: string; status: string };
  reason: string; details?: string; status: string; actionTaken?: string; reviewedBy?: { username: string }; createdAt: string;
  target?: { content?: string; hidden?: boolean; post?: string } | null;
}

function Reports() {
  const [status, setStatus] = useState("open");
  const [targetType, setTargetType] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Report | null>(null);
  const [outcome, setOutcome] = useState<"actioned" | "dismissed">("actioned");
  const [action, setAction] = useState("");
  const [hide, setHide] = useState(true);
  const [busy, setBusy] = useState(false);
  const data = useApi<Paginated<Report>>(`/reports${qs({ status, targetType, page })}`);

  const submit = async () => {
    if (action.trim().length < 3) return toast.error("Describe the action taken");
    setBusy(true);
    try {
      if (outcome === "actioned" && hide && open!.targetType === "post") {
        await post(`/community/posts/${open!.targetId}/moderate`, { hidden: true, reason: action.trim().slice(0, 300) });
      }
      await post(`/reports/${open!._id}/review`, { status: outcome, actionTaken: action.trim() });
      toast.success("Report closed");
      setOpen(null);
      void data.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const columns: Column<Report>[] = [
    { key: "t", header: "Target", cell: (r) => <span><Badge>{r.targetType}</Badge> <span className="text-text">{r.targetUser?.username ?? "—"}</span></span> },
    { key: "c", header: "Content", cell: (r) => <span className="line-clamp-2 max-w-sm text-text-2">{r.target?.content ?? (r.targetType === "user" ? "Profile report" : "Content removed")}</span> },
    { key: "r", header: "Reason", cell: (r) => humanize(r.reason) },
    { key: "by", header: "Reporter", hideOnMobile: true, cell: (r) => r.reporter?.username ?? "—" },
    { key: "s", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { key: "d", header: "Reported", sortValue: (r) => +new Date(r.createdAt), cell: (r) => ago(r.createdAt) },
    { key: "x", header: "", cell: (r) => <Button size="sm" variant={r.status === "open" ? "primary" : "ghost"} onClick={() => { setOpen(r); setAction(""); setOutcome("actioned"); setHide(true); }}>{r.status === "open" ? "Review" : "View"}</Button> },
  ];

  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "open", label: "Open" }, { value: "actioned", label: "Actioned" }, { value: "dismissed", label: "Dismissed" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <Select value={targetType} onChange={(e) => { setTargetType(e.target.value); setPage(1); }} className="sm:w-48" aria-label="Target type">
        <option value="">All targets</option><option value="user">Users</option><option value="post">Posts</option><option value="comment">Comments</option>
      </Select>
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(r) => r._id} onPage={setPage} empty={{ title: status === "open" ? "No open reports" : "Nothing here" }} />
      <Modal open={!!open} onClose={() => setOpen(null)} title={`Report · ${humanize(open?.reason)}`} description={open ? `${open.targetType} by ${open.targetUser?.username ?? "unknown"} · reported by ${open.reporter?.username ?? "—"} ${ago(open.createdAt)}` : undefined}
        footer={open?.status === "open" ? <Button loading={busy} onClick={submit}>Close report</Button> : undefined}>
        {open && (
          <div className="space-y-4 text-sm">
            {open.target?.content && <blockquote className="rounded-lg border-l-2 border-warning bg-surface-2 p-3 whitespace-pre-wrap text-text-2">{open.target.content}</blockquote>}
            {open.details && <div><div className="label-caps mb-1">Reporter&apos;s details</div><p className="text-text-2">{open.details}</p></div>}
            <div className="flex flex-wrap gap-3 text-xs">
              {open.targetUser && <Link href={`/admin/players/${open.targetUser._id}`} className="text-accent hover:underline">Open user ({open.targetUser.status}) to suspend or ban</Link>}
              {open.targetType === "post" && <Link href={`/app/community?post=${open.targetId}`} className="text-accent hover:underline">View post</Link>}
            </div>
            {open.status === "open" ? (
              <>
                <Field label="Outcome">
                  <Select value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)}>
                    <option value="actioned">Actioned (violation confirmed)</option>
                    <option value="dismissed">Dismissed (no violation)</option>
                  </Select>
                </Field>
                {outcome === "actioned" && open.targetType === "post" && (
                  <label className="flex items-center gap-2 text-text-2"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="accent-[var(--accent)]" />Hide this post from the community</label>
                )}
                <Field label="Action taken" required hint="Recorded in the audit log. Other open reports on the same target close with this outcome."><Textarea rows={2} value={action} onChange={(e) => setAction(e.target.value)} maxLength={500} /></Field>
              </>
            ) : <p className="text-text-2">{humanize(open.status)}: {open.actionTaken} {open.reviewedBy && `(${open.reviewedBy.username})`}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <>
      <PageHeader title="Reports" subtitle="User reports about players, posts and comments." />
      <PermissionGate perm="community.moderate"><Reports /></PermissionGate>
    </>
  );
}
