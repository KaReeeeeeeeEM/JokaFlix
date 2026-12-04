"use client";

import * as React from "react";
import { BellRing, CalendarDays, Clapperboard, FlaskConical } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../ui/button";
import { DashRing } from "../ui/dash-ring";
import { getFirebasePushRuntime, type FirebasePushConfig } from "../../lib/firebase-push-client";

export default function PushNotificationSettings() {
  const [config, setConfig] = React.useState<FirebasePushConfig | null>(null);
  const [enabled, setEnabled] = React.useState(false);
  const [releases, setReleases] = React.useState(true);
  const [holidays, setHolidays] = React.useState(true);
  const [releaseEmails, setReleaseEmails] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [testing, setTesting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/push/config", { cache: "no-store" }).then((r) => r.json()), fetch("/api/push/preferences", { credentials: "include", cache: "no-store" }).then((r) => r.ok ? r.json() : null)])
      .then(async ([configResponse, prefs]) => {
        if (configResponse?.ready) setConfig(configResponse.config);
        if (prefs) { setReleases(prefs.releases_enabled !== false); setHolidays(prefs.holidays_enabled !== false); setReleaseEmails(prefs.release_emails_enabled === true); }
        let token = typeof window !== "undefined" ? localStorage.getItem("jokaflix-push-token") : null;
        if (!token || !configResponse?.ready || !("Notification" in window) || Notification.permission !== "granted") {
          if (active) setEnabled(false);
          return;
        }

        const runtime = await getFirebasePushRuntime(configResponse.config);
        if (!runtime?.token) {
          if (active) setEnabled(false);
          return;
        }

        if (runtime.token !== token) {
          const saveResponse = await fetch("/api/push/subscriptions", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: runtime.token, deviceLabel: navigator.userAgent.slice(0, 90) }) });
          if (!saveResponse.ok) throw new Error("Could not refresh this device’s push subscription");
          await fetch("/api/push/subscriptions", { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
          localStorage.setItem("jokaflix-push-token", runtime.token);
          token = runtime.token;
        }

        const response = await fetch("/api/push/subscriptions", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, check: true }) });
        const status = response.ok ? await response.json() : null;
        if (active) setEnabled(status?.subscribed === true);
      }).catch(() => { if (active) setEnabled(false); });
    return () => { active = false; };
  }, []);

  const savePrefs = async (nextReleases = releases, nextHolidays = holidays, nextEmails = releaseEmails) => {
    try {
      const response = await fetch("/api/push/preferences", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ releasesEnabled: nextReleases, holidaysEnabled: nextHolidays, releaseEmailsEnabled: nextEmails }) });
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in to save notification preferences" : "Could not save notification preferences");
      setReleases(nextReleases); setHolidays(nextHolidays); setReleaseEmails(nextEmails);
      toast.success("Notification preferences saved");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save notification preferences"); }
  };

  const enable = async () => {
    if (!config) { toast.error("Push notifications need Firebase project settings first"); return; }
    if (!("serviceWorker" in navigator) || !("Notification" in window)) { toast.error("This browser does not support web push"); return; }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Allow browser notifications to receive release alerts");
      const runtime = await getFirebasePushRuntime(config);
      if (!runtime) throw new Error("Push notifications are not available in this browser");
      const token = runtime.token;
      if (!token) throw new Error("Firebase could not create a device subscription");
      const response = await fetch("/api/push/subscriptions", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, deviceLabel: navigator.userAgent.slice(0, 90) }) });
      if (!response.ok) { const result = await response.json().catch(() => ({})); throw new Error(result.error || "Could not save this device"); }
      const previousToken = localStorage.getItem("jokaflix-push-token");
      if (previousToken && previousToken !== token) {
        await fetch("/api/push/subscriptions", { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: previousToken }) });
      }
      localStorage.setItem("jokaflix-push-token", token);
      setEnabled(true);
      toast.success("Release alerts are on");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not enable notifications"); }
    finally { setBusy(false); }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const token = localStorage.getItem("jokaflix-push-token");
      if (config && "serviceWorker" in navigator) {
        try {
          const runtime = await getFirebasePushRuntime(config);
          if (runtime) {
            const { deleteToken } = await import("firebase/messaging");
            await deleteToken(runtime.messaging);
          }
        } catch { /* The server subscription is still removed below. */ }
      }
      const response = await fetch("/api/push/subscriptions", { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      if (!response.ok) throw new Error("Could not disable notifications on this device. Please try again.");
      localStorage.removeItem("jokaflix-push-token"); setEnabled(false); toast.success("Push alerts disabled on this device");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not disable notifications");
    } finally { setBusy(false); }
  };

  const tryDemo = async () => {
    const token = localStorage.getItem("jokaflix-push-token");
    if (!enabled || !token) { toast("Enable push on this device first, then try the preview.", { icon: <BellRing className="push-toast-icon" /> }); return; }
    setTesting(true);
    try {
      const response = await fetch("/api/push/test", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We could not send the preview just yet.");
      toast.success("Firebase accepted the preview. Check your browser or system notifications.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send the push preview"); }
    finally { setTesting(false); }
  };

  return <section className="notification-settings-card">
    <div className="notification-settings-heading"><span><BellRing /></span><div><h3>Release &amp; holiday alerts</h3><p>Choose what JokaFlix can send to this device.</p></div></div>
    <div className="notification-preference-row"><span><Clapperboard /> New releases</span><button type="button" role="switch" aria-checked={releases} className={`notification-switch ${releases ? "is-on" : ""}`} onClick={() => void savePrefs(!releases, holidays)} /></div>
    <div className="notification-preference-row"><span><CalendarDays /> Holiday movie picks</span><button type="button" role="switch" aria-checked={holidays} className={`notification-switch ${holidays ? "is-on" : ""}`} onClick={() => void savePrefs(releases, !holidays)} /></div>
    <div className="notification-preference-row"><span><Clapperboard /> Monthly release email</span><button type="button" role="switch" aria-checked={releaseEmails} className={`notification-switch ${releaseEmails ? "is-on" : ""}`} onClick={() => void savePrefs(releases, holidays, !releaseEmails)} /></div>
    <Button className="auth-primary-button" onClick={() => void (enabled ? disable() : enable())} disabled={busy}>{busy ? <><DashRing className="button-dash-ring" /> Updating alerts…</> : enabled ? "Disable push on this device" : "Enable push notifications"}</Button>
    <div className="push-demo-invite"><span>Not sure what push notifications look like?</span><Button variant="ghost" className="push-demo-button" onClick={() => void tryDemo()} disabled={testing || busy || !enabled}>{testing ? <><DashRing className="button-dash-ring" /> Sending…</> : <><FlaskConical /> Try a preview</>}</Button></div>
    {!config && <small className="notification-config-hint">Firebase keys are required to activate web push in this environment.</small>}
  </section>;
}
