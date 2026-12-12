"use client";

import { Eye, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { del, errorMessage, post, qs } from "@/lib/api";
import { POST_CATEGORY_LABEL, ago } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Post } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, Tabs, type Column } from "@/components/ui/data";
import { ConfirmDialog } from "@/components/ui/feedback";
import { Badge, Button } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

function Moderation() {
  const [hidden, setHidden] = useState<"" | "true" | "false">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<{ post: Post; action: "hide" | "unhide" | "delete" } | null>(null);
  const q = useDebounced(search);
  const data = useApi<Paginated<Post>>(`/community/moderation/posts${qs({ hidden, search: q, page })}`);
  const columns: Column<Post>[] = [
    { key: "a", header: "Author", cell: (p) => <span className="text-text">{p.author?.username}</span> },
    { key: "c", header: "Post", cell: (p) => <span className="line-clamp-2 max-w-md text-text-2">{p.content}</span> },
    { key: "cat", header: "Category", hideOnMobile: true, cell: (p) => <Badge>{POST_CATEGORY_LABEL[p.category]}</Badge> },
    { key: "e", header: "Engagement", hideOnMobile: true, cell: (p) => <span className="tabular text-xs">{p.likesCount} likes · {p.commentsCount} comments</span> },
    { key: "s", header: "Visibility", cell: (p) => (p.hidden ? <Badge tone="danger">Hidden</Badge> : <Badge tone="success">Visible</Badge>) },
    { key: "d", header: "Posted", sortValue: (p) => +new Date(p.createdAt), cell: (p) => ago(p.createdAt) },
    {
      key: "x", header: "", cell: (p) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={p.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} onClick={() => setTarget({ post: p, action: p.hidden ? "unhide" : "hide" })}>{p.hidden ? "Unhide" : "Hide"}</Button>
          <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} aria-label="Delete post" onClick={() => setTarget({ post: p, action: "delete" })} />
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={[{ value: "" as const, label: "All posts" }, { value: "false" as const, label: "Visible" }, { value: "true" as const, label: "Hidden" }]} value={hidden} onChange={(h) => { setHidden(h); setPage(1); }} />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search post content" className="sm:max-w-sm" />
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(p) => p._id} onPage={setPage} empty={{ title: "No posts" }} />
      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.action === "delete" ? "Delete this post permanently?" : target?.action === "hide" ? "Hide this post?" : "Make this post visible again?"}
        description={target ? `“${target.post.content.slice(0, 120)}${target.post.content.length > 120 ? "…" : ""}”` : undefined}
        confirmLabel={target?.action === "delete" ? "Delete" : target?.action === "hide" ? "Hide post" : "Unhide"}
        danger={target?.action !== "unhide"}
        requireReason={target?.action !== "unhide"}
        reasonLabel="Moderation reason (audited)"
        onConfirm={async (reason) => {
          try {
            if (target!.action === "delete") await del(`/community/posts/${target!.post._id}`);
            else await post(`/community/posts/${target!.post._id}/moderate`, { hidden: target!.action === "hide", reason: reason || undefined });
            toast.success("Done");
            void data.reload();
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
    </div>
  );
}

export default function AdminCommunityPage() {
  return (
    <>
      <PageHeader title="Community moderation" subtitle="Hide or remove posts that break the rules. All actions are audited." />
      <PermissionGate perm="community.moderate"><Moderation /></PermissionGate>
    </>
  );
}
