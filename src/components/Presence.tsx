"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, serverTimestamp, setDoc, type Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";

/**
 * حالة كل عضو: متصل الحين؟ وآخر مرة شاف الرسائل.
 * circles/{cid}/presence/{uid} = { at: آخر نشاط, active: التطبيق مفتوح قدامه, seen: آخر مرة فتح المحادثة }
 */
export type Presence = { at: number; active: boolean; seen: number };
const BEAT = 60_000;
export const ONLINE_MS = 150_000;

const ms = (t: unknown) => (t as Timestamp | null | undefined)?.toMillis?.() ?? 0;

export function usePresence() {
  const { circle } = useApp();
  const [map, setMap] = useState<Record<string, Presence>>({});
  const [, tick] = useState(0);
  useEffect(() => onSnapshot(collection(db, "circles", circle.id, "presence"), (s) => {
    const m: Record<string, Presence> = {};
    // الوقت اللي لسه ما وصل للسيرفر نعتبره الحين
    s.docs.forEach((d) => { m[d.id] = { at: ms(d.get("at", { serverTimestamps: "estimate" })), active: d.get("active") === true, seen: ms(d.get("seen", { serverTimestamps: "estimate" })) }; });
    setMap(m);
  }, () => {}), [circle.id]);
  // نحدّث «متصل الحين» كل نص دقيقة حتى لو ما تغيّر شي
  useEffect(() => { const t = setInterval(() => tick((v) => v + 1), 30_000); return () => clearInterval(t); }, []);
  return map;
}

export const isOnline = (p?: Presence) => !!p && p.active && Date.now() - p.at < ONLINE_MS;

export function lastSeenLabel(p?: Presence) {
  if (isOnline(p)) return "متّصل الآن";
  if (!p?.at) return "";
  const min = Math.round((Date.now() - p.at) / 60_000);
  if (min < 1) return "آخر ظهور قبل لحظات";
  if (min < 60) return `آخر ظهور قبل ${min.toLocaleString("ar-SA")} ${min === 1 ? "دقيقة" : min === 2 ? "دقيقتين" : min <= 10 ? "دقائق" : "دقيقة"}`;
  const d = new Date(p.at);
  const today = new Date().toDateString() === d.toDateString();
  return `آخر ظهور ${today ? "اليوم" : d.toLocaleDateString("ar-SA-u-ca-gregory", { weekday: "long" })} ${d.toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" })}`;
}

/** أسجّل إني شفت الرسائل */
let lastMark = 0, trailing: ReturnType<typeof setTimeout> | null = null;
export function markSeen(cid: string, uid: string) {
  const go = () => { lastMark = Date.now(); setDoc(doc(db, "circles", cid, "presence", uid), { at: serverTimestamp(), active: true, seen: serverTimestamp() }, { merge: true }).catch(() => {}); };
  // مرة كل ٤ ثواني بالكثير، والأخيرة دايماً تنكتب
  const wait = 4000 - (Date.now() - lastMark);
  if (wait <= 0) return go();
  if (!trailing) trailing = setTimeout(() => { trailing = null; go(); }, wait);
}

/** نبضة كل دقيقة والتطبيق مفتوح، و«مو متصل» لما يتسكّر أو يروح بالخلفية */
export default function PresenceBeat() {
  const { me, circle } = useApp();
  useEffect(() => {
    const ref = doc(db, "circles", circle.id, "presence", me.id);
    const put = (active: boolean) => setDoc(ref, { at: serverTimestamp(), active }, { merge: true }).catch(() => {});
    const beat = () => { if (document.visibilityState === "visible") put(true); };
    beat();
    const t = setInterval(beat, BEAT);
    const onVis = () => put(document.visibilityState === "visible");
    const onHide = () => put(false);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pagehide", onHide); };
  }, [circle.id, me.id]);
  return null;
}
