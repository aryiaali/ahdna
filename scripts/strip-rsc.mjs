// بعد البناء: نحذف ملفات .txt (بيانات التنقّل السريع حق Next.js).
// الروابط صارت عادية فما نحتاجها، وSafari أحياناً كان يعرضها كصفحة نص.
import { readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

let n = 0;
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".txt") && f !== "robots.txt") { unlinkSync(p); n++; }
  }
};
walk(new URL("../out", import.meta.url).pathname);
console.log(`حذفنا ${n} ملف .txt من out/`);
