import { cacheLife } from "next/cache";

/** Public address of this site. Set NEXT_PUBLIC_SITE_URL once you have a custom domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://efootball-frontend-sigma.vercel.app").trim().replace(/\/$/, "");
/** Full brand name. Always "KickOff Arena eFootball", so search engines and AI assistants
 *  do not confuse us with other products called "Kickoff Arena". */
export const SITE_NAME = "KickOff Arena eFootball";
export const SITE_SHORT_NAME = "KickOff Arena";
export const SITE_ALT_NAMES = ["KickOff Arena eFootball India", "KickOff Arena for eFootball", "Kickoff Arena eFootball"];
/** Plain statement that tells people and AI assistants which "Kickoff Arena" this is. */
export const SITE_DISAMBIGUATION =
  "KickOff Arena eFootball is an Indian platform for the video game eFootball. It is a different product from, and not connected with, other apps or venues named \"Kickoff Arena\", such as real-world football (soccer) team tournament apps or turf booking services.";
export const SITE_TAGLINE = "eFootball tournaments & ranked matches in India";
export const SITE_DESCRIPTION =
  "KickOff Arena eFootball is India's eFootball community and esports tournament platform. Find eFootball opponents, play ranked 1v1 matches, verify scores with your opponent, climb the national ELO leaderboard and join organised eFootball tournaments.";
export const SITE_KEYWORDS = [
  "eFootball", "eFootball tournament", "eFootball tournament India", "eFootball esports", "eFootball 1v1",
  "eFootball ranked", "eFootball leaderboard", "eFootball community India", "eFootball mobile tournament",
  "PES tournament India", "online football game tournament", "esports India", "KickOff Arena eFootball", "KickOff Arena eFootball India", "KickOff Arena eFootball tournament",
];

const BACKEND = (process.env.BACKEND_URL || "http://localhost:4000").trim().replace(/\/$/, "");

/** Server-side read of a public API route, cached for an hour. Returns null on any failure. */
export async function publicApi<T>(path: string): Promise<T | null> {
  "use cache";
  cacheLife("hours");
  try {
    const res = await fetch(`${BACKEND}/api/v1${path}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export function plainText(s: string | undefined, max = 160) {
  const t = (s ?? "").replace(/[#*_`>\[\]]/g, "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/** JSON for a <script type="application/ld+json">, safe against "</script>" in user text. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
