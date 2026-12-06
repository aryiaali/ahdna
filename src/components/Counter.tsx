"use client";

import { useEffect, useState } from "react";
import { useCircle } from "./CircleProvider";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";

type Phase = "lan" | "salam";
type State = { lan: number; salam: number; phase: Phase; hist: Phase[]; day: string };
const KEY = "ahdna:tasbih";
const LABEL: Record<Phase, string> = { lan: "اللعن", salam: "السلام" };

export default function Counter() {
  const { me, index, today, setCount } = useCircle();
  const fresh = (): State => ({ lan: 0, salam: 0, phase: "lan", hist: [], day: today });
  const [s, setS] = useState<State>(fresh);
  const [saved, setSaved] = useState(false);

  // استرجاع التقدّم من الجهاز (يتصفّر تلقائياً بيوم جديد)
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
      if (v && v.day === today) setS(v);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }, [s]);

  const done = s.lan >= 100 && s.salam >= 100;
  const recorded = countOn(index, me.id, "ashura", today) > 0;

  const tap = () => setS((p) => {
    if (p[p.phase] >= 100) return p;
    const n = { ...p, [p.phase]: p[p.phase] + 1, hist: [...p.hist.slice(-299), p.phase] };
    if (n.phase === "lan" && n.lan === 100 && n.salam < 100) n.phase = "salam";
    try { navigator.vibrate?.(n[p.phase] === 100 ? 120 : 10); } catch {}
    return n;
  });
  const undo = () => setS((p) => {
    const last = p.hist[p.hist.length - 1];
    if (!last) return p;
    return { ...p, [last]: Math.max(0, p[last] - 1), phase: last, hist: p.hist.slice(0, -1) };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const record = async () => { await setCount("ashura", today, Math.max(1, countOn(index, me.id, "ashura", today) + (recorded ? 0 : 1))); setSaved(true); };

  return (
    <main className="mx-auto grid max-w-3xl gap-8 px-4 pt-[calc(24px+env(safe-area-inset-top))] md:grid-cols-2 md:items-center">
      <div>
        <h1 className="h2">عدّاد اللعن والسلام</h1>
        <p className="mt-2 text-mute">في زيارة عاشوراء يتكرّر اللعن مئة مرة والسلام مئة مرة. اضغط الدائرة (أو المسافة) مع كل مرة، والتقدّم ينحفظ على جهازك.</p>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-empty p-1">
          {(["lan", "salam"] as const).map((ph) => (
            <button key={ph} onClick={() => setS((p) => ({ ...p, phase: ph }))} aria-pressed={s.phase === ph}
              className={`min-h-11 rounded-lg font-medium ${s.phase === ph ? "bg-card shadow-sm" : "text-mute"}`}>
              {LABEL[ph]} ١٠٠
            </button>
          ))}
        </div>

        {(["lan", "salam"] as const).map((ph) => (
          <div key={ph} className="mt-4">
            <div className="flex justify-between text-sm"><span>{LABEL[ph]}</span><span className="tabular-nums">{fmtNum(s[ph])} / ١٠٠</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-empty">
              <i className="block h-full rounded-full transition-[width]" style={{ width: `${s[ph]}%`, background: ph === "lan" ? "var(--ashura)" : "var(--ahd)" }} />
            </div>
          </div>
        ))}

        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn" onClick={undo} disabled={!s.hist.length}>تراجع واحد</button>
          <button className="btn" onClick={() => { setS(fresh()); setSaved(false); }}>تصفير</button>
        </div>

        {done && (
          <div className="card mt-5 p-4">
            <p className="font-serif text-xl">اكتمل اللعن والسلام، تقبّل الله.</p>
            {recorded || saved
              ? <p className="mt-1 text-sm text-mute">الزيارة مسجّلة لليوم ✓</p>
              : <button className="btn-solid mt-3 w-full" onClick={record}>سجّل زيارة اليوم</button>}
          </div>
        )}
      </div>

      <button
        onClick={tap}
        aria-label={`عدّ ${LABEL[s.phase]}: ${s[s.phase]} من ١٠٠`}
        className="mx-auto grid aspect-square w-[min(300px,78vw)] touch-manipulation select-none place-items-center rounded-full bg-band text-band-ink shadow-[inset_0_-12px_0_rgba(0,0,0,.25),0_12px_32px_rgba(0,0,0,.25)] transition active:scale-[.97]"
      >
        <span>
          <span className="block text-7xl font-semibold tabular-nums">{fmtNum(s[s.phase])}</span>
          <span className="text-[#b9c9bf]">{LABEL[s.phase]}</span>
        </span>
      </button>
    </main>
  );
}
