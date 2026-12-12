"use client";

import { Swords } from "lucide-react";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import type { Match } from "@/lib/types";
import { PageHeader, Pagination, SegmentedControl, Tabs } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { ButtonLink, Card, Skeleton } from "@/components/ui/primitives";
import { MatchRow } from "@/components/domain/cards";

type Status = "" | "awaiting_result" | "pending_confirmation" | "disputed" | "confirmed";

export default function MyMatchesPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<Status>("");
  const [category, setCategory] = useState<"" | "casual" | "competitive" | "tournament">("");
  const [page, setPage] = useState(1);
  const data = useApi<Paginated<Match>>(`/matches${qs({ status, category, page, limit: 20 })}`);

  return (
    <div className="space-y-5">
      <PageHeader title="My matches" subtitle="Every room and tournament match you've played, with result status." />
      <Tabs<Status>
        tabs={[
          { value: "", label: "All" },
          { value: "awaiting_result", label: "Needs result" },
          { value: "pending_confirmation", label: "Awaiting confirmation" },
          { value: "disputed", label: "Disputed" },
          { value: "confirmed", label: "Confirmed" },
        ]}
        value={status}
        onChange={(s) => { setStatus(s); setPage(1); }}
      />
      <SegmentedControl
        options={[{ value: "", label: "All types" }, { value: "competitive", label: "Ranked" }, { value: "tournament", label: "Tournament" }, { value: "casual", label: "Casual" }]}
        value={category}
        onChange={(c) => { setCategory(c); setPage(1); }}
      />
      {data.error && !data.data ? <ErrorState error={data.error} onRetry={data.reload} /> : !data.data ? <Skeleton className="h-96" /> :
        data.data.items.length === 0 ? (
          <EmptyState icon={<Swords className="size-6" />} title="No matches here" description="Join a room or enter a tournament to play." action={<ButtonLink href="/app/rooms">Find a match</ButtonLink>} />
        ) : (
          <>
            <Card padded={false} className="p-1">{data.data.items.map((m) => <MatchRow key={m._id} m={m} me={user?.id} href={`/app/matches/${m._id}`} />)}</Card>
            <Pagination page={data.data.page} pages={data.data.pages} total={data.data.total} onPage={setPage} />
          </>
        )}
    </div>
  );
}
