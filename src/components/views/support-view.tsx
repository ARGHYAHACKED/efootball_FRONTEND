"use client";

import clsx from "clsx";
import { ArrowLeft, CheckCircle2, LifeBuoy, MessageSquarePlus, Send, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { errorMessage, post } from "@/lib/api";
import { ago, date } from "@/lib/format";
import { useApi } from "@/lib/hooks";
import { useSocketEvent } from "@/lib/socket";
import { PageHeader } from "@/components/ui/data";
import { EmptyState, ErrorState, Modal } from "@/components/ui/feedback";
import { Avatar, Badge, Button, Card, Field, Input, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";

export const SUPPORT_CATEGORY_LABEL: Record<string, string> = {
  account: "Account & login",
  tournament: "Tournament",
  match_result: "Match result",
  payment: "Payment or refund",
  bug: "Something is broken",
  feedback: "Feedback or idea",
  other: "Something else",
};

const STATUS_LABEL: Record<string, string> = {
  open: "Waiting for support",
  answered: "Support replied",
  resolved: "Resolved",
  closed: "Closed",
};

interface TicketSummary {
  _id: string;
  subject: string;
  category: string;
  status: string;
  unreadForUser: boolean;
  createdAt: string;
  updatedAt: string;
  lastMessage: { body: string; staff: boolean } | null;
}
interface TicketMessage {
  _id: string;
  body: string;
  staff: boolean;
  createdAt: string;
  author?: { username: string; avatarUrl?: string };
}
interface Ticket extends Omit<TicketSummary, "lastMessage"> {
  messages: TicketMessage[];
}

/** Socket event the API sends when a support request changes. */
export const SUPPORT_UPDATED = "support:updated";

/**
 * Keep a support view fresh: reload at once when the API says a request changed,
 * and every 20 s while the tab is visible in case the live connection is down.
 */
export function useSupportLive(reload: () => unknown, ticketId?: string) {
  const ref = useRef(reload);
  ref.current = reload;
  useSocketEvent<{ ticketId?: string }>(SUPPORT_UPDATED, (p) => {
    if (!ticketId || p?.ticketId === ticketId) void ref.current();
  });
  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void ref.current(); };
    const timer = setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
}

/** List of the user's support requests, with a button to open a new one. */
export function SupportListView() {
  const list = useApi<TicketSummary[]>("/support/tickets");
  useSupportLive(list.reload);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="Help"
        title="Customer support"
        subtitle="Ask us anything about your account, tournaments, match results or payments. Our team replies here and by notification."
        actions={<Button icon={<MessageSquarePlus className="size-4" />} onClick={() => setOpen(true)}>New request</Button>}
      />

      {list.error && !list.data ? <ErrorState error={list.error} onRetry={list.reload} /> : !list.data ? <Skeleton className="h-64" /> :
        list.data.length === 0 ? (
          <Card>
            <EmptyState
              icon={<LifeBuoy className="size-6" />}
              title="No support requests yet"
              description="Stuck with something? Send us a message and the KickOff Arena team will get back to you."
              action={<Button icon={<MessageSquarePlus className="size-4" />} onClick={() => setOpen(true)}>Contact support</Button>}
            />
          </Card>
        ) : (
          <Card padded={false}>
            {list.data.map((t) => (
              <Link key={t._id} href={`/app/support/${t._id}`} className="flex items-start gap-3 border-b border-line px-4 py-4 last:border-0 hover:bg-surface-2/60">
                <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", t.unreadForUser ? "bg-accent" : "bg-transparent")} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={clsx("truncate text-sm", t.unreadForUser ? "font-semibold text-text" : "font-medium text-text")}>{t.subject}</span>
                    <StatusBadge status={t.status} label={STATUS_LABEL[t.status]} />
                  </div>
                  {t.lastMessage && (
                    <p className="mt-1 line-clamp-1 text-sm text-text-3">
                      {t.lastMessage.staff ? <span className="text-accent">Support: </span> : "You: "}
                      {t.lastMessage.body}
                    </p>
                  )}
                  <div className="mt-1 text-xs text-text-3">{SUPPORT_CATEGORY_LABEL[t.category] ?? t.category} · updated {ago(t.updatedAt)}</div>
                </div>
              </Link>
            ))}
          </Card>
        )}

      <NewTicketModal open={open} onClose={() => setOpen(false)} onCreated={(id) => router.push(`/app/support/${id}`)} />
    </div>
  );
}

function NewTicketModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("other");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = subject.trim().length >= 4 && message.trim().length >= 10;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const t = await post<{ _id: string }>("/support/tickets", { subject: subject.trim(), category, message: message.trim() });
      toast.success("Request sent. We will reply here soon.");
      setSubject(""); setMessage(""); setCategory("other");
      onClose();
      onCreated(t._id);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Contact support"
      description="Describe the problem. Include tournament or match names if it is about one."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!valid} icon={<Send className="size-4" />}>Send request</Button></>}
    >
      <div className="space-y-4">
        <Field label="What is it about?" required>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(SUPPORT_CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Subject" required hint="At least 4 characters">
          <Input value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Entry fee charged twice" />
        </Field>
        <Field label="Your message" required hint={`${message.trim().length}/4000 · at least 10 characters`}>
          <Textarea rows={6} value={message} maxLength={4000} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us what happened and what you expected." />
        </Field>
        <p className="text-xs text-text-3">Never share your password, OTP, card number or UPI PIN. Our team will never ask for them.</p>
      </div>
    </Modal>
  );
}

/** One support conversation. */
export function SupportThreadView({ id }: { id: string }) {
  const t = useApi<Ticket>(`/support/tickets/${id}`);
  useSupportLive(t.reload, id);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    try {
      const updated = await post<Ticket>(`/support/tickets/${id}/messages`, { message: reply.trim() });
      t.setData(() => updated);
      setReply("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const resolve = async () => {
    try {
      const updated = await post<Ticket>(`/support/tickets/${id}/resolve`);
      t.setData(() => updated);
      toast.success("Marked as resolved. Thanks!");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (t.error && !t.data) return <div className="mx-auto max-w-3xl"><ErrorState error={t.error} onRetry={t.reload} /></div>;
  if (!t.data) return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-80" /></div>;
  const d = t.data;
  const closed = d.status === "closed";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/app/support" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" /> All requests</Link>
      <PageHeader
        title={d.subject}
        subtitle={<span className="flex flex-wrap items-center gap-2">{SUPPORT_CATEGORY_LABEL[d.category] ?? d.category} · opened {date(d.createdAt, true)} <StatusBadge status={d.status} label={STATUS_LABEL[d.status]} /></span>}
        actions={d.status === "open" || d.status === "answered" ? <Button variant="outline" icon={<CheckCircle2 className="size-4" />} onClick={resolve}>Mark resolved</Button> : undefined}
      />

      <Card className="space-y-4">
        {d.messages.map((m) => (
          <div key={m._id} className={clsx("flex gap-3", !m.staff && "flex-row-reverse")}>
            {m.staff ? (
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><ShieldCheck className="size-4" /></span>
            ) : (
              <Avatar src={m.author?.avatarUrl} name={m.author?.username} size={36} />
            )}
            <div className={clsx("max-w-[80%] rounded-2xl px-4 py-3", m.staff ? "rounded-tl-sm border border-accent/25 bg-accent-soft/40" : "rounded-tr-sm bg-surface-2")}>
              <div className="mb-1 flex items-center gap-2 text-xs text-text-3">
                <span className="font-medium text-text-2">{m.staff ? "KickOff Arena support" : "You"}</span>
                {m.staff && <Badge tone="accent">Team</Badge>}
                <span>{ago(m.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text">{m.body}</p>
            </div>
          </div>
        ))}
      </Card>

      {closed ? (
        <Card className="text-center text-sm text-text-3">This request is closed. <Link href="/app/support" className="text-accent hover:underline">Open a new request</Link> if you still need help.</Card>
      ) : (
        <Card>
          <Textarea rows={4} value={reply} maxLength={4000} onChange={(e) => setReply(e.target.value)} placeholder={d.status === "resolved" ? "Still need help? Writing here reopens the request." : "Write a reply…"} />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-text-3">Never share passwords, OTPs or card details.</span>
            <Button onClick={send} loading={busy} disabled={!reply.trim()} icon={<Send className="size-4" />}>Send</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
