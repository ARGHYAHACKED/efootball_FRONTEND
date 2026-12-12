"use client";

import { CheckCircle2, MailWarning } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { errorMessage, post } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { ButtonLink, Spinner } from "@/components/ui/primitives";

export default function VerifyEmailPage() {
  const token = useSearchParams().get("token") ?? "";
  const { user, refreshUser } = useAuth();
  const [state, setState] = useState<"working" | "done" | "error">(token ? "working" : "error");
  const [error, setError] = useState(token ? "" : "This verification link is missing its token.");
  const ran = useRef(false);

  useEffect(() => {
    if (!token || ran.current) return;
    ran.current = true;
    post("/auth/verify-email", { token })
      .then(async () => {
        setState("done");
        await refreshUser().catch(() => {});
      })
      .catch((err) => {
        setError(errorMessage(err));
        setState("error");
      });
  }, [token, refreshUser]);

  return (
    <div className="card p-6 text-center sm:p-8">
      {state === "working" && <><Spinner className="mx-auto size-8" /><p className="mt-4 text-sm text-text-2">Verifying your email…</p></>}
      {state === "done" && (
        <>
          <CheckCircle2 className="mx-auto size-10 text-accent" />
          <h1 className="mt-4 font-display text-2xl font-bold text-text">Email verified</h1>
          <p className="mt-2 text-sm text-text-3">You&apos;re all set.</p>
          <ButtonLink href={user ? homeFor(user) : "/login"} className="mt-6">{user ? "Continue" : "Sign in"}</ButtonLink>
        </>
      )}
      {state === "error" && (
        <>
          <MailWarning className="mx-auto size-10 text-warning" />
          <h1 className="mt-4 font-display text-2xl font-bold text-text">Couldn&apos;t verify</h1>
          <p className="mt-2 text-sm text-text-3">{error} You can request a new link from Settings.</p>
          <ButtonLink href={user ? "/app/settings" : "/login"} className="mt-6">{user ? "Open settings" : "Sign in"}</ButtonLink>
        </>
      )}
    </div>
  );
}
