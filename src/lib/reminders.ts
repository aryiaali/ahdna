import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { app, db } from "./firebase";

/** تذكير كل ساعة من start إلى end (ساعات محلية 0-23) لين تنسجّل قراءة دعاء العهد */
export type Reminder = { enabled: boolean; start: number; end: number; tz: string; tokens: string[] };

export const DEFAULT_START = 3;
export const DEFAULT_END = 11;
const TOKEN_KEY = "ahdna:pushToken";
const VAPID = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export type PushSupport = "ok" | "not-configured" | "ios-install" | "unsupported" | "denied";

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** هل يقدر هذا الجهاز يستقبل إشعارات؟ */
export async function pushSupport(): Promise<PushSupport> {
  if (!VAPID || !process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID) return "not-configured";
  // في الآيفون: الإشعارات تشتغل بس لما التطبيق مضاف للشاشة الرئيسية (iOS 16.4+)
  if (isIOS() && !isStandalone()) return "ios-install";
  if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) return "unsupported";
  const { isSupported } = await import("firebase/messaging");
  if (!(await isSupported())) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return "ok";
}

export const currentTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Riyadh";
export const localToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };

export async function loadReminder(uid: string): Promise<Reminder | null> {
  const s = await getDoc(doc(db, "reminders", uid));
  return s.exists() ? (s.data() as Reminder) : null;
}

/** يطلب الإذن ويسجّل هذا الجهاز. لازم ينادى من ضغطة زر. */
export async function enableOnThisDevice(uid: string, start: number, end: number) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission");
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const { getMessaging, getToken } = await import("firebase/messaging");
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
  if (!token) throw new Error("token");

  const cur = await loadReminder(uid);
  const others = (cur?.tokens ?? []).filter((t) => t !== token).slice(-4); // نخلي آخر ٥ أجهزة
  await setDoc(doc(db, "reminders", uid), { enabled: true, start, end, tz: currentTz(), tokens: [...others, token] });
  try { localStorage.setItem(TOKEN_KEY, token); } catch {}
}

/** يسجّل هذا الجهاز للإشعارات (الرسائل والصور) بدون ما يغيّر تذكير دعاء العهد. لازم ينادى من ضغطة زر. */
export async function registerDevice(uid: string) {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission");
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const { getMessaging, getToken } = await import("firebase/messaging");
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
  if (!token) throw new Error("token");
  const cur = await loadReminder(uid);
  const others = (cur?.tokens ?? []).filter((t) => t !== token).slice(-4);
  await setDoc(doc(db, "reminders", uid), {
    enabled: cur?.enabled ?? false, start: cur?.start ?? DEFAULT_START, end: cur?.end ?? DEFAULT_END, tz: currentTz(), tokens: [...others, token],
  });
  try { localStorage.setItem(TOKEN_KEY, token); } catch {}
}

export async function updateHours(uid: string, start: number, end: number) {
  const cur = await loadReminder(uid);
  if (!cur) return;
  await setDoc(doc(db, "reminders", uid), { enabled: cur.enabled, start, end, tz: currentTz(), tokens: cur.tokens });
}

/** ٣ → "٣ الفجر"، ١١ → "١١ الصبح"… للعرض */
export function hourLabel(h: number) {
  const n = (h % 12 || 12).toLocaleString("ar-SA");
  const part = h < 5 ? "الفجر" : h < 12 ? "الصبح" : h < 16 ? "الظهر" : h < 19 ? "العصر" : "الليل";
  return `${n} ${part}`;
}

/** يوقف التذكير على هذا الجهاز. لو ما بقى ولا جهاز، يوقفه كله. */
export async function disableOnThisDevice(uid: string) {
  const token = localToken();
  const ref = doc(db, "reminders", uid);
  const cur = await loadReminder(uid);
  if (!cur) return;
  const rest = cur.tokens.filter((t) => t !== token);
  if (rest.length === 0) await deleteDoc(ref);
  else await setDoc(ref, { ...cur, tokens: rest });
  try {
    const { getMessaging, deleteToken } = await import("firebase/messaging");
    await deleteToken(getMessaging(app));
  } catch {}
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}

/** ملف تقويم بتذكير يومي متكرر (مرة وحدة عند بداية الوقت): بديل يشتغل على أي جوال بدون إشعارات */
export function buildIcs(startHour: number, now = new Date()) {
  const p2 = (n: number) => String(n).padStart(2, "0");
  const h = startHour, m = 0;
  const ymd = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
  const end = h * 60 + m + 10; // حدث مدته ١٠ دقايق
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ahdna//reminder//AR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:ahdna-ahd-${ymd}@ahdna`,
    `DTSTAMP:${stamp}`,
    // وقت "عائم" بدون منطقة زمنية: يتبع توقيت الجوال
    `DTSTART:${ymd}T${p2(h)}${p2(m)}00`,
    `DTEND:${ymd}T${p2(Math.floor(end / 60) % 24)}${p2(end % 60)}00`,
    "RRULE:FREQ=DAILY",
    "SUMMARY:دعاء العهد",
    "DESCRIPTION:صباح الخير، هذا تذكيرٌ بدعاء العهد",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:دعاء العهد", "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}
