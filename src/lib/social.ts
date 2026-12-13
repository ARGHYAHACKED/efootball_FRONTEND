/** Official social profiles. Set the NEXT_PUBLIC_*_URL variables in Vercel; unset ones show as "coming soon". */
export type SocialKey = "instagram" | "facebook" | "youtube" | "discord";

export const SOCIAL_LINKS: { key: SocialKey; label: string; url: string | undefined }[] = [
  { key: "instagram", label: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || undefined },
  { key: "facebook", label: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() || undefined },
  { key: "youtube", label: "YouTube", url: process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() || undefined },
  { key: "discord", label: "Discord", url: process.env.NEXT_PUBLIC_DISCORD_URL?.trim() || undefined },
];

/** Profiles that are set, for the sameAs list in structured data. */
export const SOCIAL_URLS = SOCIAL_LINKS.map((s) => s.url).filter((u): u is string => Boolean(u));
