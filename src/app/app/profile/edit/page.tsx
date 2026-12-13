"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, ImagePlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { INDIAN_STATES } from "@kickoff/shared";
import { errorMessage, patch, uploadImage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PLATFORM_LABEL, EFOOTBALL_ID_RE, formatEfootballId } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Profile } from "@/lib/types";
import { PageHeader } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Avatar, Button, Card, CardHeader, Field, Input, Select, Skeleton, Textarea } from "@/components/ui/primitives";

const schema = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9_]{3,20}$/, "3-20 characters: letters, numbers and underscore"),
  fullName: z.string().trim().min(2, "Enter your name").max(80),
  state: z.string().min(1, "Select your state"),
  city: z.string().trim().max(60).optional(),
  phone: z.string().trim().regex(/^([6-9]\d{9})?$/, "Enter a valid 10-digit Indian mobile number").optional(),
  platform: z.string().min(1, "Select your platform"),
  efootballId: z.string().trim().regex(EFOOTBALL_ID_RE, "Enter your eFootball ID like ABCD-123-456-789"),
  bio: z.string().max(500).optional(),
  experienceYears: z.string().regex(/^(\d{1,2})?$/, "0-40").optional(),
});
type Form = z.infer<typeof schema>;

function ImagePicker({ label, onUploaded, folder, children }: { label: string; folder: "avatars" | "covers"; onUploaded: (url: string) => void; children: React.ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) return toast.error("Images must be under 5 MB");
        setBusy(true);
        try {
          onUploaded((await uploadImage(f, folder)).url);
        } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); e.target.value = ""; }
      }} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} aria-label={label} className="group relative">
        {children}
        <span className="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
          {busy ? <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Camera className="size-5 text-white" />}
        </span>
      </button>
    </>
  );
}

export default function EditProfilePage() {
  const onboarding = useSearchParams().get("onboarding") === "1";
  const router = useRouter();
  const { refreshUser } = useAuth();
  const me = useApi<Profile & { phone?: string }>("/profiles/me");
  const [avatarUrl, setAvatar] = useState<string | undefined>();
  const [coverUrl, setCover] = useState<string | undefined>();
  const { register, handleSubmit, reset, formState, setValue } = useForm<Form>({ resolver: zodResolver(schema) });

  useEffect(() => {
    const p = me.data;
    if (!p) return;
    reset({
      username: p.username, fullName: p.fullName ?? "", state: p.state ?? "", city: p.city ?? "", phone: p.phone ?? "",
      platform: p.platform ?? "", efootballId: formatEfootballId(p.efootballId ?? ""), bio: p.bio ?? "", experienceYears: p.experienceYears != null ? String(p.experienceYears) : "",
    });
    setAvatar(p.avatarUrl);
    setCover(p.coverUrl);
  }, [me.data, reset]);

  if (me.error && !me.data) return <ErrorState error={me.error} onRetry={me.reload} />;
  if (!me.data) return <Skeleton className="h-[600px]" />;
  const e = formState.errors;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={onboarding ? "Step 1 of 1" : "Profile"}
        title={onboarding ? "Set up your player profile" : "Edit profile"}
        subtitle={onboarding ? "Opponents use this to find you in eFootball. Required for ranked rooms and tournaments." : "Keep your in-game details current so opponents can find you."}
      />
      <form
        noValidate
        className="space-y-5"
        onSubmit={handleSubmit(async (v) => {
          try {
            await patch("/profiles/me", {
              ...v,
              city: v.city || undefined,
              phone: v.phone || undefined,
              bio: v.bio ?? "",
              experienceYears: v.experienceYears ? Number(v.experienceYears) : undefined,
              avatarUrl: avatarUrl || undefined,
              coverUrl: coverUrl || undefined,
            });
            await refreshUser();
            toast.success("Profile saved");
            router.push(onboarding ? "/app/dashboard" : "/app/profile");
          } catch (err) {
            toast.error(errorMessage(err));
          }
        })}
      >
        <Card padded={false} className="overflow-hidden">
          <ImagePicker label="Change cover image" folder="covers" onUploaded={setCover}>
            <div className="pitch-lines h-32 w-full overflow-hidden bg-surface-2 sm:w-[766px] max-w-full">
              {coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="" className="size-full object-cover" />
              ) : <span className="flex h-full items-center justify-center gap-2 text-xs text-text-3"><ImagePlus className="size-4" />Add cover</span>}
            </div>
          </ImagePicker>
          <div className="flex items-end gap-4 px-5 pb-5">
            <div className="-mt-10 rounded-full">
              <ImagePicker label="Change profile picture" folder="avatars" onUploaded={setAvatar}>
                <Avatar src={avatarUrl} name={me.data.username} size={84} className="ring-4 ring-surface" />
              </ImagePicker>
            </div>
            <p className="pb-1 text-xs text-text-3">JPG, PNG or WEBP up to 5 MB.</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Identity" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" required error={e.username?.message} htmlFor="username" hint="Changing it updates your public profile URL"><Input id="username" invalid={!!e.username} {...register("username")} /></Field>
            <Field label="Full name" required error={e.fullName?.message} htmlFor="fullName"><Input id="fullName" invalid={!!e.fullName} {...register("fullName")} /></Field>
            <Field label="State" required error={e.state?.message} htmlFor="state">
              <Select id="state" invalid={!!e.state} {...register("state")}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="City" error={e.city?.message} htmlFor="city"><Input id="city" {...register("city")} /></Field>
            <Field label="Mobile number" error={e.phone?.message} htmlFor="phone" hint="Private. Only used by organizers for match coordination."><Input id="phone" inputMode="numeric" maxLength={10} invalid={!!e.phone} {...register("phone")} /></Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="eFootball details" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gaming platform" required error={e.platform?.message} htmlFor="platform">
              <Select id="platform" invalid={!!e.platform} {...register("platform")}>
                <option value="">Select platform</option>
                {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="eFootball ID" required error={e.efootballId?.message} hint="Your eFootball user ID. Dashes are added automatically as you type." htmlFor="efid"><Input id="efid" placeholder="ABCD-123-456-789" maxLength={16} autoCapitalize="characters" autoComplete="off" spellCheck={false} className="font-mono tracking-wider" invalid={!!e.efootballId} {...register("efootballId", { onChange: (ev) => setValue("efootballId", formatEfootballId(ev.target.value), { shouldValidate: formState.isSubmitted }) })} /></Field>
            <Field label="Years playing" error={e.experienceYears?.message} htmlFor="exp"><Input id="exp" inputMode="numeric" maxLength={2} {...register("experienceYears")} /></Field>
          </div>
          <Field label="Bio" className="mt-4" error={e.bio?.message} htmlFor="bio"><Textarea id="bio" rows={3} maxLength={500} placeholder="Play style, favourite formation, when you're usually online…" {...register("bio")} /></Field>
        </Card>

        <div className="flex justify-end gap-2">
          {!onboarding && <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>}
          <Button type="submit" size="lg" loading={formState.isSubmitting}>{onboarding ? "Save and continue" : "Save changes"}</Button>
        </div>
      </form>
    </div>
  );
}
