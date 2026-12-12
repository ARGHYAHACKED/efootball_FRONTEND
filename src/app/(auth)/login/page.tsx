"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { AuthUser } from "@kickoff/shared";
import { errorMessage } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { Button, Field, Input } from "@/components/ui/primitives";
import { GoogleButton } from "@/components/domain/google-button";

const schema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

/** Only allow same-site relative redirects. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : null);

export default function LoginPage() {
  const { login, loginWithGoogle, user, initializing } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const go = useCallback((u: AuthUser) => router.replace(next && u.profileCompleted ? next : homeFor(u)), [router, next]);
  useEffect(() => {
    if (!initializing && user) go(user);
  }, [initializing, user, go]);

  const onGoogle = useCallback(async (t: string) => go(await loginWithGoogle(t)), [go, loginWithGoogle]);

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="font-display text-3xl font-bold text-text">Welcome back</h1>
      <p className="mt-1 text-sm text-text-3">Sign in to your rooms, matches and tournaments.</p>
      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={handleSubmit(async (v) => {
          setError(null);
          try {
            go(await login(v.identifier, v.password));
          } catch (err) {
            setError(errorMessage(err));
          }
        })}
      >
        <Field label="Email or username" error={formState.errors.identifier?.message} htmlFor="identifier">
          <Input id="identifier" autoComplete="username" leading={<User className="size-4" />} invalid={!!formState.errors.identifier} {...register("identifier")} />
        </Field>
        <Field label="Password" error={formState.errors.password?.message} htmlFor="password">
          <Input id="password" type="password" autoComplete="current-password" leading={<Lock className="size-4" />} invalid={!!formState.errors.password} {...register("password")} />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs text-text-3 hover:text-accent">Forgot password?</Link>
        </div>
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>Sign in</Button>
      </form>
      <GoogleButton onCredential={onGoogle} text="signin_with" />
      <p className="mt-6 text-center text-sm text-text-3">
        New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-accent hover:underline">Create an account</Link>
      </p>
    </div>
  );
}
