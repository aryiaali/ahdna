// بعد البناء: نجهّز القراءة بدون إنترنت.
// 1) out/sw.js: نضيف فوقه رقم النسخة وقائمة «هيكل التطبيق» (الصفحات + الكود + الصور) عشان تتخزّن تلقائيًا.
//    رقم النسخة يتغيّر مع كل بناء فيتجدّد الـ service worker ويخزّن الكود الجديد.
// 2) out/offline-packs.json: مجموعات البيانات اللي تنحمَّل باختيار المستخدم من «القراءة بدون إنترنت».
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = new URL("../out", import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
// بنفس ترميز المتصفح: «[slug]» يصير «%5Bslug%5D» وإلا ما يتطابق مع الطلب
const url = (p) => encodeURI("/" + relative(OUT, p).split("\\").join("/"));
const all = walk(OUT);

const pages = all.filter((p) => p.endsWith("/index.html") && !p.includes("/404/")).map((p) => url(p).replace(/index\.html$/, ""));
const code = all.filter((p) => url(p).startsWith("/_next/static/")).map(url);
const IMG_DIRS = ["/lux/", "/icons/", "/cloud/", "/grief/", "/mawlid/"];
const imgs = all.map(url).filter((u) => IMG_DIRS.some((d) => u.startsWith(d)) || /^\/[^/]+\.(png|jpe?g|webp)$/.test(u));
const shell = [...pages, ...code, ...imgs, "/manifest.webmanifest", ...all.map(url).filter((u) => u.startsWith("/class/"))];

const hash = createHash("sha256");
for (const u of shell.sort()) hash.update(u + (u.endsWith("/") ? readFileSync(join(OUT, decodeURI(u), "index.html")) : ""));
const version = hash.digest("hex").slice(0, 12);

const sw = join(OUT, "sw.js");
writeFileSync(sw, `self.__VERSION__=${JSON.stringify(version)};self.__SHELL__=${JSON.stringify(shell)};\n` + readFileSync(sw, "utf8"));

const pack = (filter) => {
  const files = all.filter((p) => filter(url(p)));
  return { files: files.map(url), bytes: files.reduce((n, p) => n + statSync(p).size, 0) };
};
writeFileSync(join(OUT, "offline-packs.json"), JSON.stringify({
  books: pack((u) => u.startsWith("/books/")),
  mizan: pack((u) => u.startsWith("/mizan/")),
  ahkam: pack((u) => /^\/(qa|ahkam|minhaj\d)\.json$/.test(u)),
}));
console.log(`القراءة بدون إنترنت: نسخة ${version}، الهيكل ${shell.length} ملف`);
