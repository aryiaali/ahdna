"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";

/** تسبيحة الزهراء عليها السلام: ٣٤ تكبير، ٣٣ تحميد، ٣٣ تسبيح */
const STEPS = [
  { text: "الله أكبر", n: 34 },
  { text: "الحمد لله", n: 33 },
  { text: "سبحان الله", n: 33 },
];
const TOTAL = 100;
type State = { i: number; c: number; day: string };
const KEY = "ahdna:zahra";

export default function Zahra() {
  const { me, members, index, today, setCount } = useApp();
  const [s, setS] = useState<State>({ i: 0, c: 0, day: today });
  const [flash, setFlash] = useState(false);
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

  const R = 46, C = 2 * Math.PI * R;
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

      <button
        onClick={tap}
        aria-label={`${step.text}: ${s.c} من ${step.n}`}
        className="relative mx-auto grid aspect-square w-[min(320px,80vw)] touch-manipulation select-none place-items-center rounded-full bg-band text-band-ink shadow-[inset_0_-12px_0_rgba(0,0,0,.25),0_12px_32px_rgba(0,0,0,.25)] transition active:scale-[.97]"
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="3" />
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--zahra)" strokeWidth="3" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - progress / TOTAL)} className="transition-[stroke-dashoffset]" />
        </svg>
        <span className="relative">
          {flash
            ? <span className="block font-serif text-3xl">تقبّل الله 🤍</span>
            : <>
                <span className="block font-serif text-4xl">{step.text}</span>
                <span className="mt-2 block text-7xl font-semibold tabular-nums">{fmtNum(s.c)}</span>
                <span className="text-[#b9c9bf]">من {fmtNum(step.n)} · المجموع {fmtNum(progress)}</span>
              </>}
        </span>
      </button>
    </div>
  );
}
