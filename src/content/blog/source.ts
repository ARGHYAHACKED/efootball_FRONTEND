import { cacheLife } from "next/cache";
import { POSTS as BUILT_IN } from "./index";
import type { BlogPost } from "./types";

const BACKEND = (process.env.BACKEND_URL || "http://localhost:4000").trim().replace(/\/$/, "");

interface ApiPost {
  slug: string;
  title: string;
  description: string;
  keywords?: string[];
  category: BlogPost["category"];
  body?: string;
  faq?: { q: string; a: string }[];
  publishedAt?: string;
  updatedAt?: string;
}

export type LivePost = BlogPost & { updated?: string };

const toPost = (p: ApiPost): LivePost => ({
  slug: p.slug,
  title: p.title,
  description: p.description,
  keywords: p.keywords ?? [],
  category: p.category,
  body: p.body ?? "",
  faq: p.faq?.length ? p.faq : undefined,
  date: (p.publishedAt ?? p.updatedAt ?? new Date().toISOString()).slice(0, 10),
  updated: p.updatedAt?.slice(0, 10),
});

/** "missing" = the backend answered 404; "offline" = no answer (asleep, network). */
async function fetchJson<T>(path: string): Promise<{ ok: true; data: T } | { ok: false; reason: "missing" | "offline" }> {
  try {
    const res = await fetch(`${BACKEND}/api/v1${path}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000) });
    if (res.status === 404) return { ok: false, reason: "missing" };
    if (!res.ok) return { ok: false, reason: "offline" };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, reason: "offline" };
  }
}

/** Published posts (without bodies), newest first. Falls back to the built-in articles if the API is unreachable. */
export async function listPosts(): Promise<LivePost[]> {
  "use cache";
  cacheLife("minutes");
  const r = await fetchJson<ApiPost[]>("/blog/posts");
  if (r.ok && Array.isArray(r.data) && r.data.length) return r.data.map(toPost);
  return BUILT_IN;
}

/** One published post. undefined = not found. */
export async function findPost(slug: string): Promise<LivePost | undefined> {
  "use cache";
  cacheLife("minutes");
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return undefined;
  const r = await fetchJson<ApiPost>(`/blog/posts/${slug}`);
  if (r.ok) return toPost(r.data);
  // Only use the built-in copy when the API could not be reached; a 404 means it was removed or unpublished.
  return r.reason === "offline" ? BUILT_IN.find((p) => p.slug === slug) : undefined;
}
