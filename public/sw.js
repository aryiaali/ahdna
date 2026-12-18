// Service worker: يعرض إشعارات «عهدنا» لما توصل من Firebase Cloud Messaging، ويخزّن التطبيق للقراءة بدون إنترنت.
// نستقبل رسالة data فقط ونعرضها بأنفسنا، فما نحتاج نحمّل مكتبة Firebase هنا.
//
// data.type:
//   "remind"  تذكير بدعاء العهد، وفيه زر «قرأته ✓» يسجّل القراءة مباشرة
//   "partner" إشعار إن الشريك قرأ
//   "note"    رسالة جديدة في «أمان القائم»
//   "photo"   صورة جديدة في المعرض

// ===== القراءة بدون إنترنت =====
// scripts/offline.mjs يعبّي القائمتين بعد البناء (رقم النسخة + صفحات التطبيق وملفاته).
// SHELL: صفحات التطبيق وكوده وصوره، تتخزّن تلقائيًا وتتجدّد مع كل نسخة.
// DATA: الكتب والتفسير والأحكام، تتخزّن لما تنفتح أو لما تُحمَّل من «القراءة بدون إنترنت»، وتبقى بين النسخ.
const VERSION = self.__VERSION__ || "dev";
const SHELL_URLS = self.__SHELL__ || [];
const SHELL = `ahdna-shell-${VERSION}`;
const DATA = "ahdna-data";
const IMG = "ahdna-img";

// مفتاح الصفحة: بدون ?بحث ومع / في الآخر، عشان /support و/support/ و/?mood=none وحدة
const pageKey = (u) => { const p = new URL(u, self.location.origin).pathname.replace(/\/+$/, ""); return self.location.origin + (p || "") + "/"; };
const isData = (p) => /^\/(books|mizan|class)\//.test(p) || /^\/(qa|ahkam|minhaj\d)\.json$/.test(p);
const isImg = (p) => /\.(png|jpe?g|webp|svg|gif|ico)$/.test(p);

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const c = await caches.open(SHELL);
    // واحد واحد: لو ملف فشل ما يوقف الباقي
    await Promise.all(SHELL_URLS.map(async (u) => {
      try {
        const r = await fetch(u, { cache: "reload" });
        if (r.ok) await c.put(u.endsWith(".html") || !/\.[a-z0-9]+$/i.test(u) ? pageKey(u) : new URL(u, self.location.origin).href, r);
      } catch {}
    }));
  })());
});

self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("ahdna-shell-") && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

// الصفحات: من الشبكة أولًا (عشان التحديثات)، وإذا ما فيه نت أو طوّلت: النسخة المحفوظة
async function page(req) {
  const key = pageKey(req.url);
  const cached = () => caches.match(key);
  try {
    const net = fetch(req);
    const r = await Promise.race([net, new Promise((_, no) => setTimeout(no, 6000))]);
    if (r.ok) { const c = await caches.open(SHELL); c.put(key, r.clone()); }
    return r;
  } catch {
    return (await cached()) || (await caches.match(pageKey("/"))) || new Response("<!doctype html><meta charset=utf-8><body dir=rtl style='font-family:sans-serif;padding:2em'>لا يوجد اتصال بالإنترنت، وهذه الصفحة غير محفوظة على الجهاز بعد.", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

// ملفات الكود (أسماؤها فيها بصمة وما تتغيّر) والصور: من الجهاز أولًا
async function cacheFirst(req, name) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) (await caches.open(name)).put(req, r.clone());
  return r;
}

// الكتب والبيانات: المحفوظ فورًا، ونحدّثه من الشبكة بالخلفية
async function staleWhileRevalidate(event) {
  const req = event.request;
  const c = await caches.open(DATA);
  const hit = await c.match(req, { ignoreSearch: true });
  const net = fetch(req).then((r) => { if (r.ok) c.put(req.url.split("?")[0], r.clone()); return r; });
  if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (req.mode === "navigate") return event.respondWith(page(req));
  if (p.startsWith("/_next/static/")) return event.respondWith(cacheFirst(req, SHELL));
  if (isData(p)) return event.respondWith(staleWhileRevalidate(event));
  if (isImg(p)) return event.respondWith(cacheFirst(req, IMG));
});

// صفحة «القراءة بدون إنترنت» تطلب تحميل مجموعة ملفات وتتابع التقدّم
self.addEventListener("message", (event) => {
  const m = event.data || {};
  if (m.type !== "save-pack") return;
  const port = event.ports[0];
  event.waitUntil((async () => {
    const c = await caches.open(DATA);
    let done = 0, failed = 0;
    const queue = [...m.files];
    const worker = async () => {
      while (queue.length) {
        const u = queue.shift();
        try {
          if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) throw 0; await c.put(u, r); }
        } catch { failed++; }
        done++;
        port?.postMessage({ done, failed, total: m.files.length });
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    port?.postMessage({ done, failed, total: m.files.length, end: true });
  })());
});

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
