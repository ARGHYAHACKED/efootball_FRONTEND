"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { errorMessage, post, qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FORMAT_LABEL, date, inr } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { payWithRazorpay, type CheckoutOrder } from "@/lib/razorpay";
import type { Registration, Tournament } from "@/lib/types";
import { DataTable, PageHeader, Tabs, type Column } from "@/components/ui/data";
import { Badge, Button, ButtonLink, StatusBadge } from "@/components/ui/primitives";

type Filter = "" | "confirmed" | "pending_payment" | "cancelled";

export default function MyTournamentsPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<Filter>("");
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<string | null>(null);
  const data = useApi<Paginated<Registration>>(`/registrations/mine${qs({ status, page, limit: 20 })}`);

  const pay = async (r: Registration) => {
    setPaying(r._id);
    try {
      const order = await post<CheckoutOrder>(`/registrations/${r._id}/pay`);
      await payWithRazorpay(order, { email: user?.email, name: user?.username });
      toast.success("Payment received. Confirming your slot…");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPaying(null);
      void data.reload();
    }
  };

  const columns: Column<Registration>[] = [
    {
      key: "t", header: "Tournament", cell: (r) => {
        const t = r.tournament as Tournament;
        return (
          <Link href={`/app/tournaments/${t._id}`} className="block hover:text-accent">
            <span className="block font-medium text-text">{t.name}</span>
            <span className="block text-xs text-text-3">{FORMAT_LABEL[t.format]} · {r.teamName ?? r.displayName}</span>
          </Link>
        );
      },
    },
    { key: "date", header: "Starts", sortValue: (r) => +new Date((r.tournament as Tournament).startDate), cell: (r) => date((r.tournament as Tournament).startDate) },
    { key: "fee", header: "Entry", cell: (r) => ((r.tournament as Tournament).entryFee ? inr((r.tournament as Tournament).entryFee) : "Free") },
    { key: "tstatus", header: "Tournament", cell: (r) => <StatusBadge status={(r.tournament as Tournament).status} /> },
    { key: "reg", header: "Registration", cell: (r) => <StatusBadge status={r.status} /> },
    {
      key: "result", header: "Result", cell: (r) => r.finalPlacement ? <Badge tone={r.finalPlacement === 1 ? "accent" : "info"}>#{r.finalPlacement}</Badge> : r.eliminated ? <span className="text-xs text-text-3">Eliminated</span> : <span className="text-xs text-text-3">—</span>,
    },
    {
      key: "act", header: "", cell: (r) => r.status === "pending_payment" && (r.tournament as Tournament).status === "registration_open"
        ? <Button size="sm" loading={paying === r._id} onClick={() => pay(r)}>Pay now</Button>
        : <ButtonLink href={`/app/tournaments/${(r.tournament as Tournament)._id}`} size="sm" variant="ghost">View</ButtonLink>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="My tournaments" subtitle="Registrations, payment status and final placements." actions={<ButtonLink href="/app/tournaments" icon={<Trophy className="size-4" />}>Find tournaments</ButtonLink>} />
      <Tabs<Filter> tabs={[{ value: "", label: "All" }, { value: "confirmed", label: "Confirmed" }, { value: "pending_payment", label: "Awaiting payment" }, { value: "cancelled", label: "Cancelled" }]} value={status} onChange={(s) => { setStatus(s); setPage(1); }} />
      <DataTable
        data={data.data}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        columns={columns}
        rowKey={(r) => r._id}
        onPage={setPage}
        empty={{ title: "No registrations yet", description: "Tournaments you enter show up here.", action: <ButtonLink href="/app/tournaments">Browse tournaments</ButtonLink> }}
      />
    </div>
  );
}
