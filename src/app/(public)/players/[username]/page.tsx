import type { Metadata } from "next";
import { jsonLd, plainText, publicApi, SITE_URL } from "@/lib/site";
import { PLATFORM_LABEL } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { PlayerClient } from "./player-client";

type Props = { params: Promise<{ username: string }> };

async function load(raw: string) {
  const username = decodeURIComponent(raw);
  return /^[\w.-]{2,40}$/.test(username) ? publicApi<Profile>(`/profiles/${encodeURIComponent(username)}`) : null;
}

function describe(p: Profile) {
  const where = [p.city, p.state].filter(Boolean).join(", ");
  const bits = [
    `${p.username} is an eFootball player${where ? ` from ${where}` : " in India"}${p.platform && PLATFORM_LABEL[p.platform] ? ` on ${PLATFORM_LABEL[p.platform]}` : ""}`,
    `ELO ${p.elo}${p.rank ? `, ranked No. ${p.rank} in India` : ""}`,
    p.totals?.played ? `${p.totals.played} verified matches` : "",
  ].filter(Boolean).join(". ");
  return plainText(`${bits}. ${p.bio ?? ""}`, 240);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const p = await load(username);
  if (!p) return { title: "Player", robots: { index: false } };
  const description = describe(p);
  const url = `/players/${encodeURIComponent(p.username)}`;
  return {
    title: `${p.username} · eFootball player`,
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", title: `${p.username} · eFootball player`, description, url, ...(p.avatarUrl ? { images: [p.avatarUrl] } : {}) },
    twitter: { card: "summary", title: p.username, description },
  };
}

export default async function PublicPlayerPage({ params }: Props) {
  const { username } = await params;
  const p = await load(username);
  const ld = p && {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}/players/${encodeURIComponent(p.username)}`,
    mainEntity: {
      "@type": "Person",
      alternateName: p.username,
      description: describe(p),
      ...(p.avatarUrl ? { image: p.avatarUrl } : {}),
      interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/FollowAction", userInteractionCount: p.followersCount ?? 0 },
    },
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />}
      <PlayerClient />
    </>
  );
}
