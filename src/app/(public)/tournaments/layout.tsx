import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "eFootball tournaments in India",
  description: "Browse open and upcoming eFootball tournaments in India: knockout, league and group-stage events for mobile, PlayStation, Xbox and PC players, with live brackets and verified results.",
  alternates: { canonical: "/tournaments" },
  openGraph: { title: "eFootball tournaments in India · KickOff Arena eFootball", description: "Browse open and upcoming eFootball tournaments in India: knockout, league and group-stage events for mobile, PlayStation, Xbox and PC players, with live brackets and verified results.", url: "/tournaments", images: ["/opengraph-image"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
