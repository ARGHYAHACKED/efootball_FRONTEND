import type { NextRequest } from "next/server";

const BACKEND = (process.env.BACKEND_URL || "http://localhost:4000").trim().replace(/\/$/, "");

const header = (req: NextRequest, name: string) => {
  const v = req.headers.get(name);
  if (!v) return undefined;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/** Keep only the network part of the visitor's IP (49.36.12.xxx); the full address never leaves the edge. */
function maskedIp(req: NextRequest) {
  const raw = (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim().replace(/^::ffff:/i, "");
  const v4 = raw.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.xxx`;
  if (raw.includes(":") && /^[0-9a-f:]+$/i.test(raw)) return `${raw.split(":").filter(Boolean).slice(0, 3).join(":")}:xxxx`.toLowerCase();
  return undefined;
}

/**
 * Page-view beacon. Adds the visitor's approximate location from Vercel's edge headers
 * (country, region, city) and a masked IP and forwards it to the backend.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(null, { status: 204 });
  }
  const payload = {
    ...body,
    country: header(req, "x-vercel-ip-country"),
    region: header(req, "x-vercel-ip-country-region"),
    city: header(req, "x-vercel-ip-city"),
    siteHost: req.headers.get("host") ?? undefined,
    ip: maskedIp(req),
  };
  try {
    await fetch(`${BACKEND}/api/v1/traffic/collect`, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": req.headers.get("user-agent") ?? "" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // Analytics must never break the page.
  }
  return new Response(null, { status: 204 });
}
