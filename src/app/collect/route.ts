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

/**
 * Page-view beacon. Adds the visitor's approximate location from Vercel's edge headers
 * (country, region, city; never the IP address) and forwards it to the backend.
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
