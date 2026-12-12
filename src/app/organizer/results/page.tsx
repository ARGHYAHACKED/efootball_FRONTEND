"use client";

import { PageHeader } from "@/components/ui/data";
import { OrgMatches } from "@/components/views/org-matches";

export default function OrganizerResultsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Results" subtitle="Resolve disputes, verify pending scores, or record a verified result directly." />
      <OrgMatches statuses={[
        { value: "disputed", label: "Disputed" },
        { value: "pending_confirmation", label: "Pending confirmation" },
        { value: "awaiting_result", label: "No result yet" },
        { value: "confirmed", label: "Confirmed" },
      ]} />
    </div>
  );
}
