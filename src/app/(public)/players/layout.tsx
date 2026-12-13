import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "eFootball players in India",
  description: "Find eFootball players across India by username, state and platform. View profiles, ELO ratings, win rates and match history.",
  alternates: { canonical: "/players" },
  openGraph: { title: "eFootball players in India · KickOff Arena eFootball", description: "Find eFootball players across India by username, state and platform. View profiles, ELO ratings, win rates and match history.", url: "/players", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
