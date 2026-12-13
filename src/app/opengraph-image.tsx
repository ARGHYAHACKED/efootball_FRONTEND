import { ImageResponse } from "next/og";

export const alt = "KickOff Arena eFootball: tournaments & ranked matches in India";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "radial-gradient(circle at 85% 10%, rgba(43,240,127,0.25), transparent 55%), #08090a", color: "#f3f6f4", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 30, color: "#2bf07f", letterSpacing: 4, textTransform: "uppercase" }}>KickOff Arena · eFootball India</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 86, fontWeight: 800, lineHeight: 1.02, marginTop: 24 }}>
          <span>Find a match.</span><span>Prove the score.</span><span style={{ color: "#2bf07f" }}>Climb India.</span>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#a7b0ab", marginTop: 32 }}>eFootball tournaments, ranked 1v1 matches & India&apos;s ELO leaderboard</div>
      </div>
    ),
    size,
  );
}
