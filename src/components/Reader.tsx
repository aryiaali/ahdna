"use client";

import { useG } from "./useG";
import { useEffect, useRef, useState } from "react";
import Link from "./Link";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { addDays, diffDays, fmtDay, fmtNum, tawassulWeek } from "@/lib/dates";
import { POINTS, POINT_CAP } from "@/lib/score";
import { MAX_COUNT, type Kind } from "@/lib/types";
import { READ_SLUGS, TEXTS, type ReadSlug } from "@/lib/texts";
import Listen from "./Listen";

const SIZES = [20, 23, 26, 30, 34, 38];
const SIZE_KEY = "ahdna:readSize";

/** قارئ الزيارة والأدعية: خط كبير، عدّاد للمقاطع المكرّرة، والشاشة تبقى شغّالة */
export default function Reader({ slug }: { slug: ReadSlug }) {
  const G = useG();
  const t = TEXTS[slug];
  const { me, index, today, setCount } = useApp();
  const kind = slug in MAX_COUNT ? (slug as Kind) : null;
  // التوسل مرة بالأسبوع: إذا انقرأ من يوم الثلاثاء لليوم، يظل محسوب لين الثلاثاء الجاي
  const week = tawassulWeek(today);
  const weekDone = slug === "tawassul" && Array.from({ length: diffDays(today, week.start) + 1 }, (_, i) => addDays(week.start, i))
    .some((d) => countOn(index, me.id, "tawassul", d) > 0);
  const n = kind ? (weekDone ? 1 : countOn(index, me.id, kind, today)) : 0;
  const [size, setSize] = useState(2);
  const [taps, setTaps] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { try { const v = Number(localStorage.getItem(SIZE_KEY)); if (v >= 0 && v < SIZES.length) setSize(v); } catch {} }, []);
  const changeSize = (d: number) => setSize((s) => { const v = Math.max(0, Math.min(SIZES.length - 1, s + d)); try { localStorage.setItem(SIZE_KEY, String(v)); } catch {} return v; });

  // الشاشة ما تطفي وأنت تقرأ
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const get = async () => { try { lock = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<typeof lock> } }).wakeLock?.request("screen") ?? null; } catch {} };
    get();
    const onVis = () => { if (document.visibilityState === "visible") get(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release().catch(() => {}); };
  }, []);

  // نصوص بفهرس (مثل طب الأئمة): رقم العنوان المفتوح في الرابط (#3)، عشان زر الرجوع بالجوال يرجع للفهرس
  const [open, setOpen] = useState<number | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    if (!t.chapters) return;
    const read = () => { const v = parseInt(location.hash.slice(1), 10); setOpen(Number.isInteger(v) && t.sections[v]?.title ? v : null); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [t]);
  const go = (i: number | null) => {
    if (i === null) {
      // رجعنا بزر الرجوع إذا فتحنا العنوان من الفهرس، وإلا (رابط مباشر) نشيل الرقم بس
      if (pushed.current) history.back(); else { history.replaceState(null, "", location.pathname); setOpen(null); }
      pushed.current = false;
      return;
    }
    // من عنوان لعنوان (التالي/السابق) نبدّل الرقم بدون ما نزيد بالتاريخ، عشان الرجوع يودّي للفهرس على طول
    if (open !== null) { history.replaceState(null, "", `#${i}`); setOpen(i); }
    else { pushed.current = true; location.hash = String(i); }
    window.scrollTo(0, 0);
  };
  const chapterIdx = t.sections.map((s, i) => (s.title ? i : -1)).filter((i) => i >= 0);
  const shown = !t.chapters ? t.sections.map((s, i) => [s, i] as const)
    : open === null ? [] : [[t.sections[open], open] as const];

  const tap = (key: string, max: number) => setTaps((p) => {
    const v = Math.min(max, (p[key] ?? 0) + 1);
    try { navigator.vibrate?.(v === max ? [120, 60, 120] : 8); } catch {}
    return { ...p, [key]: v };
  });

  const record = async () => {
    setBusy(true);
    if (kind) await setCount(kind, today, Math.min(MAX_COUNT[kind], n + 1));
    setBusy(false);
  };

  return (
    <main className="pb-10">
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {t.chapters && open !== null
            ? <button onClick={() => go(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع للعناوين">→</button>
            : <Link href={t.back ?? "/"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</Link>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{t.chapters && open !== null ? t.sections[open].title : t.title}</h1>
          <div className="flex items-center gap-1" aria-label="حجم الخط">
            <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-sm" onClick={() => changeSize(-1)} disabled={size === 0} aria-label="تصغير الخط">أ-</button>
            <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-lg" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="تكبير الخط">أ+</button>
          </div>
        </div>
      </header>

      <article className="reader-sheet mx-auto max-w-2xl px-4 pt-5">
        <p className="text-center text-xs text-mute">المصدر: {t.source}</p>
        {(READ_SLUGS as readonly string[]).includes(slug) && <Listen slug={slug} title={t.title} />}
        {t.chapters && open === null && (
          <>
            {t.sections.filter((s) => !s.title && s.intro).map((s, i) => <p key={i} className="mt-5 rounded-2xl bg-empty/60 px-4 py-3 text-center text-sm leading-relaxed text-mute">{s.intro}</p>)}
            <nav aria-label="العناوين" className="mt-5 grid gap-3 sm:grid-cols-2">
              {chapterIdx.map((i) => (
                <button key={i} onClick={() => go(i)} className="card flex items-center gap-3 p-4 text-start transition hover:border-ahd/50">
                  <span className="text-3xl" aria-hidden>{t.sections[i].icon ?? "📖"}</span>
                  <span className="flex-1 leading-tight"><b className="block font-serif text-2xl">{t.sections[i].title}</b></span>
                  <span className="text-mute" aria-hidden>←</span>
                </button>
              ))}
            </nav>
          </>
        )}
        {shown.map(([s, si]) => (
          <section key={si} className="mt-6">
            {s.title && !t.chapters && <h2 className="mb-3 text-center font-serif text-3xl font-bold text-ahd">{s.title}</h2>}
            {s.intro && <p className="mb-4 rounded-2xl bg-empty/60 px-4 py-3 text-center text-sm leading-relaxed text-mute">{s.intro}</p>}
            {s.info ? (
              <ol className="card grid list-[arabic-indic] gap-2 py-4 pe-4 ps-9 leading-relaxed">
                {s.passages.map((p, i) => <li key={i}>{p.ar}</li>)}
              </ol>
            ) : (
              <div className="grid gap-5">
                {s.passages.map((p, i) => {
                  const key = `${si}-${i}`, c = taps[key] ?? 0, done = p.repeat && c >= p.repeat;
                  return (
                    <div key={key}>
                      {p.note && <p className="mb-1.5 text-sm font-semibold text-ahd">{p.note}:</p>}
                      <p className="text-justify font-serif leading-[2.1]" style={{ fontSize: SIZES[size] }}>{p.ar}</p>
                      {p.repeat && (
                        <button onClick={() => tap(key, p.repeat!)} disabled={!!done}
                          className="mt-2 flex w-full touch-manipulation items-center justify-between rounded-2xl border-2 px-4 py-3 transition active:scale-[.98]"
                          style={{ borderColor: done ? "var(--ahd)" : "var(--line)", background: done ? "color-mix(in srgb, var(--ahd) 12%, transparent)" : undefined }}
                          aria-label={`عدّاد: ${c} من ${p.repeat}`}>
                          <span className="text-sm text-mute">{done ? "اكتمل ✓" : `تُقال ${fmtNum(p.repeat)} مرة، ${G("اضغط", "اضغطي")} للعَدّ`}</span>
                          <b className="text-2xl tabular-nums">{fmtNum(c)} <small className="text-sm font-normal text-mute">/ {fmtNum(p.repeat)}</small></b>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}

        {t.chapters && open !== null && (() => {
          const pos = chapterIdx.indexOf(open), prev = chapterIdx[pos - 1], next = chapterIdx[pos + 1];
          return (
            <div className="mt-10 grid gap-3">
              {next !== undefined && <button onClick={() => go(next)} className="btn-solid w-full py-3 text-lg">التالي: {t.sections[next].title} ←</button>}
              {prev !== undefined && <button onClick={() => go(prev)} className="btn w-full">→ السابق: {t.sections[prev].title}</button>}
              <button onClick={() => go(null)} className="btn w-full">كل العناوين</button>
            </div>
          );
        })()}
        {!t.chapters && <div className="card mt-10 p-5 text-center">
          {slug === "tawassul" ? (
            weekDone
              ? <p className="mb-3 font-serif text-xl">تقبَّل الله 🤍 {G("قرأتَه هذا الأسبوع، وحُسِبت لك", "قرأتِه هذا الأسبوع، وحُسِبت لكِ")} {fmtNum(POINTS.tawassul)} نقطة<small className="mt-1 block font-sans text-sm text-mute">يمكن تسجيله مجدّدًا يوم {fmtDay(week.next, { weekday: "long", day: "numeric", month: "long" })}</small></p>
              : <p className="mb-3 text-sm text-mute">دعاء التوسل مرةً في الأسبوع = {fmtNum(POINTS.tawassul)} نقطة، من الثلاثاء إلى الثلاثاء</p>
          ) : n > 0 && <p className="mb-3 font-serif text-xl">تقبَّل الله 🤍 {slug === "layl" && n === 1 ? "سُجِّلت صلاة الليل اليوم" : `مسجَّلة اليوم ${n > 1 ? `×${fmtNum(n)}` : ""}`}{kind && n >= POINT_CAP[kind] && <small className="mt-1 block font-sans text-sm text-mute">{POINT_CAP[kind] === 1 ? "تُحسَب نقاطها مرةً واحدة في اليوم" : `تُحسَب نقاطها حتى ${fmtNum(POINT_CAP[kind])} مرات في اليوم`}، وكلُّ مرةٍ زائدة تصير هدية 🎁</small>}</p>}
          {kind && n < MAX_COUNT[kind] && (
            <button className="btn-solid w-full py-3 text-lg" onClick={record} disabled={busy}>
              {slug === "tawassul" ? `أتممتُ ${t.title}، سجِّله ✓ +${fmtNum(POINTS.tawassul)} نقطة` : n >= POINT_CAP[kind] ? "أدّيتُها مرةً زائدة، سجِّلها هدية 🎁" : n ? "قرأتُها مرةً أخرى، سجِّلها" : `أتممتُ ${t.title}، سجِّلها ✓`}
            </button>
          )}
          <Link href={t.back ?? "/"} className="btn mt-3 w-full">{t.back ? "رجوع" : "العودة إلى الرئيسية"}</Link>
        </div>}
      </article>
    </main>
  );
}
