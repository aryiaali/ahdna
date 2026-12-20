// تذكيرات «عهدنا». يشتغل من GitHub Actions كل ٣٠ دقيقة (.github/workflows/reminders.yml)، ويسوي شيئين:
//   ١) تذكير بدعاء العهد كل ساعة من start إلى end (بتوقيت الشخص) لين يسجّل إنه قرأ
//   ٢) لما واحد يسجّل قراءته، يوصل الثاني إشعار تأكيد (مرة وحدة لكل ورد باليوم)
//   ٣) رسائل «أمان القائم» وصور المعرض الجديدة من الباقين (بديل مجاني لـ Cloud Functions، يتأخر لحد نص ساعة)
//
// الصلاحية: GitHub يثبت هويته لـ Google (Workload Identity) فما نحتاج مفتاح سرّي،
// والسكربت يقرأها من GOOGLE_APPLICATION_CREDENTIALS. أو FIREBASE_SERVICE_ACCOUNT لو موجود.
//
// متغيرات البيئة:
//   FIREBASE_SERVICE_ACCOUNT   JSON حساب الخدمة (سر في GitHub)
//   DRY_RUN=1                  يطبع بدل ما يرسل (للتجربة)
//   NOW=2026-12-07T02:40:00Z   وقت وهمي (للتجربة)
//   FIRESTORE_EMULATOR_HOST    للتجربة على المحاكي

import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

/** أقل فرق بين تذكيرين (دقائق). السكربت يشتغل كل ٣٠ دقيقة، فالتذكير يطلع تقريباً كل ساعة */
const GAP_MIN = 50;
/** سماحية بعد آخر ساعة، عشان تأخير GitHub ما يضيّع آخر تذكير */
const GRACE_MIN = 15;
const DRY = process.env.DRY_RUN === "1";
const TITLES = { ahd: "دعاء العهد", ashura: "زيارة عاشوراء" };

const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
initializeApp(sa ? { credential: cert(JSON.parse(sa)) }
  : process.env.GOOGLE_APPLICATION_CREDENTIALS ? { credential: applicationDefault(), projectId: process.env.GCLOUD_PROJECT || "ahdna-1e320" }
  : { projectId: process.env.GCLOUD_PROJECT || "demo-ahdna" });
const db = getFirestore();

/** اليوم والدقيقة بتوقيت منطقة معيّنة */
function localNow(now, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now).map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}
const fmtTime = (date, tz) => date.toLocaleTimeString("ar-SA", { timeZone: tz, hour: "numeric", minute: "2-digit" });
const validTz = (tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "Asia/Riyadh"; } };

/** يرسل لكل أجهزة الشخص، ويشيل الأجهزة اللي ما عادت صالحة. يرجع true إذا وصل لجهاز واحد على الأقل */
async function send(remRef, tokens, data, label) {
  if (DRY) { console.log(`   [DRY_RUN] ${label}: ${data.title}: ${data.body}`); return true; }
  const res = await getMessaging().sendEachForMulticast({ tokens, data, webpush: { headers: { Urgency: "high", TTL: "3600" } } });
  const dead = res.responses
    .map((x, i) => (!x.success && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(x.error?.code) ? tokens[i] : null))
    .filter(Boolean);
  if (dead.length) await remRef.update({ tokens: tokens.filter((t) => !dead.includes(t)) });
  console.log(`   ${label}: انرسل ${res.successCount}/${tokens.length}${dead.length ? `، وانحذف ${dead.length} جهاز قديم` : ""}`);
  return res.successCount > 0;
}

const now = process.env.NOW ? new Date(process.env.NOW) : new Date();
const remSnap = await db.collection("reminders").where("enabled", "==", true).get();

