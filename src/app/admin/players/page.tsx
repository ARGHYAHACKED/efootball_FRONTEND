"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Paginated } from "@kickoff/shared";
import { qs } from "@/lib/api";
import { ago, date } from "@/lib/format";
import { useApi, useDebounced } from "@/lib/hooks";
import type { RecordStats } from "@/lib/types";
import { DataTable, PageHeader, SearchInput, type Column } from "@/components/ui/data";
import { Avatar, Badge, Select, StatusBadge } from "@/components/ui/primitives";
import { PermissionGate } from "@/components/shell/permission-gate";

interface UserRow {
  _id: string; email: string; username: string; role: string; status: string; emailVerified: boolean; lastLoginAt?: string; createdAt: string;
  profile?: { state?: string; elo: number; competitive?: RecordStats; casual?: RecordStats };
}

function Players() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("player");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const data = useApi<Paginated<UserRow>>(`/admin/users${qs({ search: q, role, status, page, limit: 25 })}`);

  const columns: Column<UserRow>[] = [
    { key: "u", header: "User", cell: (u) => <span className="flex items-center gap-3"><Avatar name={u.username} size={30} /><span><span className="block font-medium text-text">{u.username}</span><span className="block text-xs text-text-3">{u.email}</span></span></span> },
    { key: "role", header: "Role", cell: (u) => <Badge tone={u.role === "player" ? "neutral" : "info"}>{u.role.replace("_", " ")}</Badge> },
    { key: "status", header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
    { key: "elo", header: "ELO", sortValue: (u) => u.profile?.elo ?? 0, cell: (u) => <span className="tabular">{u.profile?.elo ?? "—"}</span> },
    { key: "games", header: "Games", hideOnMobile: true, sortValue: (u) => (u.profile?.competitive?.played ?? 0) + (u.profile?.casual?.played ?? 0), cell: (u) => <span className="tabular">{(u.profile?.competitive?.played ?? 0) + (u.profile?.casual?.played ?? 0)}</span> },
    { key: "state", header: "State", hideOnMobile: true, cell: (u) => u.profile?.state ?? "—" },
    { key: "seen", header: "Last login", sortValue: (u) => +new Date(u.lastLoginAt ?? 0), cell: (u) => (u.lastLoginAt ? ago(u.lastLoginAt) : "Never") },
    { key: "joined", header: "Joined", hideOnMobile: true, sortValue: (u) => +new Date(u.createdAt), cell: (u) => date(u.createdAt) },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_180px_180px]">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search username or email" />
        <Select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role">
          <option value="">All roles</option>
          <option value="player">Players</option>
          <option value="organizer">Organizers</option>
          <option value="admin">Admins</option>
          <option value="super_admin">Super admins</option>
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </Select>
      </div>
      <DataTable data={data.data} loading={data.loading} error={data.error} onRetry={data.reload} columns={columns} rowKey={(u) => u._id} onPage={setPage} onRowClick={(u) => router.push(`/admin/players/${u._id}`)} empty={{ title: "No users match" }} />
    </div>
  );
}

export default function AdminPlayersPage() {
  return (
    <>
      <PageHeader title="Players" subtitle="Search accounts, review history and apply restrictions." />
      <PermissionGate perm="users.manage"><Players /></PermissionGate>
    </>
  );
}
