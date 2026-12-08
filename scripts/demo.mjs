// نسخة تجريبية: `npm run demo`
// يشغّل محاكي Firebase (بدون حساب ولا إنترنت) مع بيانات تجريبية، ويفتح التطبيق على http://localhost:3000
// يحتاج: Node 20+ و Java 11+ (لمحاكي Firebase)

import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT = "demo-ahdna";
export const DEMO = [
  { uid: "demo-aria", email: "aria@demo.test", name: "آريا" },
  { uid: "demo-sayed", email: "sayed@demo.test", name: "سيد محمد" },
  // بدون مجموعة: عشان تجرّب الانضمام بالكود
  { uid: "demo-new", email: "new@demo.test", name: "زينب" },
];
const CIRCLE = "demo-circle", CODE = "BAYT23";
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_USE_EMULATORS: "1",
  NEXT_PUBLIC_DEMO: "1",
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: `${PROJECT}.firebaseapp.com`,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: PROJECT,
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1:web:demo",
};
const run = (cmd, args) => new Promise((res) => {
  const p = spawn(cmd, args, { cwd: root, env, stdio: "inherit", shell: process.platform === "win32" });
  p.on("exit", (code) => res(code ?? 0));
});

if (process.argv[2] !== "inside") {
  // ١) نفس قواعد الحماية الحقيقية
  const rules = readFileSync(join(root, "firestore.rules"), "utf8");
  mkdirSync(join(root, ".demo"), { recursive: true });
  writeFileSync(join(root, ".demo", "firestore.rules"), rules);
  writeFileSync(join(root, ".demo", "firebase.json"), JSON.stringify({
    firestore: { rules: "firestore.rules" },
    emulators: { auth: { port: 9099 }, firestore: { port: 8080 }, ui: { enabled: false } },
  }, null, 2));
  // ٢) المحاكي، وداخله: البيانات التجريبية + التطبيق
  process.exit(await run("npx", ["firebase", "emulators:exec", "--config", ".demo/firebase.json", "--only", "auth,firestore",
    // على ويندوز الأمر يمر عبر shell فيحتاج علامات تنصيص
    "--project", PROJECT, process.platform === "win32" ? `"node scripts/demo.mjs inside"` : "node scripts/demo.mjs inside"]));
}

// ---------- داخل المحاكي: بيانات تجريبية ----------
const BASE = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const val = (v) =>
  v === null ? { nullValue: null }
  : v instanceof Date ? { timestampValue: v.toISOString() }
  : typeof v === "number" ? { integerValue: String(v) }
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
  : typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } }
  : { stringValue: String(v) };
async function put(path, obj) {
  const fields = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, val(v)]));
  const r = await fetch(`${BASE}/${path}`, { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer owner" }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
}
const pad = (n) => String(n).padStart(2, "0");
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (daysAgo, h, m) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, m, 0, 0); return d; };

// حسابات Google وهمية بمعرّفات ثابتة، عشان البيانات تنربط فيها
{
  const r = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:batchCreate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({ users: DEMO.map((d) => ({
      localId: d.uid, email: d.email, emailVerified: true, displayName: d.name,
      providerUserInfo: [{ providerId: "google.com", rawId: d.uid, email: d.email, displayName: d.name }],
    })) }),
  });
  if (!r.ok) throw new Error(`auth: ${r.status} ${await r.text()}`);
}

const now = new Date();
const C = `circles/${CIRCLE}`;
const inCircle = DEMO.slice(0, 2);
await put(C, { name: "بيتنا", code: CODE, owner: inCircle[0].uid, createdAt: now, cycleStart: key(at(12, 0, 0)), hijriOffset: 0, memberCount: inCircle.length });
await put(`codes/${CODE}`, { circle: CIRCLE });
await put(`${C}/private/gallery`, { uids: inCircle.map((p) => p.uid) });
for (const p of inCircle) {
  await put(`${C}/members/${p.uid}`, { name: p.name, photo: null, updatedAt: now, code: CODE });
  await put(`users/${p.uid}`, { circle: CIRCLE, updatedAt: now });
}

// ١٢ يوم فاتت: سيد محمد يقرأ العهد الفجر غالباً، وآريا الصبح، والزيارة بعض الأيام
const plan = [
  // [المستخدم, النوع, أيام مضت, ساعة, دقيقة]
  ...[12, 11, 10, 9, 8, 6, 5, 4, 3, 2, 1].map((d) => ["demo-sayed", "ahd", d, 4, 10 + (d * 7) % 40]),
  ...[12, 11, 9, 8, 7, 5, 4, 2, 1].map((d) => ["demo-aria", "ahd", d, 5, 5 + (d * 11) % 50]),
  ...[11, 8, 6, 3, 1].map((d) => ["demo-sayed", "ashura", d, 21, 15 + d]),
  ...[12, 10, 7, 4, 2, 1].map((d) => ["demo-aria", "ashura", d, 20, 30 + d]),
];
// اليوم: سيد محمد قرأ العهد الساعة ٤:٢٠ (إذا الوقت الحين بعدها)، وآريا باقي عليها
if (now > at(0, 4, 20)) plan.push(["demo-sayed", "ahd", 0, 4, 20]);
for (const [uid, kind, d, h, m] of plan) {
  const t = at(d, h, m), day = key(t);
  await put(`${C}/readings/${uid}_${kind}_${day}`, { uid, kind, day, count: 1, firstAt: t, lastAt: t });
}
// أذكار الورد: اليوم وأمس
for (const [uid, d, counts] of [
  ["demo-sayed", 0, { salawat: 100, "ya-ali": 110, istighfar: 40 }],
  ["demo-aria", 0, { salawat: 150, fatima: 100, faraj: 33 }],
  ["demo-sayed", 1, { salawat: 100, "ya-hussain": 100 }],
  ["demo-aria", 1, { salawat: 50 }],
]) {
  const day = key(at(d, 12, 0));
  await put(`${C}/wird/${uid}_${day}`, { uid, day, counts, labels: {}, at: now });
}
console.log(`\n  ✓ بيانات تجريبية: ${plan.length} قراءة في مجموعة «بيتنا» (الكود ${CODE})\n  ← افتح http://localhost:3000 واختر «دخول تجريبي»\n`);
process.exit(await run("npx", ["next", "dev", "-p", "3000"]));
