"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const SKIP = /^\/(admin|organizer)(\/|$)/;

function id() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function store(kind: "local" | "session") {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Anonymous page-view tracking: a random browser id, the page, and (on the first page) where the visitor came from. */
export function VisitTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === last.current || SKIP.test(pathname)) return;
    if (navigator.webdriver || navigator.doNotTrack === "1") return;
    last.current = pathname;

    const local = store("local");
    const session = store("session");
    let visitorId = local?.getItem("ka_vid");
    const newVisitor = !visitorId;
    if (!visitorId) {
      visitorId = id();
      local?.setItem("ka_vid", visitorId);
    }
    let sessionId = session?.getItem("ka_sid");
    const landing = !sessionId;
    if (!sessionId) {
      sessionId = id();
      session?.setItem("ka_sid", sessionId);
    }

    const payload: Record<string, unknown> = { visitorId, sessionId, path: pathname, landing, newVisitor: landing && newVisitor };
    if (landing) {
      const params = new URLSearchParams(window.location.search);
      payload.referrer = document.referrer || undefined;
      payload.utmSource = params.get("utm_source") ?? undefined;
      payload.utmMedium = params.get("utm_medium") ?? undefined;
      payload.utmCampaign = params.get("utm_campaign") ?? undefined;
    }
    const body = JSON.stringify(payload);
    if (!navigator.sendBeacon?.("/collect", new Blob([body], { type: "application/json" }))) {
      fetch("/collect", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => undefined);
    }
  }, [pathname]);

  return null;
}
