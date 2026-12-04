"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getCountryDataList } from "countries-list";
import { Check, CheckCircle2, ChevronDown, ChevronLeft, Eye, EyeOff, KeyRound, LogIn, UserPlus, X } from "lucide-react";
import { DashRing } from "../ui/dash-ring";
import { toast } from "react-hot-toast";
import { Button } from "../ui/button";
import { authClient } from "../../lib/auth-client";
import { ThemeToggle } from "../global/header/theme-toggle";
import Image from "next/image";
import { notifyAuthChanged } from "../../lib/auth-events";
import BrandMark from "../brand/BrandMark";
import { timeBasedCopy, useLocalDaypart } from "../../lib/time-of-day";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

type AuthMode = "signin" | "signup";

const genders = ["Prefer not to say", "Female", "Male", "Non-binary", "Other"];
const countries = getCountryDataList()
  .map((country) => country.name)
  .sort((a, b) => a.localeCompare(b));

const passwordRequirements = [
  { id: "length", label: "At least 10 characters", test: (password: string) => password.length >= 10 },
  { id: "uppercase", label: "One uppercase letter", test: (password: string) => /[A-Z]/.test(password) },
  { id: "lowercase", label: "One lowercase letter", test: (password: string) => /[a-z]/.test(password) },
  { id: "number", label: "One number", test: (password: string) => /\d/.test(password) },
  { id: "symbol", label: "One symbol", test: (password: string) => /[^A-Za-z0-9]/.test(password) },
];

type AuthErrorPayload = {
  code?: string;
  message?: string;
  error?: string | { code?: string; message?: string };
};

class AuthRequestError extends Error {
  code?: string;
  status: number;
  payload: AuthErrorPayload;

  constructor(message: string, status: number, payload: AuthErrorPayload) {
    super(message);
    this.name = "AuthRequestError";
    this.code = payload.code || (typeof payload.error === "object" ? payload.error.code : undefined);
    this.status = status;
    this.payload = payload;
  }
}

