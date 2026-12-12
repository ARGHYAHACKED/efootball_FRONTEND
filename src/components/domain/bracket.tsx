"use client";

import clsx from "clsx";
import { CalendarClock } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { date } from "@/lib/format";
import type { Bracket, Fixture, StandingRow } from "@/lib/types";
import { SegmentedControl } from "@/components/ui/data";
import { EmptyState } from "@/components/ui/feedback";

function FixtureBox({ f, highlight, matchHref, onSchedule }: { f: Fixture; highlight?: string; matchHref?: (id: string) => string; onSchedule?: (f: Fixture) => void }) {
  const row = (side: Fixture["sideA"], score: number | undefined, won: boolean) => (
    <div className={clsx("flex items-center gap-2 px-2.5 py-1.5", won && "bg-accent-soft", side && highlight && side.user === highlight && "ring-1 ring-inset ring-accent/40")}>
      {side?.seed != null && <span className="w-4 text-[10px] text-text-3 tabular">{side.seed}</span>}
      <span className={clsx("flex-1 truncate text-[13px]", side ? (won ? "font-semibold text-text" : "text-text-2") : "italic text-text-3")}>
        {side?.displayName ?? (f.isBye ? "Bye" : "TBD")}
      </span>
      <span className={clsx("font-display text-sm font-bold tabular", won ? "text-accent" : "text-text-2")}>{score ?? ""}</span>
    </div>
  );
  const wonA = Boolean(f.winner && f.sideA && f.winner._id === f.sideA._id);
  const wonB = Boolean(f.winner && f.sideB && f.winner._id === f.sideB._id);
  const body = (
    <div className={clsx("w-[220px] overflow-hidden rounded-lg border bg-surface-2 divide-y divide-line", f.status === "disputed" ? "border-danger/50" : "border-line-strong")}>
      {row(f.sideA, f.scoreA, wonA)}
      {row(f.sideB, f.scoreB, wonB)}
      {(f.scheduledAt || onSchedule) && !f.isBye && (
        <div className="flex items-center justify-between px-2.5 py-1 text-[10.5px] text-text-3">
          <span className="flex items-center gap-1"><CalendarClock className="size-3" />{f.scheduledAt ? date(f.scheduledAt, true) : "Not scheduled"}</span>
          {onSchedule && f.status !== "confirmed" && (
            <button onClick={(e) => { e.preventDefault(); onSchedule(f); }} className="text-accent hover:underline">Set time</button>
          )}
        </div>
      )}
    </div>
  );
  return f.match && matchHref ? <Link href={matchHref(f.match)} className="block transition-transform hover:-translate-y-0.5">{body}</Link> : body;
}

export function StandingsTable({ rows, advance, title }: { rows: StandingRow[]; advance?: number; title?: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      {title && <div className="border-b border-line bg-surface-2/60 px-3 py-2 text-sm font-semibold">{title}</div>}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left">
            {["#", "Player", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"].map((h) => <th key={h} className="px-3 py-2 label-caps">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className={clsx("border-b border-line last:border-0", advance && i < advance && "bg-accent-soft/40")}>
              <td className="px-3 py-2 text-text-3 tabular">{i + 1}</td>
              <td className="px-3 py-2 font-medium text-text">{r.displayName ?? "—"}</td>
              {[r.played, r.wins, r.draws, r.losses, r.goalsFor, r.goalsAgainst].map((v, j) => <td key={j} className="px-3 py-2 text-text-2 tabular">{v}</td>)}
              <td className="px-3 py-2 text-text-2 tabular">{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</td>
              <td className="px-3 py-2 font-bold text-text tabular">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Renders knockout trees, group tables + fixtures, and league tables from GET /tournaments/:id/bracket. */
export function BracketView({ bracket, advancePerGroup, highlightUser, matchHref, onSchedule }: {
  bracket: Bracket; advancePerGroup?: number; highlightUser?: string; matchHref?: (id: string) => string; onSchedule?: (f: Fixture) => void;
}) {
  const hasGroups = bracket.matches.some((m) => m.stage === "group");
  const hasLeague = bracket.matches.some((m) => m.stage === "league");
  const hasKnockout = bracket.matches.some((m) => m.stage === "knockout");
  const stages = [hasGroups && "group", hasLeague && "league", hasKnockout && "knockout"].filter(Boolean) as string[];
  const [stage, setStage] = useState(stages[stages.length - 1] ?? "knockout");

  const knockoutRounds = useMemo(() => {
    const rounds = bracket.rounds.filter((r) => r.stage === "knockout").sort((a, b) => a.number - b.number);
    return rounds.map((r) => ({ round: r, fixtures: bracket.matches.filter((m) => m.round === r._id).sort((a, b) => a.position - b.position) }));
  }, [bracket]);

  if (!bracket.matches.length) return <EmptyState title="Bracket not generated yet" description="Fixtures appear here once the organizer starts the tournament." compact />;

  const roundList = (st: string) => {
    const rounds = bracket.rounds.filter((r) => r.stage === st).sort((a, b) => a.number - b.number);
    return rounds.map((r) => {
      const fx = bracket.matches.filter((m) => m.round === r._id).sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || a.position - b.position);
      return (
        <div key={r._id}>
          <div className="label-caps mb-2">{r.name}</div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {fx.map((f) => <FixtureBox key={f._id} f={f} highlight={highlightUser} matchHref={matchHref} onSchedule={onSchedule} />)}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="space-y-5">
      {stages.length > 1 && (
        <SegmentedControl
          options={stages.map((s) => ({ value: s, label: s === "group" ? "Group stage" : s === "league" ? "League" : "Knockout" }))}
          value={stage}
          onChange={setStage}
        />
      )}
      {stage === "knockout" && (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-8">
            {knockoutRounds.map(({ round, fixtures }) => (
              <div key={round._id} className="flex flex-col">
                <div className="label-caps mb-3">{round.name}</div>
                <div className="flex flex-1 flex-col justify-around gap-4">
                  {fixtures.map((f) => <FixtureBox key={f._id} f={f} highlight={highlightUser} matchHref={matchHref} onSchedule={onSchedule} />)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {(stage === "group" || stage === "league") && (
        <div className="space-y-6">
          {bracket.standings && (
            <div className="grid gap-4 lg:grid-cols-2">
              {Object.entries(bracket.standings).map(([g, rows]) => (
                <StandingsTable key={g} rows={rows} advance={stage === "group" ? advancePerGroup : undefined} title={stage === "group" ? `Group ${g}` : "League table"} />
              ))}
            </div>
          )}
          {roundList(stage)}
        </div>
      )}
    </div>
  );
}
