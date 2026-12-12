"use client";

import { PageHeader } from "@/components/ui/data";
import { OrgMatches } from "@/components/views/org-matches";

export default function OrganizerMatchesPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Match schedule" subtitle="All fixtures in your tournaments. Schedule kick-off times from a tournament's bracket tab." />
      <OrgMatches statuses={[
        { value: "", label: "All" },
        { value: "awaiting_result", label: "To be played" },
        { value: "pending_confirmation", label: "Awaiting confirmation" },
        { value: "confirmed", label: "Completed" },
      ]} />
    </div>
  );
}
