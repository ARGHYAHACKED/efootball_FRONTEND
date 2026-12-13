import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "eFootball leaderboard India",
  description: "India's eFootball ELO rankings. See the top ranked eFootball players nationally and by state, with win rates and verified competitive results.",
  alternates: { canonical: "/leaderboard" },
  openGraph: { title: "eFootball leaderboard India · KickOff Arena eFootball", description: "India's eFootball ELO rankings. See the top ranked eFootball players nationally and by state, with win rates and verified competitive results.", url: "/leaderboard", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
