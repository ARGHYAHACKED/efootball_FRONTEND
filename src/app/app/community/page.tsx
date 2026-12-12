"use client";

import { MessagesSquare } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { get, qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { POST_CATEGORY_LABEL } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { Post } from "@/lib/types";
import { PageHeader, SearchInput, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Button, Select, Skeleton } from "@/components/ui/primitives";
import { Composer, PostCard } from "@/components/domain/post";

type Scope = "all" | "following" | "mine";

export default function CommunityPage() {
  const { user, hasRole } = useAuth();
  const focusId = useSearchParams().get("post");
  const [scope, setScope] = useState<Scope>("all");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Post[]>([]);
  const [focused, setFocused] = useState<Post | null>(null);
  const q = useDebounced(search);
  const feed = useApi<Paginated<Post>>(`/community/posts${qs({ scope, category, search: q, page, limit: 15 })}`);
  const isMod = Boolean(user && (user.role === "super_admin" || (user.role === "admin" && user.permissions.includes("community.moderate"))));

  useEffect(() => {
    if (!feed.data) return;
    setItems((prev) => (feed.data!.page === 1 ? feed.data!.items : [...prev, ...feed.data!.items.filter((p) => !prev.some((x) => x._id === p._id))]));
  }, [feed.data]);
  useEffect(() => {
    if (!focusId) return;
    get<Post>(`/community/posts/${focusId}`).then(setFocused).catch(() => setFocused(null));
  }, [focusId]);

  const resetTo = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Community" subtitle="Find opponents, share results, recruit teammates and follow tournament news." />
      {focused && (
        <div>
          <div className="label-caps mb-2">Linked post</div>
          <PostCard p={focused} canModerate={isMod} onRemoved={() => setFocused(null)} />
        </div>
      )}
      <Composer allowAnnouncement={hasRole("organizer")} onPosted={(p) => setItems((i) => [p, ...i])} />
      <Tabs<Scope> tabs={[{ value: "all", label: "Everyone" }, { value: "following", label: "Following" }, { value: "mine", label: "My posts" }]} value={scope} onChange={(s) => resetTo(() => setScope(s))} />
      <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
        <SearchInput value={search} onChange={(v) => resetTo(() => setSearch(v))} placeholder="Search posts" />
        <Select value={category} onChange={(e) => resetTo(() => setCategory(e.target.value))} aria-label="Category">
          <option value="">All categories</option>
          {Object.entries(POST_CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </div>
      {feed.error && !feed.data ? <ErrorState error={feed.error} onRetry={feed.reload} /> : !feed.data && items.length === 0 ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={<MessagesSquare className="size-6" />} title={scope === "following" ? "Nothing from people you follow yet" : "No posts yet"} description={scope === "following" ? "Follow players and organizers to fill this feed." : "Start the conversation."} />
      ) : (
        <div className="space-y-3">
          {items.map((p) => (
            <PostCard
              key={p._id}
              p={p}
              canModerate={isMod}
              onRemoved={(id) => setItems((i) => i.filter((x) => x._id !== id))}
              onUpdated={(np) => setItems((i) => i.map((x) => (x._id === np._id ? np : x)))}
            />
          ))}
          {feed.data && feed.data.page < feed.data.pages && (
            <div className="flex justify-center pt-2"><Button variant="outline" loading={feed.loading} onClick={() => setPage((p) => p + 1)}>Load more</Button></div>
          )}
        </div>
      )}
    </div>
  );
}
