"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Globe2, Lock } from "lucide-react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { errorMessage, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PLATFORM_LABEL } from "@/lib/format";
import type { Room } from "@/lib/types";
import { PageHeader } from "@/components/ui/data";
import { Button, ButtonLink, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui/primitives";

const schema = z.object({
  title: z.string().trim().min(3, "At least 3 characters").max(80),
  matchType: z.enum(["friendly", "ranked", "2v2"]),
  platform: z.string().min(1, "Select a platform"),
  visibility: z.enum(["public", "private"]),
  gameRoomId: z.string().trim().max(40).optional(),
  gameRoomPassword: z.string().trim().max(40).optional(),
  description: z.string().max(500).optional(),
  requirements: z.string().max(200).optional(),
  minElo: z.string().regex(/^(\d{3,4})?$/, "Enter a rating between 100 and 3000").optional(),
});
type Form = z.infer<typeof schema>;

export default function CreateRoomPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { register, handleSubmit, watch, setValue, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { matchType: "friendly", visibility: "public", platform: "" },
  });
  const visibility = watch("visibility");
  const matchType = watch("matchType");
  const e = formState.errors;

  if (user && !user.profileCompleted) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h1 className="font-display text-2xl font-bold">Complete your profile first</h1>
        <p className="mt-2 text-sm text-text-3">Opponents need your platform and eFootball ID to find you in-game.</p>
        <ButtonLink href="/app/profile/edit" className="mt-5">Complete profile</ButtonLink>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Create a match room" subtitle="Players join here, then meet you inside eFootball using the room details you add." />
      <form
        noValidate
        className="space-y-5"
        onSubmit={handleSubmit(async (v) => {
          const minElo = v.minElo ? Number(v.minElo) : undefined;
          if (minElo !== undefined && (minElo < 100 || minElo > 3000)) return toast.error("Minimum ELO must be between 100 and 3000");
          try {
            const room = await post<Room>("/rooms", {
              ...v,
              gameRoomId: v.gameRoomId || undefined,
              gameRoomPassword: v.gameRoomPassword || undefined,
              description: v.description || undefined,
              requirements: v.requirements || undefined,
              minElo,
            });
            toast.success("Room created");
            router.push(`/app/rooms/${room._id}`);
          } catch (err) {
            toast.error(errorMessage(err));
          }
        })}
      >
        <Card>
          <CardHeader title="Room" />
          <div className="space-y-4">
            <Field label="Title" required error={e.title?.message} htmlFor="title"><Input id="title" placeholder="e.g. Quick ranked 1v1, 10-min halves" invalid={!!e.title} {...register("title")} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Match type" required hint={matchType === "ranked" ? "Affects ELO once both players confirm the result" : matchType === "2v2" ? "4 players, casual (no ELO)" : "Casual, doesn't affect ELO"}>
                <Select {...register("matchType")}>
                  <option value="friendly">Friendly</option>
                  <option value="ranked">Ranked 1v1</option>
                  <option value="2v2">2v2</option>
                </Select>
              </Field>
              <Field label="Platform" required error={e.platform?.message}>
                <Select invalid={!!e.platform} {...register("platform")}>
                  <option value="">Select platform</option>
                  {Object.entries(PLATFORM_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
            </div>
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-text-2">Visibility</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {([
                  { v: "public", icon: <Globe2 className="size-4" />, t: "Public", d: "Listed for everyone to join" },
                  { v: "private", icon: <Lock className="size-4" />, t: "Private", d: "Invite-only, with a join code" },
                ] as const).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => setValue("visibility", o.v)}
                    aria-pressed={visibility === o.v}
                    className={clsx("flex items-start gap-3 rounded-lg border p-3 text-left transition-colors", visibility === o.v ? "border-accent bg-accent-soft" : "border-line-strong hover:border-text-3")}
                  >
                    <span className={visibility === o.v ? "text-accent" : "text-text-3"}>{o.icon}</span>
                    <span><span className="block text-sm font-medium text-text">{o.t}</span><span className="block text-xs text-text-3">{o.d}</span></span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="In-game room details" subtitle="Only shown to players who join. You can add these later." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="eFootball room ID" htmlFor="rid"><Input id="rid" autoComplete="off" {...register("gameRoomId")} /></Field>
            <Field label="Room password" htmlFor="rpw"><Input id="rpw" autoComplete="off" {...register("gameRoomPassword")} /></Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Extras" />
          <div className="space-y-4">
            <Field label="Description" htmlFor="desc"><Textarea id="desc" rows={3} maxLength={500} placeholder="Match settings, time, house rules…" {...register("description")} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Requirements" htmlFor="req"><Input id="req" maxLength={200} placeholder="e.g. Mic required" {...register("requirements")} /></Field>
              <Field label="Minimum ELO" error={e.minElo?.message} htmlFor="minElo"><Input id="minElo" inputMode="numeric" maxLength={4} placeholder="Optional" {...register("minElo")} /></Field>
            </div>
          </div>
        </Card>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" size="lg" loading={formState.isSubmitting}>Create room</Button>
        </div>
      </form>
    </div>
  );
}
