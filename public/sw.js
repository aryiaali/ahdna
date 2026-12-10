// Service worker: يعرض إشعارات «عهدنا» لما توصل من Firebase Cloud Messaging.
// نستقبل رسالة data فقط ونعرضها بأنفسنا، فما نحتاج نحمّل مكتبة Firebase هنا.
//
// data.type:
//   "remind"  تذكير بدعاء العهد، وفيه زر «قرأته ✓» يسجّل القراءة مباشرة
//   "partner" إشعار إن الشريك قرأ
//   "note"    رسالة جديدة في «أمان القائم»
//   "photo"   صورة جديدة في المعرض

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const d = payload.data || payload.notification || {};
  const isRemind = (d.type || "remind") === "remind";
  const isNote = d.type === "note" || d.type === "photo";
  event.waitUntil(
    self.registration.showNotification(d.title || "دعاء العهد", {
      body: d.body || "صباح الخير، هذا تذكيرٌ بدعاء العهد",
      icon: "/icon-512.png",
      badge: "/icon-512.png",
      dir: "rtl",
      lang: "ar",
      // التذكير الجديد يستبدل القديم بدل ما تتكدّس
      tag: isRemind ? "ahd-reminder" : isNote ? d.type : `partner-${d.kind || "ahd"}`,
      renotify: true,
      // الأزرار ما تطلع في الآيفون، هناك الضغط على الإشعار يفتح التطبيق مع زر التأكيد
      actions: isRemind ? [{ action: "done", title: "قرأتُه ✓" }] : [],
      data: { url: isRemind ? "/?remind=ahd" : d.url || (isNote ? "/support/" : "/log/") },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.action === "done" ? "/?confirm=ahd" : event.notification.data?.url || "/";
  const url = new URL(path, self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); return c.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});
