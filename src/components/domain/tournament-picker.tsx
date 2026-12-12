"use client";

import type { Paginated } from "@kickoff/shared";
import { useApi } from "@/lib/hooks";
import type { Tournament } from "@/lib/types";
import { Select } from "@/components/ui/primitives";

/** Select among tournaments the current organizer manages. */
export function TournamentPicker({ value, onChange, allowAll = true, className, filter }: {
  value: string; onChange: (id: string) => void; allowAll?: boolean; className?: string; filter?: (t: Tournament) => boolean;
}) {
  const list = useApi<Paginated<Tournament>>("/tournaments/managed?limit=100");
  const items = (list.data?.items ?? []).filter(filter ?? (() => true));
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-label="Tournament" disabled={!list.data}>
      {allowAll ? <option value="">All tournaments</option> : <option value="">{list.data ? (items.length ? "Select a tournament" : "No tournaments available") : "Loading…"}</option>}
      {items.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
    </Select>
  );
}
