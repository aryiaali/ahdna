"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { fmtNum } from "@/lib/dates";

type Dhikr = { id: string; text: string; target: number };
const DEFAULTS: Dhikr[] = [
  { id: "salawat", text: "اللهم صلِّ على محمد وآل محمد", target: 100 },
  { id: "fatima", text: "اللهم صلِّ على فاطمة وأبيها وبعلها وبنيها والسر المستودع فيها بعدد ما أحاط به علمك", target: 100 },
  { id: "faraj", text: "اللهم عجّل لوليك الفرج", target: 100 },
  { id: "istighfar", text: "أستغفر الله ربي وأتوب إليه", target: 100 },
  { id: "tahlil", text: "لا إله إلا الله", target: 100 },
  { id: "hawqala", text: "لا حول ولا قوة إلا بالله العلي العظيم", target: 100 },
  { id: "subhan", text: "سبحان الله وبحمده سبحان الله العظيم", target: 100 },
  { id: "ya-ali", text: "يا علي", target: 110 },
  { id: "ya-hussain", text: "يا حسين", target: 100 },
];
/** لون لكل ذكر: [غامق، فاتح، لون الحلقة] */
type Tone = { a: string; b: string; ring: string };
const TONES: Record<string, Tone> = {
  salawat: { a: "#0c4a3a", b: "#1f8a68", ring: "#f3d27a" },     // أخضر زمردي وذهبي
  fatima: { a: "#5e1846", b: "#b04a8c", ring: "#ffd6f0" },     // فوشي وردي
  faraj: { a: "#1b2a5c", b: "#3b5bb5", ring: "#b9cdfc" },       // أزرق ملكي
  istighfar: { a: "#0f4f55", b: "#2a9d9a", ring: "#b8f1ea" },   // فيروزي
  tahlil: { a: "#6b4a12", b: "#c08a2a", ring: "#ffe8a8" },      // ذهبي
  hawqala: { a: "#3f1f5c", b: "#7b4bb0", ring: "#e2cdfb" },     // بنفسجي
  subhan: { a: "#7a2741", b: "#c9567a", ring: "#ffd3df" },      // وردي
  "ya-ali": { a: "#8a6400", b: "#f2c418", ring: "#fff6c2" },    // أصفر
  "ya-hussain": { a: "#5a0f1c", b: "#a3243b", ring: "#ffc9d1" }, // أحمر
};
const EXTRA: Tone[] = [
  { a: "#14405c", b: "#2f7fb0", ring: "#c4e6fb" },
  { a: "#5c3a14", b: "#b0742f", ring: "#fbe0c4" },
  { a: "#4a1f45", b: "#9a4590", ring: "#f6cdf0" },
  { a: "#2e4a14", b: "#6a9a2f", ring: "#e2f6c4" },
];
const toneOf = (list: Dhikr[], id: string) => TONES[id] ?? EXTRA[Math.max(0, list.filter((d) => !TONES[d.id]).findIndex((d) => d.id === id)) % EXTRA.length];

/** الأذكار الجديدة تنضاف للقائمة المحفوظة بعد الذكر اللي قبلها */
function withDefaults(list: Dhikr[]): Dhikr[] {
  const out = [...list];
  DEFAULTS.forEach((d, i) => {
    if (out.some((x) => x.id === d.id)) return;
    const prev = i ? out.findIndex((x) => x.id === DEFAULTS[i - 1].id) : -1;
    out.splice(prev + 1, 0, d);
  });
  return out;
}

type Store = { list: Dhikr[]; sel: string; day: string; counts: Record<string, number> };
const KEY = "ahdna:wird";

