"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { errorMessage, post } from "@/lib/api";
import { Button, Field, Input } from "@/components/ui/primitives";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  if (sent) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <MailCheck className="mx-auto size-10 text-accent" />
        <h1 className="mt-4 font-display text-2xl font-bold text-text">Check your inbox</h1>
        <p className="mt-2 text-sm text-text-2">If an account exists for <span className="text-text">{email}</span>, we&apos;ve sent a link to reset your password. It expires in 1 hour.</p>
        <Link href="/login" className="mt-6 inline-block text-sm text-accent hover:underline">Back to sign in</Link>
      </div>
    );
  }
  return (
    <div className="card p-6 sm:p-8">
      <h1 className="font-display text-3xl font-bold text-text">Reset password</h1>
      <p className="mt-1 text-sm text-text-3">Enter the email on your account and we&apos;ll send a reset link.</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return setError("Enter a valid email address");
          setBusy(true);
          setError(null);
          try {
            await post("/auth/forgot-password", { email: email.trim() });
            setSent(true);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Email" htmlFor="email" error={error ?? undefined}>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm text-text-3"><Link href="/login" className="text-accent hover:underline">Back to sign in</Link></p>
    </div>
  );
}
