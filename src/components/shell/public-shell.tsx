"use client";

import clsx from "clsx";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { homeFor, useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { Avatar, ButtonLink, Spinner } from "@/components/ui/primitives";
import { Logo } from "./logo";

const LINKS = [
  { href: "/tournaments", label: "Tournaments" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/players", label: "Players" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
];

export function PublicShell({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={clsx("rounded-md px-3 py-2 text-sm transition-colors", pathname.startsWith(l.href) ? "text-text" : "text-text-3 hover:text-text")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {initializing ? (
              <Spinner className="size-4" />
            ) : user ? (
              <Link href={homeFor(user)} className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-3 hover:bg-surface-2">
                <Avatar src={user.avatarUrl} name={user.username} size={30} />
                <span className="hidden text-sm font-medium sm:block">Dashboard</span>
              </Link>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">Sign in</ButtonLink>
                <ButtonLink href="/register" size="sm">Join free</ButtonLink>
              </>
            )}
            <button onClick={() => setOpen((o) => !o)} className="rounded-md p-2 text-text-2 md:hidden" aria-label={open ? "Close menu" : "Open menu"}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-line px-4 py-3 md:hidden" aria-label="Mobile">
            {LINKS.map((l) => <Link key={l.href} href={l.href} className="block rounded-md px-3 py-2.5 text-sm text-text-2 hover:bg-surface-2">{l.label}</Link>)}
            {!user && <Link href="/login" className="block rounded-md px-3 py-2.5 text-sm text-text-2 hover:bg-surface-2">Sign in</Link>}
          </nav>
        )}
      </header>
      <main className="flex-1">
        <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>{children}</Suspense>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-text-3">
              Community matchmaking, verified results and organised eFootball tournaments for players across India.
            </p>
            <p className="mt-4 text-xs text-text-3">
              Independent community platform. Not affiliated with or endorsed by KONAMI. eFootball is a trademark of its respective owner. Match results are reported by players and verified by opponents and organizers.
            </p>
          </div>
          <div>
            <div className="label-caps mb-3">Compete</div>
            <ul className="space-y-2 text-sm text-text-2">
              <li><Link href="/tournaments" className="hover:text-accent">Tournaments</Link></li>
              <li><Link href="/leaderboard" className="hover:text-accent">Leaderboard</Link></li>
              <li><Link href="/players" className="hover:text-accent">Find players</Link></li>
            </ul>
          </div>
          <div>
            <div className="label-caps mb-3">Guides</div>
            <ul className="space-y-2 text-sm text-text-2">
              <li><Link href="/blog" className="hover:text-accent">eFootball blog</Link></li>
              <li><Link href="/blog/efootball-tournaments-in-india-complete-guide" className="hover:text-accent">Tournament guide</Link></li>
              <li><Link href="/blog/efootball-elo-rating-explained" className="hover:text-accent">ELO ranking explained</Link></li>
              <li><Link href="/blog/efootball-tips-for-beginners" className="hover:text-accent">Tips for beginners</Link></li>
            </ul>
          </div>
          <div>
            <div className="label-caps mb-3">Platform</div>
            <ul className="space-y-2 text-sm text-text-2">
              <li><Link href="/about" className="hover:text-accent">About & fair play</Link></li>
              <li><Link href="/register" className="hover:text-accent">Create account</Link></li>
              <li><Link href="/app/settings" className="hover:text-accent">Become an organizer</Link></li>
              <SupportLink />
            </ul>
          </div>
        </div>
        <div className="border-t border-line py-4 text-center text-xs text-text-3">© KickOff Arena eFootball · India&apos;s eFootball tournament platform</div>
      </footer>
    </div>
  );
}

function SupportLink() {
  const s = useApi<{ supportEmail?: string }>("/settings/public");
  if (!s.data?.supportEmail) return null;
  return <li><a href={`mailto:${s.data.supportEmail}`} className="hover:text-accent">Contact support</a></li>;
}
