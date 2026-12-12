"use client";

import { Check, UserMinus, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { del, errorMessage, post } from "@/lib/api";
import { ago } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Profile } from "@/lib/types";
import { PageHeader, Pagination, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Button, ButtonLink, Card, Skeleton } from "@/components/ui/primitives";
import { PlayerRow } from "@/components/domain/cards";
import { PlayersDirectory } from "@/components/views/players-directory";

type Tab = "friends" | "requests" | "followers" | "following" | "find";
interface FriendRow { friendshipId: string; since: string; profile: Profile }
interface ReqRow { id: string; createdAt: string; profile?: Profile }

export default function FriendsPage() {
  const initial = useSearchParams().get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(initial ?? "friends");
  const [page, setPage] = useState(1);
  const friends = useApi<FriendRow[]>(tab === "friends" ? "/friends" : null);
  const requests = useApi<{ incoming: ReqRow[]; outgoing: ReqRow[] }>("/friends/requests");
  const follows = useApi<Paginated<Profile>>(tab === "followers" || tab === "following" ? `/friends/${tab}?page=${page}` : null);
  const [busy, setBusy] = useState<string | null>(null);

  const act = async (key: string, fn: () => Promise<unknown>, msg: string, after: () => unknown) => {
    setBusy(key);
    try {
      await fn();
      toast.success(msg);
      await after();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Friends" subtitle="Friends can invite each other to private rooms and compare ratings." />
      <Tabs<Tab>
        tabs={[
          { value: "friends", label: "Friends" },
          { value: "requests", label: "Requests", count: requests.data?.incoming.length || undefined },
          { value: "followers", label: "Followers" },
          { value: "following", label: "Following" },
          { value: "find", label: "Find players" },
        ]}
        value={tab}
        onChange={(t) => { setTab(t); setPage(1); }}
      />

      {tab === "friends" && (friends.error ? <ErrorState error={friends.error} onRetry={friends.reload} /> : !friends.data ? <Skeleton className="h-64" /> :
        friends.data.length === 0 ? <EmptyState icon={<Users className="size-6" />} title="No friends yet" description="Find players near your level and send a request." action={<Button onClick={() => setTab("find")}>Find players</Button>} /> : (
          <Card padded={false} className="p-1">
            {friends.data.map((f) => (
              <PlayerRow key={f.friendshipId} p={f.profile} href={`/players/${f.profile.username}`} right={
                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-text-3 sm:block">Friends {ago(f.since)}</span>
                  <span className="text-sm font-semibold tabular">{f.profile.elo}</span>
                  <Button size="sm" variant="ghost" loading={busy === f.friendshipId} icon={<UserMinus className="size-4" />} aria-label={`Remove ${f.profile.username}`}
                    onClick={() => act(f.friendshipId, () => del(`/friends/${f.friendshipId}`), "Friend removed", friends.reload)} />
                </div>
              } />
            ))}
          </Card>
        ))}

      {tab === "requests" && (requests.error ? <ErrorState error={requests.error} onRetry={requests.reload} /> : !requests.data ? <Skeleton className="h-64" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card padded={false}>
            <div className="border-b border-line px-4 py-3 text-sm font-semibold">Received</div>
            <div className="p-1">
              {requests.data.incoming.length === 0 ? <p className="p-4 text-sm text-text-3">No pending requests.</p> : requests.data.incoming.filter((r) => r.profile).map((r) => (
                <PlayerRow key={r.id} p={r.profile!} href={`/players/${r.profile!.username}`} right={
                  <div className="flex gap-1.5">
                    <Button size="sm" icon={<Check className="size-4" />} loading={busy === r.id} onClick={() => act(r.id, () => post(`/friends/${r.id}/accept`), "Request accepted", requests.reload)}>Accept</Button>
                    <Button size="sm" variant="ghost" icon={<X className="size-4" />} aria-label="Decline" onClick={() => act(r.id + "x", () => del(`/friends/${r.id}`), "Request declined", requests.reload)} />
                  </div>
                } />
              ))}
            </div>
          </Card>
          <Card padded={false}>
            <div className="border-b border-line px-4 py-3 text-sm font-semibold">Sent</div>
            <div className="p-1">
              {requests.data.outgoing.length === 0 ? <p className="p-4 text-sm text-text-3">No outgoing requests.</p> : requests.data.outgoing.filter((r) => r.profile).map((r) => (
                <PlayerRow key={r.id} p={r.profile!} href={`/players/${r.profile!.username}`} right={
                  <Button size="sm" variant="ghost" loading={busy === r.id} onClick={() => act(r.id, () => del(`/friends/${r.id}`), "Request cancelled", requests.reload)}>Cancel</Button>
                } />
              ))}
            </div>
          </Card>
        </div>
      ))}

      {(tab === "followers" || tab === "following") && (follows.error ? <ErrorState error={follows.error} onRetry={follows.reload} /> : !follows.data ? <Skeleton className="h-64" /> :
        follows.data.items.length === 0 ? (
          <EmptyState icon={<UserPlus className="size-6" />} title={tab === "followers" ? "No followers yet" : "You're not following anyone"} description={tab === "following" ? "Follow players to see their posts in your feed." : "Play and post to get noticed."} action={tab === "following" ? <ButtonLink href="/players">Browse players</ButtonLink> : undefined} />
        ) : (
          <>
            <Card padded={false} className="p-1">
              {follows.data.items.map((p) => (
                <PlayerRow key={p._id} p={p} href={`/players/${p.username}`} right={tab === "following" ? (
                  <Button size="sm" variant="ghost" loading={busy === p.user} onClick={() => act(p.user, () => del(`/friends/follow/${p.user}`), `Unfollowed ${p.username}`, follows.reload)}>Unfollow</Button>
                ) : <Link href={`/players/${p.username}`} className="text-xs text-accent hover:underline">View</Link>} />
              ))}
            </Card>
            <Pagination page={follows.data.page} pages={follows.data.pages} total={follows.data.total} onPage={setPage} />
          </>
        ))}

      {tab === "find" && <PlayersDirectory profileHref={(u) => `/players/${u}`} />}
    </div>
  );
}
