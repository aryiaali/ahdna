"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "./Link";
import { useG } from "./useG";

/** استفتاءات السيد السيستاني (دام ظله) من موقع مكتبه: بحث بأي كلمة، أو تصفّح حسب الموضوع.
 *  البيانات منسوخة كما هي من sistani.org/arabic/qa (scripts/qa_scrape.py) في public/qa.json */
type QA = [number, string, string];
type Topic = { id: string; t: string; qs: QA[] };
type Hit = { q: QA; topic: Topic; score: number };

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

function Card({ q, topic, words, onTopic }: { q: QA; topic?: Topic; words: string[]; onTopic?: (t: Topic) => void }) {
  return (
    <li className="card p-4">
      {topic && onTopic && <button onClick={() => onTopic(topic)} className="mb-2 rounded-full border border-ahd/40 px-2.5 py-0.5 text-xs text-ahd">{topic.t}</button>}
      <p className="leading-loose"><b className="text-ahd">السؤال: </b><Mark text={q[1]} words={words} /></p>
      <p className="mt-2 font-medium leading-loose"><b className="text-ahd">الجواب: </b><Mark text={q[2]} words={words} /></p>
      <a href={`${SRC}${q[0]}/`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-mute underline">sistani.org/{q[0]}</a>
    </li>
  );
}

export default function Istifta() {
  const G = useG();
  const [data, setData] = useState<Topic[] | null>(null);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [tf, setTf] = useState("");
  const [lim, setLim] = useState(30);
  const inp = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/qa.json").then((r) => r.json()).then(setData).catch(() => setErr("تعذّر تحميل الاستفتاءات، تأكّد من الاتصال وحاول مرة أخرى"));
    const u = new URLSearchParams(location.search).get("q");
    if (u) { setText(u); setQ(u); }
  }, []);
  // البحث يمشي بعد ما يوقف عن الكتابة شوي
  useEffect(() => { const t = setTimeout(() => { setQ(text); setLim(30); }, 250); return () => clearTimeout(t); }, [text]);

  // فهرس موحّد مرة وحدة
  const index = useMemo(() => data?.flatMap((tp) => tp.qs.map((x) => ({ x, tp, nt: norm(tp.t), nq: norm(x[1]), na: norm(x[2]) }))) ?? [], [data]);
  const words = useMemo(() => norm(q).split(" ").map(stem).filter((w) => w.length >= 2), [q]);

  const hits: Hit[] = useMemo(() => {
    if (!words.length) return [];
    const full: Hit[] = [], part: Hit[] = [];
    const whole = norm(q);
    for (const r of index) {
      if (topic && r.tp !== topic) continue;
      let s = 0, m = 0;
      for (const w of words) {
        const inT = r.nt.includes(w), inQ = r.nq.includes(w), inA = r.na.includes(w);
        if (inT || inQ || inA) m++;
        s += (inT ? 4 : 0) + (inQ ? 3 : 0) + (inA ? 1 : 0);
      }
      if (!m) continue;
      const h = { q: r.x, topic: r.tp, score: s + (r.nq.includes(whole) ? 6 : 0) };
      if (m === words.length) full.push(h); else if (words.length >= 2 && m >= words.length - 1) part.push(h);
    }
    // إذا النتائج اللي فيها كل الكلمات قليلة، نضيف بعدها اللي فيها أغلب الكلمات
    const out = full.sort((a, b) => b.score - a.score);
    if (out.length < 15) out.push(...part.sort((a, b) => b.score - a.score));
    return out;
  }, [index, words, topic, q]);

  const topics = useMemo(() => {
    const f = norm(tf);
    return (data ?? []).filter((t) => !f || norm(t.t).includes(f));
  }, [data, tf]);
  const total = index.length;

  const pick = (t: Topic | null) => { setTopic(t); setLim(30); window.scrollTo(0, 0); };

  return (
    <main className="pb-10">
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {topic
            ? <button onClick={() => pick(null)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع إلى المواضيع">→</button>
            : <Link href="/class" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</Link>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{topic ? topic.t : "الاستفتاءات"}</h1>
        </div>
        <form className="mx-auto mt-3 flex max-w-2xl gap-2" role="search" onSubmit={(e) => { e.preventDefault(); setQ(text); inp.current?.blur(); }}>
          <label htmlFor="qa-s" className="sr-only">البحث في الاستفتاءات</label>
          <input id="qa-s" ref={inp} type="search" value={text} onChange={(e) => setText(e.target.value)}
            placeholder={topic ? `${G("ابحث", "ابحثي")} في «${topic.t}»…` : `${G("اكتب", "اكتبي")} سؤالك أو أي كلمة… مثلًا: صلاة المسافر`}
            className="min-w-0 flex-1 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-band-ink placeholder:text-band-mute" />
        </form>
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-4">
        {err && <p role="alert" className="card p-4 text-center">{err}</p>}
        {!data && !err && <p className="text-center text-mute">جارٍ تحميل الاستفتاءات…</p>}

        {data && !words.length && !topic && (
          <>
            <div className="card p-5 text-center">
              <p className="font-serif text-2xl font-bold text-ahd">استفتاءات سماحة السيد السيستاني (دام ظله)</p>
              <p className="mt-2 text-sm leading-relaxed text-mute">{ar(total)} سؤالًا وجوابًا في {ar(data.length)} موضوعًا، منقولة كما هي من موقع مكتب سماحته. {G("ابحث", "ابحثي")} بأي كلمة {G("تبيها", "تبينها")}، أو {G("تصفّح", "تصفّحي")} المواضيع.</p>
              <a href={SRC} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-mute underline">المصدر: sistani.org</a>
            </div>
            <label htmlFor="qa-t" className="mt-5 block font-serif text-xl font-bold">المواضيع</label>
            <input id="qa-t" value={tf} onChange={(e) => setTf(e.target.value)} placeholder="تصفية المواضيع… مثلًا: الصوم" className="input mt-2 w-full" />
            <ul className="mt-3 flex flex-wrap gap-2">
              {topics.map((t) => (
                <li key={t.id}><button onClick={() => pick(t)} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm">{t.t} <small className="text-mute">{ar(t.qs.length)}</small></button></li>
              ))}
              {!topics.length && <li className="text-sm text-mute">لا يوجد موضوع بهذا الاسم، {G("جرّب", "جرّبي")} البحث في الأسئلة فوق</li>}
            </ul>
          </>
        )}

        {data && (words.length > 0 || topic) && (
          <>
            <p className="mb-3 text-sm text-mute" role="status">
              {words.length ? (hits.length ? `${ar(hits.length)} نتيجة` : "لا توجد نتائج") : `${ar(topic!.qs.length)} سؤالًا`}
              {topic && words.length > 0 && <> في «{topic.t}» · <button className="underline" onClick={() => pick(null)}>{G("ابحث", "ابحثي")} في الكل</button></>}
            </p>
            {words.length > 0 && !hits.length && (
              <div className="card p-4 text-sm leading-relaxed">
                {G("جرّب", "جرّبي")} كلمة أقصر أو مرادفة. وإذا ما {G("لقيت", "لقيتِ")} جواب {G("سؤالك", "سؤالكِ")} {G("تقدر ترسله", "تقدرين ترسلينه")} لمكتب السيد مباشرة:
                <a href="https://www.sistani.org/arabic/send-question/" target="_blank" rel="noreferrer" className="mt-2 block font-bold text-ahd underline">إرسال استفتاء إلى مكتب السيد ↗</a>
              </div>
            )}
            <ol className="grid gap-3">
              {(words.length ? hits : topic!.qs.map((x) => ({ q: x, topic: topic!, score: 0 }))).slice(0, lim).map((h) => (
                <Card key={h.q[0]} q={h.q} topic={topic ? undefined : h.topic} words={words} onTopic={pick} />
              ))}
            </ol>
            {(words.length ? hits.length : topic!.qs.length) > lim && (
              <button onClick={() => setLim((l) => l + 30)} className="btn-solid mt-4 w-full">المزيد</button>
            )}
            {(words.length > 0 && hits.length > 0) && (
              <p className="mt-6 text-center text-xs text-mute">ما {G("لقيت", "لقيتِ")} جوابك؟ <a href="https://www.sistani.org/arabic/send-question/" target="_blank" rel="noreferrer" className="underline">إرسال استفتاء إلى مكتب السيد ↗</a></p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
