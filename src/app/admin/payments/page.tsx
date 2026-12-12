"use client";

import { PageHeader } from "@/components/ui/data";
import { PermissionGate } from "@/components/shell/permission-gate";
import { TransactionsTable } from "@/components/views/transactions-table";

export default function AdminPaymentsPage() {
  return (
    <>
      <PageHeader title="Transactions" subtitle="Entry-fee payments recorded from verified Razorpay callbacks and webhooks." />
      <PermissionGate perm="transactions.view"><TransactionsTable /></PermissionGate>
    </>
  );
}
