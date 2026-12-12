"use client";

import { Award, Flag, Flame, Gamepad2, MapPin, Medal, Pencil, Trophy, UserCheck, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { del, errorMessage, post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PLATFORM_LABEL, date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import type { Match, Profile, RecordStats } from "@/lib/types";
import { ErrorState } from "@/components/ui/feedback";
import { Avatar, Badge, Button, ButtonLink, Card, CardHeader, Skeleton } from "@/components/ui/primitives";
import { MatchRow } from "@/components/domain/cards";
import { ReportDialog } from "@/components/domain/post";

function RecordCard({ title, r, rate, note }: { title: string; r?: RecordStats; rate?: number; note: string }) {
  const s = r ?? { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
  return (
    <Card>
      <CardHeader title={title} subtitle={note} />
      <div className="grid grid-cols-4 gap-2 text-center">
        {[["Played", s.played], ["Won", s.wins], ["Drawn", s.draws], ["Lost", s.losses]].map(([k, v]) => (
          <div key={k as string} className="rounded-lg bg-surface-2 py-2.5">
            <div className="font-display text-xl font-bold text-text tabular">{v}</div>
            <div className="label-caps mt-0.5">{k}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-xs text-text-3">
        <span>Win rate <span className="font-semibold text-text tabular">{rate ?? 0}%</span></span>
        <span>Goals <span className="text-text-2 tabular">{s.goalsFor}</span> for · <span className="text-text-2 tabular">{s.goalsAgainst}</span> against</span>
      </div>
    </Card>
  );
}

export function PlayerProfileView({ username, self, matchHref }: { username?: string; self?: boolean; matchHref: (id: string) => string }) {
  const { user } = useAuth();
  const profile = useApi<Profile>(self ? "/profiles/me" : `/profiles/${encodeURIComponent(username!)}`);
  const matches = useApi<Paginated<Match> | Match[]>(self ? "/profiles/me/recent-matches" : `/profiles/${encodeURIComponent(username!)}/matches?limit=10`);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(false);

  if (profile.error && !profile.data) return <ErrorState error={profile.error} onRetry={profile.reload} />;
  if (!profile.data) return <div className="space-y-4"><Skeleton className="h-52" /><Skeleton className="h-40" /></div>;
  const p = profile.data;
  const userId = p.userId ?? p.user;
  const isMe = self || user?.id === userId;
  const v = p.viewer;
  const matchList = Array.isArray(matches.data) ? matches.data : matches.data?.items;

  const action = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(msg);
      await profile.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="pitch-lines relative h-32 bg-surface-2 sm:h-40">
          {p.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.coverUrl} alt="" className="size-full object-cover" />
          )}
        </div>
        <div className="relative px-5 pb-5 sm:px-8">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar src={p.avatarUrl} name={p.username} size={96} className="ring-4 ring-surface" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-bold text-text">{p.username}</h1>
                {p.role === "organizer" && <Badge tone="accent">Organizer</Badge>}
                {p.rank && <Badge tone="info">#{p.rank} India</Badge>}
              </div>
              <p className="text-sm text-text-3">{p.fullName}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isMe ? (
                <ButtonLink href="/app/profile/edit" variant="outline" size="sm" icon={<Pencil className="size-4" />}>Edit profile</ButtonLink>
              ) : user && v ? (
                <>
                  {v.friendship === "none" && <Button size="sm" icon={<UserPlus className="size-4" />} loading={busy} onClick={() => action(() => post(`/friends/requests/${userId}`), "Friend request sent")}>Add friend</Button>}
                  {v.friendship === "request_received" && <Button size="sm" icon={<UserCheck className="size-4" />} loading={busy} onClick={() => action(() => post(`/friends/${v.friendshipId}/accept`), "You're now friends")}>Accept request</Button>}
                  {v.friendship === "request_sent" && <Button size="sm" variant="secondary" loading={busy} onClick={() => action(() => del(`/friends/${v.friendshipId}`), "Request cancelled")}>Cancel request</Button>}
                  {v.friendship === "friends" && <Button size="sm" variant="secondary" icon={<UserMinus className="size-4" />} loading={busy} onClick={() => action(() => del(`/friends/${v.friendshipId}`), "Friend removed")}>Unfriend</Button>}
                  <Button size="sm" variant="outline" loading={busy} onClick={() => action(() => (v.isFollowing ? del(`/friends/follow/${userId}`) : post(`/friends/follow/${userId}`)), v.isFollowing ? "Unfollowed" : "Following")}>
                    {v.isFollowing ? "Following" : "Follow"}
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Flag className="size-4" />} onClick={() => setReport(true)} aria-label="Report player" />
                </>
              ) : !user ? (
                <ButtonLink href="/login" size="sm">Sign in to connect</ButtonLink>
              ) : null}
            </div>
          </div>
          {p.bio && <p className="mt-4 max-w-2xl text-sm text-text-2">{p.bio}</p>}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-3">
            {p.state && <span className="flex items-center gap-1.5"><MapPin className="size-4" />{[p.city, p.state].filter(Boolean).join(", ")}</span>}
            {p.platform && <span className="flex items-center gap-1.5"><Gamepad2 className="size-4" />{PLATFORM_LABEL[p.platform]}</span>}
            {p.efootballId && <span>eFootball ID: <span className="text-text-2">{p.efootballId}</span></span>}
            <span><span className="text-text-2 tabular">{p.followersCount ?? 0}</span> followers · <span className="text-text-2 tabular">{p.followingCount ?? 0}</span> following</span>
            {p.memberSince && <span>Joined {date(p.memberSince)}</span>}
          </div>
        </div>
      </div>

      {self && p.completion && p.completion.percent < 100 && (
        <div className="card flex flex-col gap-3 border-warning/40 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="text-sm font-semibold text-text">Profile {p.completion.percent}% complete</div>
            <div className="text-xs text-text-3">Missing: {p.completion.missing.join(", ")}</div>
          </div>
          <ButtonLink href="/app/profile/edit" size="sm">Complete profile</ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { icon: <Medal className="size-4" />, label: "ELO rating", value: p.elo, hint: `Peak ${p.peakElo ?? p.elo}` },
          { icon: <Trophy className="size-4" />, label: "Titles", value: p.tournamentsWon ?? 0, hint: `${p.tournamentsPlayed ?? 0} tournaments played` },
          { icon: <Flame className="size-4" />, label: "Streak", value: p.currentStreak ?? 0, hint: `Best ${p.bestStreak ?? 0}` },
          { icon: <Gamepad2 className="size-4" />, label: "Matches", value: p.totals?.played ?? (p.competitive?.played ?? 0) + (p.casual?.played ?? 0), hint: `${p.totals?.wins ?? 0} wins overall` },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center gap-1.5 text-text-3">{s.icon}<span className="label-caps">{s.label}</span></div>
            <div className="mt-2 font-display text-3xl font-bold text-text tabular">{s.value}</div>
            <div className="mt-1 text-xs text-text-3">{s.hint}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RecordCard title="Competitive" r={p.competitive} rate={p.competitiveWinRate} note="Ranked & tournament matches · affects ELO" />
        <RecordCard title="Casual" r={p.casual} rate={p.casualWinRate} note="Friendlies · does not affect ELO" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card padded={false}>
          <div className="p-4 pb-2"><CardHeader title="Recent matches" /></div>
          <div className="px-1 pb-2">
            {!matchList ? <div className="p-4"><Skeleton className="h-40" /></div> : matchList.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-text-3">No confirmed matches yet.</p>
            ) : matchList.map((m) => <MatchRow key={m._id} m={m} me={userId} href={matchHref(m._id)} />)}
          </div>
        </Card>
        <Card>
          <CardHeader title="Achievements" icon={<Award className="size-4" />} />
          {p.achievements?.length ? (
            <ul className="space-y-2.5">
              {p.achievements.map((a, i) => (
                <li key={i} className="flex items-start gap-3 rounded-lg bg-surface-2 p-3">
                  <Trophy className={a.placement === 1 ? "size-5 text-accent" : "size-5 text-text-3"} />
                  <div>
                    <div className="text-sm font-medium text-text">{a.title}</div>
                    <div className="text-xs text-text-3">{date(a.awardedAt)} {a.verified && "· Verified by platform"}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-text-3">Tournament podium finishes show up here automatically.</p>}
        </Card>
      </div>
      {report && <ReportDialog open onClose={() => setReport(false)} targetType="user" targetId={userId} label={p.username} />}
    </div>
  );
}
