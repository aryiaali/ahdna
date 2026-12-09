"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { mawlidNow, upcoming } from "@/lib/occasions";

/** يتحدّث كل دقيقة عشان الثيم يتغيّر وحده أول ما تدخل ليلة المولد */
export function useMinute() {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 60_000); return () => clearInterval(i); }, []);
  return t;
}

const PETALS = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37 + 7) % 100, delay: -((i * 2.3) % 14), dur: 11 + ((i * 5) % 8), size: 14 + ((i * 7) % 12), white: i % 5 === 4, drift: i % 2 ? 1 : -1,
}));

/** يغيّر ألوان التطبيق حسب المناسبة: ثيم المولد (ورد محمدي وبتلات ونور ذهبي) من ليلة المولد ليومه، ذهبي للأعياد، أسود ورمادي للوفيات، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  const tick = useMinute();
  const [mood, setMood] = useState("");
  useEffect(() => {
    const todays = upcoming(today, settings.hijriOffset, 1).filter((o) => o.inDays === 0);
    let m = todays.some((o) => o.type === "grief") ? "grief"
      : mawlidNow(today, settings.hijriOffset) ? "mawlid"
      : todays.some((o) => o.type === "joy" || o.type === "eid") ? "joy" : "";
    // للمعاينة: ?mood=mawlid أو joy أو grief
    try { const q = new URLSearchParams(location.search).get("mood"); if (q && ["mawlid", "joy", "grief", "none"].includes(q)) { sessionStorage.setItem("ahdna:mood", q); } const f = sessionStorage.getItem("ahdna:mood"); if (f) m = f === "none" ? "" : f; } catch {}
    const el = document.documentElement;
    if (m) el.dataset.mood = m; else delete el.dataset.mood;
    const meta = document.querySelector('meta[name="theme-color"]');
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (meta) meta.setAttribute("content", m === "grief" ? "#000000" : m === "mawlid" ? (dark ? "#082e22" : "#0d4a35") : m === "joy" ? (dark ? "#a8730c" : "#f6b928") : "#0f3a2c");
    setMood(m);
  }, [today, settings.hijriOffset, tick]);
  if (mood !== "mawlid") return null;
  return (
    <div className="mawlid-petals" aria-hidden>
      {PETALS.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ["--dx" as string]: `${p.drift * 60}px`, backgroundImage: `url(/mawlid/${p.white ? "petal-white" : "petal"}.svg)` }} />
      ))}
    </div>
  );
}
