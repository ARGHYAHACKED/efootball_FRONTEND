import { ShieldCheck, Scale, Wallet, Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About & fair play",
  description: "How KickOff Arena eFootball works: eFootball matches are played in-game, scores are confirmed by both players, disputes are reviewed with screenshot evidence, and tournaments follow published rules.",
  alternates: { canonical: "/about" },
};

const SECTIONS = [
  {
    icon: <Users className="size-5" />,
    title: "What KickOff Arena eFootball is",
    body: "KickOff Arena eFootball is a community platform for eFootball players in India to find opponents, organise matches and compete in tournaments. Matches are played inside eFootball itself; this platform handles matchmaking, scheduling, verified results, ratings and tournament operations.",
  },
  {
    icon: <ShieldCheck className="size-5" />,
    title: "How results are verified",
    body: "We do not read data from the game. After a match, one player submits the final score and the opponent confirms or disputes it. Unanswered results auto-confirm after the confirmation window. Disputes are reviewed by the tournament organizer or a platform admin using screenshot evidence uploaded by both players. Every resolution is recorded in an audit log.",
  },
  {
    icon: <Scale className="size-5" />,
    title: "Ratings",
    body: "Everyone starts at 1000 ELO. Only confirmed ranked and tournament matches change your rating; casual friendlies are tracked separately so you can practise freely. Leaderboards are available overall, weekly, monthly, by state, among friends and by tournament titles.",
  },
  {
    icon: <Wallet className="size-5" />,
    title: "Payments",
    body: "Tournament entry fees are collected through Razorpay. We never see or store card numbers, CVV or UPI PINs. A registration is confirmed only after the payment is verified on our servers. There are no wallets, deposits or withdrawals. Refunds and prize payouts are reviewed and approved by platform staff.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="label-caps mb-2">About</div>
      <h1 className="font-display text-4xl font-bold text-text sm:text-5xl">Fair play, verified results</h1>
      <p className="mt-4 text-lg text-text-2">Built by and for India&apos;s eFootball community. Everything we do is designed to make every confirmed result trustworthy.</p>
      <div className="mt-10 space-y-4">
        {SECTIONS.map((s) => (
          <section key={s.title} className="card p-6">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent">{s.icon}</span>
              <h2 className="text-lg font-semibold text-text">{s.title}</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-text-2">{s.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-xs text-text-3">
        KickOff Arena eFootball is an Indian platform for the video game eFootball. It is not connected with other apps, teams or venues named &quot;Kickoff Arena&quot;, such as real-world football tournament apps or turf booking services.
      </p>
      <p className="mt-3 text-xs text-text-3">
        KickOff Arena eFootball is an independent community platform and is not affiliated with, sponsored or endorsed by KONAMI. eFootball and related marks belong to their respective owners.
      </p>
    </div>
  );
}
