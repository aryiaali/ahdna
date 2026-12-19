"use client";

import { bead } from "@/lib/bead";
import { useG } from "./useG";
import { ALL_WIRD_BONUS, TARGET_BONUS, DHIKR_BLOCK_POINTS, DHIKR_PER_POINT, DHIKR_POINTS, dhikrPoints } from "@/lib/score";

import { useEffect, useMemo, useRef, useState } from "react";
import { deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useApp } from "./AppData";
import { fmtNum } from "@/lib/dates";

import { DEFAULTS, toneOf, withDefaults, type Dhikr } from "@/lib/wird";

// على الجهاز: الذكر المختار بس. الأعداد على السيرفر، والأذكار الخاصة مشتركة للمجموعة كلها
// (circles/{cid}/shared/wird) عشان تثبت عند الكل. list القديمة تنقل مرة وحدة للمشتركة
type Store = { list: Dhikr[]; sel: string; day?: string; counts?: Record<string, number> };
type Shared = Record<string, { text: string; target: number; o: number }>;
const KEY = "ahdna:wird";

export default function Wird() {
  const G = useG();
  const { today, me, wird, addWird, circle } = useApp();
  const [st, setSt] = useState<Store>({ list: DEFAULTS, sel: DEFAULTS[0].id });
  const [shared, setShared] = useState<Shared | null>(null);
  const sharedRef = doc(db, "circles", circle.id, "shared", "wird");
  useEffect(() => onSnapshot(doc(db, "circles", circle.id, "shared", "wird"), (s) => setShared((s.get("items") as Shared) ?? {}), () => setShared({})), [circle.id]);
  const putItems = (items: Shared) => setDoc(sharedRef, { items, at: serverTimestamp() }, { merge: true }).catch(() => {});
  // نقل الأذكار الخاصة القديمة (اللي كانت على الجهاز بس) للقائمة المشتركة
  const migrated = useRef(false);
  useEffect(() => {
    if (!shared || migrated.current || !loaded.current) return;
    migrated.current = true;
    const old = st.list.filter((d) => d.id.startsWith("c") && !shared[d.id]);
    if (old.length) putItems(Object.fromEntries(old.map((d, i) => [d.id, { text: d.text, target: d.target, o: Date.now() + i }])));
    // بعد النقل القائمة على الجهاز ما تلزم (عشان اللي ينحذف ما يرجع)
    setSt((p) => ({ ...p, list: DEFAULTS }));
  }, [shared]); // eslint-disable-line react-hooks/exhaustive-deps
  const [adding, setAdding] = useState(false);
  const [nt, setNt] = useState(""); const [ng, setNg] = useState("100");
  // ضغطات لسه ما انرسلت (ننتظر يوقف الضغط شوي ونرسلها مرة وحدة)
  const [pending, setPending] = useState<Record<string, number>>({});

  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Store | null;
      if (v) setSt({ list: v.list?.length ? withDefaults(v.list) : DEFAULTS, sel: v.sel });
    } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ list: st.list, sel: st.sel })); } catch {} }, [st]);

  const remote = wird.find((w) => w.uid === me.id && w.day === today);
  const list = useMemo<Dhikr[]>(() => {
    const own = Object.entries(shared ?? {}).sort((a, b) => a[1].o - b[1].o).map(([id, d]) => ({ id, text: d.text, target: d.target }));
    // قبل ما تتحمّل المشتركة نعرض القديمة اللي على الجهاز
    const base = shared ? [...DEFAULTS, ...own] : withDefaults(st.list);
    // ذكر انعدّ اليوم وانحذف من القائمة: يظل يطلع لين آخر اليوم
    const extra = remote ? Object.keys(remote.labels).filter((id) => (remote.counts[id] ?? 0) > 0 && !base.some((d) => d.id === id)).map((id) => ({ id, text: remote.labels[id], target: 0 })) : [];
    return [...base, ...extra];
  }, [shared, st.list, remote]);

  const countOf = (id: string) => Math.max(0, (remote?.counts[id] ?? 0) + (pending[id] ?? 0));

  // نرسل الضغطات بعد ما يوقف شوي. Firestore يحدّث العدد عندنا على طول، فنشيلها من «المعلّق» بعدها
  const day = useRef(today);
  useEffect(() => {
    if (!Object.values(pending).some(Boolean)) return;
    const t = setTimeout(() => {
      const sent = pending;
      const labels: Record<string, string> = {};
      for (const id of Object.keys(sent)) {
        const d = list.find((x) => x.id === id);
        if (d && !DEFAULTS.some((x) => x.id === id)) labels[id] = d.text.slice(0, 120);
      }
      addWird(day.current, sent, labels);
      setTimeout(() => setPending((p) => Object.fromEntries(Object.entries(p).map(([id, n]) => [id, n - (sent[id] ?? 0)]).filter(([, n]) => n))), 0);
    }, 800);
    return () => clearTimeout(t);
  }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  // يوم جديد: الضغطات القديمة تنحسب لليوم اللي انضغطت فيه
  useEffect(() => { if (day.current !== today) { if (Object.values(pending).some(Boolean)) addWird(day.current, pending, {}); setPending({}); day.current = today; } }, [today]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = list.find((d) => d.id === st.sel) ?? list[0];
  const n = countOf(cur.id);
  const done = cur.target > 0 && n >= cur.target;
  const setN = (v: number) => { const d = Math.max(0, v) - n; if (d) setPending((p) => ({ ...p, [cur.id]: (p[cur.id] ?? 0) + d })); };
  const tap = () => {
    const v = n + 1;
    bead(cur.target && v === cur.target ? "done" : "tap");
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
    const id = "c" + Date.now(), target = Math.max(0, Math.min(100000, parseInt(ng) || 0));
    putItems({ [id]: { text, target, o: Date.now() } });
    setSt((p) => ({ ...p, sel: id })); setNt(""); setNg("100"); setAdding(false);
  };
  // الحذف يشيله من القائمة عند الكل، والعدد اللي انعدّ اليوم يظل محسوب
  const remove = (id: string) => {
    if (!confirm("إزالة هذا الذكر من الورد؟ سيُزال عند الجميع.")) return;
    updateDoc(sharedRef, { [`items.${id}`]: deleteField(), at: serverTimestamp() }).catch(() => {});
    setSt((p) => ({ ...p, list: p.list.filter((d) => d.id !== id), sel: p.sel === id ? DEFAULTS[0].id : p.sel }));
  };

  const tone = toneOf(list, cur.id);
  const R = 46, C = 2 * Math.PI * R, pct = cur.target ? Math.min(1, n / cur.target) : 0;
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-start">
      <div>
        <h1 className="h2">الورد اليومي</h1>
        <p className="mt-2 text-mute">{G("اختر الذكر واضغط الدائرة.", "اختاري الذكر واضغطي الدائرة.")} يُصفَّر العدد كلَّ يوم، ويمكن أن يتجاوز الهدف.</p>
        {(() => {
          const left = DEFAULTS.filter((d) => countOf(d.id) < d.target).length;
          return <p className="mt-2 rounded-xl bg-empty px-3 py-2 text-sm">{left ? `كلُّ ذكرٍ يبلغ هدفه (حتى ما تضيفونه) +${fmtNum(TARGET_BONUS)}، وإذا ${G("أتممتَ", "أتممتِ")} الورد كلَّه +${fmtNum(ALL_WIRD_BONUS)} إضافية · بقي ${fmtNum(left)}` : `${G("أتممتَ", "أتممتِ")} الورد كلَّه، تقبَّل الله 🤍 +${fmtNum(ALL_WIRD_BONUS)} نقاط إضافية`}</p>;
        })()}
        <ul className="mt-4 grid gap-2">
          {list.map((d) => {
            const c = countOf(d.id), ok = d.target > 0 && c >= d.target, t = toneOf(list, d.id);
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
                {d.id.startsWith("c") && shared?.[d.id] && <button className="btn h-10 min-h-10 w-10 px-0" onClick={() => remove(d.id)} aria-label={`حذف ${d.text}`}>×</button>}
              </li>
            );
          })}
        </ul>
        {adding ? (
          <form className="card mt-3 grid gap-2 p-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <input value={nt} onChange={(e) => setNt(e.target.value)} placeholder="اكتب الذكر" aria-label="الذكر" className="rounded-xl border border-line bg-card px-3 py-2" autoFocus />
            <label className="flex items-center gap-2 text-sm">الهدف
              <input value={ng} onChange={(e) => setNg(e.target.value.replace(/\D/g, ""))} inputMode="numeric" aria-label="الهدف" className="w-24 rounded-xl border border-line bg-card px-3 py-2" />
              <span className="text-mute">(٠ = بلا هدف)</span>
            </label>
            <div className="flex gap-2"><button className="btn-solid flex-1">إضافة</button><button type="button" className="btn" onClick={() => setAdding(false)}>إلغاء</button></div>
          </form>
        ) : <button className="btn mt-3 w-full" onClick={() => setAdding(true)}>+ أضِف ذكرًا (يظهر عند الجميع)</button>}
        <div className="mt-3 flex gap-2">
          <button className="btn" onClick={() => setN(n - 1)} disabled={!n}>تراجُع خطوة</button>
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
          {!DHIKR_POINTS[cur.id] && <span className="mb-1 block text-sm" style={{ color: tone.ring }}>كل {fmtNum(DHIKR_PER_POINT)} مرة = {fmtNum(DHIKR_BLOCK_POINTS)} نقطة</span>}
          {DHIKR_POINTS[cur.id] && <span className="mb-1 block text-sm" style={{ color: tone.ring }}>{DHIKR_POINTS[cur.id].per === 1 ? "كل مرة" : `كل ${fmtNum(DHIKR_POINTS[cur.id].per)} مرة`} = {fmtNum(DHIKR_POINTS[cur.id].pts)} {DHIKR_POINTS[cur.id].pts > 10 ? "نقطة" : "نقاط"}{n ? ` · ${fmtNum(dhikrPoints(cur.id, n))} نقطة` : ""}</span>}
          <span style={{ color: tone.ring }}>{done ? `اكتمل الهدف، تقبَّل الله 🤍 +${fmtNum(TARGET_BONUS)}` : cur.target ? `من ${fmtNum(cur.target)}` : "بلا هدف"}</span>
        </span>
      </button>
    </div>
  );
}
