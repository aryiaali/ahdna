"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";
import Misbaha from "./Misbaha";

/** تسبيحة الزهراء عليها السلام: ٣٤ تكبير، ٣٣ تحميد، ٣٣ تسبيح */
const STEPS = [
  { text: "الله أكبر", n: 34 },
  { text: "الحمد لله", n: 33 },
  { text: "سبحان الله", n: 33 },
];
const TOTAL = 100;
const BGS = ["/zahra-2.jpg", "/zahra-1.jpg"];
type State = { i: number; c: number; day: string };
const KEY = "ahdna:zahra";

export default function Zahra() {
  const { me, members, index, today, setCount } = useApp();
  const [s, setS] = useState<State>({ i: 0, c: 0, day: today });
  const [flash, setFlash] = useState(false);
  const [bg, setBg] = useState(0);
  useEffect(() => { try { const v = Number(localStorage.getItem("ahdna:zahraBg")); if (v >= 0 && v < BGS.length) setBg(v); } catch {} }, []);
  const pickBg = (i: number) => { setBg(i); try { localStorage.setItem("ahdna:zahraBg", String(i)); } catch {} };
  const doneToday = countOn(index, me.id, "zahra", today);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
      setS(v && v.day === today ? v : { i: 0, c: 0, day: today });
    } catch {}
  }, [today]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [s]);

  const step = STEPS[s.i];
  const before = STEPS.slice(0, s.i).reduce((a, x) => a + x.n, 0);
  const progress = before + s.c;

  const tap = () => {
    const c = s.c + 1;
    if (c < step.n) { try { navigator.vibrate?.(10); } catch {} setS({ ...s, c }); return; }
    if (s.i < STEPS.length - 1) { try { navigator.vibrate?.(80); } catch {} setS({ ...s, i: s.i + 1, c: 0 }); return; }
    // اكتملت تسبيحة: تنحسب مرة لليوم وتبدأ من جديد
    try { navigator.vibrate?.([120, 60, 120]); } catch {}
    setS({ i: 0, c: 0, day: today });
    setCount("zahra", today, doneToday + 1);
    setFlash(true); setTimeout(() => setFlash(false), 2200);
  };
  const undo = () => setS((p) => p.c > 0 ? { ...p, c: p.c - 1 } : p.i > 0 ? { ...p, i: p.i - 1, c: STEPS[p.i - 1].n - 1 } : p);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-center">
      <div>
        <h1 className="h2">تسبيحة الزهراء عليها السلام</h1>
        <p className="mt-2 text-mute">اضغط الدائرة مع كل تسبيحة. لما تكمّل المئة تنحسب لك مرة لليوم تلقائياً وتبدأ من جديد، والعدد مفتوح.</p>

        <div className="mt-5 grid gap-2">
          {STEPS.map((x, i) => {
            const v = i < s.i ? x.n : i === s.i ? s.c : 0;
            return (
              <div key={x.text} className={`flex items-center justify-between rounded-xl border px-4 py-2.5 ${i === s.i ? "border-zahra bg-card" : "border-line"}`}>
                <span className="font-serif text-xl">{x.text}</span>
                <span className="tabular-nums text-mute">{fmtNum(v)} / {fmtNum(x.n)}</span>
              </div>
            );
          })}
        </div>

        <div className="card mt-5 p-4">
          <p className="font-serif text-xl">اليوم سبّحت <b className="text-zahra">{fmtNum(doneToday)}</b> {doneToday === 1 ? "مرة" : "مرات"}</p>
          {members.filter((m) => m.id !== me.id).map((m) => (
            <p key={m.id} className="mt-1 text-sm text-mute">{m.name}: {fmtNum(countOn(index, m.id, "zahra", today))}</p>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn" onClick={undo} disabled={s.i === 0 && s.c === 0}>تراجع واحد</button>
          <button className="btn" onClick={() => setS({ i: 0, c: 0, day: today })}>من البداية</button>
        </div>
      </div>

      <div className="mx-auto w-[min(380px,90vw)]">
        <button
          onClick={tap}
          aria-label={`${step.text}: ${s.c} من ${step.n}`}
          className="relative block aspect-[320/360] w-full touch-manipulation select-none overflow-hidden rounded-[2rem] bg-[#f6e9e4] bg-cover bg-center shadow-[0_12px_32px_rgba(80,40,30,.22)] transition active:scale-[.985]"
          style={{ backgroundImage: `url(${BGS[bg]})` }}
        >
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(255,250,246,.55),rgba(255,240,240,.15)_60%,rgba(120,60,60,.15))]" />
          <span className="absolute inset-0"><Misbaha progress={progress} roses={false} /></span>
          <span className="absolute left-1/2 top-[41.5%] grid aspect-square w-[52%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-center text-[#4a2f22] shadow-[0_4px_24px_rgba(255,255,255,.6)] backdrop-blur-sm">
            {flash
              ? <span className="block font-serif text-2xl">تقبّل الله 🤍</span>
              : <span>
                  <span className="block font-serif text-2xl leading-tight">{step.text}</span>
                  <span className="block text-5xl font-semibold leading-tight tabular-nums">{fmtNum(s.c)}</span>
                  <span className="text-xs text-[#8a6a58]">من {fmtNum(step.n)} · المجموع {fmtNum(progress)}</span>
                </span>}
          </span>
        </button>
        <div className="mt-3 flex items-center justify-center gap-2" role="group" aria-label="الخلفية">
          {BGS.map((u, i) => (
            <button key={u} onClick={() => pickBg(i)} aria-pressed={bg === i} aria-label={`خلفية ${i + 1}`}
              className={`h-12 w-12 rounded-xl bg-cover bg-center ring-offset-2 ring-offset-bg ${bg === i ? "ring-2 ring-zahra" : "opacity-70"}`}
              style={{ backgroundImage: `url(${u})` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
