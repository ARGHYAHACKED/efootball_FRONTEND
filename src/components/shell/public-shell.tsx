"use client";

import clsx from "clsx";
import { ArrowRight, ArrowUpRight, LifeBuoy, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { homeFor, useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { Avatar, ButtonLink, Spinner } from "@/components/ui/primitives";
import { Logo } from "./logo";
import { SocialLinks } from "./social-icons";

const LINKS = [
  { href: "/tournaments", label: "Tournaments", hint: "Open & upcoming cups" },
  { href: "/leaderboard", label: "Leaderboard", hint: "India's ELO rankings" },
  { href: "/players", label: "Players", hint: "Find opponents" },
  { href: "/blog", label: "Blog", hint: "Guides & tips" },
  { href: "/about", label: "About", hint: "Fair play & results" },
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
            <button
              onClick={() => setOpen(true)}
              className="group flex size-10 flex-col items-center justify-center gap-[5px] rounded-lg border border-line-strong bg-surface-2 md:hidden"
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              <span className="h-[2px] w-5 rounded bg-text transition-all duration-300 group-hover:w-4" />
              <span className="h-[2px] w-5 rounded bg-accent" />
              <span className="h-[2px] w-3 self-end mr-[10px] rounded bg-text transition-all duration-300 group-hover:w-5" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={open} onClose={() => setOpen(false)} pathname={pathname} signedIn={Boolean(user)} dashboard={user ? homeFor(user) : null} support={user?.role === "player" || user?.role === "organizer"} />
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
            <SocialLinks className="mt-4" />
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

/** Full-screen menu that slides in from the right on phones. */
function MobileMenu({ open, onClose, pathname, signedIn, dashboard, support }: { open: boolean; onClose: () => void; pathname: string; signedIn: boolean; dashboard: string | null; support: boolean }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div id="mobile-menu" className={clsx("fixed inset-0 z-[60] md:hidden", open ? "visible" : "invisible pointer-events-none")} aria-hidden={!open}>
      <div
        className={clsx("absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={clsx(
          "absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-bg transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* glow + pitch lines for an esports feel */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 size-72 rounded-full bg-accent/10 blur-3xl" />
          <div className="absolute inset-y-0 right-10 w-px bg-gradient-to-b from-transparent via-accent/25 to-transparent" />
        </div>

        <div className="relative flex h-16 items-center justify-between border-b border-line px-4">
          <Logo />
          <button
            onClick={onClose}
            className={clsx("flex size-10 items-center justify-center rounded-lg border border-line-strong bg-surface-2 text-text transition-transform duration-500", open ? "rotate-0" : "-rotate-90")}
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="relative flex-1 px-4 pt-6" aria-label="Mobile">
          <ul className="space-y-1">
            {LINKS.map((l, i) => {
              const active = pathname.startsWith(l.href);
              return (
                <li
                  key={l.href}
                  className={clsx("transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", open ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0")}
                  style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
                >
                  <Link
                    href={l.href}
                    onClick={onClose}
                    className={clsx("group flex items-center gap-4 rounded-xl px-3 py-3.5 transition-colors", active ? "bg-accent-soft" : "hover:bg-surface-2")}
                  >
                    <span className="w-6 font-display text-sm font-bold text-accent tabular">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1">
                      <span className={clsx("block font-display text-[26px] font-bold leading-tight", active ? "text-accent" : "text-text")}>{l.label}</span>
                      <span className="block text-xs text-text-3">{l.hint}</span>
                    </span>
                    <ArrowUpRight className="size-5 text-text-3 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          className={clsx("relative space-y-6 border-t border-line px-4 py-6 transition-all duration-500", open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}
          style={{ transitionDelay: open ? "450ms" : "0ms" }}
        >
          {signedIn && dashboard ? (
            <div className="grid gap-2">
              <ButtonLink href={dashboard} size="lg" className="w-full" icon={<ArrowRight className="size-4" />}>Go to dashboard</ButtonLink>
              {support && <ButtonLink href="/app/support" variant="outline" size="lg" className="w-full" icon={<LifeBuoy className="size-4" />}>Customer support</ButtonLink>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <ButtonLink href="/login" variant="outline" size="lg" className="w-full">Sign in</ButtonLink>
              <ButtonLink href="/register" size="lg" className="w-full">Join free</ButtonLink>
            </div>
          )}
          <div>
            <div className="label-caps mb-3">Follow KickOff Arena</div>
            <SocialLinks size="lg" />
          </div>
          <p className="text-xs text-text-3">India&apos;s eFootball tournament platform · Not affiliated with KONAMI</p>
        </div>
      </aside>
    </div>
  );
}
