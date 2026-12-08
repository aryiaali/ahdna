import { collection, doc, getDoc, increment, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import { todayKey } from "./dates";

/** مجموعة: لين ١٠ أشخاص، لهم جدولهم ومنصتهم ورسائلهم */
export type Circle = { id: string; name: string; code: string; owner: string; memberCount: number };
export const MAX_MEMBERS = 10;

// بدون حروف تتلخبط: O/0 و I/1
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join("");
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

export async function createCircle(uid: string, name: string, circleName: string) {
  const code = newCode();
  const cRef = doc(collection(db, "circles"));
  const b = writeBatch(db);
  b.set(doc(db, "codes", code), { circle: cRef.id });
  b.set(cRef, { name: circleName.trim().slice(0, 40), code, owner: uid, createdAt: serverTimestamp(), cycleStart: todayKey(), hijriOffset: 0, memberCount: 1 });
  b.set(doc(cRef, "members", uid), { name: name.trim().slice(0, 30), photo: null, updatedAt: serverTimestamp(), code });
  b.set(doc(db, "users", uid), { circle: cRef.id, updatedAt: serverTimestamp() });
  await b.commit();
  return cRef.id;
}

export type JoinError = "not-found" | "full" | "failed";

export async function joinCircle(uid: string, rawCode: string, name: string): Promise<{ ok: true; cid: string } | { ok: false; error: JoinError }> {
  const code = normalizeCode(rawCode);
  if (code.length !== 6) return { ok: false, error: "not-found" };
  let cid: string;
  try {
    const s = await getDoc(doc(db, "codes", code));
    if (!s.exists()) return { ok: false, error: "not-found" };
    cid = String(s.get("circle"));
  } catch { return { ok: false, error: "failed" }; }
  const cRef = doc(db, "circles", cid);
  const b = writeBatch(db);
  b.set(doc(cRef, "members", uid), { name: name.trim().slice(0, 30), photo: null, updatedAt: serverTimestamp(), code });
  b.update(cRef, { memberCount: increment(1) });
  b.set(doc(db, "users", uid), { circle: cid, updatedAt: serverTimestamp() });
  try { await b.commit(); return { ok: true, cid }; }
  // القواعد ترفض إذا المجموعة فيها ١٠
  catch { return { ok: false, error: "full" }; }
}

export async function leaveCircle(uid: string, cid: string) {
  const cRef = doc(db, "circles", cid);
  const b = writeBatch(db);
  b.delete(doc(cRef, "members", uid));
  b.update(cRef, { memberCount: increment(-1) });
  b.set(doc(db, "users", uid), { circle: null, updatedAt: serverTimestamp() });
  await b.commit();
}

/** رابط دعوة يفتح التطبيق والكود جاهز */
// في تطبيق الجوال location.origin يكون localhost، فنستخدم رابط الموقع
export const inviteLink = (code: string) => `${location.protocol === "https:" && !/localhost/.test(location.host) ? location.origin : "https://ahdna-1e320.web.app"}/?join=${code}`;

/** مجموعتنا الأولى (البيانات اللي قبل المجموعات انتقلت لها) */
export const FIRST_CIRCLE = "RinOlURv9EfbFgJcXBnX";
