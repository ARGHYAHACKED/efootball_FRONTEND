"use client";

import clsx from "clsx";
import { Flag, Heart, ImagePlus, MessageCircle, MoreHorizontal, Pencil, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Paginated } from "@kickoff/shared";
import { del, errorMessage, get, patch, post, uploadImage } from "@/lib/api";
import { POST_CATEGORY_LABEL, ago } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import type { Comment, Post } from "@/lib/types";
import { Avatar, Badge, Button, Field, Select, Spinner, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/feedback";

export const REPORT_REASONS = ["spam", "harassment", "cheating", "fake_result", "inappropriate", "impersonation", "other"] as const;

export function ReportDialog({ open, onClose, targetType, targetId, label }: { open: boolean; onClose: () => void; targetType: "user" | "post" | "comment"; targetId: string; label: string }) {
  const [reason, setReason] = useState<string>("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Report ${label}`}
      description="Reports are reviewed by moderators. False reports may lead to restrictions."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await post("/reports", { targetType, targetId, reason, details: details.trim() || undefined });
                toast.success("Report submitted. Thanks for keeping the community fair.");
                onClose();
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            Submit report
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Reason">
          <Select value={reason} onChange={(e) => setReason(e.target.value)}>
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</option>)}
          </Select>
        </Field>
        <Field label="Details (optional)"><Textarea rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

const CATEGORIES = Object.keys(POST_CATEGORY_LABEL);

export function Composer({ onPosted, allowAnnouncement }: { onPosted: (p: Post) => void; allowAnnouncement?: boolean }) {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cats = CATEGORIES.filter((c) => allowAnnouncement || c !== "tournament_announcement");
  return (
    <div className="card p-4">
      <div className="flex gap-3">
        <Avatar src={user?.avatarUrl} name={user?.username} size={38} />
        <div className="min-w-0 flex-1 space-y-3">
          <Textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={3000}
            placeholder="Looking for a match, sharing a result, recruiting a 2v2 partner…"
            aria-label="Post content"
          />
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {images.map((src) => (
                <div key={src} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="size-20 rounded-md object-cover" />
                  <button onClick={() => setImages((i) => i.filter((x) => x !== src))} className="absolute -right-1.5 -top-1.5 rounded-full bg-surface-3 p-0.5" aria-label="Remove image"><X className="size-3" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 w-auto text-[13px]" aria-label="Category">
              {cats.map((c) => <option key={c} value={c}>{POST_CATEGORY_LABEL[c]}</option>)}
            </Select>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 5 * 1024 * 1024) return toast.error("Images must be under 5 MB");
              setUploading(true);
              try {
                const { url } = await uploadImage(f, "posts");
                setImages((i) => [...i, url]);
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setUploading(false);
                e.target.value = "";
              }
            }} />
            <Button size="sm" variant="ghost" icon={<ImagePlus className="size-4" />} loading={uploading} disabled={images.length >= 4} onClick={() => fileRef.current?.click()}>Image</Button>
            <span className="ml-auto text-xs text-text-3 tabular">{content.length}/3000</span>
            <Button
              size="sm"
              icon={<Send className="size-3.5" />}
              loading={busy}
              disabled={!content.trim()}
              onClick={async () => {
                setBusy(true);
                try {
                  const p = await post<Post>("/community/posts", { content: content.trim(), category, images });
                  setContent("");
                  setImages([]);
                  onPosted({ ...p, author: { _id: user!.id, username: user!.username }, isMine: true, likedByMe: false });
                  toast.success("Posted");
                } catch (err) {
                  toast.error(errorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Post
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Comments({ postId, onCount }: { postId: string; onCount: (d: number) => void }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  useEffect(() => {
    get<Paginated<Comment>>(`/community/posts/${postId}/comments?limit=50`).then((r) => setItems(r.items)).catch((e) => toast.error(errorMessage(e)));
  }, [postId]);
  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      {items === null ? <Spinner /> : items.map((c) => (
        <div key={c._id} className="group flex gap-2.5">
          <Avatar src={c.authorProfile?.avatarUrl} name={c.author?.username} size={28} />
          <div className="min-w-0 flex-1 rounded-lg bg-surface-2 px-3 py-2">
            <div className="flex items-center gap-2 text-xs">
              <Link href={`/players/${c.author?.username}`} className="font-semibold text-text hover:text-accent">{c.author?.username}</Link>
              <span className="text-text-3">{ago(c.createdAt)}</span>
              <span className="ml-auto flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                {c.isMine ? (
                  <button aria-label="Delete comment" className="text-text-3 hover:text-danger" onClick={async () => {
                    try {
                      await del(`/community/comments/${c._id}`);
                      setItems((i) => i?.filter((x) => x._id !== c._id) ?? null);
                      onCount(-1);
                    } catch (err) { toast.error(errorMessage(err)); }
                  }}><Trash2 className="size-3.5" /></button>
                ) : user && (
                  <button aria-label="Report comment" className="text-text-3 hover:text-warning" onClick={() => setReport(c._id)}><Flag className="size-3.5" /></button>
                )}
              </span>
            </div>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-text-2">{c.content}</p>
          </div>
        </div>
      ))}
      {user && (
        <form className="flex gap-2" onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setBusy(true);
          try {
            const c = await post<Comment>(`/community/posts/${postId}/comments`, { content: text.trim() });
            setItems((i) => [...(i ?? []), { ...c, author: { _id: user.id, username: user.username }, isMine: true }]);
            setText("");
            onCount(1);
          } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
        }}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a comment…" aria-label="Write a comment"
            className="h-9 flex-1 rounded-lg border border-line bg-surface-2 px-3 text-sm placeholder:text-text-3 focus:border-accent focus:outline-none" />
          <Button type="submit" size="sm" loading={busy} disabled={!text.trim()}>Reply</Button>
        </form>
      )}
      {report && <ReportDialog open onClose={() => setReport(null)} targetType="comment" targetId={report} label="comment" />}
    </div>
  );
}

export function PostCard({ p, onRemoved, onUpdated, canModerate }: { p: Post; onRemoved?: (id: string) => void; onUpdated?: (p: Post) => void; canModerate?: boolean }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(Boolean(p.likedByMe));
  const [likes, setLikes] = useState(p.likesCount);
  const [comments, setComments] = useState(p.commentsCount);
  const [showComments, setShowComments] = useState(false);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(p.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [report, setReport] = useState(false);

  const toggleLike = async () => {
    if (!user) return toast.error("Sign in to like posts");
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    try {
      if (next) await post(`/community/posts/${p._id}/like`);
      else await del(`/community/posts/${p._id}/like`);
    } catch (err) {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
      toast.error(errorMessage(err));
    }
  };

  const tournament = typeof p.tournament === "object" ? p.tournament : null;
  return (
    <article className={clsx("card p-4", p.hidden && "opacity-60")}>
      <header className="flex items-start gap-3">
        <Avatar src={p.authorProfile?.avatarUrl} name={p.author?.username} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/players/${p.author?.username}`} className="font-semibold text-text hover:text-accent">{p.author?.username}</Link>
            {p.author?.role === "organizer" && <Badge tone="accent">Organizer</Badge>}
            {(p.author?.role === "admin" || p.author?.role === "super_admin") && <Badge tone="info">Staff</Badge>}
            <span className="text-xs text-text-3">{ago(p.createdAt)}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge>{POST_CATEGORY_LABEL[p.category] ?? p.category}</Badge>
            {p.hidden && <Badge tone="danger">Hidden</Badge>}
          </div>
        </div>
        {user && (
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} onBlur={() => setTimeout(() => setMenu(false), 150)} className="rounded-md p-1.5 text-text-3 hover:bg-surface-2 hover:text-text" aria-label="Post options">
              <MoreHorizontal className="size-4" />
            </button>
            {menu && (
              <div className="absolute right-0 top-8 z-10 w-40 card p-1 shadow-xl">
                {p.isMine && <button onMouseDown={() => { setEditing(true); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-sm text-text-2 hover:bg-surface-2"><Pencil className="size-3.5" />Edit</button>}
                {(p.isMine || canModerate) && <button onMouseDown={() => { setConfirmDelete(true); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-sm text-danger hover:bg-danger-soft"><Trash2 className="size-3.5" />Delete</button>}
                {!p.isMine && <button onMouseDown={() => { setReport(true); setMenu(false); }} className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-sm text-text-2 hover:bg-surface-2"><Flag className="size-3.5" />Report</button>}
              </div>
            )}
          </div>
        )}
      </header>

      {editing ? (
        <div className="mt-3 space-y-2">
          <Textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={3000} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setDraft(p.content); }}>Cancel</Button>
            <Button size="sm" disabled={!draft.trim()} onClick={async () => {
              try {
                await patch(`/community/posts/${p._id}`, { content: draft.trim() });
                onUpdated?.({ ...p, content: draft.trim() });
                setEditing(false);
                toast.success("Post updated");
              } catch (err) { toast.error(errorMessage(err)); }
            }}>Save</Button>
          </div>
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-text">{p.content}</p>
      )}

      {p.images?.length > 0 && (
        <div className={clsx("mt-3 grid gap-2", p.images.length > 1 && "grid-cols-2")}>
          {p.images.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="max-h-80 w-full object-cover" loading="lazy" />
            </a>
          ))}
        </div>
      )}
      {tournament && (
        <Link href={`/tournaments/${tournament._id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:underline">
          View {tournament.name}
        </Link>
      )}

      <footer className="mt-4 flex items-center gap-1 border-t border-line pt-3">
        <button onClick={toggleLike} aria-pressed={liked} className={clsx("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors", liked ? "text-accent" : "text-text-3 hover:bg-surface-2 hover:text-text")}>
          <Heart className={clsx("size-4", liked && "fill-current")} /> <span className="tabular">{likes}</span>
        </button>
        <button onClick={() => setShowComments((s) => !s)} className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-text-3 hover:bg-surface-2 hover:text-text">
          <MessageCircle className="size-4" /> <span className="tabular">{comments}</span>
        </button>
      </footer>
      {showComments && <Comments postId={p._id} onCount={(d) => setComments((c) => c + d)} />}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete post?"
        description="This can't be undone."
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          try {
            await del(`/community/posts/${p._id}`);
            toast.success("Post deleted");
            onRemoved?.(p._id);
          } catch (err) { toast.error(errorMessage(err)); throw err; }
        }}
      />
      {report && <ReportDialog open onClose={() => setReport(false)} targetType="post" targetId={p._id} label="post" />}
    </article>
  );
}
