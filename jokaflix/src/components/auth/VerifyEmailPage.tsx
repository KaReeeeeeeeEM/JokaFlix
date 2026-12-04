"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck, RotateCcw } from "lucide-react";
import { DashRing } from "../ui/dash-ring";
import { toast } from "react-hot-toast";
import BrandMark from "../brand/BrandMark";

async function authFetch(path: string, body: Record<string, unknown>) {
  const response = await fetch(`/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || data?.error || "Verification failed");
  }
  return data;
}

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams?.get("email") || "";
  const [otp, setOtp] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const submittedOtpRef = React.useRef("");

  const cleanEmail = email.trim();
  const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);

  const verify = React.useCallback(async (code: string) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Open the verification page from the email we sent you");
      return;
    }
    if (code.length !== 6 || loading || submittedOtpRef.current === code) {
      return;
    }

    submittedOtpRef.current = code;
    setLoading(true);
    try {
      await authFetch("/email-otp/verify-email", { email: cleanEmail, otp: code });
      toast.success("Email verified. You can sign in.");
      router.push("/signin");
    } catch (error) {
      submittedOtpRef.current = "";
      toast.error(error instanceof Error ? error.message : "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  }, [cleanEmail, loading, router]);

  const handleOtpChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextOtp = event.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(nextOtp);
    if (nextOtp.length < 6) {
      submittedOtpRef.current = "";
    }
    if (nextOtp.length === 6) {
      void verify(nextOtp);
    }
  };

  const resend = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Enter your email before requesting a new code");
      return;
    }

    setResending(true);
    try {
      await authFetch("/email-otp/send-verification-otp", { email: cleanEmail, type: "email-verification" });
      toast.success("New code sent. Check your inbox.");
      setOtp("");
      submittedOtpRef.current = "";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to resend code");
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-page-shell reveal-up">
        <div className="auth-form-panel is-otp">
          <Link className="auth-page-brand" href="/" aria-label="JokaFlix home"><BrandMark size={48} priority /></Link>
          <div className="auth-otp-icon">
            <MailCheck />
          </div>

          <div className="auth-copy auth-otp-copy">
            <p>Email verification</p>
            <h1>Enter your code</h1>
            <span>We sent a one-time code to your email. Use it to activate ratings, watchlists, and recommendations.</span>
          </div>

          <div className="auth-otp-fields">
            <label className="auth-field">
              <span>What code did we send you?</span>
              <input
                value={cleanOtp}
                onChange={handleOtpChange}
                placeholder="000000"
                inputMode="numeric"
                className="auth-otp-input"
                disabled={loading}
              />
            </label>
          </div>

          <div className="auth-otp-actions">
            {loading ? (
              <div className="auth-otp-status" aria-live="polite">
                <DashRing className="button-dash-ring" />
                Verifying code
              </div>
            ) : null}

            <button className="auth-otp-resend" type="button" onClick={resend} disabled={resending}>
              {resending ? <DashRing className="button-dash-ring" /> : <RotateCcw />}
              Send a new code
            </button>
          </div>

          <p className="auth-switch-copy auth-otp-switch">
            Already verified?
            <Link href="/signin">Sign in</Link>
          </p>
        </div>

        <aside className="auth-carousel-panel" aria-label="Confirm your JokaFlix account">
          <Image fill priority sizes="(max-width: 1199px) 100vw, 42vw" quality={75} src="/illustrations/auth-verification.jpg" alt="A movie fan checking a verification message on their phone" className="auth-carousel-bg" />
          <div className="auth-carousel-copy"><p className="auth-carousel-kicker">ONE QUICK CHECK</p><h2>Then you’re in.</h2><p>Verify your email to keep your ratings, saved releases, and watchlist in sync.</p></div>
          <span className="auth-legal-note">© 2026 JokaFlix. All stories welcome.</span>
        </aside>
      </section>
    </main>
  );
}
