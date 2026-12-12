"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage, get } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { useDebounced } from "@/lib/hooks";
import { Button, Checkbox, Field, Input } from "@/components/ui/primitives";
import { GoogleButton } from "@/components/domain/google-button";

const schema = z
  .object({
    fullName: z.string().trim().max(80).optional(),
    email: z.string().trim().email("Enter a valid email address"),
    username: z.string().trim().regex(/^[a-zA-Z0-9_]{3,20}$/, "3-20 characters: letters, numbers and underscore"),
    password: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/, "8+ characters with at least one letter and one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export default function RegisterPage() {
  const { register: signUp, loginWithGoogle, user, initializing } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [terms, setTerms] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const { register, handleSubmit, formState, watch } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const username = useDebounced(watch("username") ?? "", 400);

  useEffect(() => {
    if (!initializing && user) router.replace(homeFor(user));
  }, [initializing, user, router]);

  useEffect(() => {
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return setAvailable(null);
    let cancelled = false;
    setAvailable(null);
    get<{ available: boolean }>(`/users/username-available?username=${encodeURIComponent(username)}`)
      .then((r) => !cancelled && setAvailable(r.available))
      .catch(() => {});
    return () => { cancelled = true; };
  }, [username]);

  const onGoogle = useCallback(async (t: string) => router.replace(homeFor(await loginWithGoogle(t))), [loginWithGoogle, router]);

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="font-display text-3xl font-bold text-text">Create your account</h1>
      <p className="mt-1 text-sm text-text-3">Free forever for players. Takes under a minute.</p>
      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={handleSubmit(async (v) => {
          setError(null);
          if (!terms) return setError("Please accept the fair-play rules to continue");
          if (available === false) return setError("That username is taken");
          try {
            const u = await signUp({ email: v.email, username: v.username, password: v.password, fullName: v.fullName || undefined });
            router.replace(homeFor(u));
          } catch (err) {
            setError(errorMessage(err));
          }
        })}
      >
        <Field label="Full name" error={formState.errors.fullName?.message} htmlFor="fullName">
          <Input id="fullName" autoComplete="name" {...register("fullName")} />
        </Field>
        <Field label="Email" required error={formState.errors.email?.message} htmlFor="email">
          <Input id="email" type="email" autoComplete="email" invalid={!!formState.errors.email} {...register("email")} />
        </Field>
        <Field
          label="Username"
          required
          htmlFor="username"
          error={formState.errors.username?.message ?? (available === false ? "That username is taken" : undefined)}
          hint={available ? <span className="flex items-center gap-1 text-accent"><Check className="size-3" />Available</span> : "Shown on leaderboards and brackets"}
        >
          <div className="relative">
            <Input id="username" autoComplete="username" invalid={!!formState.errors.username || available === false} {...register("username")} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              {available === true ? <Check className="size-4 text-accent" /> : available === false ? <X className="size-4 text-danger" /> : /^[a-zA-Z0-9_]{3,20}$/.test(watch("username") ?? "") ? <Loader2 className="size-4 animate-spin text-text-3" /> : null}
            </span>
          </div>
        </Field>
        <Field label="Password" required error={formState.errors.password?.message} htmlFor="password">
          <Input id="password" type="password" autoComplete="new-password" invalid={!!formState.errors.password} {...register("password")} />
        </Field>
        <Field label="Confirm password" required error={formState.errors.confirm?.message} htmlFor="confirm">
          <Input id="confirm" type="password" autoComplete="new-password" invalid={!!formState.errors.confirm} {...register("confirm")} />
        </Field>
        <Checkbox
          checked={terms}
          onChange={setTerms}
          label={<span className="text-xs text-text-2">I&apos;ll report results honestly and follow the <Link href="/about" className="text-accent hover:underline">fair-play rules</Link>.</span>}
        />
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>Create account</Button>
      </form>
      <GoogleButton onCredential={onGoogle} text="signup_with" />
      <p className="mt-6 text-center text-sm text-text-3">
        Already have an account? <Link href="/login" className="font-medium text-accent hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
