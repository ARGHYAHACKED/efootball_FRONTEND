"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { errorMessage, post } from "@/lib/api";
import { Button, ButtonLink, Field, Input } from "@/components/ui/primitives";

const RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export default function ResetPasswordPage() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <h1 className="font-display text-2xl font-bold text-text">Invalid reset link</h1>
        <p className="mt-2 text-sm text-text-3">This link is missing its token. Request a new one.</p>
        <ButtonLink href="/forgot-password" className="mt-6">Request new link</ButtonLink>
      </div>
    );
  }
  if (done) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto size-10 text-accent" />
        <h1 className="mt-4 font-display text-2xl font-bold text-text">Password updated</h1>
        <p className="mt-2 text-sm text-text-3">All other sessions were signed out for your security.</p>
        <ButtonLink href="/login" className="mt-6">Sign in</ButtonLink>
      </div>
    );
  }
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="font-display text-3xl font-bold text-text">Choose a new password</h1>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!RULE.test(password)) return setError("8+ characters with at least one letter and one number");
          if (password !== confirm) return setError("Passwords don't match");
          setBusy(true);
          setError(null);
          try {
            await post("/auth/reset-password", { token, password });
            setDone(true);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="New password" htmlFor="pw"><Input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Confirm password" htmlFor="pw2"><Input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Update password</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link href="/login" className="text-accent hover:underline">Back to sign in</Link></p>
    </div>
  );
}
