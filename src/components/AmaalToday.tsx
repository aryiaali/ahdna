"use client";

import { useState } from "react";
import Link from "./Link";
import { useApp } from "./AppData";
import { addDays } from "@/lib/dates";
import { amaalOf, monthAmaal, type Amal } from "@/lib/amaal";

const WHEN = { night: "🌙 الليلة", day: "☀️ اليوم", month: "📿 طول الشهر" } as const;

/** أعمال اليوم المستحبة من مفاتيح الجنان: الليلة (من المغرب)، والنهار، وأعمال الشهر العامة */
export default function AmaalToday() {
  const { today, settings } = useApp();
  const off = settings.hijriOffset;
  // قبل الفجر: الليلة اللي إحنا فيها هي ليلة اليوم، وبعده: ليلة بكرة (تبدأ الليلة من المغرب)
  const early = new Date().getHours() < 4;
  const tonight = early ? amaalOf(today, off).night : amaalOf(addDays(today, 1), off).night;
  const list: Amal[] = [...(early ? tonight : []), ...amaalOf(today, off).day, ...(early ? [] : tonight)];
  const general = monthAmaal(today, off);
  if (general) list.push(general);
  // أقرب ليلة أو يوم له أعمال خاصة خلال أسبوعين، عشان تستعدون له
  let next: { title: string; inDays: number; href: string } | null = null;
  for (let i = 1; i <= 14 && !next; i++) {
    const d = addDays(today, i), a = amaalOf(d, off);
    const n = a.night.find((x) => !x.key.startsWith("jumua")), y = a.day.find((x) => !x.key.startsWith("jumua"));
    if (n && !(i === 1 && !early)) next = { title: n.title, inDays: i - 1, href: n.href };
    else if (y) next = { title: y.title, inDays: i, href: y.href };
  }
  if (!list.length && !next) return null;

  return (
    <section className="mx-auto max-w-5xl px-4 pt-8" aria-label="أعمال اليوم">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="h2">أعمال اليوم</h2>
        <Link href="/occasions/" className="text-sm text-mute underline">التقويم الهجري</Link>
      </div>
      {list.length > 0 && <div className="mt-3 grid gap-3 md:grid-cols-2">
        {list.map((a) => <AmalCard key={a.key + a.when} a={a} />)}
      </div>}
      {next && (
        <Link href={next.href} className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-line bg-card/60 px-4 py-3">
          <span className="text-2xl" aria-hidden>⏳</span>
          <span className="flex-1">
            <small className="block text-mute">{next.inDays === 0 ? "الليلة من المغرب" : next.inDays === 1 ? (next.title.includes("ليل") ? "بكرة من المغرب" : "بكرة") : `بعد ${next.inDays.toLocaleString("ar-SA")} أيام`}</small>
            <b className="font-serif text-xl">{next.title}</b>
          </span>
          <span className="text-mute" aria-hidden>←</span>
        </Link>
      )}
      <p className="mt-2 text-xs text-mute">من مفاتيح الجنان للشيخ عباس القمي، اضغط على أي عمل وتقرأه كامل.</p>
    </section>
  );
}

export function AmalCard({ a }: { a: Amal }) {
  const [more, setMore] = useState(false);
  // ليلة الرغائب: الطريقة كاملة خطوة خطوة
  const shown = more || a.steps ? a.brief : a.brief.slice(0, 3);
  return (
    <div className={`card flex flex-col p-4 ${a.when === "night" ? "border-ahd/50" : ""}`}>
      <small className="text-mute">{WHEN[a.when]}</small>
      <b className="mt-0.5 font-serif text-2xl leading-snug">{a.title}</b>
      {shown.length > 0 && a.steps && <p className="mt-2 text-sm text-mute">صفة الصلاة:</p>}
      {shown.length > 0 && (
        <ul className={`mt-2 grid gap-1 ps-5 text-sm leading-relaxed ${a.steps ? "list-[arabic-indic]" : "list-disc"}`}>
          {shown.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      )}
      {a.brief.length > 3 && !a.steps && (
        <button onClick={() => setMore((v) => !v)} className="mt-1 self-start text-sm text-mute underline">
          {more ? "أقل" : `و${(a.brief.length - 3).toLocaleString("ar-SA")} أعمال ثانية`}
        </button>
      )}
      <Link href={a.href} className="btn mt-3 w-full">اقرأ الأعمال كاملة ←</Link>
    </div>
  );
}
