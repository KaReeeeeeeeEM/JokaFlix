self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
    const existing = clients.find((client) => client.url === target);
    return existing ? existing.focus() : self.clients.openWindow(target);
  }));
});

importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js");

const serialized = new URL(self.location.href).searchParams.get("config");
if (serialized) {
  try {
    firebase.initializeApp(JSON.parse(serialized));
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      const title = payload.data?.title || payload.notification?.title || "JokaFlix";
      const options = { body: payload.data?.body || payload.notification?.body || "A new story is ready for you.", image: payload.data?.imageUrl, icon: "/jokaflix-mark.png", badge: "/jokaflix-mark.png", data: payload.data || {} };
      return self.registration.showNotification(title, {
        ...options,
        tag: `jokaflix-${payload.data?.titleId || payload.data?.type || Date.now()}`,
        renotify: true,
        requireInteraction: payload.data?.type === "push-preview",
      });
    });
  } catch (error) {
    console.error("Unable to initialize JokaFlix push messaging", error);
  }
}

