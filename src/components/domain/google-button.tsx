"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { useApi } from "@/lib/hooks";

declare global {
  interface Window {
    google?: { accounts: { id: { initialize: (o: Record<string, unknown>) => void; renderButton: (el: HTMLElement, o: Record<string, unknown>) => void } } };
  }
}

/** Google Identity Services button; renders only when the backend reports a configured client ID. */
export function GoogleButton({ onCredential, text = "continue_with" }: { onCredential: (idToken: string) => Promise<unknown>; text?: "signin_with" | "signup_with" | "continue_with" }) {
  const settings = useApi<{ googleClientId: string | null }>("/settings/public");
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const clientId = settings.data?.googleClientId;

  useEffect(() => {
    if (!clientId) return;
    const init = () => {
      if (!window.google || !ref.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (r: { credential: string }) => {
          try {
            await onCredential(r.credential);
          } catch (err) {
            toast.error(errorMessage(err));
          }
        },
      });
      window.google.accounts.id.renderButton(ref.current, { theme: "filled_black", size: "large", width: 360, text, shape: "rectangular" });
      setReady(true);
    };
    if (window.google) return init();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = init;
    document.body.appendChild(s);
  }, [clientId, onCredential, text]);

  if (!clientId) return null;
  return (
    <>
      <div className="my-5 flex items-center gap-3 text-xs text-text-3"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <div ref={ref} className="flex min-h-10 justify-center" aria-busy={!ready} />
    </>
  );
}
