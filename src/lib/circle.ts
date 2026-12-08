import { collection, doc, getDoc, increment, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import { todayKey } from "./dates";

/** مجموعة: لين ١٠ أشخاص. الواحد يقدر يكون في أكثر من مجموعة، لهم جدولهم ومنصتهم ورسائلهم */
export type Circle = { id: string; name: string; code: string; owner: string; memberCount: number };
export const MAX_MEMBERS = 10;

// بدون حروف تتلخبط: O/0 و I/1
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join("");
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

/** مستند users/{uid}: المجموعة المفتوحة الحين، وكل مجموعاتي (عباداتي تنحسب فيها كلها) */
const pointer = (circle: string | null, circles: string[]) =>
  ({ circle, circles: [...new Set(circles)].slice(-10), updatedAt: serverTimestamp() });

export async function createCircle(uid: string, name: string, circleName: string, prev: string[] = []) {
  const code = newCode();
  const cRef = doc(collection(db, "circles"));
  const b = writeBatch(db);
  b.set(doc(db, "codes", code), { circle: cRef.id });
  b.set(cRef, { name: circleName.trim().slice(0, 40), code, owner: uid, createdAt: serverTimestamp(), cycleStart: todayKey(), hijriOffset: 0, memberCount: 1 });
  b.set(doc(cRef, "members", uid), { name: name.trim().slice(0, 30), photo: null, updatedAt: serverTimestamp(), code });
  b.set(doc(db, "users", uid), pointer(cRef.id, [...prev, cRef.id]));
  await b.commit();
  return cRef.id;
}

export type JoinError = "not-found" | "full" | "failed";

export async function joinCircle(uid: string, rawCode: string, name: string, prev: string[] = []): Promise<{ ok: true; cid: string } | { ok: false; error: JoinError }> {
  const code = normalizeCode(rawCode);
  if (code.length !== 6) return { ok: false, error: "not-found" };
  let cid: string;
  try {
    const s = await getDoc(doc(db, "codes", code));
    if (!s.exists()) return { ok: false, error: "not-found" };
    cid = String(s.get("circle"));
  } catch { return { ok: false, error: "failed" }; }
  // أنا أصلاً فيها: بس نفتحها
  if (prev.includes(cid)) {
    try { await setDoc(doc(db, "users", uid), pointer(cid, prev)); return { ok: true, cid }; } catch { return { ok: false, error: "failed" }; }
  }
  const cRef = doc(db, "circles", cid);
  const b = writeBatch(db);
  b.set(doc(cRef, "members", uid), { name: name.trim().slice(0, 30), photo: null, updatedAt: serverTimestamp(), code });
  b.update(cRef, { memberCount: increment(1) });
  b.set(doc(db, "users", uid), pointer(cid, [...prev, cid]));
  try { await b.commit(); return { ok: true, cid }; }
  // القواعد ترفض إذا المجموعة فيها ١٠
  catch { return { ok: false, error: "full" }; }
}

export async function leaveCircle(uid: string, cid: string, prev: string[] = []) {
  const rest = prev.filter((x) => x !== cid);
  const cRef = doc(db, "circles", cid);
  const b = writeBatch(db);
  b.delete(doc(cRef, "members", uid));
  b.update(cRef, { memberCount: increment(-1) });
  b.set(doc(db, "users", uid), pointer(rest[0] ?? null, rest));
  await b.commit();
}

/** أفتح مجموعة ثانية من مجموعاتي */
export const switchCircle = (uid: string, cid: string, all: string[]) => setDoc(doc(db, "users", uid), pointer(cid, all));
/** أشيل مجموعة ما أقدر أفتحها (انحذفت أو انشلت منها) */
export const dropCircle = (uid: string, cid: string, all: string[]) => {
  const rest = all.filter((x) => x !== cid);
  return setDoc(doc(db, "users", uid), pointer(rest[0] ?? null, rest));
};

/** رابط دعوة يفتح التطبيق والكود جاهز */
// في تطبيق الجوال location.origin يكون localhost، فنستخدم رابط الموقع
export const inviteLink = (code: string) => `${location.protocol === "https:" && !/localhost/.test(location.host) ? location.origin : "https://ahdna-1e320.web.app"}/?join=${code}`;

/** مجموعتنا الأولى (البيانات اللي قبل المجموعات انتقلت لها) */
export const FIRST_CIRCLE = "RinOlURv9EfbFgJcXBnX";
