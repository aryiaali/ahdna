"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "./Link";

import { BOOKS, type BookSlug } from "@/lib/books";
import { MizanSheet, splitAyat, toAr } from "./Mizan";
import { useG } from "./useG";

/** كتب كاملة (مفاتيح الجنان، الصحيفة السجادية): فهرس ← فصل ← نص. كل فصل ملف لحاله يتحمّل وقت ما ينفتح */

type Index = { title: string; source: string; chapters: { g: string; t: string; s: string[]; d?: string }[] };
type Chapter = { title: string; sections: { t: string; p: string[] }[] };
/** null = الفهرس، [c] = فصل، [c, s] = نص */
type Pos = [] | [number] | [number, number];

const SIZES = [20, 23, 26, 30, 34, 38];
const SIZE_KEY = "ahdna:readSize";
const HINT_KEY = "ahdna:mizanHint";
const parse = (h: string): Pos => {
  const m = /^#(\d+)(?:\.(\d+))?$/.exec(h);
  return !m ? [] : m[2] === undefined ? [Number(m[1])] : [Number(m[1]), Number(m[2])];
};
const hashOf = (p: Pos) => (p.length === 0 ? "" : `#${p.join(".")}`);
/** عنوان النص من الفهرس (للزر «أكمل القراءة») */
const sectionTitle = (idx: Index, [c, s]: [number, number]) => {
  const x = idx.chapters[c];
  return !x ? null : x.s.length > 1 ? `${x.t}: ${x.s[s]}` : x.t;
};
// للبحث: نشيل التشكيل ونوحّد الحروف
const plain = (s: string) => s.normalize("NFC").replace(/[ً-ْٰـ]/g, "").replace(/[ىی]/g, "ي").replace(/[أإآا]/g, "ا").replace(/[ةه]/g, "ه").replace(/ك/g, "ک");

