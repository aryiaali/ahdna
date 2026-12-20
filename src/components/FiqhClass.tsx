"use client";

import { useG } from "./useG";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "./Link";
import Speak from "./Speak";
import Seal from "./Seal";
import Avatar, { displayName } from "./Avatar";
import { useApp } from "./AppData";
import { useClassScores, type Scores } from "./useClassScores";
import { lessonOf } from "@/lib/fiqh-lessons";
import DarsHero from "./DarsHero";
import { todayKey } from "@/lib/dates";
import { g, khadim, cheerOf } from "@/lib/gender";
import type { Profile } from "@/lib/types";

/** الكلاس: دروس من «الفقه للمغتربين» للسيد السيستاني، وبعد كل درس اختبار بوقت على ١٠٠ نقطة */

type Masala = { n: number; x: string[] };
type Q = { q: string; o: string[]; m: number };
type Lesson = { id: string; t: string; sub: string; masail: Masala[]; qs: Q[]; px?: Q[] };
type Data = { title: string; by: string; src: string; lessons: Lesson[] };

const SECS = 45;
const HINT_COST = 5;
const PRACTICE = 5; // درجة كل سؤال تمرين بعد المسألة
const PRACTICE_HINT = 2; // التلميح في التمرين يخصم درجتين
/** درجة تمارين الدرس تنحفظ بجنب نتيجة الاختبار بمفتاح «الدرس~t» */
const T = (id: string) => `${id}~t`;
const finals = (sc: Scores | undefined) => Object.entries(sc ?? {}).filter(([k, v]) => !k.endsWith("~t") && v >= 0);
const practices = (sc: Scores | undefined) => Object.entries(sc ?? {}).filter(([k, v]) => k.endsWith("~t") && v >= 0);
const ar = (n: number) => n.toLocaleString("ar-SA");
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function MasalaText({ m }: { m: Masala }) {
  return (
    <div className="grid gap-2">
      {m.x.map((l, i) => l.startsWith("*")
        ? <p key={i} className="rounded-xl bg-ahd/10 p-3"><b className="text-ahd">الجواب: </b>{l.replace(/^\*\s*/, "")}</p>
        : <p key={i}>{l}</p>)}
      <Speak id={`m${m.n}`} text={m.x.map((l) => l.startsWith("*") ? `الجواب: ${l.replace(/^\*\s*/, "")}` : l).join(". ")} className="justify-self-start" />
    </div>
  );
}

