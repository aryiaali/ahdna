"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useG } from "./useG";
import Speak from "./Speak";

/** الأحكام الشرعية للسيد السيستاني (دام ظله) من موقع مكتبه: «منهاج الصالحين» + «المسائل المنتخبة» + الاستفتاءات.
 *  بحث بأي كلمة أو تصفّح حسب الباب/الموضوع. النصوص منسوخة كما هي:
 *  public/ahkam.json و minhaj1-3.json (scripts/ahkam_scrape.py) و public/qa.json (scripts/qa_scrape.py) */
type QA = [number, string, string];
type Raw = { id: string; t: string; qs?: QA[]; ps?: string[] };
/** k: r = «المسائل المنتخبة»، m = «منهاج الصالحين»، q = استفتاء. b = رقم الكتاب في الموقع */
type Kind = "r" | "m" | "q";
type Item = { k: Kind; b: string; id: string; q: string; a: string };
type Topic = { k: Kind; b: string; id: string; t: string; items: Item[] };
type Hit = { it: Item; topic: Topic; score: number };

const BOOK = "https://www.sistani.org/arabic/book/";
/** الكتب: [الملف، المصدر، رقم الكتاب، الجزء] */
const BOOKS: [string, Kind, string, string][] = [
  ["/ahkam.json", "r", "13", ""],
  ["/minhaj1.json", "m", "23720", "ج١"],
  ["/minhaj2.json", "m", "15", "ج٢"],
  ["/minhaj3.json", "m", "16", "ج٣"],
];
const NAME: Record<Kind, string> = { r: "المسائل المنتخبة", m: "منهاج الصالحين", q: "الاستفتاءات" };
const KINDS = [["all", "الكل"], ["r", NAME.r], ["m", NAME.m], ["q", NAME.q]] as const;
const SRC = "https://www.sistani.org/arabic/qa/";
const ar = (n: number) => n.toLocaleString("ar-SA");

