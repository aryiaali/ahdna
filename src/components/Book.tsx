"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "./Link";

import { BOOKS, type BookSlug } from "@/lib/books";

/** كتب كاملة (مفاتيح الجنان، الصحيفة السجادية): فهرس ← فصل ← نص. كل فصل ملف لحاله يتحمّل وقت ما ينفتح */

type Index = { title: string; source: string; chapters: { g: string; t: string; s: string[]; d?: string }[] };
type Chapter = { title: string; sections: { t: string; p: string[] }[] };
/** null = الفهرس، [c] = فصل، [c, s] = نص */
type Pos = [] | [number] | [number, number];

const SIZES = [20, 23, 26, 30, 34, 38];
const SIZE_KEY = "ahdna:readSize";
const parse = (h: string): Pos => {
  const m = /^#(\d+)(?:\.(\d+))?$/.exec(h);
  return !m ? [] : m[2] === undefined ? [Number(m[1])] : [Number(m[1]), Number(m[2])];
};
const hashOf = (p: Pos) => (p.length === 0 ? "" : `#${p.join(".")}`);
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
    fetch(`/books/${slug}/index.json`).then((r) => r.json()).then(setIdx).catch(() => setErr("تعذّر فتح الكتاب، تأكَّد من اتصالك بالإنترنت"));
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
    fetch(`/books/${slug}/${c}.json`).then((r) => r.json()).then((d: Chapter) => setChapters((p) => ({ ...p, [c]: d }))).catch(() => setErr("تعذّر فتح الفصل، تأكَّد من اتصالك بالإنترنت"));
  }, [c, slug, chapters]);

  const ch = c !== undefined ? chapters[c] : undefined;
  // فصل فيه نص واحد بس: يفتح النص على طول
  const effective: Pos = pos.length === 1 && ch && ch.sections.length === 1 ? [pos[0], 0] : pos;
  const s = effective.length === 2 && ch ? ch.sections[effective[1]] : undefined;

  useEffect(() => {
    if (effective.length !== 2) return;
    setLast(effective);
    try { localStorage.setItem(LAST_KEY, hashOf(effective)); } catch {}
  }, [effective.join("."), LAST_KEY]); // eslint-disable-line react-hooks/exhaustive-deps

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
              <div className="grid gap-5">
                {s.p.map((p, i) => <p key={i} className="text-justify font-serif leading-[2.1]" style={{ fontSize: SIZES[size] }}>{p}</p>)}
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
    </main>
  );
}
