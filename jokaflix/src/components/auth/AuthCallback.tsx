"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import { notifyAuthChanged } from "../../lib/auth-events";

type MeResponse = {
  user?: { role?: string | null } | null;
  profile?: { avatar_url?: string | null } | null;
};

const wait = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export default function AuthCallback({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const { refetch } = authClient.useSession();
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    const finishSignIn = async () => {
      for (let attempt = 0; attempt < 15; attempt += 1) {
        try {
          const response = await fetch("/api/me", { credentials: "include", cache: "no-store" });
          const data = await response.json().catch(() => ({})) as MeResponse;
          if (response.ok && data.user) {
            await refetch();
            if (cancelled) return;
            notifyAuthChanged({ user: data.user, profile: data.profile });
            const isAdmin = data.user.role === "admin" || data.user.role === "superadmin";
            const destination = isAdmin
              ? nextPath.startsWith("/admin") ? nextPath : "/admin"
              : nextPath.startsWith("/admin") ? "/profile" : nextPath;
            router.replace(destination);
            return;
          }
        } catch {
          // OAuth session cookies can take a moment to become visible after the provider redirect.
        }

        if (attempt < 14) await wait(300);
      }

      if (!cancelled) setError(true);
    };

    void finishSignIn();
    return () => { cancelled = true; };
  }, [nextPath, refetch, router]);

  return (
    <main className="auth-page auth-callback-page">
      <section className="auth-callback-card" aria-live="polite">
        {error ? (
          <>
            <p className="section-kicker">Sign-in incomplete</p>
            <h1>We couldn’t confirm your Google session.</h1>
            <p>Try signing in again. Your JokaFlix account has not been changed.</p>
            <Link className="auth-primary-button" href="/signin">Back to sign in</Link>
          </>
        ) : (
          <>
            <span className="auth-callback-spinner" aria-hidden="true" />
            <p className="section-kicker">Google sign-in</p>
            <h1>Finishing your sign-in</h1>
            <p>Checking your secure JokaFlix session…</p>
          </>
        )}
      </section>
    </main>
  );
}
