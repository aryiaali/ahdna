"use client";

import { useEffect, useState } from "react";
import Counter from "./Counter";
import Zahra from "./Zahra";
import Wird from "./Wird";

const TABS = [{ id: "zahra", label: "تسبيحة الزهراء" }, { id: "wird", label: "الورد" }, { id: "ashura", label: "اللعن والسلام" }] as const;
type Tab = (typeof TABS)[number]["id"];

export default function CounterTabs() {
  const [tab, setTab] = useState<Tab>("zahra");
  // ?tab=zahra من زر «اقرأ» في الرئيسية يغلب على آخر تبويب محفوظ
  useEffect(() => { try { const t = new URLSearchParams(location.search).get("tab") ?? localStorage.getItem("ahdna:counterTab"); if (t === "ashura" || t === "zahra" || t === "wird") setTab(t); } catch {} }, []);
  const pick = (t: Tab) => { setTab(t); try { localStorage.setItem("ahdna:counterTab", t); } catch {} };
  return (
    <div className="pt-[calc(16px+env(safe-area-inset-top))]">
      <div className="mx-auto grid max-w-3xl grid-cols-3 gap-1 rounded-xl bg-empty p-1 mx-4 sm:mx-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => pick(t.id)} aria-pressed={tab === t.id}
            className={`min-h-11 rounded-lg font-medium ${tab === t.id ? "bg-card shadow-sm" : "text-mute"}`}>{t.label}</button>
        ))}
      </div>
      {tab === "ashura" ? <Counter /> : <main className="mx-auto max-w-3xl px-4 pt-6">{tab === "zahra" ? <Zahra /> : <Wird />}</main>}
    </div>
  );
}
