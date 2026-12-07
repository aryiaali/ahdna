"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";
import Misbaha, { SEG_COLORS, THEMES, THEME_STYLE, type Theme } from "./Misbaha";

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
  const [theme, setTheme] = useState<Theme>("nour");
  useEffect(() => { try { const v = localStorage.getItem("ahdna:zahraTheme"); if (THEMES.some((t) => t.id === v)) setTheme(v as Theme); } catch {} }, []);
  const pickTheme = (t: Theme) => { setTheme(t); try { localStorage.setItem("ahdna:zahraTheme", t); } catch {} };
  const ts = THEME_STYLE[theme];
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
              <div key={x.text} className={`flex items-center justify-between rounded-xl border px-4 py-2.5 ${i === s.i ? "border-2 bg-card" : "border-line"}`} style={i === s.i ? { borderColor: SEG_COLORS[theme][i].mid } : undefined}>
                <span className="flex items-center gap-2 font-serif text-xl"><span className="h-3.5 w-3.5 rounded-full" style={{ background: SEG_COLORS[theme][i].mid }} aria-hidden />{x.text}</span>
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

      <div className="order-first mx-auto w-[min(380px,90vw)] md:order-last">
        <button
          onClick={tap}
          aria-label={`${step.text}: ${s.c} من ${step.n}`}
          className="relative isolate block aspect-[320/360] w-full touch-manipulation select-none overflow-hidden rounded-[2rem] shadow-[0_12px_32px_rgba(80,40,30,.22)] transition active:scale-[.985]"
          style={ts.bg}
        >
          {ts.overlay && <span className="absolute inset-0" style={ts.overlay} />}
          {ts.glow && <span className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 42%,${ts.glow},transparent 60%)` }} />}
          <span className="absolute inset-0"><Misbaha progress={progress} theme={theme} /></span>
          <span className="absolute inset-x-0 top-[41.5%] -translate-y-1/2 px-16 text-center" style={{ color: ts.text }}>
            {flash
              ? <span className="inline-block rounded-2xl bg-white/75 px-4 py-2 font-serif text-2xl">تقبّل الله 🤍</span>
              : <span>
                  <span className={`inline-block font-serif text-2xl leading-tight ${ts.pill ? "rounded-2xl bg-white/80 px-3 py-0.5" : ""}`} style={{ color: SEG_COLORS[theme][s.i].dark }}>{step.text}</span>
                  <span className="block text-6xl font-semibold leading-tight tabular-nums [text-shadow:0_1px_8px_rgba(255,255,255,.9)]">{fmtNum(s.c)}</span>
                  <span className="text-xs [text-shadow:0_1px_6px_rgba(255,255,255,.9)]" style={{ color: ts.sub }}>من {fmtNum(step.n)} · المجموع {fmtNum(progress)}</span>
                </span>}
          </span>
        </button>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="التصميم">
          {THEMES.map((t) => (
            <button key={t.id} onClick={() => pickTheme(t.id)} aria-pressed={theme === t.id}
              className={`flex flex-col items-center gap-1 rounded-xl p-1.5 text-xs ${theme === t.id ? "bg-card ring-2 ring-zahra" : "text-mute"}`}>
              <span className="h-11 w-11 rounded-lg bg-cover bg-center" style={{ ...THEME_STYLE[t.id].bg, ...(t.thumb ? { backgroundImage: `url(${t.thumb})`, backgroundSize: "cover" } : {}) }}>
                {!t.thumb && <span className="grid h-full place-items-center text-lg">🌹</span>}
              </span>
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