export default function FiqhClass() {
  const G = useG();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const { me, members } = useApp();
  const { all, mine, save } = useClassScores();
  const others = members.filter((p) => p.id !== me.id);

  useEffect(() => { fetch("/class/fiqh.json").then((r) => r.json()).then(setData).catch(() => setErr("تعذّر فتح الدرس الديني. يُرجى التحقّق من الاتصال بالإنترنت ثم المحاولة مجددًا")); }, []);
  useEffect(() => {
    const read = () => { const m = /^#(\d+)$/.exec(location.hash); setOpen(m ? Number(m[1]) : null); };
    read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read);
  }, []);

  const lesson = data && open !== null ? data.lessons[open] : null;

  return (
    <main className="pb-10">
      <header className="sticky top-0 z-10 bg-band px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top))] text-band-ink shadow-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {lesson
            ? <button onClick={() => { history.replaceState(null, "", location.pathname); setOpen(null); window.scrollTo(0, 0); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</button>
            : <Link href="/support/" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20" aria-label="رجوع">→</Link>}
          <h1 className="flex-1 truncate font-serif text-2xl font-bold">{lesson ? lesson.t : "الدرس الديني"}</h1>
        </div>
      </header>

      <div className={`mx-auto px-4 pt-5 ${lesson ? "max-w-2xl md:max-w-4xl" : "max-w-2xl"}`}>
        {err && <p role="alert" className="card p-4 text-center">{err}</p>}
        {!data && !err && <p className="text-center text-mute">جارٍ التحميل…</p>}

        {data && !lesson && (
          <>
            <div className="card p-5 text-center">
              <p className="font-serif text-3xl font-bold text-ahd">{data.title}</p>
              <p className="mt-1 text-sm text-mute">{data.by}</p>
              <p className="mt-3 text-sm leading-relaxed">كل درس مسائل قصيرة من الكتاب، وبعد كل مسألة سؤال تمرين عليه {ar(PRACTICE)} درجات (التلميح يخصم {ar(PRACTICE_HINT)})، والسؤال الذي تخطئ فيه يعود إليك بعد مسألتين حتى تحلّه، وفي آخر الدرس اختبار شامل بوقت على {ar(100)} درجة: لكل سؤال {ar(SECS)} ثانية، والتلميح يخصم {ar(HINT_COST)}. درجات التمارين والاختبارات كلها تدخل في مجموعك أمام المجموعة.</p>
              <a href={data.src} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-mute underline">المصدر: موقع مكتب السيد السيستاني</a>
            </div>
            <Link href="/qa" className="card mt-3 flex items-center gap-3 p-4">
              <span className="text-2xl" aria-hidden>🔎</span>
              <span className="min-w-0 flex-1"><b className="block font-serif text-xl">ابحث عن الحكم الشرعي</b><small className="text-mute">{G("ابحث", "ابحثي")} عن أي مسألة {G("تبيها", "تبينها")} في استفتاءات السيد، أو {G("تصفّح", "تصفّحي")} حسب الموضوع</small></span>
              <span className="text-ahd" aria-hidden>←</span>
            </Link>
            {members.length > 1 && data && <GroupBoard members={members} all={all} meId={me.id} total={data.lessons.length} />}
            <ol className="mt-4 grid gap-2">
              {data.lessons.map((l, i) => {
                const b = mine[l.id] ?? -1;
                const done = others.filter((p) => (all[p.id]?.[l.id] ?? -1) >= 0);
                return (
                  <li key={l.id}>
                    <button onClick={() => { location.hash = `#${i}`; window.scrollTo(0, 0); }} className="card flex w-full items-center gap-3 p-4 text-start">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ahd font-serif text-lg text-ahd">{ar(i + 1)}</span>
                      <span className="flex-1"><b className="block font-serif text-xl leading-snug">{l.t}</b><small className="text-mute">{l.sub}</small>
                        {done.length > 0 && <small className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ahd">{done.map((p) => <span key={p.id}>{displayName(p, me.id)}<Seal p={p} size={13} /> {ar(all[p.id][l.id])}{(all[p.id][T(l.id)] ?? -1) >= 0 && <span className="text-mute"> · تمارين {ar(all[p.id][T(l.id)])}</span>}</span>)}</small>}</span>
                      <span className="flex shrink-0 flex-col items-center gap-1">
                        <span className={`rounded-full px-3 py-1 text-xs ${b >= 0 ? "bg-ahd/15 text-ahd" : "text-mute"}`}>{b >= 0 ? `${ar(b)}/${ar(100)}` : "جديد"}</span>
                        {(mine[T(l.id)] ?? -1) >= 0 && <small className="text-[11px] text-mute">تمارين {ar(mine[T(l.id)])}/{ar((l.qs.length + (l.px?.length ?? 0)) * PRACTICE)}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-center text-xs text-mute">دروس جديدة تنضاف تباعًا إن شاء الله</p>
          </>
        )}

        {lesson && open !== null && <Flow num={open} key={`${open}-${round}`} lesson={lesson} group={members.length > 1 ? members.map((p) => ({ p, s: all[p.id]?.[lesson.id] ?? -1 })) : null} meId={me.id}
          onDone={(score) => { save(lesson.id, score); }}
          onPractice={(pts) => { save(T(lesson.id), pts); }}
          again={() => { setRound((r) => r + 1); window.scrollTo(0, 0); }}
          next={data && open !== null && open < data.lessons.length - 1 ? () => { location.hash = `#${open + 1}`; window.scrollTo(0, 0); } : null} />}
      </div>
    </main>
  );
}

/** لوحة المجموعة: مجموع النقاط وعدد الدروس لكل عضو */
function GroupBoard({ members, all, meId, total }: { members: Profile[]; all: Record<string, Scores>; meId: string; total: number }) {
  const rows = members.map((p) => {
    const f = finals(all[p.id]).map(([, v]) => v), t = practices(all[p.id]).map(([, v]) => v);
    const fs = f.reduce((a, b) => a + b, 0), ts = t.reduce((a, b) => a + b, 0);
    return { p, sum: fs + ts, fs, ts, n: f.length };
  }).sort((a, b) => b.sum - a.sum || b.n - a.n);
  const top = rows[0]?.sum ?? 0;
  return (
    <section className="card mt-4 p-4">
      <h2 className="font-serif text-xl font-bold">نتائج المجموعة 🏅</h2>
      <p className="text-xs text-mute">المجموع = درجات الاختبارات النهائية + درجات التمارين</p>
      <ol className="mt-3 grid gap-3">
        {rows.map(({ p, sum, fs, ts, n }, i) => (
          <li key={p.id} className="flex items-center gap-3">
            <span className="w-5 text-center text-sm text-mute">{sum > 0 && sum === top ? "👑" : ar(i + 1)}</span>
            <Avatar p={p} size={36} />
            <span className="min-w-0 flex-1">
              <b className="block truncate">{displayName(p, meId)}<Seal p={p} />{p.id === meId && <small className="font-normal text-mute"> ({g(p, "أنتَ", "أنتِ")})</small>}</b>
              {khadim(p) && <small className="block truncate text-[11px] text-ahd">{khadim(p)}</small>}
              <small className="text-mute">{sum ? `${ar(n)} من ${ar(total)} دروس · اختبارات ${ar(fs)} · تمارين ${ar(ts)}` : g(p, "لم يبدأ بعد", "لم تبدأ بعد")}</small>
            </span>
            <b className="font-serif text-xl text-ahd">{ar(sum)}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

type Step = { m: Masala } | { q: Q; order: number[]; again?: boolean };
const GAP = 2; // السؤال الغلط يرجع بعد كم مسألة

/** الدرس: مسألة، وبعدها سؤال تمرين عليها، وفي الآخر الاختبار الشامل على ١٠٠ نقطة */
function Flow({ num, lesson, group, meId, onDone, onPractice, again, next }: { num: number; onPractice: (pts: number) => void; lesson: Lesson; group: { p: Profile; s: number }[] | null; meId: string; onDone: (score: number) => void; again: () => void; next: (() => void) | null }) {
  const G = useG();
  // بعد كل مسألة سؤالها (أسئلة الاختبار + أسئلة التمرين الإضافية)
  const [steps, setSteps] = useState<Step[]>(() => lesson.masail.flatMap((m) => [
    { m },
    ...[...lesson.qs, ...(lesson.px ?? [])].filter((q) => q.m === m.n).map((q) => ({ q, order: shuffle(q.o.map((_, i) => i)) })),
  ]));
  const practiceMax = useMemo(() => (lesson.qs.length + (lesson.px?.length ?? 0)) * PRACTICE, [lesson]);
  // السؤال اللي ينحل غلط يرجع بعد كم مسألة، لين ينحل صح
  const requeue = (st: Step & { q: Q }) => setSteps((ss) => {
    let seen = 0, at = ss.length;
    for (let j = i + 1; j < ss.length; j++) if (!("q" in ss[j]) && ++seen > GAP) { at = j; break; }
    const copy = [...ss];
    copy.splice(at, 0, { q: st.q, order: shuffle(st.q.o.map((_, k) => k)), again: true });
    return copy;
  });
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [pts, setPts] = useState(0);
  const [hint, setHint] = useState<number | null>(null); // الخيار الغلط اللي انشال
  const [stage, setStage] = useState<"learn" | "ready" | "exam">("learn");

  const go = (d = 1) => {
    const j = i + d;
    window.scrollTo(0, 0);
    if (j >= steps.length) { setStage("ready"); onPractice(pts); return; }
    setI(j); setPick(null); setHint(null);
  };

  if (stage === "exam") return (
    <div className="dars-exam">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-30 [mask-image:linear-gradient(180deg,transparent,#000_15%,#000_80%,transparent)]" aria-hidden>
        <DarsHero cover title={lesson.t} right="الفقه للمغتربين" left="الاختبار الشامل" />
      </div>
      <Quiz practice={pts} practiceMax={practiceMax} lesson={lesson} group={group} meId={meId} onDone={onDone} onRead={again} next={next} />
      <div className="relative -mx-[18px] mt-6 w-[calc(100%+36px)]">
        <img src="/class/foot.webp" alt="" className="block w-full" />
        <p className="absolute inset-x-0 top-[34%] flex h-[38%] items-center justify-center font-serif text-[clamp(11px,2.9vw,17px)] font-bold text-[#f1dfa6]">الاختبار الشامل على {ar(100)} درجة</p>
      </div>
    </div>
  );

  if (stage === "ready") return (
    <div className="card p-6 text-center">
      <p className="text-5xl" aria-hidden>📝</p>
      <p className="mt-3 font-serif text-3xl font-bold">الاختبار الشامل</p>
      <p className="mt-2 text-sm text-mute">{G("أنهيتَ مسائل الدرس، ودرجتك في التمارين", "أنهيتِ مسائل الدرس، ودرجتكِ في التمارين")} <b className="text-ahd">{ar(pts)}</b> من {ar(practiceMax)}</p>
      <p className="mt-4 leading-relaxed">الاختبار النهائي على {ar(100)} درجة: {ar(lesson.qs.length)} أسئلة على الدرس كله بترتيب جديد، لكل سؤال {ar(SECS)} ثانية و{ar(Math.round(100 / lesson.qs.length))} درجة. التلميح يخصم {ar(HINT_COST)} درجات، ونتيجتك تظهر للمجموعة.</p>
      <div className="mt-6 grid gap-2">
        <button onClick={() => { setStage("exam"); window.scrollTo(0, 0); }} className="btn-solid w-full py-3 text-lg">ابدأ الاختبار الشامل ←</button>
        <button onClick={again} className="btn w-full">{G("راجع", "راجعي")} الدرس من أوله</button>
      </div>
    </div>
  );

  const st = steps[i];
  const nextLabel = i + 1 < steps.length ? ("q" in steps[i + 1] ? "سؤال على المسألة ←" : "المسألة التالية ←") : "إلى الاختبار الشامل ←";
  const cur = "q" in st ? st.q.m : st.m.n;
  return (
    <DarsFrame lesson={lesson} num={num} pts={pts} best={group?.find((g) => g.p.id === meId)?.s ?? -1} cur={cur} tag={"q" in st ? "سؤال المسألة" : "مسائل اليوم"}
      dots={<div className="flex flex-wrap justify-center gap-1.5" aria-hidden>
        {steps.map((x, j) => <span key={j} className={`h-2 rounded-full ${"q" in x ? "w-2" : "w-4"} ${j === i ? "bg-ahd" : j < i ? "bg-ahd/50" : "bg-white/15"}`} />)}
      </div>}>

      {!("q" in st) ? (
        <>
          <article className="mt-3 font-serif text-xl leading-[1.95]">
            <small className="mb-2 block font-sans text-xs text-ahd">مسألة {ar(st.m.n)}</small>
            <MasalaText m={st.m} />
          </article>
          <div className="mt-5 flex gap-2">
            {i > 0 && !("q" in steps[i - 1]) && <button onClick={() => go(-1)} className="btn flex-1 py-3">→ السابقة</button>}
            <button onClick={() => go()} className="btn-solid flex-[2] py-3 text-lg">{nextLabel}</button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-center text-xs text-ahd">{st.again ? `🔁 ${G("سؤالٌ عاد إليك لأنك أخطأتَ فيه", "سؤالٌ عاد إليكِ لأنكِ أخطأتِ فيه")} (المسألة ${ar(st.q.m)}) · للمراجعة بلا درجات` : `تمرين على المسألة ${ar(st.q.m)} · ${ar(PRACTICE)} درجات`}</p>
          <h2 className="mt-2 font-serif text-2xl font-bold leading-relaxed">{st.q.q}</h2>
          <div className="mt-4 grid gap-2">
            {st.order.map((k) => {
              if (k === hint && pick === null) return null;
              const state = pick === null ? "" : k === 0 ? "border-ahd bg-ahd/15" : k === pick ? "border-ashura bg-ashura/10" : "opacity-50";
              return (
                <button key={k} onClick={() => { if (pick !== null) return; setPick(k);
                  if (k === 0) { if (!st.again) setPts((v) => v + PRACTICE - (hint !== null ? PRACTICE_HINT : 0)); }
                  else requeue(st); }} disabled={pick !== null} className={`card w-full border-2 p-4 text-start text-lg leading-relaxed transition ${state}`}>
                  {pick !== null && k === 0 && "✓ "}{pick !== null && k === pick && k !== 0 && "✗ "}{st.q.o[k]}
                </button>
              );
            })}
          </div>
          {pick === null && (hint !== null
            ? <p className="mt-3 rounded-xl bg-ahd/10 p-3 text-sm">💡 حذفنا خيارًا غلطًا. {G("تذكّر", "تذكّري")} نص المسألة {ar(st.q.m)} {G("التي قرأتَها", "التي قرأتِها")} للتو.</p>
            : <button onClick={() => { const w = st.order.filter((k) => k !== 0); setHint(w[Math.floor(Math.random() * w.length)]); }} className="btn mt-3 w-full">💡 تلميح (يخصم {ar(PRACTICE_HINT)} من درجات السؤال)</button>)}
          {pick !== null && (
            <div className="mt-4">
              <p className={`text-center text-lg font-bold ${pick === 0 ? "text-ahd" : "text-ashura"}`}>{pick === 0 ? (st.again ? `${G("أحسنتَ", "أحسنتِ")}! ثبتت المعلومة ✓` : `${G("أحسنتَ", "أحسنتِ")}! +${ar(PRACTICE - (hint !== null ? PRACTICE_HINT : 0))}`) : `الجواب غير صحيح، ${G("راجع", "راجعي")} المسألة، وسيعود ${G("إليك", "إليكِ")} هذا السؤال ${steps.slice(i + 1).some((x) => !("q" in x)) ? "بعد مسألتين" : "بعد قليل"}`}</p>
              {pick !== 0 && (
                <div className="card mt-3 p-4 font-serif text-lg leading-[1.9]">
                  <small className="mb-1 block font-sans text-xs text-ahd">المسألة {ar(st.q.m)}</small>
                  <MasalaText m={lesson.masail.find((x) => x.n === st.q.m)!} />
                </div>
              )}
              <button onClick={() => go()} className="btn-solid mt-4 w-full py-3 text-lg">{nextLabel}</button>
            </div>
          )}
        </>
      )}
    </DarsFrame>
  );
}

/** إطار «درس اليوم» (تصميم آريا): لوحة العنوان، المحراب والمصحف، لوحة المسائل، ودرجة التمارين */
const Corners = () => <>{["tl", "tr", "bl", "br"].map((c) => <i key={c} className={`dars-c ${c}`} aria-hidden />)}</>;

function DarsFrame({ lesson, num, pts, best, cur, tag, dots, children }: { best: number; lesson: Lesson; num: number; pts: number; cur: number; tag: string; dots: React.ReactNode; children: React.ReactNode }) {
  const today = lessonOf(todayKey()).id === lesson.id;
  const at = lesson.masail.findIndex((m) => m.n === cur);
  return (
    <div className="dars">
      <div className="grid items-start gap-7 md:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-8">
          <section className="dars-panel px-5 pb-9 pt-5">
            <Corners />
            <p className="dars-title mb-3">{tag}</p>
            {dots}
            {children}
          </section>
          <section className="dars-panel px-8 pb-8 pt-7">
            <Corners />
            <span className="dars-tag">مسائل الدرس</span>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-2 bg-[linear-gradient(rgb(212_175_90/.45),rgb(212_175_90/.45))] bg-[length:1px_100%] bg-center bg-no-repeat text-sm">
              {lesson.masail.map((m, j) => (
                <li key={m.n} className={`flex items-center gap-2 ${j === at ? "font-bold text-[#f1dfa6]" : j < at ? "text-[#f3ead2]/75" : "text-[#f3ead2]/45"}`}>
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${j <= at ? "bg-[#e3c06a]" : "bg-white/25"}`} />
                  مسألة {ar(m.n)} {j < at && <span className="text-ahd">✓</span>}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="relative z-[1] order-first -mx-[9.52%] md:sticky md:top-20 md:order-none md:mx-0 md:overflow-hidden md:rounded-2xl md:shadow-[0_0_0_1px_rgb(212_175_90/.5)]">
          <DarsHero title={lesson.t} right="الفقه للمغتربين" left={today ? "أحكام اليوم" : `الدرس ${ar(num + 1)}`} />
        </div>
      </div>

      <div className="relative z-[1] -mx-[9.52%] mt-6 md:-mx-[8.14%]">
        <img src="/class/foot.webp" alt="" className="block w-full" />
        <p className="absolute inset-x-0 top-[34%] h-[38%] flex items-center justify-center whitespace-nowrap font-serif text-[clamp(11px,2.9vw,17px)] font-bold text-[#f1dfa6]">
          الدرجة والتقييم: التمارين {ar(pts)}{best >= 0 && <> · الاختبار {ar(best)}/{ar(100)}</>}
        </p>
      </div>
    </div>
  );
}

function Quiz({ practice, practiceMax, lesson, group, meId, onDone, onRead, next }: { practice: number; practiceMax: number; lesson: Lesson; group: { p: Profile; s: number }[] | null; meId: string; onDone: (score: number) => void; onRead: () => void; next: (() => void) | null }) {
  const G = useG();
  const [round, setRound] = useState(0);
  const qs = useMemo(() => lesson.qs.map((q) => ({ ...q, order: shuffle(q.o.map((_, i) => i)) })), [lesson, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(SECS);
  const [pick, setPick] = useState<number | null>(null); // -1 = خلص الوقت
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const per = Math.round(100 / lesson.qs.length);
  const q = qs[i];
  const hidden = useRef<number | null>(null);

  useEffect(() => {
    if (pick !== null || done) return;
    if (left <= 0) { setPick(-1); return; }
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [left, pick, done]);

  const answer = (k: number) => {
    if (pick !== null) return;
    setPick(k);
    if (k === 0) setScore((s) => s + per - (hint ? HINT_COST : 0));
  };
  const useHint = () => {
    if (hint || pick !== null) return;
    // التلميح: يشيل خيار غلط، ويقول لك أي مسألة فيها الجواب
    const wrong = q.order.filter((k) => k !== 0);
    hidden.current = wrong[Math.floor(Math.random() * wrong.length)];
    setHint(true);
  };
  const go = () => {
    if (i < qs.length - 1) { setI(i + 1); setLeft(SECS); setPick(null); setHint(false); hidden.current = null; window.scrollTo(0, 0); }
    else { setDone(true); onDone(score); window.scrollTo(0, 0); }
  };
  const again = () => { setRound((r) => r + 1); setI(0); setLeft(SECS); setPick(null); setHint(false); setScore(0); setDone(false); hidden.current = null; };

  if (done) {
    const msg = score >= 90 ? G("ممتاز! بارك الله فيك، أسعدتَ قلب صاحب الزمان 🌟", "ممتازة! بارك الله فيكِ، أسعدتِ قلب صاحب الزمان 🌟") : score >= 60 ? G("أحسنتَ، ومع مراجعة بسيطة تصل للكامل 🤍", "أحسنتِ، ومع مراجعة بسيطة تصلين للكامل 🤍") : G("راجع الدرس وجرّب مرة ثانية، العلم بالتكرار 🤍", "راجعي الدرس وجرّبي مرة ثانية، العلم بالتكرار 🤍");
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-mute">{G("نتيجتك", "نتيجتكِ")} في الاختبار الشامل لـ«{lesson.t}»</p>
        <p className="mt-2 font-serif text-6xl font-bold text-ahd">{ar(score)}<span className="text-2xl text-mute">/{ar(100)}</span></p>
        <p className="mt-1 text-sm text-mute">ودرجة التمارين: {ar(practice)} من {ar(practiceMax)}</p>
        <p className="mt-3 text-lg">{msg}</p>
        {group && (
          <div className="mt-5 rounded-2xl bg-ahd/5 p-3 text-start">
            <p className="mb-2 text-center text-sm text-mute">نتائج المجموعة في هذا الدرس</p>
            <ul className="grid gap-2">
              {[...group].map((g) => g.p.id === meId ? { ...g, s: Math.max(g.s, score) } : g).sort((a, b) => b.s - a.s).map(({ p, s }) => (
                <li key={p.id} className="flex items-center gap-2">
                  <Avatar p={p} size={28} />
                  <span className="flex-1 truncate">{displayName(p, meId)}<Seal p={p} /></span>
                  <b className={s >= 0 ? "text-ahd" : "text-sm font-normal text-mute"}>{s >= 0 ? `${ar(s)}/${ar(100)}` : "لم يُختبَر بعد"}</b>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 grid gap-2">
          {next && <button onClick={next} className="btn-solid w-full py-3">الدرس التالي ←</button>}
          <button onClick={again} className="btn w-full">أعد الاختبار الشامل ↻</button>
          <button onClick={onRead} className="btn w-full">{G("راجع", "راجعي")} الدرس من أوله</button>
        </div>
      </div>
    );
  }

  const m = lesson.masail.find((x) => x.n === q.m)!;
  const pct = (left / SECS) * 100;
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-mute">
        <span>السؤال {ar(i + 1)} من {ar(qs.length)}</span>
        <span>النقاط: <b className="text-ahd">{ar(score)}</b></span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-empty" aria-hidden>
        <div className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${left <= 10 ? "bg-ashura" : "bg-ahd"}`} style={{ width: `${pick === null ? pct : 0}%` }} />
      </div>
      <p className={`mt-1 text-center text-sm ${left <= 10 && pick === null ? "text-ashura" : "text-mute"}`} aria-live="polite">{pick === null ? `⏳ ${ar(left)} ثانية` : " "}</p>

      <h2 className="mt-3 font-serif text-2xl font-bold leading-relaxed">{q.q}</h2>
      <div className="mt-4 grid gap-2">
        {q.order.map((k) => {
          if (k === hidden.current && pick === null) return null;
          const state = pick === null ? "" : k === 0 ? "border-ahd bg-ahd/15" : k === pick ? "border-ashura bg-ashura/10" : "opacity-50";
          return (
            <button key={k} onClick={() => answer(k)} disabled={pick !== null} className={`card w-full border-2 p-4 text-start text-lg leading-relaxed transition ${state}`}>
              {pick !== null && k === 0 && "✓ "}{pick !== null && k === pick && k !== 0 && "✗ "}{q.o[k]}
            </button>
          );
        })}
      </div>

      {pick === null && (
        hint
          ? <p className="mt-3 rounded-xl bg-ahd/10 p-3 text-sm">💡 شلنا خيارًا غلطًا، والجواب في <b>المسألة {ar(q.m)}</b> من الدرس.</p>
          : <button onClick={useHint} className="btn mt-3 w-full">💡 تلميح (يخصم {ar(HINT_COST)} نقاط)</button>
      )}

      {pick !== null && (
        <div className="mt-4">
          <p className={`text-center text-lg font-bold ${pick === 0 ? "text-ahd" : "text-ashura"}`}>
            {pick === 0 ? `${G("أحسنتَ", "أحسنتِ")}! +${ar(per - (hint ? HINT_COST : 0))}` : pick === -1 ? "انتهى الوقت ⏳" : "الجواب غير صحيح"}
          </p>
          <div className="card mt-3 p-4 font-serif text-lg leading-[1.9]">
            <small className="mb-1 block font-sans text-xs text-ahd">الشرح من المسألة {ar(m.n)}</small>
            <MasalaText m={m} />
          </div>
          <button onClick={go} className="btn-solid mt-4 w-full py-3 text-lg">{i < qs.length - 1 ? "السؤال التالي ←" : "النتيجة"}</button>
        </div>
      )}
    </div>
  );
}
