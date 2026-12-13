import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { formatPostDate, POSTS, readMinutes, relatedPosts } from "@/content/blog";
import { findPost, listPosts } from "@/content/blog/source";
import { headingsOf, Markdown, slugifyHeading } from "@/components/blog/markdown";
import { ButtonLink } from "@/components/ui/primitives";
import { jsonLd, SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await findPost((await params).slug);
  if (!p) return { title: "Post not found", robots: { index: false } };
  const url = `/blog/${p.slug}`;
  return {
    title: p.title,
    description: p.description,
    keywords: p.keywords,
    alternates: { canonical: url },
    openGraph: { type: "article", title: p.title, description: p.description, url, publishedTime: p.date, section: p.category, tags: p.keywords, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const p = await findPost((await params).slug);
  if (!p) notFound();
  const url = `${SITE_URL}/blog/${p.slug}`;
  const toc = headingsOf(p.body);
  const related = relatedPosts(p, await listPosts());
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      keywords: p.keywords.join(", "),
      articleSection: p.category,
      datePublished: p.date,
      dateModified: p.updated ?? p.date,
      inLanguage: "en-IN",
      url,
      mainEntityOfPage: url,
      image: `${SITE_URL}/opengraph-image`,
      author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      publisher: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: p.title, item: url },
      ],
    },
    ...(p.faq?.length
      ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-text-3">
        <Link href="/" className="hover:text-accent">Home</Link><span>/</span>
        <Link href="/blog" className="hover:text-accent">Blog</Link><span>/</span>
        <span className="truncate text-text-2">{p.category}</span>
      </nav>

      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0 max-w-3xl">
          <div className="label-caps text-accent">{p.category}</div>
          <h1 className="mt-3 font-display text-4xl font-bold leading-[1.08] text-text sm:text-5xl">{p.title}</h1>
          <p className="mt-4 text-lg text-text-2">{p.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-4 border-b border-line pb-6 text-sm text-text-3">
            <span>By the {SITE_NAME} team</span>
            <time dateTime={p.date}>{formatPostDate(p.date)}</time>
            <span className="inline-flex items-center gap-1"><Clock className="size-4" />{readMinutes(p)} min read</span>
          </div>

          <div className="mt-8"><Markdown source={p.body} /></div>

          {p.faq?.length ? (
            <section className="mt-14">
              <h2 className="font-display text-[28px] font-bold text-text">Frequently asked questions</h2>
              <div className="mt-5 space-y-3">
                {p.faq.map((f) => (
                  <details key={f.q} className="card group p-5">
                    <summary className="cursor-pointer list-none font-semibold text-text marker:hidden">{f.q}</summary>
                    <p className="mt-3 text-text-2">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="card mt-14 p-8 text-center">
            <h2 className="font-display text-2xl font-bold text-text">Play real opponents. Prove the score.</h2>
            <p className="mx-auto mt-2 max-w-lg text-text-2">Join India&apos;s eFootball community: ranked matches, verified results and organised tournaments. Free to join.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/register">Join free</ButtonLink>
              <ButtonLink href="/tournaments" variant="ghost">Browse tournaments</ButtonLink>
            </div>
          </section>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            {toc.length > 1 && (
              <nav aria-label="On this page">
                <div className="label-caps mb-3">On this page</div>
                <ul className="space-y-2 border-l border-line text-sm">
                  {toc.map((h) => <li key={h}><a href={`#${slugifyHeading(h)}`} className="-ml-px block border-l border-transparent pl-4 text-text-3 hover:border-accent hover:text-text">{h}</a></li>)}
                </ul>
              </nav>
            )}
          </div>
        </aside>
      </div>

      <section className="mt-16 border-t border-line pt-10">
        <h2 className="font-display text-2xl font-bold text-text">Keep reading</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {related.map((r) => (
            <Link key={r.slug} href={`/blog/${r.slug}`} className="card card-hover p-6">
              <div className="label-caps text-accent">{r.category}</div>
              <h3 className="mt-2 font-semibold leading-snug text-text">{r.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm text-text-2">{r.description}</p>
            </Link>
          ))}
        </div>
        <Link href="/blog" className="mt-8 inline-flex items-center gap-2 text-sm text-text-2 hover:text-accent"><ArrowLeft className="size-4" />All guides</Link>
      </section>
    </div>
  );
}
