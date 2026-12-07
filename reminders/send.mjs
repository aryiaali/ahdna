// يرسل تذكير دعاء العهد لكل واحد في الوقت اللي اختاره، إذا ما قد قرأه اليوم.
// يشتغل من GitHub Actions كل ٣٠ دقيقة (.github/workflows/reminders.yml).
//
// متغيرات البيئة:
//   FIREBASE_SERVICE_ACCOUNT   JSON حساب الخدمة (سر في GitHub)
//   DRY_RUN=1                  يطبع بدل ما يرسل (للتجربة)
//   NOW=2026-12-07T02:40:00Z   وقت وهمي (للتجربة)
//   FIRESTORE_EMULATOR_HOST    للتجربة على المحاكي

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

// نافذة الإرسال بالدقائق بعد الوقت المختار. السكربت يشتغل كل ٣٠ دقيقة وأحياناً يتأخر GitHub، فنعطيه هامش.
const WINDOW_MIN = 55;
const DRY = process.env.DRY_RUN === "1";

const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
initializeApp(sa ? { credential: cert(JSON.parse(sa)) } : { projectId: process.env.GCLOUD_PROJECT || "demo-ahdna" });
const db = getFirestore();

/** اليوم والدقيقة بتوقيت منطقة معيّنة */
export function localNow(now, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now).map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

const now = process.env.NOW ? new Date(process.env.NOW) : new Date();
const [remSnap, usersSnap] = await Promise.all([
  db.collection("reminders").where("enabled", "==", true).get(),
  db.collection("users").get(),
]);
const names = Object.fromEntries(usersSnap.docs.map((d) => [d.id, String(d.get("name") || "")]));

let sent = 0;
for (const r of remSnap.docs) {
  const uid = r.id;
  const { time, tz, tokens = [] } = r.data();
  if (!tokens.length) continue;

  let local;
  try { local = localNow(now, tz); } catch { local = localNow(now, "Asia/Riyadh"); }
  const [h, m] = String(time).split(":").map(Number);
  const diff = local.minutes - (h * 60 + m);
  if (diff < 0 || diff >= WINDOW_MIN) { console.log(`${uid}: مو وقته (${time} / الحين ${Math.floor(local.minutes / 60)}:${String(local.minutes % 60).padStart(2, "0")} ${tz})`); continue; }

  const stateRef = db.doc(`reminderState/${uid}`);
  if ((await stateRef.get()).get("lastSent") === local.day) { console.log(`${uid}: انرسل له اليوم`); continue; }
  if ((await db.doc(`readings/${uid}_ahd_${local.day}`).get()).exists) { console.log(`${uid}: قد قرأ اليوم`); continue; }

  // إذا الشريك قرأ، نذكرها في الرسالة
  const partnerRead = await db.collection("readings").where("kind", "==", "ahd").where("day", "==", local.day).get();
  const partner = partnerRead.docs.map((d) => d.get("uid")).find((u) => u !== uid);
  const body = partner
    ? `تمّت قراءة ${names[partner] || "شريكك"} لدعاء العهد اليوم، وباقي دورك`
    : "صباح الخير، هذا تذكير بدعاء العهد";

  const message = {
    tokens,
    data: { title: "دعاء العهد", body, url: "/" },
    webpush: { headers: { Urgency: "high", TTL: "10800" } },
  };

  if (DRY) {
    console.log(`${uid}: [DRY_RUN] بيرسل لـ ${tokens.length} جهاز: ${body}`);
  } else {
    const res = await getMessaging().sendEachForMulticast(message);
    // نشيل الأجهزة اللي ما عادت صالحة (حذف التطبيق، سحب الإذن…)
    const dead = res.responses
      .map((x, i) => (!x.success && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(x.error?.code) ? tokens[i] : null))
      .filter(Boolean);
    if (dead.length) await r.ref.update({ tokens: tokens.filter((t) => !dead.includes(t)) });
    console.log(`${uid}: انرسل ${res.successCount}/${tokens.length}${dead.length ? `، وانحذف ${dead.length} جهاز قديم` : ""}`);
    if (!res.successCount) continue;
  }
  await stateRef.set({ lastSent: local.day, at: now.toISOString() });
  sent++;
}
console.log(`خلص: ${sent} تذكير`);
