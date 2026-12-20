"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import { useG } from "./useG";
import Link from "./Link";
import { lessonOf } from "@/lib/fiqh-lessons";
import { useApp } from "./AppData";
import { displayName } from "./Avatar";
import { useClassScores } from "./useClassScores";

/** درس اليوم من الدرس الديني (الفقه للمغتربين) في الرئيسية */
export default function LessonToday({ today }: { today: string }) {
  const royal = useRoyal();
  const G = useG();
  const l = lessonOf(today);
  const { me, members } = useApp();
  const { all, mine } = useClassScores();
  const best = mine[l.id] ?? -1;
  const done = members.filter((p) => p.id !== me.id && (all[p.id]?.[l.id] ?? -1) >= 0);
  const ar = (n: number) => n.toLocaleString("ar-SA");
  return (
    <Link href={`/class#${l.i}`} className="mt-3 flex items-center gap-4 rounded-2xl border-2 border-ahd/60 bg-card p-4">
      <img src={royalSrc("/icons/dars.png", royal)} alt="" className="h-16 w-16 shrink-0 rounded-2xl shadow-md" />
      <span className="min-w-0 flex-1">
        <small className="block text-xs text-ahd">درس اليوم · الفقه للمغتربين</small>
        <b className="block font-serif text-2xl leading-snug">{l.t}</b>
        <small className="text-mute">{best >= 0 ? `✓ ${G("نتيجتك", "نتيجتكِ")} ${ar(best)}/${ar(100)}، ${G("تقدر تحسّنها", "تقدرين تحسّنينها")}` : `${l.sub} · اختبار على ${ar(100)} نقطة`}</small>
        {done.length > 0 && <small className="mt-1 block text-xs text-ahd">🏅 {done.map((p) => `${displayName(p, me.id)} ${ar(all[p.id][l.id])}`).join(" · ")}</small>}
      </span>
      <span className="text-ahd" aria-hidden>←</span>
    </Link>
  );
}
