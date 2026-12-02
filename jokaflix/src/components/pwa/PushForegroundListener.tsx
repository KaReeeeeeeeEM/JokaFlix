"use client";

import * as React from "react";
import toast from "react-hot-toast";

export default function PushForegroundListener() {
  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    if (!("Notification" in window) || !localStorage.getItem("jokaflix-push-token") || Notification.permission !== "granted") return;
    void (async () => {
      try {
        const configResponse = await fetch("/api/push/config", { cache: "no-store" }).then((r) => r.json());
        if (!configResponse.ready || cancelled) return;
        const { initializeApp, getApps } = await import("firebase/app");
        const { getMessaging, onMessage, isSupported } = await import("firebase/messaging");
        if (!(await isSupported()) || cancelled) return;
        const app = getApps().find((item) => item.name === "jokaflix-web-push") || initializeApp(configResponse.config, "jokaflix-web-push");
        unsubscribe = onMessage(getMessaging(app), (payload) => {
          const title = payload.data?.title || payload.notification?.title || "JokaFlix";
          const body = payload.data?.body || payload.notification?.body;
          toast(`${title}${body ? ` · ${body}` : ""}`);
          void navigator.serviceWorker.ready.then((registration) => registration.showNotification(title, {
            body,
            icon: "/jokaflix-mark.png",
            badge: "/jokaflix-mark.png",
            data: { url: payload.data?.url || "/" },
            ...(payload.data?.imageUrl ? { image: payload.data.imageUrl } : {}),
          } as NotificationOptions));
        });
      } catch { /* Push is optional and must not interrupt browsing. */ }
    })();
    return () => { cancelled = true; unsubscribe?.(); };
  }, []);
  return null;
}
