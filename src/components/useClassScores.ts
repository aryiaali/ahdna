"use client";

import { useCallback, useEffect, useState } from "react";
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { todayKey } from "@/lib/dates";
import { lessonOf } from "@/lib/fiqh-lessons";
import { useApp } from "./AppData";

/** نتائج الكلاس للمجموعة: circles/{cid}/class/{uid} = { scores: { درس: أفضل نتيجة } } */
export type Scores = Record<string, number>;

const PREFIX = "ahdna:class:fiqh:";

function localScores(): Scores {
  const out: Scores = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(PREFIX)) continue;
      const v = Number(localStorage.getItem(k));
      if (Number.isFinite(v) && v >= 0) out[k.slice(PREFIX.length)] = Math.min(100, Math.round(v));
    }
  } catch {}
  return out;
}

export function useClassScores() {
  const { me, circle, circles } = useApp();
  const [all, setAll] = useState<Record<string, Scores>>({});
  /** نقاط الكلاس اللي انكسبت بكل يوم (تدخل في نقاط اليوم): { عضو: { يوم: نقاط } } */
  const [days, setDays] = useState<Record<string, Record<string, number>>>({});
  const [ready, setReady] = useState(false);
  /** هل فيه سجل نقاط يومية لي بالسيرفر؟ (نتائج قديمة قبل النقاط اليومية ما انحسبت) */
  const [hasDays, setHasDays] = useState<boolean | null>(null);

  useEffect(() => onSnapshot(collection(db, "circles", circle.id, "class"), (s) => {
    const m: Record<string, Scores> = {}, dd: Record<string, Record<string, number>> = {};
    let mineHas: boolean | null = false;
    s.forEach((d) => {
      m[d.id] = (d.get("scores") as Scores | undefined) ?? {};
      const dy = d.get("days") as Record<string, number> | undefined;
      dd[d.id] = dy ?? {};
      if (d.id === me.id) mineHas = dy !== undefined;
    });
    setAll(m); setDays(dd); setHasDays(mineHas); setReady(true);
  }, () => setReady(true)), [circle.id, me.id]);

  const push = useCallback((scores: Scores, myDays?: Record<string, number>) => {
    const body: Record<string, unknown> = { scores, at: serverTimestamp() };
    if (myDays) body.days = myDays;
    return Promise.all(circles.map((c) => setDoc(doc(db, "circles", c, "class", me.id), body, { merge: true }).catch(() => {})));
  }, [circles, me.id]);

  // أفضل نتيجة = الأعلى بين هالجهاز والسيرفر (لو اختبرت من جهاز ثاني)
  const mine: Scores = { ...(all[me.id] ?? {}) };
  for (const [k, v] of Object.entries(localScores())) mine[k] = Math.max(mine[k] ?? -1, v);

  // نتايج قديمة محفوظة بالجهاز بس: نرفعها مرة وحدة للمجموعة، ونقاطها اللي ما انحسبت تنضاف لمجموع اليوم.
  // ونتايج قديمة بالسيرفر من قبل النقاط اليومية (ما لها سجل أيام) تنحسب مرة وحدة بعد.
  useEffect(() => {
    if (!ready) return;
    const remote = all[me.id] ?? {};
    const loc = localScores();
    const merged = { ...remote };
    let gain = 0;
    if (hasDays === false) for (const v of Object.values(remote)) gain += Math.max(0, v);
    for (const [k, v] of Object.entries(loc)) {
      const r = Math.max(remote[k] ?? 0, 0);
      if (v > (remote[k] ?? -1)) { gain += Math.max(0, v - r); merged[k] = v; }
    }
    if (!gain) return;
    const d = todayKey();
    const myDays = { ...(days[me.id] ?? {}) };
    if (gain) myDays[d] = (myDays[d] ?? 0) + gain;
    setDays((x) => ({ ...x, [me.id]: myDays }));
    push(merged, myDays);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback((lesson: string, score: number) => {
    try { if (score > Number(localStorage.getItem(PREFIX + lesson) ?? "-1")) localStorage.setItem(PREFIX + lesson, String(score)); } catch {}
    const prev = Math.max(mine[lesson] ?? 0, 0);
    const merged = { ...mine, [lesson]: Math.max(mine[lesson] ?? -1, score) };
    const d = todayKey();
    const myDays = { ...(days[me.id] ?? {}) };
    // «درس اليوم»: نقاطه تنحسب كاملة باليوم اللي هو فيه درس اليوم (أحسن نتيجة بذاك اليوم، والإعادة بنفس اليوم تزيد الفرق بس).
    // باقي الدروس: الزيادة على أحسن نتيجة سابقة بس، عشان ما تتكرر النقاط بالإعادة.
    let gain: number;
    if (lesson.replace(/~t$/, "") === lessonOf(d).id) {
      const key = `${d}~${lesson}`;
      const before = myDays[key] ?? 0;
      gain = Math.max(0, score - before);
      myDays[key] = Math.max(before, score);
    } else gain = Math.max(0, score - prev);
    if (gain) myDays[d] = (myDays[d] ?? 0) + gain;
    setAll((a) => ({ ...a, [me.id]: merged }));
    setDays((x) => ({ ...x, [me.id]: myDays }));
    return push(merged, myDays);
  }, [mine, me.id, push, days]);

  return { all: { ...all, [me.id]: mine }, mine, save, days };
}