export default function Book({ slug }: { slug: BookSlug }) {
  const [idx, setIdx] = useState<Index | null>(null);
  const [chapters, setChapters] = useState<Record<number, Chapter>>({});
  const [pos, setPos] = useState<Pos>([]);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [size, setSize] = useState(2);
  const [last, setLast] = useState<Pos>([]);
  const stack = useRef<string[]>([]); // المواقع اللي فتحناها من داخل الصفحة، عشان الرجوع يرجع خطوة
  const LAST_KEY = `ahdna:book:${slug}`;

  useEffect(() => {
    fetch(`/books/${slug}/index.json`).then((r) => r.json()).then(setIdx).catch(() => setErr("تعذّر فتح الكتاب. يُرجى التحقّق من الاتصال بالإنترنت ثم المحاولة مجددًا"));
    try { const v = Number(localStorage.getItem(SIZE_KEY)); if (v >= 0 && v < SIZES.length) setSize(v); } catch {}
    try { setLast(parse(localStorage.getItem(LAST_KEY) || "")); } catch {}
    const read = () => setPos(parse(location.hash));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [slug, LAST_KEY]);

  const c = pos[0];
  useEffect(() => {
    if (c === undefined || chapters[c]) return;
    fetch(`/books/${slug}/${c}.json`).then((r) => r.json()).then((d: Chapter) => setChapters((p) => ({ ...p, [c]: d }))).catch(() => setErr("تعذّر فتح الفصل. يُرجى التحقّق من الاتصال بالإنترنت ثم المحاولة مجددًا"));
  }, [c, slug, chapters]);

  const ch = c !== undefined ? chapters[c] : undefined;
  // فصل فيه نص واحد بس: يفتح النص على طول
  const effective: Pos = pos.length === 1 && ch && ch.sections.length === 1 ? [pos[0], 0] : pos;
  const s = effective.length === 2 && ch ? ch.sections[effective[1]] : undefined;

  useEffect(() => {
    if (effective.length !== 2) return;
    setLast(effective);
    try {
      localStorage.setItem(LAST_KEY, hashOf(effective));
      if (idx) localStorage.setItem(LAST_KEY + ":t", sectionTitle(idx, effective as [number, number]) ?? "");
    } catch {}
  }, [effective.join("."), LAST_KEY, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  // مكان القراءة داخل النص: أول فقرة ظاهرة تحت الشريط، تنحفظ وأنت تقرأ
  const PARA_KEY = LAST_KEY + ":p";
  const textRef = useRef<HTMLDivElement>(null);
  const [resumed, setResumed] = useState(false);
  // القرآن: الآية المحدَّدة (بالنقر أو بتظليل النص) ← زر تفسير الميزان
  const [ayah, setAyah] = useState<number | null>(null);
  const [mizan, setMizan] = useState(false);
  const closeMizan = useCallback(() => setMizan(false), []);
  const ayahText = useCallback((n: number) => textRef.current?.querySelector(`[data-a="${n}"]`)?.textContent?.trim() ?? "", []);
  const G = useG();
  // تلميح مرة وحدة: إن الآيات تنضغط للتفسير
  const [hint, setHint] = useState(false);
  useEffect(() => { if (slug === "quran") try { setHint(!localStorage.getItem(HINT_KEY)); } catch {} }, [slug]);
  const hideHint = () => { setHint(false); try { localStorage.setItem(HINT_KEY, "1"); } catch {} };
  useEffect(() => { if (ayah !== null && hint) hideHint(); }, [ayah]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAyah(null); setMizan(false); }, [c]);
  useEffect(() => {
    if (slug !== "quran") return;
    const on = () => {
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed || !sel.anchorNode || !textRef.current?.contains(sel.anchorNode)) return;
      const el = (sel.anchorNode.nodeType === 1 ? sel.anchorNode as Element : sel.anchorNode.parentElement)?.closest<HTMLElement>("[data-a]");
      if (el?.dataset.a) setAyah(Number(el.dataset.a));
    };
    document.addEventListener("selectionchange", on);
    return () => document.removeEventListener("selectionchange", on);
  }, [slug]);
  const here = effective.length === 2 && s ? hashOf(effective) : "";
  useEffect(() => {
    if (!here) return;
    let raf = 0;
    const save = () => {
      raf = 0;
      const ps = textRef.current?.querySelectorAll<HTMLElement>("[data-p]");
      if (!ps?.length) return;
      let i = 0;
      for (const el of ps) { if (el.getBoundingClientRect().bottom > 90) { i = Number(el.dataset.p); break; } }
      // وصل آخر النص: خلّصه، فالمرة الجاية يبدأ من أوله
      const end = window.innerHeight + window.scrollY >= document.body.scrollHeight - 40;
      try { localStorage.setItem(PARA_KEY, `${here}|${end ? 0 : i}`); } catch {}
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(save); };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); if (raf) cancelAnimationFrame(raf); };
  }, [here, PARA_KEY]);
  // لما يرجع للنص اللي وقف عنده: ننزله للفقرة نفسها
  useEffect(() => {
    if (!here) return;
    let saved = "";
    try { saved = localStorage.getItem(PARA_KEY) ?? ""; } catch {}
    const [h, n] = saved.split("|");
    const i = Number(n);
    if (h !== here || !(i > 0)) { setResumed(false); return; }
    const t = setTimeout(() => {
      const el = textRef.current?.querySelector<HTMLElement>(`[data-p="${i}"]`);
      if (!el) return;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96 });
      setResumed(true);
    }, 60);
    return () => clearTimeout(t);
  }, [here, PARA_KEY]);

  const go = (p: Pos) => { stack.current.push(location.hash); location.hash = hashOf(p) || "#"; window.scrollTo(0, 0); };
  const swap = (p: Pos) => { history.replaceState(null, "", hashOf(p) || location.pathname); setPos(p); window.scrollTo(0, 0); };
  const up = () => {
    const parent: Pos = effective.length === 2 && ch && ch.sections.length > 1 ? [effective[0]] : [];
    if (stack.current.length && stack.current[stack.current.length - 1] === hashOf(parent)) { stack.current.pop(); history.back(); }
    else swap(parent);
  };
  const changeSize = (d: number) => setSize((v) => { const n = Math.max(0, Math.min(SIZES.length - 1, v + d)); try { localStorage.setItem(SIZE_KEY, String(n)); } catch {} return n; });

  // البحث في عناوين الفصول والأدعية
  const hits = useMemo(() => {
    const w = plain(q.trim());
    if (!idx || w.length < 2) return [];
    const out: { c: number; s: number; t: string; g: string }[] = [];
    idx.chapters.forEach((x, ci) => x.s.forEach((t, si) => {
      if (plain(t).includes(w) || (si === 0 && plain(x.t).includes(w))) out.push({ c: ci, s: si, t: x.s.length > 1 ? t : x.t, g: x.t });
    }));
    return out.slice(0, 40);
  }, [q, idx]);

  const title = s ? (s.t === "مقدمة" && ch ? `${ch.title}: مقدمة` : s.t) : ch ? ch.title : idx?.title ?? BOOKS[slug];
  const lastTitle = idx && last.length === 2 ? (idx.chapters[last[0]]?.s.length > 1 ? idx.chapters[last[0]]?.s[last[1]] : idx.chapters[last[0]]?.t) : null;

  return (
    <main className="pb-10">
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {pos.length
            ? <button onClick={up} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</button>
            : <Link href={slug === "amaal" ? "/occasions/" : "/support/"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</Link>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{title}</h1>
          {s && (
            <div className="flex items-center gap-1" aria-label="حجم الخط">
              <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-sm" onClick={() => changeSize(-1)} disabled={size === 0} aria-label="تصغير الخط">أ-</button>
              <button className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-lg" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="تكبير الخط">أ+</button>
            </div>
          )}
        </div>
      </header>

      <article className="mx-auto max-w-2xl px-4 pt-5">
        {err && <p role="alert" className="card p-4 text-center">{err}</p>}
        {!idx && !err && <p className="text-center text-mute">جارٍ التحميل…</p>}

        {/* الفهرس */}
        {idx && pos.length === 0 && (
          <>
            <p className="text-center text-xs text-mute">المصدر: {idx.source}</p>
            {lastTitle && (
              <button onClick={() => go(last)} className="btn-solid mt-4 w-full py-3 text-start">
                <small className="block opacity-80">أكمِل من حيث توقّفت</small><span className="font-serif text-xl">{lastTitle}</span>
              </button>
            )}
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={slug === "quran" ? "ابحث عن سورة: يس، الكهف، الملك…" : slug === "mafatih" ? "ابحث: كميل، الجوشن، عاشوراء…" : slug === "amaal" ? "ابحث: الرغائب، المبعث، عرفة…" : "ابحث: المرض، الصباح، التوبة…"}
              className="mt-4 w-full rounded-2xl border border-line bg-card px-4 py-3 outline-none focus:border-ahd" aria-label="بحث في العناوين" />
            {q.trim().length >= 2 ? (
              <ul className="mt-3 grid gap-2">
                {hits.length === 0 && <li className="text-center text-mute">لم نجد عنوانًا فيه «{q.trim()}»</li>}
                {hits.map((h) => (
                  <li key={`${h.c}.${h.s}`}>
                    <button onClick={() => go(idx.chapters[h.c].s.length > 1 ? [h.c, h.s] : [h.c])} className="card w-full p-3 text-start">
                      <b className="block font-serif text-xl leading-snug">{h.t}</b>
                      {h.t !== h.g && <small className="text-mute">{h.g}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              idx.chapters.map((x, ci) => (
                <div key={ci}>
                  {(ci === 0 || idx.chapters[ci - 1].g !== x.g) && <h2 className="mb-2 mt-6 font-serif text-2xl font-bold text-ahd">{x.g}</h2>}
                  <button onClick={() => go([ci])} className="card mb-2 flex w-full items-center gap-3 p-4 text-start">
                    <span className="flex-1 font-serif text-xl leading-snug">{x.t}{x.d && <small className="block font-sans text-xs text-mute">{x.d}</small>}</span>
                    {x.s.length > 1 && <small className="shrink-0 text-mute">{x.s.length.toLocaleString("ar-SA")}</small>}
                    <span className="text-mute" aria-hidden>←</span>
                  </button>
                </div>
              ))
            )}
          </>
        )}

        {/* فصل: قائمة الأدعية */}
        {pos.length >= 1 && !ch && !err && <p className="text-center text-mute">جارٍ التحميل…</p>}
        {ch && effective.length === 1 && (
          <nav aria-label="محتويات الفصل" className="grid gap-2">
            {ch.sections.map((x, si) => (
              <button key={si} onClick={() => go([effective[0] as number, si])} className="card flex items-center gap-3 p-4 text-start">
                <span className="flex-1 font-serif text-xl leading-snug">{x.t}</span>
                <span className="text-mute" aria-hidden>←</span>
              </button>
            ))}
          </nav>
        )}

        {/* النص */}
        {ch && s && effective.length === 2 && (() => {
          const [ci, si] = effective as [number, number];
          const prev: [number, number] | null = si > 0 ? [ci, si - 1] : null;
          const next: [number, number] | [number] | null = si < ch.sections.length - 1 ? [ci, si + 1] : idx && ci < idx.chapters.length - 1 ? [ci + 1] : null;
          const nextTitle = !next ? "" : next.length === 2 ? ch.sections[next[1]].t : idx!.chapters[next[0]].t;
          return (
            <>
              <h2 className="mb-5 text-center font-serif text-2xl font-bold leading-snug text-ahd">{title}</h2>
              {resumed && (
                <div className="sticky top-[calc(72px+env(safe-area-inset-top))] z-[5] mb-3 flex justify-center">
                  <p role="status" className="flex items-center gap-2 rounded-full border border-ahd/50 bg-card/95 px-3 py-1.5 text-xs shadow-md backdrop-blur">
                    <span>↩ هنا توقّفت قراءتك السابقة</span>
                    <button onClick={() => { setResumed(false); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="font-bold text-ahd underline">من البداية</button>
                    <button onClick={() => setResumed(false)} aria-label="إخفاء" className="text-mute">✕</button>
                  </p>
                </div>
              )}
              {slug === "quran" && hint && (
                <p role="note" className="mb-4 flex items-center gap-2 rounded-2xl border border-ahd/40 bg-ahd/10 px-3 py-2 text-sm">
                  <span aria-hidden>📖</span>
                  <span className="flex-1">{G("لتفسير أي آية من «الميزان»: المسها أو ظلّلها، ثم اختر «تفسير الميزان».", "لتفسير أي آية من «الميزان»: المسيها أو ظلّليها، ثم اختاري «تفسير الميزان».")}</span>
                  <button onClick={hideHint} aria-label="إخفاء التلميح" className="grid h-9 w-9 place-items-center text-mute">✕</button>
                </p>
              )}
              <div ref={textRef} className="grid gap-5">
                {s.p.map((p, i) => (
                  <p key={i} data-p={i} className="scroll-mt-24 text-justify font-serif leading-[2.1]" style={{ fontSize: SIZES[size] }}>
                    {slug !== "quran" ? p : splitAyat(p).map((x, k) => x.n === null ? <span key={k}>{x.t}</span> : (
                      <span key={k} data-a={x.n} role="button" tabIndex={0} aria-pressed={ayah === x.n} aria-label={`الآية ${toAr(x.n)}`}
                        onClick={() => { if (document.getSelection()?.isCollapsed !== false) setAyah((v) => (v === x.n ? null : x.n)); }}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAyah(x.n); setMizan(true); } }}
                        className={`cursor-pointer rounded outline-offset-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ahd ${ayah === x.n ? "bg-ahd/25 ring-1 ring-ahd/50" : ""}`}>{x.t}</span>
                    ))}
                  </p>
                ))}
              </div>
              <div className="mt-10 grid gap-3">
                {next && <button onClick={() => (next.length === 2 ? swap(next) : go(next))} className="btn-solid w-full py-3 text-lg">التالي: {nextTitle} ←</button>}
                {prev && <button onClick={() => swap(prev)} className="btn w-full">→ السابق: {ch.sections[prev[1]].t}</button>}
                <button onClick={up} className="btn w-full">{ch.sections.length > 1 ? "محتويات الفصل" : "الفهرس"}</button>
              </div>
            </>
          );
        })()}
      </article>
      {slug === "quran" && ayah !== null && effective.length === 2 && !mizan && (
        <div className="fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30 flex justify-center px-4">
          <div role="status" className="flex items-center gap-2 rounded-full border border-ahd/50 bg-card/95 p-1.5 shadow-xl backdrop-blur">
            <button onClick={() => setMizan(true)} className="btn-solid min-h-11 rounded-full px-4 py-2 text-sm">📖 تفسير الميزان · الآية {toAr(ayah)}</button>
            <button onClick={() => setAyah(null)} aria-label="إلغاء التحديد" className="grid h-11 w-11 place-items-center text-mute">✕</button>
          </div>
        </div>
      )}
      {slug === "quran" && mizan && ayah !== null && effective.length === 2 && (
        <MizanSheet surah={(effective[0] as number) + 1} ayah={ayah} name={ch?.title ?? ""} size={SIZES[size]} ayahText={ayahText} onClose={closeMizan} />
      )}
    </main>
  );
}