export default function Wird() {
  const { today } = useApp();
  const [st, setSt] = useState<Store>({ list: DEFAULTS, sel: DEFAULTS[0].id, day: today, counts: {} });
  const [adding, setAdding] = useState(false);
  const [nt, setNt] = useState(""); const [ng, setNg] = useState("100");

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Store | null;
      if (v) setSt({ ...v, list: v.list?.length ? withDefaults(v.list) : DEFAULTS, ...(v.day !== today ? { day: today, counts: {} } : {}) });
    } catch {}
  }, [today]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }, [st]);

  const cur = st.list.find((d) => d.id === st.sel) ?? st.list[0];
  const n = st.counts[cur.id] ?? 0;
  const done = cur.target > 0 && n >= cur.target;
  const setN = (v: number) => setSt((p) => ({ ...p, counts: { ...p.counts, [cur.id]: Math.max(0, v) } }));
  const tap = () => {
    const v = n + 1;
    try { navigator.vibrate?.(cur.target && v === cur.target ? [120, 60, 120] : 10); } catch {}
    setN(v);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.code === "Space" || e.key === "Enter") && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const add = () => {
    const text = nt.trim().slice(0, 120); if (!text) return;
    const d = { id: "c" + Date.now(), text, target: Math.max(0, Math.min(100000, parseInt(ng) || 0)) };
    setSt((p) => ({ ...p, list: [...p.list, d], sel: d.id })); setNt(""); setNg("100"); setAdding(false);
  };
  const remove = (id: string) => setSt((p) => { const list = p.list.filter((d) => d.id !== id); return { ...p, list: list.length ? list : DEFAULTS, sel: list[0]?.id ?? DEFAULTS[0].id }; });

  const tone = toneOf(st.list, cur.id);
  const R = 46, C = 2 * Math.PI * R, pct = cur.target ? Math.min(1, n / cur.target) : 0;
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-start">
      <div>
        <h1 className="h2">الورد اليومي</h1>
        <p className="mt-2 text-mute">اختر الذكر واضغط الدائرة. العدد يتصفّر كل يوم، ويقدر يتعدّى الهدف.</p>
        <ul className="mt-4 grid gap-2">
          {st.list.map((d) => {
            const c = st.counts[d.id] ?? 0, ok = d.target > 0 && c >= d.target, t = toneOf(st.list, d.id);
            return (
              <li key={d.id} className="flex items-center gap-2">
                <button onClick={() => setSt((p) => ({ ...p, sel: d.id }))} aria-pressed={d.id === cur.id}
                  className={`flex min-h-12 flex-1 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-start ${d.id === cur.id ? "border-2 bg-card" : "border-line"}`}
                  style={d.id === cur.id ? { borderColor: t.b } : undefined}>
                  <span className="flex items-center gap-2.5 font-serif text-lg leading-snug">
                    <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg,${t.b},${t.a})` }} aria-hidden />{d.text}
                  </span>
                  <span className={`shrink-0 tabular-nums text-sm ${ok ? "font-bold" : "text-mute"}`} style={ok ? { color: t.b } : undefined}>{ok ? "✓ " : ""}{fmtNum(c)}{d.target ? ` / ${fmtNum(d.target)}` : ""}</span>
                </button>
                {d.id.startsWith("c") && <button className="btn h-10 min-h-10 w-10 px-0" onClick={() => remove(d.id)} aria-label={`حذف ${d.text}`}>×</button>}
              </li>
            );
          })}
        </ul>
        {adding ? (
          <form className="card mt-3 grid gap-2 p-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <input value={nt} onChange={(e) => setNt(e.target.value)} placeholder="اكتب الذكر" aria-label="الذكر" className="rounded-xl border border-line bg-card px-3 py-2" autoFocus />
            <label className="flex items-center gap-2 text-sm">الهدف
              <input value={ng} onChange={(e) => setNg(e.target.value.replace(/\D/g, ""))} inputMode="numeric" aria-label="الهدف" className="w-24 rounded-xl border border-line bg-card px-3 py-2" />
              <span className="text-mute">(٠ = بدون هدف)</span>
            </label>
            <div className="flex gap-2"><button className="btn-solid flex-1">إضافة</button><button type="button" className="btn" onClick={() => setAdding(false)}>إلغاء</button></div>
          </form>
        ) : <button className="btn mt-3 w-full" onClick={() => setAdding(true)}>+ أضف ذكر خاص</button>}
        <div className="mt-3 flex gap-2">
          <button className="btn" onClick={() => setN(n - 1)} disabled={!n}>تراجع واحد</button>
          <button className="btn" onClick={() => setN(0)} disabled={!n}>تصفير هذا الذكر</button>
        </div>
      </div>

      <button onClick={tap} aria-label={`${cur.text}: ${n}`}
        className="relative mx-auto grid aspect-square w-[min(320px,80vw)] touch-manipulation select-none place-items-center rounded-full px-8 text-white shadow-[inset_0_-12px_0_rgba(0,0,0,.25),0_12px_32px_rgba(0,0,0,.25)] transition active:scale-[.97] md:sticky md:top-6"
        style={{ background: `radial-gradient(circle at 50% 35%,${tone.b},${tone.a} 75%)` }}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="3" />
          {cur.target > 0 && <circle cx="50" cy="50" r={R} fill="none" stroke={tone.ring} strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} className="transition-[stroke-dashoffset]" />}
        </svg>
        <span className="relative">
          <span className={`block font-serif leading-snug ${cur.text.length > 45 ? "text-lg" : "text-2xl"}`}>{cur.text}</span>
          <span className="mt-2 block text-7xl font-semibold tabular-nums">{fmtNum(n)}</span>
          <span style={{ color: tone.ring }}>{done ? "اكتمل الهدف، تقبّل الله 🤍" : cur.target ? `من ${fmtNum(cur.target)}` : "بدون هدف"}</span>
        </span>
      </button>
    </div>
  );
}
