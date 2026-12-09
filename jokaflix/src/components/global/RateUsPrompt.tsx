"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { toast } from "react-hot-toast";

const PROMPT_KEY = "jf-rate-prompt-after";

export default function RateUsPrompt() {
  const [open, setOpen] = React.useState(false);
  const [rating, setRating] = React.useState(0);
  const [includeReview, setIncludeReview] = React.useState(false);
  const [review, setReview] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;
    void fetch("/api/me", { credentials: "include", cache: "no-store" }).then((response) => response.json()).then((payload) => {
      if (cancelled || !payload.user) return;
      const nextPrompt = Number(localStorage.getItem(PROMPT_KEY) || 0);
      if (!nextPrompt) localStorage.setItem(PROMPT_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
      else if (Date.now() >= nextPrompt) timer = window.setTimeout(() => setOpen(true), 90_000);
    }).catch(() => undefined);
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, []);
  const snooze = (days: number) => { localStorage.setItem(PROMPT_KEY, String(Date.now() + days * 24 * 60 * 60 * 1000)); setOpen(false); };
  const submit = async () => {
    if (!rating || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/feedback", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, review: includeReview ? review : "" }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not save feedback.");
      toast.success("Thanks for sharing your feedback!");
      snooze(45);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save feedback."); }
    finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) snooze(7); else setOpen(true); }}><DialogContent className="rate-us-dialog"><p className="section-kicker">A quick favor</p><DialogTitle>How is JokaFlix working for you?</DialogTitle><DialogDescription>Your rating helps us make the experience better.</DialogDescription><div className="rate-us-stars" role="radiogroup" aria-label="Rate JokaFlix">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} role="radio" aria-checked={rating === value} aria-label={`${value} star${value === 1 ? "" : "s"}`} onClick={() => setRating(value)}><Star fill={rating >= value ? "currentColor" : "none"} /></button>)}</div><label className="rate-us-review-toggle"><input type="checkbox" checked={includeReview} onChange={(event) => setIncludeReview(event.target.checked)} /> I’d like to leave a written review</label>{includeReview && <textarea value={review} onChange={(event) => setReview(event.target.value)} maxLength={2000} placeholder="What should we know?" rows={4} />}<div className="rate-us-actions"><Button variant="ghost" onClick={() => snooze(7)}>Maybe later</Button><Button className="auth-primary-button" disabled={!rating || busy} onClick={() => void submit()}>{busy ? "Sending…" : "Submit rating"}</Button></div></DialogContent></Dialog>;
}
