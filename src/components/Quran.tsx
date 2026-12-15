"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "./Link";
import { RECITERS, RECITER_KEY, ayahUrls, type ReciterId } from "@/lib/recite";

/**
 * القرآن الكريم مع «الميزان في تفسير القرآن».
 * النص: public/quran/<n>.json (scripts/quran.py) — التفسير: public/mizan/<id>.json (scripts/mizan.py)
 * التنقل بالـ hash:  ""  الفهرس · "#2" سورة · "#2.255" سورة على آية · "#m12" مقطع من الميزان · "#m12.7" على آية · "#m0" مقدمة التفسير
 */

type Index = { surahs: { n: number; name: string; count: number }[] };
type Surah = { n: number; name: string; basmala: string; ayat: string[] };
type MizanIndex = { title: string; author: string; source: string; license: string; surahs: [number, number, number][][] };
type Block = ["h" | "p" | "hr", string] | ["q", string, number] | ["img", string, string];
type Section = { s: number; from: number; to: number; b: Block[] };
type Pos = { k: "i" } | { k: "s"; n: number; a?: number } | { k: "m"; id: number; a?: number };

const SIZES = [20, 23, 26, 30, 34, 38];
const SIZE_KEY = "ahdna:readSize";
const LAST_KEY = "ahdna:quran:last";
const ar = (n: number) => n.toLocaleString("ar-SA", { useGrouping: false });
const parse = (h: string): Pos => {
  let m = /^#(\d+)(?:\.(\d+))?$/.exec(h);
  if (m) return { k: "s", n: Number(m[1]), a: m[2] ? Number(m[2]) : undefined };
  m = /^#m(\d+)(?:\.(\d+))?$/.exec(h);
  if (m) return { k: "m", id: Number(m[1]), a: m[2] ? Number(m[2]) : undefined };
  return { k: "i" };
};
const hashOf = (p: Pos) => (p.k === "s" ? `#${p.n}${p.a ? `.${p.a}` : ""}` : p.k === "m" ? `#m${p.id}${p.a ? `.${p.a}` : ""}` : "");
// للبحث: نشيل التشكيل وعلامات الرسم ونوحّد الحروف
const plain = (s: string) => s.normalize("NFC").replace(/[ً-ٰٟـۖ-ۭ]/g, "").replace(/[ىیي]/g, "ي").replace(/[أإآاٱ]/g, "ا").replace(/[ةه]/g, "ه").replace(/[كک]/g, "ك");

/** **عريض** داخل الفقرة */
const rich = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <b key={i} className="text-ahd">{x}</b> : <Fragment key={i}>{x}</Fragment>));

const cache = new Map<string, Promise<unknown>>();
function get<T>(url: string): Promise<T> {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { cache.delete(url); throw e; }));
  return cache.get(url) as Promise<T>;
}

