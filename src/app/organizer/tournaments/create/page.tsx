"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { post } from "@/lib/api";
import type { Tournament } from "@/lib/types";
import { PageHeader } from "@/components/ui/data";
import { TournamentForm } from "@/components/domain/tournament-form";

export default function CreateTournamentPage() {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New tournament" subtitle="Saved as a draft. Submit it for approval when you're ready to open registration." />
      <TournamentForm
        submitLabel="Save draft"
        onSubmit={async (body) => {
          const t = await post<Tournament>("/tournaments", body);
          toast.success("Draft saved");
          router.push(`/organizer/tournaments/${t._id}`);
        }}
      />
    </div>
  );
}
