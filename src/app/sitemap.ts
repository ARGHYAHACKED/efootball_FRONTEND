import type { MetadataRoute } from "next";
import type { Paginated } from "@kickoff/shared";
import { publicApi, SITE_URL } from "@/lib/site";
import { listPosts } from "@/content/blog/source";

interface T { _id: string; status: string; startDate?: string; createdAt?: string }
interface P { username: string }

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/tournaments`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/leaderboard`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/players`, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.8 },
  ];
  const [tournaments, players, posts] = await Promise.all([
    publicApi<Paginated<T>>("/tournaments?limit=100"),
    publicApi<Paginated<P>>("/profiles?limit=100"),
    listPosts(),
  ]);
  for (const b of posts) {
    pages.push({ url: `${SITE_URL}/blog/${b.slug}`, lastModified: b.updated ?? b.date, changeFrequency: "monthly", priority: 0.7 });
  }
  for (const t of tournaments?.items ?? []) {
    pages.push({ url: `${SITE_URL}/tournaments/${t._id}`, lastModified: t.startDate ?? t.createdAt, changeFrequency: "daily", priority: 0.8 });
  }
  for (const p of players?.items ?? []) {
    pages.push({ url: `${SITE_URL}/players/${encodeURIComponent(p.username)}`, changeFrequency: "weekly", priority: 0.4 });
  }
  return pages;
}
