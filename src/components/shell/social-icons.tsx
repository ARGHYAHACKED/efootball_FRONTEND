import clsx from "clsx";
import { SOCIAL_LINKS, type SocialKey } from "@/lib/social";

/** Simple glyphs drawn for this site (currentColor), so they follow the theme. */
export function SocialIcon({ name, className }: { name: SocialKey; className?: string }) {
  const c = clsx("size-5", className);
  switch (name) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className={c} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className={c} fill="currentColor" aria-hidden>
          <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={c} fill="currentColor" aria-hidden>
          <path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
        </svg>
      );
    case "discord":
      return (
        <svg viewBox="0 0 24 24" className={c} fill="currentColor" aria-hidden>
          <path d="M19.3 5.6A16.4 16.4 0 0 0 15.2 4.3l-.5 1a15 15 0 0 0-5.4 0l-.5-1a16.4 16.4 0 0 0-4.1 1.3C2.1 9.5 1.4 13.3 1.8 17a16.6 16.6 0 0 0 5 2.6l1.1-1.7c-.6-.2-1.2-.5-1.7-.8l.4-.3a11.8 11.8 0 0 0 10.8 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.5 16.5 0 0 0 5-2.6c.5-4.3-.7-8-2.9-11.4zM8.7 14.8c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" />
        </svg>
      );
  }
}

/** Row of round social buttons. Profiles without a URL yet show dimmed with "soon". */
export function SocialLinks({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-12" : "size-10";
  return (
    <ul className={clsx("flex flex-wrap items-center gap-3", className)}>
      {SOCIAL_LINKS.map((s) => (
        <li key={s.key}>
          {s.url ? (
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`KickOff Arena eFootball on ${s.label}`}
              className={clsx(box, "social-btn inline-flex items-center justify-center rounded-full border border-line-strong bg-surface-2 text-text-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-bg")}
            >
              <SocialIcon name={s.key} />
            </a>
          ) : (
            <span
              title={`${s.label}: coming soon`}
              aria-label={`${s.label}: coming soon`}
              className={clsx(box, "relative inline-flex items-center justify-center rounded-full border border-line bg-surface-2/50 text-text-3 opacity-60")}
            >
              <SocialIcon name={s.key} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
