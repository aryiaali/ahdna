"use client";

import { useEffect, useState } from "react";
import Link from "./Link";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";
import { MAX_COUNT, type Kind } from "@/lib/types";
import { TEXTS, type ReadSlug } from "@/lib/texts";

const SIZES = [20, 23, 26, 30, 34, 38];
const SIZE_KEY = "ahdna:readSize";

/** قارئ الزيارة والأدعية: خط كبير، عدّاد للمقاطع المكرّرة، والشاشة تبقى شغّالة */
export default function Reader({ slug }: { slug: ReadSlug }) {
  const t = TEXTS[slug];
  const { me, index, today, setCount } = useApp();
  // التوسل ما ينحسب في العبادات اليومية، بس يتقرا
  const kind = slug in MAX_COUNT ? (slug as Kind) : null;
  const n = kind ? countOn(index, me.id, kind, today) : 0;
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
          <Link href={t.back ?? "/"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</Link>
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{t.title}</h1>
          <div className="flex items-center gap-1" aria-label="حجم الخط">
            <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-sm" onClick={() => changeSize(-1)} disabled={size === 0} aria-label="تصغير الخط">أ-</button>
            <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-lg" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="تكبير الخط">أ+</button>
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-2xl px-4 pt-5">
        <p className="text-center text-xs text-mute">المصدر: {t.source}</p>
        {t.sections.map((s, si) => (
          <section key={si} className="mt-6">
            {s.title && <h2 className="mb-3 text-center font-serif text-3xl font-bold text-ahd">{s.title}</h2>}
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
                          <span className="text-sm text-mute">{done ? "اكتمل ✓" : `تُقال ${fmtNum(p.repeat)} مرة، اضغط للعدّ`}</span>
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

        <div className="card mt-10 p-5 text-center">
          {n > 0 && <p className="mb-3 font-serif text-xl">تقبّل الله 🤍 {slug === "layl" ? "انسجّلت صلاة الليل اليوم" : `مسجّلة اليوم ${n > 1 ? `×${fmtNum(n)}` : ""}`}</p>}
          {kind && n < MAX_COUNT[kind] && (
            <button className="btn-solid w-full py-3 text-lg" onClick={record} disabled={busy}>
              {n ? "قرأتها مرة ثانية، سجّلها" : `خلصت ${t.title}، سجّلها ✓`}
            </button>
          )}
          <Link href={t.back ?? "/"} className="btn mt-3 w-full">{t.back ? "رجوع" : "الرجوع للرئيسية"}</Link>
        </div>
      </article>
    </main>
  );
}
