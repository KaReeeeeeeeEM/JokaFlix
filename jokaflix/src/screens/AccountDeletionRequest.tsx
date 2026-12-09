"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button";
import { toast } from "react-hot-toast";

export default function AccountDeletionRequest() {
  const router = useRouter();
  const [reason, setReason] = React.useState("");
  const [signedIn, setSignedIn] = React.useState<boolean | null>(null);
  const [existing, setExisting] = React.useState<{ status: string; created_at: string } | null>(null);
  const [confirmed, setConfirmed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { void fetch("/api/account-deletion-requests", { credentials: "include", cache: "no-store" }).then(async (response) => { if (response.status === 401) { setSignedIn(false); return; } const payload = await response.json(); setSignedIn(true); setExisting(payload.request); }).catch(() => setSignedIn(false)); }, []);
  const submit = async () => {
    if (!confirmed || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/account-deletion-requests", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not submit request.");
      toast.success("Your deletion request has been sent for review.");
      router.refresh();
      setExisting({ status: "pending", created_at: new Date().toISOString() });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not submit request."); }
    finally { setBusy(false); }
  };
  return <main className="account-deletion-page"><section className="account-deletion-card"><p className="section-kicker">Account and privacy</p><h1>Request account deletion</h1><p className="account-deletion-intro">Submit a request and our team will review it before any account data is removed.</p><ol><li><span>1</span><div><strong>Send your request</strong><p>Tell us if there is anything you would like us to know.</p></div></li><li><span>2</span><div><strong>We review and verify</strong><p>Your account stays active while the request is checked.</p></div></li><li><span>3</span><div><strong>Deletion is confirmed</strong><p>We will process the request and confirm when it is complete.</p></div></li></ol>{signedIn === false ? <Button asChild className="auth-primary-button"><Link href={`/signin?next=${encodeURIComponent("/account/delete")}`}>Sign in to continue</Link></Button> : existing && ["pending", "reviewing"].includes(existing.status) ? <div className="account-deletion-status"><CheckCircle2 /><div><strong>Request {existing.status}</strong><p>Submitted {new Date(existing.created_at).toLocaleDateString()} · You can keep using your account during review.</p></div></div> : <><label className="account-deletion-reason">Reason (optional)<textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} maxLength={1000} placeholder="Share a reason if you’d like to." /></label><label className="account-deletion-confirm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span><AlertTriangle /><span>I understand this submits a request for review and does not immediately delete my account.</span></span></label><Button className="auth-primary-button" disabled={!confirmed || busy || signedIn !== true} onClick={() => void submit()}>{busy ? "Submitting…" : "Submit deletion request"}</Button></>}<p className="account-deletion-help"><ShieldCheck /> Your request is handled securely and requires review before processing.</p></section></main>;
}