/** توحيد الكتابة للبحث: بلا تشكيل، والألف والياء والتاء المربوطة والهمزات موحّدة */
export function norm(s: string) {
  return s
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[ؤ]/g, "و").replace(/[ئ]/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
/** كلمات البحث بدون «ال» وحروف العطف الملتصقة، عشان «الصلاة» تلقى «صلاة» و«والصلاة» */
const stem = (w: string) => {
  const s = w.replace(/^(و|ف)?(ب|ك)?ال(?=...)/, "").replace(/^(و|ف)?لل(?=...)/, "");
  return s.length >= 2 ? s : w;
};

function Mark({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  // نعلّم الكلمات اللي فيها جذر البحث (بعد التوحيد)
  const parts = text.split(/(\s+)/);
  return <>{parts.map((p, i) => {
    const n = norm(p);
    return n && words.some((w) => n.includes(w)) ? <mark key={i} className="rounded bg-ahd/25 px-0.5 text-inherit">{p}</mark> : p;
  })}</>;
}

function Card({ it, topic, words, onTopic }: { it: Item; topic?: Topic; words: string[]; onTopic?: (t: Topic) => void }) {
  return (
    <li className="card p-4">
      {topic && onTopic && <button onClick={() => onTopic(topic)} className="mb-2 rounded-full border border-ahd/40 px-2.5 py-0.5 text-xs text-ahd">{topic.k === "q" ? "استفتاء" : NAME[topic.k]} · {topic.t}</button>}
      {it.k === "q" ? (
        <>
          <p className="leading-loose"><b className="text-ahd">السؤال: </b><Mark text={it.q} words={words} /></p>
          <p className="mt-2 font-medium leading-loose"><b className="text-ahd">الجواب: </b><Mark text={it.a} words={words} /></p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <a href={`${SRC}${it.id}/`} target="_blank" rel="noreferrer" className="text-xs text-mute underline">sistani.org/{it.id}</a>
            <Speak id={`q${it.id}`} text={`السؤال: ${it.q}. الجواب: ${it.a}`} />
          </div>
        </>
      ) : (
        <>
          <p className="whitespace-pre-line font-medium leading-loose"><Mark text={it.q} words={words} /></p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <a href={`${BOOK}${it.b}/${it.id}/`} target="_blank" rel="noreferrer" className="text-xs text-mute underline">المصدر: {NAME[it.k]}</a>
            <Speak id={`${it.k}${it.b}:${it.q.slice(0, 40)}`} text={it.q} />
          </div>
        </>
      )}
    </li>
  );
}

const SEND = "https://www.sistani.org/arabic/send-question/";

export default function Istifta() {
  const G = useG();
  const [data, setData] = useState<Topic[] | null>(null);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | Kind>("all");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [tf, setTf] = useState("");
  const [lim, setLim] = useState(30);
  const inp = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = (u: string) => fetch(u).then((r) => { if (!r.ok) throw 0; return r.json() as Promise<Raw[]>; });
    Promise.all([...BOOKS.map(([u]) => load(u)), load("/qa.json")]).then((all) => {
      const qa = all.pop()!;
      setData([
        ...all.flatMap((raw, i) => {
          const [, k, b, part] = BOOKS[i];
          return raw.filter((t) => t.ps?.length).map((t): Topic => ({ k, b, id: t.id, t: part ? `${part} · ${t.t}` : t.t, items: t.ps!.map((p) => ({ k, b, id: t.id, q: p, a: "" })) }));
        }),
        ...qa.map((t): Topic => ({ k: "q", b: "", id: t.id, t: t.t, items: (t.qs ?? []).map(([id, qq, a]) => ({ k: "q", b: "", id: String(id), q: qq, a })) })),
      ]);
    }).catch(() => setErr("تعذّر تحميل الأحكام. يُرجى التحقّق من الاتصال بالإنترنت ثم المحاولة مجددًا"));
    const u = new URLSearchParams(location.search).get("q");
    if (u) { setText(u); setQ(u); }
  }, []);
  // البحث يمشي بعد ما يوقف عن الكتابة شوي
  useEffect(() => { const t = setTimeout(() => { setQ(text); setLim(30); }, 250); return () => clearTimeout(t); }, [text]);

  // فهرس موحّد مرة وحدة
  const index = useMemo(() => data?.flatMap((tp) => tp.items.map((it) => ({ it, tp, nt: norm(tp.t), nq: norm(it.q), na: norm(it.a) }))) ?? [], [data]);
  const words = useMemo(() => norm(q).split(" ").map(stem).filter((w) => w.length >= 2), [q]);

  const hits: Hit[] = useMemo(() => {
    if (!words.length) return [];
    const full: Hit[] = [], part: Hit[] = [];
    const whole = norm(q);
    for (const r of index) {
      if (topic ? r.tp !== topic : kind !== "all" && r.tp.k !== kind) continue;
      let s = 0, m = 0;
      for (const w of words) {
        const inT = r.nt.includes(w), inQ = r.nq.includes(w), inA = r.na.includes(w);
        if (inT || inQ || inA) m++;
        s += (inT ? 4 : 0) + (inQ ? 3 : 0) + (inA ? 1 : 0);
      }
      if (!m) continue;
      const h = { it: r.it, topic: r.tp, score: s + (r.nq.includes(whole) ? 6 : 0) };
      if (m === words.length) full.push(h); else if (words.length >= 2 && m >= words.length - 1) part.push(h);
    }
    // إذا النتائج اللي فيها كل الكلمات قليلة، نضيف بعدها اللي فيها أغلب الكلمات
    const out = full.sort((a, b) => b.score - a.score);
    if (out.length < 15) out.push(...part.sort((a, b) => b.score - a.score));
    return out;
  }, [index, words, topic, kind, q]);

  const f = norm(tf);
  const of = (k: Kind) => (data ?? []).filter((t) => t.k === k && (!f || norm(t.t).includes(f)));
  const count = (k: Kind) => index.filter((r) => r.tp.k === k).length;

  const pick = (t: Topic | null) => { setTopic(t); setLim(30); window.scrollTo(0, 0); };
  const list = words.length ? hits : topic ? topic.items.map((it) => ({ it, topic, score: 0 })) : [];
  const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-sm ${on ? "border-ahd bg-ahd/15 font-bold text-ahd" : "border-line bg-card"}`;
  const Chips = ({ items }: { items: Topic[] }) => (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((t) => (
        <li key={t.k + t.b + t.id}><button onClick={() => pick(t)} className="min-h-11 rounded-full border border-line bg-card px-3 py-1.5 text-sm">{t.t} <small className="text-mute">{ar(t.items.length)}</small></button></li>
      ))}
      {!items.length && <li className="text-sm text-mute">لا يوجد باب بهذا الاسم. {G("جرّب", "جرّبي")} كلمة أقصر</li>}
    </ul>
  );

  return (
    <main className="pb-10">
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {topic
            ? <button onClick={() => pick(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع إلى الأبواب">→</button>
            : <button onClick={() => history.length > 1 ? history.back() : (location.href = "/")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</button>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{topic ? topic.t : "الأحكام الشرعية"}</h1>
        </div>
        <form className="mx-auto mt-3 max-w-2xl" role="search" onSubmit={(e) => { e.preventDefault(); setQ(text); inp.current?.blur(); }}>
          <label htmlFor="qa-s" className="mb-1 block text-sm text-band-mute">{G("ابحث", "ابحثي")} عن الحكم الشرعي</label>
          <input id="qa-s" ref={inp} type="search" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={topic ? `في «${topic.t}»…` : "مثلًا: صلاة المسافر، طلاء الأظافر، الخمس…"}
            className="w-full rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-band-ink placeholder:text-band-mute" />
        </form>
        {!topic && words.length > 0 && (
          <div className="mx-auto mt-2 flex max-w-2xl flex-wrap gap-2" role="group" aria-label="مصدر النتائج">
            {KINDS.map(([v, t]) => (
              <button key={v} onClick={() => { setKind(v); setLim(30); }} aria-pressed={kind === v}
                className={`rounded-full border px-3 py-1 text-xs ${kind === v ? "border-[#e3c06a] bg-[#e3c06a]/20 font-bold text-[#f1dfa6]" : "border-white/20 text-band-mute"}`}>{t}</button>
            ))}
          </div>
        )}
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-4">
        {err && <p role="alert" className="card p-4 text-center">{err}</p>}
        {!data && !err && <p className="text-center text-mute">جارٍ تحميل الأحكام…</p>}

        {data && !words.length && !topic && (
          <>
            <div className="card p-5 text-center">
              <p className="font-serif text-2xl font-bold text-ahd">أحكام سماحة السيد السيستاني (دام ظله)</p>
              <p className="mt-2 text-sm leading-relaxed text-mute">«منهاج الصالحين» بأجزائه الثلاثة ({ar(count("m"))} فقرة)، و«المسائل المنتخبة» ({ar(count("r"))} فقرة)، و{ar(count("q"))} استفتاءً بأجوبتها، منقولة كما هي من موقع مكتب سماحته. {G("اكتب", "اكتبي")} أي كلمة في خانة البحث، أو {G("تصفّح", "تصفّحي")} الأبواب.</p>
              <p className="mt-2 text-xs text-mute"><a href={`${BOOK}fatwa/`} target="_blank" rel="noreferrer" className="underline">الكتب الفتوائية</a> · <a href={SRC} target="_blank" rel="noreferrer" className="underline">الاستفتاءات</a> · sistani.org</p>
            </div>
            <label htmlFor="qa-t" className="sr-only">تصفية الأبواب</label>
            <input id="qa-t" value={tf} onChange={(e) => setTf(e.target.value)} placeholder="تصفية الأبواب… مثلًا: الصوم" className="input mt-4 w-full" />
            <div className="mt-4 flex flex-wrap gap-2">
              {KINDS.map(([v, t]) => (
                <button key={v} onClick={() => setKind(v)} aria-pressed={kind === v} className={chip(kind === v)}>{t}</button>
              ))}
            </div>
            {(["m", "r", "q"] as const).filter((k) => kind === "all" || kind === k).map((k) => (
              <section key={k}><h2 className="mt-6 font-serif text-xl font-bold">{k === "q" ? "مواضيع الاستفتاءات" : `أبواب «${NAME[k]}»`}</h2><Chips items={of(k)} /></section>
            ))}
          </>
        )}

        {data && (words.length > 0 || topic) && (
          <>
            <p className="mb-3 text-sm text-mute" role="status">
              {words.length ? (hits.length ? `${ar(hits.length)} نتيجة` : "لا توجد نتائج") : `${ar(topic!.items.length)} ${topic!.k === "q" ? "سؤالًا" : "فقرة"}`}
              {topic && words.length > 0 && <> في «{topic.t}» · <button className="underline" onClick={() => pick(null)}>{G("ابحث", "ابحثي")} في الكل</button></>}
            </p>
            {words.length > 0 && !hits.length && (
              <div className="card p-4 text-sm leading-relaxed">
                {G("جرّب", "جرّبي")} كلمة أقصر أو مرادفة. وإن لم {G("تجد", "تجدي")} الحكم {G("فيمكنك إرسال سؤالك", "فيمكنكِ إرسال سؤالكِ")} إلى مكتب السيد مباشرة:
                <a href={SEND} target="_blank" rel="noreferrer" className="mt-2 block font-bold text-ahd underline">إرسال استفتاء إلى مكتب السيد ↗</a>
              </div>
            )}
            <ol className="grid gap-3">
              {list.slice(0, lim).map((h, i) => (
                <Card key={h.it.k + h.it.b + h.it.id + ":" + i} it={h.it} topic={topic ? undefined : h.topic} words={words} onTopic={pick} />
              ))}
            </ol>
            {list.length > lim && <button onClick={() => setLim((l) => l + 30)} className="btn-solid mt-4 w-full">المزيد</button>}
            {words.length > 0 && hits.length > 0 && (
              <p className="mt-6 text-center text-xs text-mute">ما {G("لقيت", "لقيتِ")} الحكم؟ <a href={SEND} target="_blank" rel="noreferrer" className="underline">إرسال استفتاء إلى مكتب السيد ↗</a></p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
