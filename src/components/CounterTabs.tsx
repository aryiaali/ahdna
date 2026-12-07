"use client";

import { useEffect, useState } from "react";
import Counter from "./Counter";
import Zahra from "./Zahra";

const TABS = [{ id: "zahra", label: "تسبيحة الزهراء" }, { id: "ashura", label: "اللعن والسلام" }] as const;
type Tab = (typeof TABS)[number]["id"];

export default function CounterTabs() {
  const [tab, setTab] = useState<Tab>("zahra");
  useEffect(() => { try { const t = localStorage.getItem("ahdna:counterTab"); if (t === "ashura" || t === "zahra") setTab(t); } catch {} }, []);
  const pick = (t: Tab) => { setTab(t); try { localStorage.setItem("ahdna:counterTab", t); } catch {} };
  return (
    <div className="pt-[calc(16px+env(safe-area-inset-top))]">
      <div className="mx-auto grid max-w-3xl grid-cols-2 gap-1 rounded-xl bg-empty p-1 mx-4 sm:mx-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => pick(t.id)} aria-pressed={tab === t.id}
            className={`min-h-11 rounded-lg font-medium ${tab === t.id ? "bg-card shadow-sm" : "text-mute"}`}>{t.label}</button>
        ))}
      </div>
      {tab === "zahra"
        ? <main className="mx-auto max-w-3xl px-4 pt-6"><Zahra /></main>
        : <Counter />}
    </div>
  );
}