let sent = 0;
for (const r of remSnap.docs) {
  const uid = r.id;
  const { start = 3, end = 11, tokens = [] } = r.data();
  if (!tokens.length) continue;
  // كل واحد في مجموعته: القراءات والأسماء من مجموعته بس
  const cid = (await db.doc(`users/${uid}`).get()).get("circle");
  if (!cid) continue;
  const circle = db.doc(`circles/${cid}`);
  const names = Object.fromEntries((await circle.collection("members").get()).docs.map((d) => [d.id, String(d.get("name") || "").trim() || "عضو"]));
  const tz = validTz(r.get("tz"));
  const { day, minutes } = localNow(now, tz);
  const hhmm = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  console.log(`${names[uid] || uid} (${hhmm} ${tz}):`);

  const stateRef = db.doc(`reminderState/${uid}`);
  const state = (await stateRef.get()).data() ?? {};
  const st = state.day === day ? state : { day, sentCount: 0, lastSentAt: null, partnerNotified: {} };

  const todays = await circle.collection("readings").where("day", "==", day).get();
  const mine = (k) => todays.docs.some((d) => d.get("uid") === uid && d.get("kind") === k);
  const others = (k) => todays.docs.filter((d) => d.get("uid") !== uid && d.get("kind") === k && names[d.get("uid")]);
  const partnerDoc = (k) => others(k)[0];

  // ٢) تأكيد قراءة أفراد المجموعة (إشعار لكل واحد مرة باليوم)
  for (const kind of ["ahd", "ashura"]) for (const p of others(kind)) {
    const key = `${kind}:${p.get("uid")}`;
    if (st.partnerNotified?.[key]) continue;
    const at = p.get("firstAt")?.toDate?.();
    const ok = await send(r.ref, tokens, {
      type: "partner", kind, title: `${TITLES[kind]} ✓`,
      body: `تمّت قراءة ${names[p.get("uid")] || "شريكك"} ل${TITLES[kind]}${at ? ` الساعة ${fmtTime(at, tz)}` : ""}`,
    }, `تأكيد ${kind}`);
    if (ok) { st.partnerNotified = { ...st.partnerNotified, [key]: true }; sent++; }
  }

  // ١) تذكير دعاء العهد كل ساعة لين يقرأ
  const inWindow = minutes >= start * 60 && minutes <= end * 60 + GRACE_MIN;
  const sinceLast = st.lastSentAt ? (now - new Date(st.lastSentAt)) / 60000 : Infinity;
  if (mine("ahd")) console.log("   قُرئ العهد اليوم، ما فيه تذكير");
  else if (!inWindow) console.log(`   برا وقت التذكير (${start}:00 - ${end}:00)`);
  else if (sinceLast < GAP_MIN) console.log(`   آخر تذكير قبل ${Math.round(sinceLast)} دقيقة`);
  else {
    const n = (st.sentCount || 0) + 1;
    const last = minutes + 60 > end * 60 + GRACE_MIN;
    const partnerRead = partnerDoc("ahd");
    const body = partnerRead
      ? `تمّت قراءة ${names[partnerRead.get("uid")] || "شريكك"} لدعاء العهد، وبقي دورك`
      : last ? "آخر تذكير لهذا اليوم بدعاء العهد"
      : n === 1 ? "صباح الخير، هذا تذكيرٌ بدعاء العهد"
      : `تذكير رقم ${n.toLocaleString("ar-SA")} بدعاء العهد`;
    if (await send(r.ref, tokens, { type: "remind", kind: "ahd", title: "دعاء العهد", body }, `تذكير ${n}`)) {
      st.sentCount = n; st.lastSentAt = now.toISOString(); sent++;
    }
  }

  // ٣) الرسائل والصور الجديدة من آخر تشغيل
  const since = state.feedAt ? new Date(state.feedAt) : null;
  st.feedAt = now.toISOString();
  if (since) {
    const fresh = async (col) => (await circle.collection(col).where("at", ">", since).where("at", "<=", now).get()).docs.filter((d) => d.get("uid") !== uid);
    const who = (d) => names[d.get("uid")] || "أحد أفراد المجموعة";
    const notes = await fresh("notes");
    if (notes.length) {
      const one = notes.length === 1, t = String(notes[0].get("text") || "");
      if (await send(r.ref, tokens, {
        type: "note", url: "/support/",
        title: one ? `💌 رسالة من ${who(notes[0])}` : "💌 رسائل جديدة",
        body: one ? (t.length > 140 ? t.slice(0, 139) + "…" : t) : `${notes.length.toLocaleString("ar-SA")} رسائل جديدة في «أمان القائم»`,
      }, `رسائل ${notes.length}`)) sent++;
    }
    // المعرض خاص: بس لمن له صلاحية عليه
    const galleryUids = (await circle.collection("private").doc("gallery").get()).get("uids") || [];
    if (galleryUids.includes(uid)) {
      const pics = await fresh("gallery");
      if (pics.length) {
        const f = (await circle.collection("members").doc(pics[0].get("uid")).get()).get("gender") === "f";
        if (await send(r.ref, tokens, {
          type: "photo", url: "/gallery/", title: "📷 معرضنا",
          body: pics.length === 1 ? `${who(pics[0])} ${f ? "أضافت" : "أضاف"} صورة جديدة` : `${pics.length.toLocaleString("ar-SA")} صور جديدة في المعرض`,
        }, `صور ${pics.length}`)) sent++;
      }
    }
    // رسالة خاصة منبثقة لي (بوقت ظهورها إذا كانت مجدولة): الإشعار يقول إن فيه رسالة بس، والنص يطلع داخل التطبيق
    const pops = (await circle.collection("popups").where("to", "array-contains", uid).get()).docs
      .filter((d) => { const at = (d.get("showAt") ?? d.get("at"))?.toDate?.(); return at && at > since && at <= now; });
    if (pops.length) {
      if (await send(r.ref, tokens, {
        type: "note", url: "/", title: `💌 رسالة خاصة من ${names[pops[0].get("from")] || "أحد أفراد المجموعة"}`,
        body: "الرسالة بانتظارك داخل التطبيق",
      }, `رسائل خاصة ${pops.length}`)) sent++;
    }
  }

  // التجربة ما تغيّر الحالة، عشان ما تأخّر تذكيرًا حقيقيًا
  if (!DRY) await stateRef.set(st);
}

// الرسائل الخاصة اللي انتهى وقتها: تنحذف (بالخصوصية، ما تبقى محفوظة بعد ما تختفي)
for (const cid of new Set(await Promise.all(remSnap.docs.map(async (r) => (await db.doc(`users/${r.id}`).get()).get("circle"))))) {
  if (!cid) continue;
  const old = await db.collection(`circles/${cid}/popups`).where("hideAt", "<=", now).get();
  for (const d of old.docs) { if (!DRY) { await db.doc(`circles/${cid}/popvoice/${d.id}`).delete(); await d.ref.delete(); } }
  if (old.size) console.log(`   رسائل خاصة انتهت: ${old.size}${DRY ? " (تجربة، ما انحذفت)" : " انحذفت"}`);
}
console.log(`خلص: ${sent} إشعار`);
