"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { occasionNow } from "@/lib/occasions";
import { EVT, blackOn } from "@/lib/black";

/** يتحدّث كل دقيقة عشان الثيم يتغيّر وحده أول ما تدخل ليلة المولد */
export function useMinute() {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 60_000); return () => clearInterval(i); }, []);
  return t;
}

const PETALS = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37 + 7) % 100, delay: -((i * 2.3) % 14), dur: 11 + ((i * 5) % 8), size: 14 + ((i * 7) % 12), white: i % 5 === 4, drift: i % 2 ? 1 : -1,
}));

/** الورد يتساقط أول دقيقة بس من فتح التطبيق، وبعدها يختفي بهدوء */
let petalsUntil = 0;
function usePetals() {
  const [phase, setPhase] = useState<"on" | "fade" | "off">("on");
  useEffect(() => {
    if (!petalsUntil) petalsUntil = Date.now() + 60_000;
    const left = petalsUntil - Date.now();
    if (left <= -3000) { setPhase("off"); return; }
    const a = setTimeout(() => setPhase("fade"), Math.max(0, left));
    const b = setTimeout(() => setPhase("off"), Math.max(0, left) + 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return phase;
}

/** يغيّر ألوان التطبيق حسب المناسبة: ثيم المولد والوفاة من ليلة المناسبة ليومها، ذهبي للأعياد، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  const tick = useMinute();
  const [mood, setMood] = useState("");
  const petals = usePetals();
  const [black, setBlackState] = useState("");
  useEffect(() => {
    const on = () => setBlackState(blackOn());
    on(); window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  useEffect(() => {
    const cur = occasionNow(today, settings.hijriOffset);
    let m: string = cur ? cur.kind : "";
    // للمعاينة: ?mood=mawlid أو joy أو grief
    try { const q = new URLSearchParams(location.search).get("mood"); if (q && ["mawlid", "joy", "grief", "none"].includes(q)) { sessionStorage.setItem("ahdna:mood", q); } const f = sessionStorage.getItem("ahdna:mood"); if (f) m = f === "none" ? "" : f; } catch {}
    const el = document.documentElement;
    // ثيم العزاء يلبس نفس التصميم الأساسي بالأسود والذهبي والأحمر، فيغطّي ثيم المناسبة
    if (black) { m = ""; el.dataset.black = "1"; } else delete el.dataset.black;
    if (m) el.dataset.mood = m; else delete el.dataset.mood;
    const meta = document.querySelector('meta[name="theme-color"]');
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (meta) meta.setAttribute("content", black ? "#050505" : m === "grief" ? "#123528" : m === "mawlid" ? (dark ? "#082e22" : "#0d4a35") : m === "joy" ? (dark ? "#a8730c" : "#f6b928") : "#0f3a2c");
    setMood(m);
  }, [today, settings.hijriOffset, tick, black]);
  if (mood !== "mawlid" || petals === "off") return null;
  return (
    <div className={`mawlid-petals${petals === "fade" ? " fading" : ""}`} aria-hidden>
      {PETALS.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ["--dx" as string]: `${p.drift * 60}px`, backgroundImage: `url(/mawlid/${p.white ? "petal-white" : "petal"}.svg)` }} />
      ))}
    </div>
  );
}
