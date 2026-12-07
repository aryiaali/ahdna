// Service worker: يعرض إشعار تذكير الصبح لما يوصل من Firebase Cloud Messaging.
// نستقبل رسالة data فقط ونعرضها بأنفسنا، فما نحتاج نحمّل مكتبة Firebase هنا.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const d = payload.data || payload.notification || {};
  const title = d.title || "دعاء العهد";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: d.body || "صباح الخير، هذا تذكير بدعاء العهد",
      icon: "/icon-512.png",
      badge: "/icon-512.png",
      dir: "rtl",
      lang: "ar",
      tag: "ahd-reminder",
      renotify: true,
      data: { url: d.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); return c.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});
