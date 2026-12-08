"use client";

import { useState } from "react";
import Link from "./Link";
import { useApp } from "./AppData";
import { addDays, fmtHijri } from "@/lib/dates";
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
    <section className="mx-auto max-w-5xl px-4 pt-6" aria-label="أعمال اليوم">
      <div className="amaal-box relative overflow-hidden rounded-[28px] p-4 sm:p-6">
        <span className="pointer-events-none absolute -top-6 end-4 select-none text-8xl opacity-10" aria-hidden>✦</span>
        <div className="relative flex flex-wrap items-end justify-between gap-2">
          <div>
            <small className="font-semibold tracking-wide text-ahd">✨ المستحبات</small>
            <h2 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">أعمال اليوم</h2>
            <small className="text-mute">{fmtHijri(today, off)}</small>
          </div>
          <Link href="/occasions/" className="rounded-full border border-ahd/40 bg-card/70 px-3 py-1.5 text-sm">📅 التقويم الهجري</Link>
        </div>
        {list.length > 0 && <div className="relative mt-4 grid gap-3 md:grid-cols-2">
          {list.map((a) => <AmalCard key={a.key + a.when} a={a} />)}
        </div>}
        {next && (
          <Link href={next.href} className="relative mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-ahd/40 bg-card/70 px-4 py-3">
            <span className="text-2xl" aria-hidden>⏳</span>
            <span className="flex-1">
              <small className="block text-mute">{next.inDays === 0 ? "الليلة من المغرب" : next.inDays === 1 ? (next.title.includes("ليل") ? "بكرة من المغرب" : "بكرة") : `بعد ${next.inDays.toLocaleString("ar-SA")} أيام`}</small>
              <b className="font-serif text-xl">{next.title}</b>
            </span>
            <span className="text-mute" aria-hidden>←</span>
          </Link>
        )}
        <p className="relative mt-3 text-xs text-mute">من مفاتيح الجنان للشيخ عباس القمي، اضغط على أي عمل وتقرأه كامل.</p>
      </div>
    </section>
  );
}

export function AmalCard({ a }: { a: Amal }) {
  const [more, setMore] = useState(false);
  // ليلة الرغائب: الطريقة كاملة خطوة خطوة
  const shown = more || a.steps ? a.brief : a.brief.slice(0, 3);
  return (
    <div className={`amal amal-${a.when} relative flex flex-col overflow-hidden rounded-3xl p-4 shadow-sm`}>
      {a.when === "night" && <span className="pointer-events-none absolute end-3 top-2 select-none text-xs tracking-[.6em] opacity-60" aria-hidden>✦ · ✧ · ✦</span>}
      <small className="amal-tag self-start rounded-full px-2.5 py-0.5 text-xs font-semibold">{WHEN[a.when]}</small>
      <b className="mt-1.5 font-serif text-2xl leading-snug">{a.title}</b>
      {shown.length > 0 && a.steps && <p className="mt-2 text-sm opacity-75">صفة الصلاة:</p>}
      {shown.length > 0 && (
        <ul className={`mt-2 grid gap-1 ps-5 text-sm leading-relaxed ${a.steps ? "list-[arabic-indic]" : "list-disc"}`}>
          {shown.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      )}
      {a.brief.length > 3 && !a.steps && (
        <button onClick={() => setMore((v) => !v)} className="mt-1 self-start text-sm underline opacity-75">
          {more ? "أقل" : `و${(a.brief.length - 3).toLocaleString("ar-SA")} أعمال ثانية`}
        </button>
      )}
      <div className="mt-auto pt-3"><Link href={a.href} className="amal-btn block w-full rounded-2xl px-4 py-2.5 text-center font-semibold">اقرأ الأعمال كاملة ←</Link></div>
    </div>
  );
}
