import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { CATEGORIES, formatPostDate, readMinutes } from "@/content/blog";
import { listPosts } from "@/content/blog/source";
import { jsonLd, SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "eFootball Blog: Tournament Guides, Rankings and Tips";
const DESC = "Guides for eFootball players in India: how tournaments work, ELO rankings, finding opponents, defending and attacking tips, formations and organising your own events.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ["eFootball blog", "eFootball guides", "eFootball tips", "eFootball tournament India", "eFootball news India"],
  alternates: { canonical: "/blog" },
  openGraph: { title: `${TITLE} · ${SITE_NAME}`, description: DESC, url: "/blog", images: ["/opengraph-image"] },
};

export default async function BlogIndex() {
  const POSTS = await listPosts();
  const pillar = POSTS.find((p) => p.slug === "efootball-tournaments-in-india-complete-guide") ?? POSTS[0];
  const featured = pillar;
  const rest = POSTS.filter((p) => p !== pillar);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${SITE_NAME} Blog`,
    url: `${SITE_URL}/blog`,
    description: DESC,
    inLanguage: "en-IN",
    publisher: { "@id": `${SITE_URL}/#org` },
    blogPost: POSTS.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE_URL}/blog/${p.slug}`, datePublished: p.date })),
  };
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <div className="label-caps mb-2">Blog</div>
      <h1 className="font-display text-4xl font-bold text-text sm:text-5xl">eFootball guides for players in India</h1>
      <p className="mt-4 max-w-2xl text-lg text-text-2">
        How eFootball tournaments work, how ELO rankings are calculated, how to find opponents and practical tips to win more matches.
      </p>

      <nav aria-label="Categories" className="mt-8 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <a key={c} href={`#${c.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-text-2 hover:border-accent/40 hover:text-accent">{c}</a>
        ))}
      </nav>

      <Link href={`/blog/${featured.slug}`} className="card card-hover mt-10 block p-8">
        <div className="label-caps text-accent">Start here · {featured.category}</div>
        <h2 className="mt-3 font-display text-3xl font-bold text-text">{featured.title}</h2>
        <p className="mt-3 max-w-3xl text-text-2">{featured.description}</p>
        <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent">Read the guide <ArrowRight className="size-4" /></span>
      </Link>

      {CATEGORIES.map((c) => {
        const posts = rest.filter((p) => p.category === c);
        if (!posts.length) return null;
        return (
          <section key={c} id={c.toLowerCase().replace(/[^a-z]+/g, "-")} className="mt-14 scroll-mt-24">
            <h2 className="font-display text-2xl font-bold text-text">{c}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="card card-hover flex flex-col p-6">
                  <h3 className="text-lg font-semibold leading-snug text-text">{p.title}</h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-text-2">{p.description}</p>
                  <div className="mt-4 flex items-center gap-3 text-xs text-text-3">
                    {p.body ? <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{readMinutes(p)} min read</span> : <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{p.category}</span>}
                    <span>{formatPostDate(p.date)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
