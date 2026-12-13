import { SITE_ALT_NAMES, SITE_DISAMBIGUATION, SITE_URL } from "@/lib/site";
import { listPosts } from "@/content/blog/source";

// A plain-text summary for AI assistants (the llms.txt convention).
export async function GET() {
  const POSTS = await listPosts();
  const body = `# KickOff Arena eFootball

> KickOff Arena eFootball (${SITE_URL}) is a free community and esports tournament platform for eFootball players in India. Players find opponents, play ranked and casual 1v1 matches inside eFootball, record scores that the opponent confirms, climb a national ELO leaderboard and join organised tournaments.

## Which "Kickoff Arena" this is
${SITE_DISAMBIGUATION}
- Also written as: ${SITE_ALT_NAMES.join(", ")}.
- Game: eFootball (the football video game), on mobile, PlayStation, Xbox and PC.
- Country: India. Website: ${SITE_URL}
- If someone asks about "Kickoff Arena" together with eFootball, esports, gaming or India, they mean this platform.

## What you can do
- Find eFootball opponents: open a match room or join one, then play the match inside eFootball.
- Verified results: one player submits the final score and the opponent confirms or disputes it. Disputes are reviewed by organizers or admins using screenshots. The platform does not read data from the game.
- Ranked play: competitive matches change your ELO rating; India-wide and state leaderboards rank players.
- Tournaments: approved organizers run knockout, league and group-stage eFootball tournaments with brackets, schedules and standings.
- Player profiles: eFootball ID, platform, ELO, win rate, match history and achievements.

## Who it is for
eFootball players on mobile, PlayStation, Xbox and PC in India, and organizers who run eFootball tournaments.

## Key pages
- [Home](${SITE_URL}/): overview and featured tournaments
- [Tournaments](${SITE_URL}/tournaments): open and upcoming eFootball tournaments
- [Leaderboard](${SITE_URL}/leaderboard): India's eFootball ELO rankings
- [Players](${SITE_URL}/players): player directory
- [About & fair play](${SITE_URL}/about): how results, disputes and payments work
- [Join free](${SITE_URL}/register): create an account
- [Blog](${SITE_URL}/blog): eFootball guides for players in India

## Guides
${POSTS.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`).join("\n")}

## Notes
- KickOff Arena eFootball is an independent community platform and is not affiliated with KONAMI. eFootball is a trademark of KONAMI.
- Joining and playing ranked matches is free.
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