function passwordScore(password: string) {
  let score = 0;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

async function authFetch(path: string, body: Record<string, unknown>) {
  const response = await fetch(`/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as AuthErrorPayload;
  if (!response.ok) {
    const errorMessage =
      data?.message ||
      (typeof data?.error === "string" ? data.error : data?.error?.message) ||
      (response.status === 401 ? "Invalid email or password" : "We could not complete this auth request");
    throw new AuthRequestError(errorMessage, response.status, data);
  }
  return data;
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function normalizeUsername(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 24);
}

function isEmailNotVerifiedError(error: unknown) {
  if (!(error instanceof AuthRequestError)) return false;
  const raw = `${error.code || ""} ${error.message || ""}`.toLowerCase();
  return raw.includes("email_not_verified") || raw.includes("email not verified");
}

function signInErrorMessage(error: unknown, usingEmail: boolean) {
  if (!(error instanceof AuthRequestError)) {
    return error instanceof Error ? error.message : "Unable to sign in right now. Please try again.";
  }

  const raw = `${error.code || ""} ${error.message || ""}`.toLowerCase();

  if (raw.includes("invalid_email") && !raw.includes("password")) {
    return "Enter a valid email address, or use your username instead.";
  }

  if (raw.includes("invalid_email_or_password") || raw.includes("invalid_username_or_password") || raw.includes("invalid email or password") || raw.includes("invalid username or password")) {
    return usingEmail ? "Email and password don’t match. Try again or reset your password." : "Username and password don’t match. Try again or reset your password.";
  }

  if (raw.includes("email_not_verified") || raw.includes("email not verified")) {
    return usingEmail
      ? "Verify your email first. Check your inbox for the code."
      : "Sign in with your email to verify your account.";
  }

  if (raw.includes("failed_to_create_session") || raw.includes("failed_to_get_session")) {
    return "We couldn’t start your session. Please try again.";
  }

  if (error.status >= 500) {
    return "Sign-in is unavailable right now. Please try again shortly.";
  }

  return "Unable to sign in. Check your details and try again.";
}

function usernameSuggestions(name: string, email: string) {
  const source = normalizeUsername(name.replace(/\s+/g, "")) || normalizeUsername(email.split("@")[0] || "jokafan");
  const fallback = source.length >= 3 ? source : "jokafan";
  const suffix = String(Math.max(100, name.length * 17 + email.length * 11)).slice(0, 3);
  return Array.from(new Set([
    fallback,
    `${fallback}${new Date().getFullYear()}`.slice(0, 24),
    `${fallback}_${suffix}`.slice(0, 24),
  ]));
}

function redirectPathForSession(profileSession: unknown, fallback: string) {
  const role = (profileSession as { user?: { role?: string | null } })?.user?.role;
  const isAdmin = role === "superadmin" || role === "admin";
  const safeFallback = fallback.startsWith("/") && !fallback.startsWith("//") ? fallback : "/profile";

  if (isAdmin) return safeFallback.startsWith("/admin") ? safeFallback : "/admin";
  return safeFallback.startsWith("/admin") ? "/profile" : safeFallback;
}

function AuthDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
      <label className="auth-field">
        <span>{label}</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="auth-dropdown-trigger">
            <span>{value}</span>
            <ChevronDown />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="auth-dropdown-content" align="start">
          <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
            {options.map((option) => (
              <DropdownMenuRadioItem className="auth-dropdown-item" value={option} key={option}>
                {option}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </label>
  );
}

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const daypart = useLocalDaypart();
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = authClient.useSession();
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleConfigured, setGoogleConfigured] = React.useState(false);
  const [googleConfigLoading, setGoogleConfigLoading] = React.useState(true);
  const [usernameAvailable, setUsernameAvailable] = React.useState<boolean | null>(null);
  const [usernameChecking, setUsernameChecking] = React.useState(false);
  const [signupStep, setSignupStep] = React.useState(1);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    nationality: "Tanzania",
    gender: "Prefer not to say",
  });
  const score = passwordScore(form.password);
  const isSignUp = mode === "signup";
  const nextPath = searchParams?.get("next") || "/profile";
  const suggestions = React.useMemo(() => usernameSuggestions(form.name, form.email), [form.email, form.name]);
  const cleanUsername = normalizeUsername(form.username);
  const passwordsMatch = form.password.length > 0 && form.password === form.confirmPassword;
  const passwordChecks = passwordRequirements.map((requirement) => ({
    ...requirement,
    met: requirement.test(form.password),
  }));

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/google-config", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (active) setGoogleConfigured(result?.configured === true); })
      .catch(() => { if (active) setGoogleConfigured(false); })
      .finally(() => { if (active) setGoogleConfigLoading(false); });
    return () => { active = false; };
  }, []);

  const waitForProfileSession = React.useCallback(async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await session.refetch();
      const response = await fetch("/api/me", { credentials: "include", cache: "no-store" });
      const profileSession = await response.json().catch(() => ({}));
      if (response.ok && profileSession?.user) {
        return profileSession;
      }
      await wait(250);
    }

    throw new Error("Signed in, but your session is still starting. Please try again.");
  }, [session]);

  React.useEffect(() => {
    if (!session.data?.user) return;
    router.replace(redirectPathForSession({ user: session.data.user }, nextPath));
  }, [nextPath, router, session.data?.user]);

  React.useEffect(() => {
    if (!isSignUp || form.username.trim().length < 3) {
      setUsernameAvailable(null);
      setUsernameChecking(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setUsernameChecking(true);
      try {
        const response = await fetch("/api/user/username-availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: form.username.trim() }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.message || "Unable to check username");
        setUsernameAvailable(typeof result.available === "boolean" ? result.available : null);
      } catch {
        setUsernameAvailable(null);
      } finally {
        setUsernameChecking(false);
      }
    }, 380);

    return () => window.clearTimeout(timer);
  }, [form.username, isSignUp]);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const setField = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "username") {
      setUsernameAvailable(null);
      setUsernameChecking(value.trim().length >= 3);
    }
  };

  const canContinueSignup = () => {
    if (signupStep === 1) {
      return form.name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    }
    if (signupStep === 2) {
      return Boolean(form.nationality && form.gender);
    }
    return cleanUsername.length >= 3 && usernameAvailable !== false && !usernameChecking && score >= 4 && passwordsMatch;
  };

  const nextSignupStep = () => {
    if (!canContinueSignup()) {
      toast.error(
        signupStep === 1
          ? "Enter your name and a valid email"
          : signupStep === 2
            ? "Choose your nationality and gender"
            : passwordsMatch
              ? "Choose an available username and a stronger password"
              : "Confirm your password before creating the account"
      );
      return;
    }
    setSignupStep((step) => Math.min(step + 1, 3));
  };

  const signIn = async () => {
    const identifier = form.email.trim();
    if (!identifier) {
      toast.error("Enter your email or username");
      return;
    }
    if (!form.password) {
      toast.error("Enter your password");
      return;
    }

    setLoading(true);
    try {
      const path = identifier.includes("@") ? "/sign-in/email" : "/sign-in/username";
      const body = identifier.includes("@")
        ? { email: identifier.toLowerCase(), password: form.password, rememberMe: true, callbackURL: nextPath }
        : { username: identifier, password: form.password, rememberMe: true, callbackURL: nextPath };
      await authFetch(path, body);
      const profileSession = await waitForProfileSession();
      notifyAuthChanged(profileSession);
      router.refresh();
      toast.success("Signed in");
      router.push(redirectPathForSession(profileSession, nextPath));
    } catch (error) {
      const usingEmail = form.email.trim().includes("@");
      const message = signInErrorMessage(error, usingEmail);
      toast.error(message);

      if (usingEmail && isEmailNotVerifiedError(error)) {
        router.push(`/verify-email?email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const signUp = async () => {
    if (score < 4) {
      toast.error("Use a stronger password");
      return;
    }
    if (cleanUsername.length < 3) {
      toast.error("Choose a username with at least 3 characters");
      return;
    }
    if (usernameAvailable === false) {
      toast.error("That username is already taken");
      return;
    }
    if (!passwordsMatch) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const emailHealth = await fetch("/api/email/health", { method: "POST" });
      if (!emailHealth.ok) {
        const data = await emailHealth.json().catch(() => ({}));
        throw new Error(data?.message || "Email delivery is not available right now");
      }
      await authFetch("/sign-up/email", {
        name: form.name.trim() || form.username.trim(),
        email: form.email.trim(),
        username: cleanUsername,
        displayUsername: cleanUsername,
        password: form.password,
        nationality: form.nationality,
        gender: form.gender,
        callbackURL: "/profile",
      });
      toast.success("Code sent. Check your inbox.");
      router.push(`/verify-email?email=${encodeURIComponent(form.email.trim())}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create account");
    } finally {
      setLoading(false);
    }
  };

  const signInWithPasskey = async () => {
    setLoading(true);
    try {
      const result = await authClient.signIn.passkey();
      if (result.error) throw new Error(result.error.message);
      const profileSession = await waitForProfileSession();
      notifyAuthChanged(profileSession);
      router.refresh();
      toast.success("Signed in with passkey");
      router.push(redirectPathForSession(profileSession, nextPath));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Passkey sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setLoading(true);
    try {
      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/profile";
      const callbackURL = "/auth/callback?next=" + encodeURIComponent(safeNext);
      const result = await authClient.signIn.social({ provider: "google", callbackURL });
      if (result.error) throw new Error(result.error.message || "Google sign-in could not start");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in could not start");
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-page-shell reveal-up">
        <div className={`auth-form-panel ${isSignUp ? "is-signup" : "is-signin"}`}>
          <Link className="auth-page-brand" href="/" aria-label="JokaFlix home">
            <BrandMark size={48} priority />
          </Link>
          <div className="auth-theme-toggle"><ThemeToggle /></div>
          <div className="auth-copy">
            <p>{isSignUp ? "Start your account" : "Welcome back"}</p>
            <h1>{isSignUp ? "Create account" : "Sign in"}</h1>
            <span>{isSignUp ? "Build your watchlist, ratings, and recommendations." : "Return to your profile, ratings, and continue watching."}</span>
          </div>

          {isSignUp && (
            <div className="auth-stepper" aria-label="Signup steps">
              {[1, 2, 3].map((step) => (
                <React.Fragment key={step}>
                  <span className={`auth-step-dot ${signupStep >= step ? "is-active" : ""} ${signupStep === step ? "is-current" : ""}`}>
                    {step}
                  </span>
                  {step < 3 && <i className={signupStep > step ? "is-active" : ""} />}
                </React.Fragment>
              ))}
            </div>
          )}

          {!isSignUp ? (
            <>
              <label className="auth-field">
                <span>What email or username do you use?</span>
                <input value={form.email} onChange={update("email")} placeholder="you@email.com or username" />
              </label>
              <label className="auth-field">
                <span>Your password</span>
                <div className="auth-password-row">
                  <input type={showPassword ? "text" : "password"} value={form.password} onChange={update("password")} placeholder="Use a strong password" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Toggle password visibility">
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
              <Link href="/forgot-password" className="auth-forgot-link">
                Forgot password?
              </Link>
            </>
          ) : signupStep === 1 ? (
            <>
              <label className="auth-field">
                <span>What should we call you?</span>
                <input value={form.name} onChange={update("name")} placeholder="Your full name" />
              </label>
              <label className="auth-field">
                <span>What email do you use?</span>
                <input value={form.email} onChange={update("email")} placeholder="you@email.com" />
              </label>
            </>
          ) : signupStep === 2 ? (
            <div className="auth-select-grid">
              <AuthDropdown label="Where do you call home?" value={form.nationality} options={countries} onChange={(value) => setField("nationality", value)} />
              <AuthDropdown label="How do you identify?" value={form.gender} options={genders} onChange={(value) => setField("gender", value)} />
            </div>
          ) : (
            <>
              <label className="auth-field">
                <span>What should your JokaFlix handle be?</span>
                <input value={form.username} onChange={(event) => setField("username", normalizeUsername(event.target.value))} placeholder="jokafan" />
                <div className="auth-username-suggestions" aria-label="Username suggestions">
                  {suggestions.map((suggestion) => (
                    <button type="button" key={suggestion} onClick={() => setField("username", suggestion)}>
                      {suggestion}
                    </button>
                  ))}
                </div>
                {form.username.trim().length >= 3 && (
                  <small className={usernameAvailable ? "auth-ok" : usernameAvailable === false ? "auth-bad" : "auth-muted"}>
                    {usernameChecking ? "Checking username..." : usernameAvailable ? "Username is available" : usernameAvailable === false ? "Username is already taken" : "Type to check availability"}
                  </small>
                )}
              </label>
              <label className="auth-field">
                <span>Password</span>
                <div className="auth-password-row">
                  <input type={showPassword ? "text" : "password"} value={form.password} onChange={update("password")} placeholder="Use a strong password" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Toggle password visibility">
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                <div className="auth-password-rules">
                  {passwordChecks.map((requirement) => (
                    <span className={requirement.met ? "is-met" : ""} key={requirement.id}>
                      {requirement.met ? <Check /> : <X />}
                      {requirement.label}
                    </span>
                  ))}
                </div>
              </label>
              <label className="auth-field">
                <span>Confirm password</span>
                <div className="auth-password-row">
                  <input type={showPassword ? "text" : "password"} value={form.confirmPassword} onChange={update("confirmPassword")} placeholder="Repeat your password" />
                  <CheckCircle2 className={passwordsMatch ? "auth-confirm-icon is-valid" : "auth-confirm-icon"} />
                </div>
                {form.confirmPassword.length > 0 && !passwordsMatch && <small className="auth-bad">Passwords do not match</small>}
              </label>
            </>
          )}

          {isSignUp ? (
            <div className="auth-step-actions">
              {signupStep > 1 && (
                <Button variant="ghost" className="auth-back-button" onClick={() => setSignupStep((step) => Math.max(1, step - 1))} disabled={loading}>
                  <ChevronLeft />
                  Back
                </Button>
              )}
              <Button className="auth-primary-button" onClick={signupStep === 3 ? signUp : nextSignupStep} disabled={loading || (signupStep === 3 && !canContinueSignup())}>
                {loading ? <DashRing className="button-dash-ring" /> : signupStep === 3 ? <UserPlus /> : null}
                {signupStep === 3 ? "Create account" : "Continue"}
              </Button>
            </div>
          ) : (
            <Button className="auth-primary-button" onClick={signIn} disabled={loading}>
              {loading ? <DashRing className="button-dash-ring" /> : <LogIn />}
              Sign in
            </Button>
          )}

          {!isSignUp && (
            <Button variant="ghost" className="auth-passkey-button" onClick={signInWithPasskey} disabled={loading}>
              <KeyRound />
              Sign in with passkey
            </Button>
          )}

          <Button variant="ghost" className="auth-google-button" onClick={signInWithGoogle} disabled={loading || googleConfigLoading || !googleConfigured}>
            <svg aria-hidden="true" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.7c3.9-3.6 6-8.8 6-14.8Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.7-5c-1.9 1.3-4.2 2-6.8 2-5.2 0-9.5-3.5-11.1-8.2H6v5.2A20 20 0 0 0 24 44Z"/><path fill="#4A90E2" d="M12.9 28a12 12 0 0 1 0-7.9v-5.2H6a20 20 0 0 0 0 18.3l6.9-5.2Z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 6 14.9l6.9 5.2C14.5 15.5 18.8 12 24 12Z"/></svg>
            Continue with Google
          </Button>

          <p className="auth-switch-copy">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}
            <Link href={isSignUp ? "/signin" : "/signup"}>{isSignUp ? "Sign in" : "Get access"}</Link>
          </p>
        </div>

        <aside className={`auth-carousel-panel ${isSignUp ? "is-signup" : "is-signin"}`} aria-label="A warm welcome to JokaFlix">
          <Image fill priority sizes="(max-width: 1199px) 100vw, 42vw" quality={75} src={isSignUp ? "/illustrations/auth-signup.jpg" : "/illustrations/auth-signin.jpg"} alt={isSignUp ? "Friends enjoying a film together" : "A movie fan enjoying a film at home"} className="auth-carousel-bg" />
          <div className="auth-carousel-copy">
            <p className="auth-carousel-kicker">A GOOD PLACE FOR A GOOD STORY</p>
            <h2>{isSignUp ? "Hello, movie lover." : daypart ? timeBasedCopy[daypart].authWelcome : "A good story is waiting."}</h2>
            <p>{isSignUp ? "Build your watchlist, find new favorites, and keep every story close." : "Your watchlist, ratings, and next episode are right where you left them."}</p>
          </div>
          <span className="auth-legal-note">© 2026 JokaFlix. All stories welcome.</span>
        </aside>
      </section>
    </main>
  );
}
