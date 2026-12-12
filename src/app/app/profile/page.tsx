"use client";

import { PlayerProfileView } from "@/components/views/player-profile";

export default function MyProfilePage() {
  return <PlayerProfileView self matchHref={(id) => `/app/matches/${id}`} />;
}
