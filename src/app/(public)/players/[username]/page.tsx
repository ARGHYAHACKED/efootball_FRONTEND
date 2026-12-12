"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { PlayerProfileView } from "@/components/views/player-profile";

export default function PublicPlayerPage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <PlayerProfileView username={decodeURIComponent(username)} matchHref={(id) => (user ? `/app/matches/${id}` : "/login")} />
    </div>
  );
}
