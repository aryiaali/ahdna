"use client";

import { useEffect, useState } from "react";
import Link from "./Link";
import { lessonOf } from "@/lib/fiqh-lessons";

/** درس اليوم من الكلاس (الفقه للمغتربين) في الرئيسية */
export default function LessonToday({ today }: { today: string }) {
  const l = lessonOf(today);
  const [best, setBest] = useState(-1);
  useEffect(() => { try { setBest(Number(localStorage.getItem(`ahdna:class:fiqh:${l.id}`) ?? "-1")); } catch {} }, [l.id]);
  const ar = (n: number) => n.toLocaleString("ar-SA");
  return (
    <Link href={`/class#${l.i}`} className="mt-3 flex items-center gap-4 rounded-2xl border-2 border-ahd/60 bg-card p-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ahd/15 text-3xl" aria-hidden>🎓</span>
      <span className="min-w-0 flex-1">
        <small className="block text-xs text-ahd">درس اليوم · الفقه للمغتربين</small>
        <b className="block font-serif text-2xl leading-snug">{l.t}</b>
        <small className="text-mute">{best >= 0 ? `✓ نتيجتك ${ar(best)}/${ar(100)}، تقدر تحسّنها` : `${l.sub} · اختبار على ${ar(100)} نقطة`}</small>
      </span>
      <span className="text-ahd" aria-hidden>←</span>
    </Link>
  );
}
