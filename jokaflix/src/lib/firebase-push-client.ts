"use client";

export type FirebasePushConfig = {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId: string;
  appId: string;
  vapidKey: string;
};

export const FIREBASE_PUSH_SCOPE = "/firebase-cloud-messaging-push-scope/";

async function waitForActivation(registration: ServiceWorkerRegistration) {
  if (registration.active?.state === "activated") return;

  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker) throw new Error("The push service worker could not start.");

  await new Promise<void>((resolve, reject) => {
    const checkState = () => {
      if (worker.state === "activated") {
        worker.removeEventListener("statechange", checkState);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", checkState);
        reject(new Error("The push service worker could not activate."));
      }
    };

    worker.addEventListener("statechange", checkState);
    checkState();
  });

  if (String(registration.active?.state) !== "activated") {
    throw new Error("The push service worker is not active yet.");
  }
}

export async function getFirebasePushRuntime(config: FirebasePushConfig) {
  const [{ getApps, initializeApp }, { getMessaging, getToken, isSupported }] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);

  if (!(await isSupported())) return null;

  const app = getApps().find((item) => item.name === "jokaflix-web-push") || initializeApp(config, "jokaflix-web-push");
  const encodedConfig = encodeURIComponent(JSON.stringify(config));
  const registration = await navigator.serviceWorker.register(
    `${FIREBASE_PUSH_SCOPE}firebase-messaging-sw.js?config=${encodedConfig}`,
    { scope: FIREBASE_PUSH_SCOPE, updateViaCache: "none" },
  );
  await waitForActivation(registration);

  const messaging = getMessaging(app);
  const token = "Notification" in window && Notification.permission === "granted"
    ? await getToken(messaging, {
        vapidKey: config.vapidKey,
        serviceWorkerRegistration: registration,
      })
    : "";

  return { messaging, registration, token };
}
