import type { Metadata } from "next";
import { jsonLd, plainText, publicApi, SITE_NAME, SITE_URL } from "@/lib/site";
import { FORMAT_LABEL, inr, PLATFORM_LABEL } from "@/lib/format";
import type { Tournament } from "@/lib/types";
import { TournamentClient } from "./tournament-client";

type Props = { params: Promise<{ id: string }> };


function describe(t: Tournament) {
  const bits = [
    `${FORMAT_LABEL[t.format] ?? t.format} eFootball tournament`,
    PLATFORM_LABEL[t.platform] ? `on ${PLATFORM_LABEL[t.platform]}` : "",
    `for up to ${t.maxParticipants} players`,
    t.startDate ? `starting ${new Date(t.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}` : "",
  ].filter(Boolean).join(" ");
  const fee = t.entryFee > 0 ? `Entry ${inr(t.entryFee)}.` : "Free entry.";
  const prize = t.prizePool > 0 ? ` Prize pool ${inr(t.prizePool)}.` : "";
  return plainText(`${bits}. ${fee}${prize} ${t.description ?? ""}`, 300);
}

async function load(id: string) {
  return /^[a-f\d]{24}$/i.test(id) ? publicApi<Tournament>(`/tournaments/${id}`) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const t = await load(id);
  if (!t) return { title: "Tournament", robots: { index: false } };
  const description = describe(t);
  return {
    title: `${t.name} · eFootball tournament`,
    description,
    alternates: { canonical: `/tournaments/${id}` },
    openGraph: { type: "website", title: t.name, description, url: `/tournaments/${id}`, ...(t.bannerUrl ? { images: [t.bannerUrl] } : {}) },
    twitter: { card: "summary_large_image", title: t.name, description },
  };
}

const EVENT_STATUS: Record<string, string> = { cancelled: "https://schema.org/EventCancelled" };

export default async function PublicTournamentPage({ params }: Props) {
  const { id } = await params;
  const t = await load(id);
  const organizer = t && typeof t.organizer === "object" ? t.organizer.username : undefined;
  const ld = t && {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: t.name,
    description: describe(t),
    url: `${SITE_URL}/tournaments/${id}`,
    sport: "eFootball (video game football)",
    startDate: t.startDate,
    eventStatus: EVENT_STATUS[t.status] ?? "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_URL}/tournaments/${id}` },
    maximumAttendeeCapacity: t.maxParticipants,
    ...(t.bannerUrl ? { image: [t.bannerUrl] } : {}),
    organizer: { "@type": "Organization", name: organizer ? `${organizer} on ${SITE_NAME}` : SITE_NAME, url: SITE_URL },
    offers: {
      "@type": "Offer",
      price: (t.entryFee / 100).toFixed(2),
      priceCurrency: "INR",
      url: `${SITE_URL}/tournaments/${id}`,
      availability: t.status === "registration_open" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      validThrough: t.registrationDeadline,
    },
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />}
      <TournamentClient />
    </>
  );
}
