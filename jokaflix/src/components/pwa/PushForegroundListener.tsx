"use client";

import * as React from "react";
import toast from "react-hot-toast";
import { getFirebasePushRuntime } from "../../lib/firebase-push-client";

export default function PushForegroundListener() {
  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    if (!("Notification" in window) || !localStorage.getItem("jokaflix-push-token") || Notification.permission !== "granted") return;
    void (async () => {
      try {
        const configResponse = await fetch("/api/push/config", { cache: "no-store" }).then((r) => r.json());
        if (!configResponse.ready || cancelled) return;
        const runtime = await getFirebasePushRuntime(configResponse.config);
        if (!runtime || cancelled) return;
        const { onMessage } = await import("firebase/messaging");
        const previousToken = localStorage.getItem("jokaflix-push-token");
        if (runtime.token && runtime.token !== previousToken) {
          const response = await fetch("/api/push/subscriptions", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: runtime.token, deviceLabel: navigator.userAgent.slice(0, 90) }) });
          if (response.ok) {
            if (previousToken) await fetch("/api/push/subscriptions", { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: previousToken }) });
            localStorage.setItem("jokaflix-push-token", runtime.token);
          }
        }
        unsubscribe = onMessage(runtime.messaging, (payload) => {
          const title = payload.data?.title || payload.notification?.title || "JokaFlix";
          const body = payload.data?.body || payload.notification?.body;
          toast(`${title}${body ? ` · ${body}` : ""}`);
          void runtime.registration.showNotification(title, {
            body,
            icon: "/jokaflix-mark.png",
            badge: "/jokaflix-mark.png",
            data: { url: payload.data?.url || "/" },
            ...(payload.data?.imageUrl ? { image: payload.data.imageUrl } : {}),
            tag: `jokaflix-${payload.data?.titleId || payload.data?.type || Date.now()}`,
            renotify: true,
            requireInteraction: payload.data?.type === "push-preview",
          } as NotificationOptions).catch(() => {
            toast.error("The browser blocked this notification. Check the site’s notification permission.");
          });
        });
      } catch { /* Push is optional and must not interrupt browsing. */ }
    })();
    return () => { cancelled = true; unsubscribe?.(); };
  }, []);
  return null;
}