export default function Quran() {
  const [idx, setIdx] = useState<Index | null>(null);
  const [mz, setMz] = useState<MizanIndex | null>(null);
  const [surahs, setSurahs] = useState<Record<number, Surah>>({});
  const [secs, setSecs] = useState<Record<number, Section>>({});
  const [pos, setPos] = useState<Pos>({ k: "i" });
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [deep, setDeep] = useState(false); // بحث في نص الآيات
  const [size, setSize] = useState(2);
  const [last, setLast] = useState<{ n: number; a: number } | null>(null);
  const [pick, setPick] = useState<number | null>(null); // الآية المختارة بالسورة
  const [copied, setCopied] = useState(false);
  const stack = useRef<string[]>([]);
  const ret = useRef<{ n: number; a: number } | null>(null); // الآية اللي فتحنا تفسيرها، نرجع لها

  // التلاوة: a = 0 يعني البسملة قبل أول السورة
  type Play = { n: number; a: number; cont: boolean; paused: boolean; loading: boolean };
  const [reciter, setReciter] = useState<ReciterId>("alafasy");
  const [play, setPlay] = useState<Play | null>(null);
  const [audioErr, setAudioErr] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const playRef = useRef(play);
  playRef.current = play;

  useEffect(() => {
    get<Index>("/quran/index.json").then(setIdx).catch(() => setErr("ما قدرنا نفتح المصحف، تأكد من الإنترنت"));
    get<MizanIndex>("/mizan/index.json").then(setMz).catch(() => {});
    try { const v = Number(localStorage.getItem(SIZE_KEY)); if (v >= 0 && v < SIZES.length) setSize(v); } catch {}
    try { const r = localStorage.getItem(RECITER_KEY); if (RECITERS.some((x) => x.id === r)) setReciter(r as ReciterId); } catch {}
    try { const m = /^(\d+)\.(\d+)$/.exec(localStorage.getItem(LAST_KEY) || ""); if (m) setLast({ n: Number(m[1]), a: Number(m[2]) }); } catch {}
    const read = () => { setPos(parse(location.hash)); setPick(null); };
    read();
    window.addEventListener("hashchange", read);
    return () => { window.removeEventListener("hashchange", read); audio.current?.pause(); };
  }, []);

  // رقم أول آية بكل سورة من بداية المصحف
  const starts = useMemo(() => { const o: number[] = []; let t = 0; idx?.surahs.forEach((s) => { o.push(t); t += s.count; }); return o; }, [idx]);
  const start = (n: number, a: number, cont: boolean) => {
    setAudioErr(false);
    setPlay({ n, a: cont && a === 1 && n !== 1 && n !== 9 ? 0 : a, cont, paused: false, loading: true });
  };
  const playKey = play ? `${play.n}.${play.a}.${reciter}` : "";
  useEffect(() => {
    const p = playRef.current;
    if (!p || !idx) { audio.current?.pause(); return; }
    const el = audio.current ?? (audio.current = new Audio());
    const urls = p.a === 0 ? ayahUrls(reciter, 1, 1, 1) : ayahUrls(reciter, p.n, p.a, starts[p.n - 1] + p.a);
    let i = 0;
    const tryNext = () => {
      if (i >= urls.length) { setPlay(null); setAudioErr(true); return; }
      el.src = urls[i++];
      el.play().catch((e: Error) => { if (e.name === "NotAllowedError") setPlay((x) => x && { ...x, paused: true, loading: false }); });
    };
    el.onerror = tryNext;
    el.onplaying = () => setPlay((x) => x && { ...x, paused: false, loading: false });
    el.onended = () => {
      const c = playRef.current;
      if (c && c.cont && c.a < idx.surahs[c.n - 1].count) setPlay({ ...c, a: c.a + 1, loading: true });
      else setPlay(null);
    };
    tryNext();
    const name = RECITERS.find((x) => x.id === reciter)?.name ?? "";
    if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined")
      navigator.mediaSession.metadata = new MediaMetadata({ title: `سورة ${idx.surahs[p.n - 1].name}${p.a ? ` · الآية ${ar(p.a)}` : ""}`, artist: name, album: "القرآن الكريم" });
  }, [playKey, idx]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => {
    const el = audio.current;
    if (!el || !play) return;
    if (play.paused) { el.play().catch(() => {}); setPlay({ ...play, paused: false }); } else { el.pause(); setPlay({ ...play, paused: true }); }
  };
  const nextAyah = () => { if (play && idx && play.a < idx.surahs[play.n - 1].count) setPlay({ ...play, a: play.a + 1, loading: true, paused: false }); else setPlay(null); };
  const chooseReciter = (r: ReciterId) => { setReciter(r); setAudioErr(false); try { localStorage.setItem(RECITER_KEY, r); } catch {} };
  // ننزل مع التلاوة
  useEffect(() => {
    if (!play?.cont || play.a === 0 || pos.k !== "s" || pos.n !== play.n) return;
    document.getElementById(`a${play.a}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [play?.n, play?.a]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSurah = (n: number) => { if (!surahs[n]) get<Surah>(`/quran/${n}.json`).then((d) => setSurahs((p) => ({ ...p, [n]: d }))).catch(() => setErr("ما قدرنا نفتح السورة، تأكد من الإنترنت")); };
  const sn = pos.k === "s" ? pos.n : pos.k === "m" ? secs[pos.id]?.s : undefined;
  useEffect(() => { if (sn) loadSurah(sn); }, [sn]); // eslint-disable-line react-hooks/exhaustive-deps
  const mid = pos.k === "m" ? pos.id : undefined;
  useEffect(() => {
    if (mid === undefined || secs[mid]) return;
    get<Section>(`/mizan/${mid}.json`).then((d) => setSecs((p) => ({ ...p, [mid]: d }))).catch(() => setErr("ما قدرنا نفتح التفسير، تأكد من الإنترنت"));
  }, [mid, secs]);

  // بحث في الآيات: يحمّل السور كلها مرة وحدة
  useEffect(() => {
    if (!deep || !idx) return;
    idx.surahs.forEach((s) => loadSurah(s.n));
  }, [deep, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const surah = pos.k === "s" ? surahs[pos.n] : undefined;
  const sec = pos.k === "m" ? secs[pos.id] : undefined;

  // ننزل للآية المطلوبة
  const target = pos.k === "s" ? pos.a ?? (ret.current?.n === pos.n ? ret.current.a : undefined) : pos.k === "m" ? pos.a : undefined;
  const ready = pos.k === "s" ? !!surah : pos.k === "m" ? !!sec : false;
  useEffect(() => {
    if (!target || !ready) return;
    const el = document.getElementById(`a${target}`);
    if (el) el.scrollIntoView({ block: "center" });
  }, [target, ready, hashOf(pos)]); // eslint-disable-line react-hooks/exhaustive-deps

  const remember = (n: number, a: number) => { setLast({ n, a }); try { localStorage.setItem(LAST_KEY, `${n}.${a}`); } catch {} };
  useEffect(() => { if (pos.k === "s" && surah) remember(pos.n, pos.a || 1); }, [pos.k === "s" ? pos.n : 0, !!surah]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (p: Pos) => { stack.current.push(location.hash); location.hash = hashOf(p) || "#"; if (!("a" in p && p.a)) window.scrollTo(0, 0); };
  const swap = (p: Pos) => { history.replaceState(null, "", hashOf(p) || location.pathname); setPos(p); setPick(null); if (!("a" in p && p.a)) window.scrollTo(0, 0); };
  const back = (fallback: Pos) => {
    if (stack.current.length) { stack.current.pop(); history.back(); } else swap(fallback);
  };
  const changeSize = (d: number) => setSize((v) => { const n = Math.max(0, Math.min(SIZES.length - 1, v + d)); try { localStorage.setItem(SIZE_KEY, String(n)); } catch {} return n; });

  /** مقطع الميزان اللي يفسّر الآية */
  const secOf = (n: number, a: number) => mz?.surahs[n - 1]?.find(([f, t]) => a >= f && a <= t);
  const allSecs = useMemo(() => (mz ? mz.surahs.flatMap((l, i) => l.map(([f, t, id]) => ({ n: i + 1, f, t, id }))) : []), [mz]);

  const hits = useMemo(() => {
    const w = plain(q.trim());
    if (!idx || w.length < 2) return { names: [], ayat: [] as { n: number; a: number; t: string }[] };
    const num = /^\d+$/.test(q.trim()) ? Number(q.trim()) : 0;
    const names = idx.surahs.filter((s) => s.n === num || plain(s.name).includes(w));
    const ayat: { n: number; a: number; t: string }[] = [];
    if (deep && w.length >= 3) {
      for (const s of idx.surahs) {
        const d = surahs[s.n];
        if (!d) continue;
        d.ayat.forEach((t, i) => { if (ayat.length < 60 && plain(t).includes(w)) ayat.push({ n: s.n, a: i + 1, t }); });
      }
    }
    return { names, ayat };
  }, [q, idx, deep, surahs]);
  const loaded = idx ? idx.surahs.filter((s) => surahs[s.n]).length : 0;

  const name = (n: number) => idx?.surahs[n - 1]?.name ?? "";
  const title = pos.k === "s" ? `سورة ${name(pos.n)}` : pos.k === "m" ? (pos.id === 0 ? "مقدمة الميزان" : sec ? `الميزان: ${name(sec.s)}` : "تفسير الميزان") : "القرآن الكريم";
  const shareAyah = async (n: number, a: number) => {
    const t = `﴿${surahs[n]?.ayat[a - 1]}﴾\n— سورة ${name(n)}، الآية ${ar(a)}`;
    try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };

  const iconBtn = "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20";
  return (
    <main className={play ? "pb-28" : "pb-10"}>
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {pos.k === "i"
            ? <Link href="/support/" className={iconBtn} aria-label="رجوع">→</Link>
            : <button onClick={() => back(pos.k === "m" && sec ? { k: "s", n: sec.s, a: pos.a ?? sec.from } : { k: "i" })} className={iconBtn} aria-label="رجوع">→</button>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{title}</h1>
          {pos.k !== "i" && (
            <div className="flex items-center gap-1" aria-label="حجم الخط">
              <button className={`${iconBtn} text-sm`} onClick={() => changeSize(-1)} disabled={size === 0} aria-label="تصغير الخط">أ-</button>
              <button className={`${iconBtn} text-lg`} onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="تكبير الخط">أ+</button>
            </div>
          )}
        </div>
      </header>

      <article className="mx-auto max-w-2xl px-4 pt-5">
        {err && <p role="alert" className="card mb-4 p-4 text-center">{err}</p>}
        {!idx && !err && <p className="text-center text-mute">يتحمّل…</p>}

        {/* الفهرس */}
        {idx && pos.k === "i" && (
          <>
            {last && (
              <button onClick={() => go({ k: "s", n: last.n, a: last.a })} className="btn-solid w-full py-3 text-start">
                <small className="block opacity-80">كمّل من حيث وقفت</small>
                <span className="font-serif text-xl">سورة {name(last.n)} · الآية {ar(last.a)}</span>
              </button>
            )}
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={deep ? "دوّر بكلمة من الآيات…" : "دوّر: البقرة، يس، ٣٦…"}
              className="mt-4 w-full rounded-2xl border border-line bg-card px-4 py-3 outline-none focus:border-ahd" aria-label="بحث" />
            <label className="mt-2 flex items-center gap-2 text-sm text-mute">
              <input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} className="h-4 w-4 accent-[var(--ahd)]" />
              ابحث في نص الآيات بعد
              {deep && loaded < 114 && <span>(يتحمّل {ar(loaded)} من ١١٤)</span>}
            </label>

            {q.trim().length >= 2 ? (
              <ul className="mt-3 grid gap-2">
                {hits.names.map((s) => (
                  <li key={s.n}><SurahRow s={s} onClick={() => go({ k: "s", n: s.n })} /></li>
                ))}
                {hits.ayat.map((h) => (
                  <li key={`${h.n}.${h.a}`}>
                    <button onClick={() => go({ k: "s", n: h.n, a: h.a })} className="card w-full p-3 text-start">
                      <span className="block font-serif text-xl leading-loose">{h.t}</span>
                      <small className="text-mute">سورة {name(h.n)} · الآية {ar(h.a)}</small>
                    </button>
                  </li>
                ))}
                {hits.names.length === 0 && hits.ayat.length === 0 && (
                  <li className="text-center text-mute">{deep && plain(q.trim()).length < 3 ? "اكتب ٣ حروف على الأقل" : deep && loaded < 114 ? "يتحمّل…" : `ما لقينا «${q.trim()}»${deep ? "" : "، فعّل البحث في نص الآيات"}`}</li>
                )}
              </ul>
            ) : (
              <>
                <ul className="mt-4 grid gap-2">
                  {idx.surahs.map((s) => <li key={s.n}><SurahRow s={s} onClick={() => go({ k: "s", n: s.n })} /></li>)}
                </ul>
                {mz && (
                  <button onClick={() => go({ k: "m", id: 0 })} className="card mt-6 flex w-full items-center gap-3 p-4 text-start">
                    <span className="text-2xl" aria-hidden>📘</span>
                    <span className="flex-1 leading-tight"><b className="block font-serif text-xl">مقدمة تفسير الميزان</b><small className="text-mute">{mz.author}</small></span>
                    <span className="text-mute" aria-hidden>←</span>
                  </button>
                )}
                <p className="mt-6 text-center text-xs leading-relaxed text-mute">
                  النص القرآني: مكتبة OpenShiaLib · التفسير: {mz ? `${mz.title} للعلامة الطباطبائي، عن ${mz.source} (${mz.license})` : "الميزان"}
                </p>
              </>
            )}
          </>
        )}

        {/* السورة */}
        {pos.k === "s" && !surah && !err && <p className="text-center text-mute">يتحمّل…</p>}
        {pos.k === "s" && surah && (() => {
          const n = surah.n;
          const prev = n > 1 ? n - 1 : 0, next = n < 114 ? n + 1 : 0;
          return (
            <>
              <div className="mb-4 rounded-2xl border-2 border-ahd/40 bg-card px-4 py-3 text-center">
                <h2 className="font-serif text-3xl font-bold text-ahd">سورة {surah.name}</h2>
                <small className="text-mute">آياتها {ar(surah.ayat.length)}</small>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  {play?.n === n
                    ? <button onClick={toggle} className="btn-solid">{play.paused ? "▶ كمّل التلاوة" : "⏸ وقّف التلاوة"}</button>
                    : <button onClick={() => start(n, 1, true)} className="btn-solid">▶ استمع للسورة</button>}
                  <select value={reciter} onChange={(e) => chooseReciter(e.target.value as ReciterId)} aria-label="القارئ"
                    className="min-h-11 rounded-xl border border-line bg-card px-3 text-[15px]">
                    {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                {audioErr && <p role="alert" className="mt-2 text-sm text-ashura">ما قدرنا نشغّل التلاوة، تأكد من الإنترنت أو جرّب قارئ ثاني</p>}
              </div>
              {surah.basmala && <p className={`mb-3 rounded-md text-center font-serif leading-loose ${play?.n === n && play.a === 0 ? "bg-ahd/25" : ""}`} style={{ fontSize: SIZES[size] + 2 }}>{surah.basmala}</p>}
              <p className="text-justify font-serif leading-[2.3]" style={{ fontSize: SIZES[size] + 2 }}>
                {surah.ayat.map((t, i) => {
                  const a = i + 1, on = pick === a || (pick === null && pos.a === a), live = play?.n === n && play.a === a;
                  return (
                    <span key={a} id={`a${a}`} role="button" tabIndex={0}
                      onClick={() => { setPick(pick === a ? null : a); remember(n, a); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { setPick(a); remember(n, a); } }}
                      className={`cursor-pointer rounded-md transition-colors ${live ? "bg-ahd/25" : on ? "bg-ahd/15" : "hover:bg-ahd/5"}`}>
                      {t}<span className="mx-1 whitespace-nowrap text-ahd">﴿{ar(a)}﴾</span>{" "}
                    </span>
                  );
                })}
              </p>
              <p className="mt-6 text-center text-sm text-mute">اضغط على أي آية عشان تشوف تفسيرها من الميزان</p>
              <div className="mt-6 grid gap-3">
                {next > 0 && <button onClick={() => swap({ k: "s", n: next })} className="btn-solid w-full py-3 text-lg">السورة التالية: {name(next)} ←</button>}
                {prev > 0 && <button onClick={() => swap({ k: "s", n: prev })} className="btn w-full">→ السابقة: {name(prev)}</button>}
                <button onClick={() => back({ k: "i" })} className="btn w-full">فهرس السور</button>
              </div>

              {pick !== null && (() => {
                const r = secOf(n, pick);
                return (
                  <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_24px_rgba(0,0,0,.15)]">
                    <div className="mx-auto max-w-2xl">
                      <div className="flex items-center gap-2">
                        <b className="flex-1 font-serif text-xl">سورة {surah.name} · الآية {ar(pick)}</b>
                        <button onClick={() => setPick(null)} className="grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="إغلاق">✕</button>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button disabled={!r} onClick={() => { if (!r) return; ret.current = { n, a: pick }; go({ k: "m", id: r[2], a: pick }); }} className="btn-solid col-span-2 py-3 text-lg">
                          📖 تفسير الميزان {r ? (r[0] === r[1] ? `(الآية ${ar(r[0])})` : `(الآيات ${ar(r[0])}–${ar(r[1])})`) : "…"}
                        </button>
                        <button onClick={() => { start(n, pick, false); setPick(null); }} className="btn">🔊 استمع للآية</button>
                        <button onClick={() => { start(n, pick, true); setPick(null); }} className="btn">▶ من هنا للآخر</button>
                        <button onClick={() => shareAyah(n, pick)} className="btn">{copied ? "انتسخت ✓" : "انسخ الآية"}</button>
                        <button onClick={() => setPick(pick < surah.ayat.length ? pick + 1 : pick)} className="btn">الآية التالية ←</button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          );
        })()}

        {/* الميزان */}
        {pos.k === "m" && !sec && !err && <p className="text-center text-mute">يتحمّل التفسير…</p>}
        {pos.k === "m" && sec && (() => {
          const i = allSecs.findIndex((x) => x.id === pos.id);
          const prev = i > 0 ? allSecs[i - 1] : null, next = i >= 0 && i < allSecs.length - 1 ? allSecs[i + 1] : null;
          const label = (x: { n: number; f: number; t: number }) => `${name(x.n)} ${x.f === x.t ? ar(x.f) : `${ar(x.f)}–${ar(x.t)}`}`;
          const seen = new Set<number>();
          return (
            <>
              {pos.id !== 0 && (
                <div className="mb-5 rounded-2xl border border-line bg-card px-4 py-3 text-center">
                  <small className="block text-mute">الميزان في تفسير القرآن</small>
                  <b className="font-serif text-2xl text-ahd">سورة {name(sec.s)} · {sec.from === sec.to ? `الآية ${ar(sec.from)}` : `الآيات ${ar(sec.from)}–${ar(sec.to)}`}</b>
                </div>
              )}
              <div className="grid gap-4">
                {sec.b.map((b, k) => {
                  if (b[0] === "h") return <h3 key={k} className="mt-3 text-center font-serif text-2xl font-bold text-ahd">{b[1]}</h3>;
                  if (b[0] === "hr") return <hr key={k} className="mx-auto w-1/3 border-line" />;
                  if (b[0] === "img") return (
                    <figure key={k} className="overflow-x-auto rounded-xl border border-line bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/mizan/${b[1]}`} alt={b[2]} className="mx-auto max-w-none md:max-w-full" />
                      {b[2] && <figcaption className="mt-1 text-center text-sm text-mute">{b[2]}</figcaption>}
                    </figure>
                  );
                  if (b[0] === "q") {
                    const a = b[2], on = pos.a === a;
                    const first = a >= sec.from && a <= sec.to && !seen.has(a);
                    if (first) seen.add(a);
                    return (
                      <p key={k} id={first ? `a${a}` : undefined}
                        className={`rounded-xl border px-4 py-3 text-center font-serif leading-loose ${on ? "border-ahd bg-ahd/10" : "border-ahd/30 bg-card"}`}
                        style={{ fontSize: SIZES[size] + 2 }}>﴿{b[1].replace(/\s*\([٠-٩0-9]+\)$/, "")}﴾{a > 0 && <span className="ms-1 text-ahd">({ar(a)})</span>}</p>
                    );
                  }
                  return <p key={k} className="text-justify font-serif leading-[2.1]" style={{ fontSize: SIZES[size] }}>{rich(b[1])}</p>;
                })}
              </div>
              <div className="mt-10 grid gap-3">
                {pos.id !== 0 && <button onClick={() => back({ k: "s", n: sec.s, a: pos.a ?? sec.from })} className="btn-solid w-full py-3 text-lg">→ ارجع للسورة</button>}
                {next && pos.id !== 0 && <button onClick={() => swap({ k: "m", id: next.id })} className="btn w-full">التفسير التالي: {label(next)} ←</button>}
                {prev && pos.id !== 0 && <button onClick={() => swap({ k: "m", id: prev.id })} className="btn w-full">→ السابق: {label(prev)}</button>}
                {pos.id === 0 && <button onClick={() => back({ k: "i" })} className="btn w-full">فهرس السور</button>}
                {mz && <p className="text-center text-xs text-mute">{mz.author} · المصدر: {mz.source} ({mz.license})</p>}
              </div>
            </>
          );
        })()}
      </article>

      {play && idx && pick === null && (
        <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 px-3">
          <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl border border-line bg-card/95 p-2 shadow-lg backdrop-blur">
            <button onClick={toggle} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-lg text-bg" aria-label={play.paused ? "تشغيل" : "إيقاف مؤقت"}>
              {play.loading && !play.paused ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-bg border-t-transparent" /> : play.paused ? "▶" : "⏸"}
            </button>
            <button onClick={() => (pos.k === "s" && pos.n === play.n ? document.getElementById(`a${play.a || 1}`)?.scrollIntoView({ block: "center", behavior: "smooth" }) : go({ k: "s", n: play.n, a: play.a || 1 }))}
              className="min-w-0 flex-1 text-start leading-tight">
              <b className="block truncate font-serif text-lg">سورة {idx.surahs[play.n - 1].name} · {play.a ? `الآية ${ar(play.a)}` : "البسملة"}</b>
              <small className="block truncate text-mute">{RECITERS.find((r) => r.id === reciter)?.name}{play.cont ? "" : " · آية وحدة"}</small>
            </button>
            {play.cont && <button onClick={nextAyah} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line" aria-label="الآية التالية">⏭</button>}
            <button onClick={() => setPlay(null)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line" aria-label="إيقاف">⏹</button>
          </div>
        </div>
      )}
    </main>
  );
}

function SurahRow({ s, onClick }: { s: { n: number; name: string; count: number }; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card flex w-full items-center gap-3 p-3 text-start">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ahd/40 text-sm text-ahd">{ar(s.n)}</span>
      <b className="flex-1 font-serif text-xl">{s.name}</b>
      <small className="shrink-0 text-mute">{ar(s.count)} آية</small>
      <span className="text-mute" aria-hidden>←</span>
    </button>
  );
}
