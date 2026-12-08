"use client";

import { useEffect, useState } from "react";
import Link from "./Link";
import { useApp } from "./AppData";
import { addDays, fmtHijri, fmtNum } from "@/lib/dates";
import { amaalOf, monthAmaal, type Amal } from "@/lib/amaal";
import { countOn } from "@/lib/stats";
import { POINTS } from "@/lib/score";
import { MAX_COUNT } from "@/lib/types";

const WHEN = { night: "🌙 الليلة", day: "☀️ اليوم", month: "📿 طول الشهر" } as const;

/** أعمال اليوم المستحبة من مفاتيح الجنان: الليلة (من المغرب)، والنهار، وأعمال الشهر العامة، وأقرب أعمال جاية */
export function useAmaalToday() {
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
  return { list, next };
}

/** الأعمال اللي سوّيتها اليوم: كل عمل ينحسب مرة وحدة، وعليه ٥ نقاط */
function useDone() {
  const { me, index, today, setCount } = useApp();
  const key = `ahdna:amalDone:${today}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) || "[]")); } catch { setDone([]); } }, [key]);
  const count = countOn(index, me.id, "amal", today);
  const mark = async (id: string) => {
    if (done.includes(id)) return;
    const next = [...done, id];
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    await setCount("amal", today, Math.min(MAX_COUNT.amal, count + 1));
  };
  return { done, count, mark };
}

/** أيقونة صغيرة بالرئيسية تودّي لصفحة أعمال اليوم */
export function AmaalTile() {
  const { list, next } = useAmaalToday();
  const { count } = useDone();
  if (!list.length && !next) return null;
  return (
    <section className="mx-auto max-w-5xl px-4 pt-6" aria-label="أعمال اليوم">
      <Link href="/amaal/" className="relative mx-auto block max-w-2xl drop-shadow-md" style={{ aspectRatio: "1191 / 410" }}>
        <img src="/amaal-frame.png" alt="" aria-hidden className="absolute inset-0 h-full w-full" />
        <span className="absolute flex items-center gap-3 text-[#f6efdc]" style={{ insetInline: "7%", top: "16%", bottom: "32%" }}>
          <img src="/icon-192.png" alt="" className="aspect-square h-full max-h-20 shrink-0 rounded-2xl shadow-lg ring-1 ring-[#d9b45a]/60" />
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block font-serif text-xl sm:text-3xl">أعمال اليوم</b>
            <small className="line-clamp-1 text-xs text-[#f6efdc]/75 sm:text-sm">
              {list.length ? `${fmtNum(list.length)} ${list.length === 1 ? "عمل" : list.length === 2 ? "عملين" : "أعمال"} · كل عمل ${fmtNum(POINTS.amal)} نقاط` : next ? `الجاي: ${next.title}` : ""}
            </small>
          </span>
          {count > 0 && <span className="rounded-full bg-[#d9b45a] px-2 py-0.5 text-xs font-bold text-[#10261d]">✓ {fmtNum(count)}</span>}
          <span className="text-[#f6efdc]/70" aria-hidden>←</span>
        </span>
      </Link>
    </section>
  );
}

/** صفحة أعمال اليوم */
export default function AmaalToday() {
  const { today, settings } = useApp();
  const { list, next } = useAmaalToday();
  const { done, count, mark } = useDone();

  return (
    <main className="mx-auto max-w-3xl px-4 pb-10 pt-[calc(16px+env(safe-area-inset-top))]">
      <div className="amaal-box relative overflow-hidden rounded-[28px] p-4 sm:p-6">
        <div className="relative flex flex-wrap items-end justify-between gap-2">
          <div className="flex items-center gap-3">
            <img src="/icon-192.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl shadow-md" />
            <div>
            <Link href="/" className="text-sm text-mute">→ الرئيسية</Link>
            <h1 className="font-serif text-4xl font-bold leading-tight">أعمال اليوم</h1>
            <small className="text-mute">{fmtHijri(today, settings.hijriOffset)}</small>
            </div>
          </div>
          <Link href="/occasions/" className="relative rounded-full border border-ahd/40 bg-card px-3 py-1.5 text-sm">📅 التقويم الهجري</Link>
        </div>
        <p className="relative mt-3 rounded-2xl bg-card/70 px-4 py-2 text-sm">
          كل عمل تسوّينه عليه <b>{fmtNum(POINTS.amal)} نقاط</b> بالمنصة.
          {count > 0 && <> سوّيتي اليوم {fmtNum(count)} · <b>{fmtNum(count * POINTS.amal)} نقطة</b> 🤍</>}
        </p>
        {list.length > 0 ? <div className="relative mt-4 grid gap-3 md:grid-cols-2">
          {list.map((a) => <AmalCard key={a.key + a.when} a={a} done={done.includes(a.when + ":" + a.key)} onDone={() => mark(a.when + ":" + a.key)} />)}
        </div> : <p className="relative mt-4 text-center text-mute">ما فيه أعمال خاصة اليوم.</p>}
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
    </main>
  );
}

export function AmalCard({ a, done, onDone }: { a: Amal; done?: boolean; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  // ليلة الرغائب: الطريقة كاملة خطوة خطوة
  const shown = more || a.steps ? a.brief : a.brief.slice(0, 3);
  return (
    <div className={`amal amal-${a.when} relative flex flex-col overflow-hidden rounded-3xl p-4 shadow-sm`}>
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
      <div className="mt-auto grid gap-2 pt-3">
        <Link href={a.href} className="amal-btn block w-full rounded-2xl px-4 py-2.5 text-center font-semibold">اقرأ الأعمال كاملة ←</Link>
        {onDone && (done
          ? <p className="rounded-2xl border border-current/30 px-4 py-2 text-center text-sm font-semibold opacity-90">تقبّل الله ✓ انحسبت لك {fmtNum(POINTS.amal)} نقاط</p>
          : <button disabled={busy} onClick={async () => { setBusy(true); await onDone(); setBusy(false); }} className="rounded-2xl border border-current/30 px-4 py-2 text-sm font-semibold">سوّيته ✓ +{fmtNum(POINTS.amal)} نقاط</button>)}
      </div>
    </div>
  );
}
