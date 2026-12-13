"use client";

import { ArrowRight, BarChart3, CheckCircle2, Gamepad2, ShieldCheck, Swords, Trophy, Users } from "lucide-react";
import Link from "next/link";
import type { Paginated } from "@kickoff/shared";
import { useAuth, homeFor } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import type { Room, Tournament } from "@/lib/types";
import { ButtonLink, Avatar, Skeleton } from "@/components/ui/primitives";
import { TournamentCard } from "@/components/domain/cards";
import { CountUp } from "@/components/ui/count-up";
import { Reveal } from "@/components/ui/reveal";
import { LiveRooms } from "@/components/home/live-rooms";

interface Leader { _id: string; username: string; avatarUrl?: string; state?: string; elo: number; rank: number; winRate: number }

export function LandingClient() {
  const { user } = useAuth();
  const featured = useApi<Paginated<Tournament>>("/tournaments?status=registration_open&limit=3");
  const leaders = useApi<Paginated<Leader>>("/leaderboard?limit=5");
  const rooms = useApi<Paginated<Room>>("/rooms?limit=1");

  return (
    <>
      <section className="pitch-lines pitch-drift relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-accent/10 blur-[120px]" />
        <div aria-hidden className="glow-orb -left-24 top-1/3 size-[320px]" />
        <div aria-hidden className="glow-orb right-[20%] -bottom-32 size-[260px] [animation-delay:2.5s]" />
        <div className="relative mx-auto grid max-w-[1240px] gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="stagger">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
              <span className="live-dot relative size-1.5 rounded-full bg-accent text-accent" />
              {rooms.data ? `${rooms.data.total} open match rooms right now` : "India's eFootball community"}
            </span>
            <h1 className="mt-5 font-display text-[44px] font-bold leading-[1.02] tracking-tight text-text sm:text-6xl lg:text-7xl">
              Find a match.<br />Prove the score.<br /><span className="text-sheen">Climb India.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-text-2 sm:text-lg">
              Open a room, play in eFootball, and record results your opponent verifies. Ranked games move your ELO; organised tournaments put you on the national ladder.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <ButtonLink href={homeFor(user)} size="lg" icon={<ArrowRight className="size-4" />}>Go to dashboard</ButtonLink>
              ) : (
                <ButtonLink href="/register" size="lg" icon={<ArrowRight className="size-4" />}>Create free account</ButtonLink>
              )}
              <ButtonLink href="/tournaments" size="lg" variant="outline">Browse tournaments</ButtonLink>
            </div>
          </div>
          <div className="card anim-pop p-5 [animation-delay:250ms]">
            <div className="mb-4 flex items-center justify-between">
              <span className="label-caps">Top of the ladder</span>
              <Link href="/leaderboard" className="text-xs text-accent hover:underline">Full leaderboard</Link>
            </div>
            <ol className="space-y-1">
              {!leaders.data ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />) : leaders.data.items.length === 0 ? (
                <li className="py-8 text-center text-sm text-text-3">No ranked players yet. Be the first.</li>
              ) : leaders.data.items.map((l, i) => (
                <li key={l._id} className="row-in" style={{ animationDelay: `${400 + i * 90}ms` }}>
                  <Link href={`/players/${l.username}`} className="flex items-center gap-3 rounded-lg px-2 py-2 transition-all duration-200 hover:translate-x-1 hover:bg-surface-2">
                    <span className={l.rank === 1 ? "w-6 font-display text-lg font-bold text-accent" : "w-6 font-display text-lg font-bold text-text-3"}>{l.rank}</span>
                    <Avatar src={l.avatarUrl} name={l.username} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text">{l.username}</span>
                      <span className="block text-xs text-text-3">{l.state ?? "India"} · {l.winRate}% wins</span>
                    </span>
                    <span className="font-display text-lg font-bold text-text tabular"><CountUp value={l.elo} duration={1400} /></span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <LiveRooms />

      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: <Gamepad2 className="size-5" />, t: "Match rooms", d: "Public or invite-only rooms for friendlies, ranked 1v1 and 2v2. Share your in-game room ID only with the players who joined." },
            { icon: <ShieldCheck className="size-5" />, t: "Verified results", d: "One player submits, the opponent confirms. Disputes go to organizers with screenshot evidence. No auto-scraped data." },
            { icon: <BarChart3 className="size-5" />, t: "Separate ratings", d: "Casual friendlies are tracked but never touch your ELO. Ranked and tournament results do." },
            { icon: <Trophy className="size-5" />, t: "Real tournaments", d: "Knockout, league, groups and 2v2 brackets run by approved organizers, with secure entry payments." },
          ].map((f, i) => (
            <Reveal key={f.t} delay={i * 90} className="card card-hover group p-5">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">{f.icon}</span>
              <h3 className="mt-4 font-semibold text-text">{f.t}</h3>
              <p className="mt-1.5 text-sm text-text-3">{f.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/50">
        <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
          <Reveal className="mb-8 flex items-end justify-between gap-4">
            <div>
              <div className="label-caps mb-1.5">Registration open</div>
              <h2 className="font-display text-3xl font-bold text-text">Tournaments you can enter now</h2>
            </div>
            <Link href="/tournaments" className="group hidden items-center gap-1 text-sm text-accent hover:underline sm:flex">All tournaments <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></Link>
          </Reveal>
          {!featured.data ? (
            <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />)}</div>
          ) : featured.data.items.length === 0 ? (
            <p className="card p-10 text-center text-sm text-text-3">No tournaments are taking registrations right now. Check back soon or follow organizers in the community.</p>
          ) : (
            <div className="stagger grid gap-4 md:grid-cols-3">{featured.data.items.map((t) => <TournamentCard key={t._id} t={t} href={`/tournaments/${t._id}`} />)}</div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
        <Reveal><h2 className="font-display text-3xl font-bold text-text">How a match works</h2></Reveal>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            { icon: <Users className="size-5" />, t: "Join a room", d: "Pick a public room or get invited to a private one." },
            { icon: <Swords className="size-5" />, t: "Play in eFootball", d: "Use the room ID & password shared inside the room." },
            { icon: <CheckCircle2 className="size-5" />, t: "Submit & confirm", d: "Report the final score; your opponent confirms or disputes." },
            { icon: <BarChart3 className="size-5" />, t: "Climb the ladder", d: "Confirmed ranked results update ELO and leaderboards." },
          ].map((s, i) => (
            <Reveal as="li" key={s.t} delay={i * 120} className="card card-hover group relative p-5">
              <span className="absolute right-4 top-3 font-display text-4xl font-bold text-surface-3 transition-colors duration-300 group-hover:text-accent/30">{i + 1}</span>
              <span className="inline-block text-accent transition-transform duration-300 group-hover:scale-125">{s.icon}</span>
              <h3 className="mt-3 font-semibold text-text">{s.t}</h3>
              <p className="mt-1 text-sm text-text-3">{s.d}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pb-20 sm:px-6">
        <Reveal className="card pitch-lines pitch-drift stat-accent flex flex-col items-start gap-5 border-accent/30 p-8 md:flex-row md:items-center">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-bold text-text">Run tournaments for your community</h2>
            <p className="mt-1.5 text-sm text-text-2">Apply as an organizer from your account. Once approved you get bracket tools, participant management, result verification and payment reports.</p>
          </div>
          <ButtonLink href={user ? "/app/settings#organizer" : "/register"} variant="outline">Apply as organizer</ButtonLink>
        </Reveal>
      </section>
    </>
  );
}
