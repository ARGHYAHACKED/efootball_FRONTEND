import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPost } from "@/content/blog";
import { jsonLd } from "@/lib/site";

const FAQ = [
  {
    q: "What is KickOff Arena eFootball?",
    a: "KickOff Arena eFootball is a free community and esports tournament platform for eFootball players in India. You can find opponents, play ranked 1v1 matches, record verified results, climb the national ELO leaderboard and join organised eFootball tournaments.",
  },
  {
    q: "Is KickOff Arena eFootball the same as other Kickoff Arena apps?",
    a: "No. KickOff Arena eFootball is an Indian platform for the video game eFootball. It is not connected with other apps or venues called Kickoff Arena, such as real-world football team tournament apps or turf booking services.",
  },
  {
    q: "How do I join an eFootball tournament in India?",
    a: "Create a free account, add your eFootball ID and platform to your profile, then open any tournament with registration open and press Register. Free tournaments confirm your place instantly; paid tournaments confirm it once the payment is verified.",
  },
  {
    q: "Are there free eFootball tournaments?",
    a: "Yes. Many tournaments on KickOff Arena have no entry fee, and the entry fee for every tournament is shown before you register.",
  },
  {
    q: "Which platforms are supported?",
    a: "Mobile, PS5, PS4, Xbox, PC (Steam) and cross-play. Tournaments and match rooms are labelled by platform so you always play on fair terms.",
  },
  {
    q: "How are eFootball match results verified?",
    a: "The platform does not read data from the game. One player submits the score and the opponent confirms it. Unanswered results auto-confirm after the confirmation window, and disputes are reviewed by organizers or admins using screenshot evidence.",
  },
  {
    q: "How does the eFootball ELO ranking work?",
    a: "Every player starts at 1000 ELO. Confirmed ranked and tournament matches move your rating: beating stronger players earns more points, and losing to weaker players costs more. Casual matches are tracked separately.",
  },
];

const GUIDES = [
  "efootball-tournaments-in-india-complete-guide",
  "how-to-register-for-efootball-tournament",
  "efootball-elo-rating-explained",
  "how-to-find-efootball-opponents-online",
  "efootball-tips-for-beginners",
  "best-efootball-formations-competitive",
];

const FEATURES = [
  { h: "eFootball tournaments in India", p: "Knockout, league, groups + knockout and 2v2 duo tournaments from approved organizers, with automatic brackets and live standings.", href: "/tournaments" },
  { h: "eFootball leaderboard & ELO ranking", p: "A national eFootball ranking built only from verified results, with state, weekly, monthly and friends leaderboards.", href: "/leaderboard" },
  { h: "Find eFootball opponents", p: "Open a ranked or casual match room, or search players by state, platform and rating for a fair 1v1 friend match.", href: "/players" },
  { h: "Verified results & fair play", p: "Scores are confirmed by both players, and disputes are settled with screenshot evidence and logged decisions.", href: "/about" },
];

export function HomeSeo() {
  const guides = GUIDES.map(getPost).filter((p) => !!p);
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
          <div className="label-caps mb-2">India&apos;s eFootball platform</div>
          <h2 className="max-w-3xl font-display text-3xl font-bold text-text sm:text-4xl">eFootball tournaments, ranked matches and a national leaderboard</h2>
          <p className="mt-4 max-w-3xl text-text-2">
            KickOff Arena eFootball brings India&apos;s eFootball community together. Join free eFootball tournaments, play ranked 1v1 matches on mobile, PlayStation, Xbox or PC, and earn a place on the eFootball leaderboard with results your opponents verify.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <Link key={f.h} href={f.href} className="card card-hover p-6">
                <h3 className="text-lg font-semibold text-text">{f.h}</h3>
                <p className="mt-2 text-sm text-text-2">{f.p}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="label-caps mb-2">Guides</div>
              <h2 className="font-display text-3xl font-bold text-text">Learn to compete</h2>
            </div>
            <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-accent">All eFootball guides <ArrowRight className="size-4" /></Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((g) => (
              <Link key={g.slug} href={`/blog/${g.slug}`} className="card card-hover p-6">
                <div className="label-caps text-accent">{g.category}</div>
                <h3 className="mt-2 font-semibold leading-snug text-text">{g.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-text-2">{g.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-center font-display text-3xl font-bold text-text">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="card p-5">
                <summary className="cursor-pointer list-none font-semibold text-text">{f.q}</summary>
                <p className="mt-3 text-text-2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
