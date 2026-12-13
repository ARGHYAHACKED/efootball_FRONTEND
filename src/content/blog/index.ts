import { ORGANIZER_POSTS } from "./posts-organizers";
import { RANKING_POSTS } from "./posts-rankings";
import { TIPS_POSTS } from "./posts-tips";
import { TOURNAMENT_POSTS } from "./posts-tournaments";
import type { BlogPost } from "./types";

export type { BlogPost, BlogCategory } from "./types";

export const POSTS: BlogPost[] = [...TOURNAMENT_POSTS, ...RANKING_POSTS, ...TIPS_POSTS, ...ORGANIZER_POSTS];

export const CATEGORIES = ["Tournaments", "Rankings", "Guides", "Tips & tactics", "Organizers", "Community"] as const;

export function getPost(slug: string) {
  return POSTS.find((p) => p.slug === slug);
}

export function readMinutes(p: BlogPost) {
  return Math.max(2, Math.round(p.body.split(/\s+/).length / 220));
}

/** Same category first, then posts sharing keywords. */
export function relatedPosts(p: BlogPost, pool: BlogPost[] = POSTS, n = 3) {
  const words = new Set(p.keywords.join(" ").toLowerCase().split(/\W+/).filter((w) => w.length > 3 && w !== "efootball"));
  return pool.filter((o) => o.slug !== p.slug)
    .map((o) => ({ o, score: (o.category === p.category ? 3 : 0) + o.keywords.join(" ").toLowerCase().split(/\W+/).filter((w) => words.has(w)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.o);
}

export function formatPostDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
