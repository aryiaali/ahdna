"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * تقدّم العدّاد (وين وصلت في اللعن والسلام أو تسبيحة الزهراء) يتزامن بين كل أجهزتك.
 * ينحفظ في progress/{uid}، خاص فيك. على الجهاز نحفظ نسخة عشان يفتح على طول حتى بدون نت.
 * لو ضغطت من جهازين بنفس اللحظة، آخر واحد يكسب (التسبيح عادة من جهاز واحد بالمرة).
 */
export function useProgress<T extends { day: string }>(uid: string, field: "tasbih" | "zahra", today: string, fresh: () => T) {
  const KEY = `ahdna:${field}`;
  const [s, setLocal] = useState<T>(fresh);
  const lastEdit = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsent = useRef<T | null>(null);
  const ref = doc(db, "progress", uid);

  // من الجهاز أول، بعدين من السيرفر
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as T | null;
      setLocal(v && v.day === today ? v : fresh());
    } catch {}
    return onSnapshot(ref, (snap) => {
      // صدى كتابتنا، أو لسه نضغط على هذا الجهاز: نخلي اللي عندنا
      if (snap.metadata.hasPendingWrites || Date.now() - lastEdit.current < 1500) return;
      const v = snap.get(field) as T | undefined;
      if (v && v.day === today) setLocal(v);
    }, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, today]);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [KEY, s]);

  const flush = () => {
    timer.current = null;
    const v = unsent.current; unsent.current = null;
    if (v) setDoc(ref, { [field]: v, at: serverTimestamp() }, { merge: true }).catch(() => {});
  };

  const setS = useCallback((next: T | ((p: T) => T)) => {
    lastEdit.current = Date.now();
    setLocal((p) => {
      const v = typeof next === "function" ? (next as (p: T) => T)(p) : next;
      if (timer.current) clearTimeout(timer.current);
      unsent.current = v;
      timer.current = setTimeout(flush, 400);
      return v;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, field]);

  // نطلع من الصفحة وفيه ضغطات لسه ما انرسلت: نرسلها
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); flush(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return [s, setS] as const;
}
