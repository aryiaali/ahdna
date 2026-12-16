"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { occasionNow } from "@/lib/occasions";
import { useForced } from "@/lib/black";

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
const PETALS_EVT = "ahdna:petals";
/** يرجّع الورد يتساقط دقيقة من جديد (مثلًا لما تطلع بطاقة التهنئة) */
export function restartPetals() {
  petalsUntil = Date.now() + 60_000;
  window.dispatchEvent(new Event(PETALS_EVT));
}
/** حالة الورد الحالية بدون ما نعيد تشغيله (لورد بطاقة التهنئة) */
export function usePetalsPhase() {
  const [phase, setPhase] = useState<"on" | "fade" | "off">("off");
  const [gen, setGen] = useState(0);
  useEffect(() => { const on = () => setGen((g) => g + 1); window.addEventListener(PETALS_EVT, on); return () => window.removeEventListener(PETALS_EVT, on); }, []);
  useEffect(() => {
    const left = petalsUntil - Date.now();
    if (left <= -3000) { setPhase("off"); return; }
    setPhase(left > 0 ? "on" : "fade");
    const a = setTimeout(() => setPhase("fade"), Math.max(0, left));
    const b = setTimeout(() => setPhase("off"), Math.max(0, left) + 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [gen]);
  return phase;
}
function usePetals(restart = false) {
  const [phase, setPhase] = useState<"on" | "fade" | "off">("on");
  const [gen, setGen] = useState(0);
  useEffect(() => { const on = () => { setPhase("on"); setGen((g) => g + 1); }; window.addEventListener(PETALS_EVT, on); return () => window.removeEventListener(PETALS_EVT, on); }, []);
  useEffect(() => {
    if (!petalsUntil || (restart && gen === 0)) petalsUntil = Date.now() + 60_000;
    const left = petalsUntil - Date.now();
    if (left <= -3000) { setPhase("off"); return; }
    const a = setTimeout(() => setPhase("fade"), Math.max(0, left));
    const b = setTimeout(() => setPhase("off"), Math.max(0, left) + 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [restart, gen]);
  return phase;
}

/** ألوان التطبيق: royal (الملكية، الأساسية) أو green (الأخضر الأصلي، اختياري من «حسابي»). للمعاينة: ?palette=green */
export const PALETTE_KEY = "ahdna:palette";
export const PALETTE_EVT = "ahdna:palette";
export function setPalette(p: "green" | "royal") {
  try { localStorage.setItem(PALETTE_KEY, p); } catch {}
  window.dispatchEvent(new Event(PALETTE_EVT));
}
export function usePalette() {
  const [p, setP] = useState("royal");
  useEffect(() => {
    const read = () => {
      try {
        const q = new URLSearchParams(location.search).get("palette");
        if (q === "royal" || q === "green") localStorage.setItem(PALETTE_KEY, q);
        setP(localStorage.getItem(PALETTE_KEY) ?? "royal");
      } catch {}
    };
    read();
    window.addEventListener(PALETTE_EVT, read);
    return () => window.removeEventListener(PALETTE_EVT, read);
  }, []);
  return p;
}

/** يغيّر ألوان التطبيق حسب المناسبة: ثيم المولد والوفاة من ليلة المناسبة ليومها، ذهبي للأعياد، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  const tick = useMinute();
  const [mood, setMood] = useState("");
  const forced = useForced();
  const black = forced.startsWith("g|");
  const palette = usePalette();
  useEffect(() => {
    const cur = occasionNow(today, settings.hijriOffset);
    let m: string = cur ? cur.kind : "";
    // للمعاينة: ?mood=mawlid أو joy أو grief
    try { const q = new URLSearchParams(location.search).get("mood"); if (q && ["mawlid", "joy", "grief", "none"].includes(q)) { sessionStorage.setItem("ahdna:mood", q); } const f = sessionStorage.getItem("ahdna:mood"); if (f) m = f === "none" ? "" : f; } catch {}
    const el = document.documentElement;
    // ثيم العزاء يلبس نفس التصميم الأساسي بالأسود والذهبي والأحمر، فيغطّي ثيم المناسبة
    if (black) { m = ""; el.dataset.black = "1"; } else delete el.dataset.black;
    // الضغط على مناسبة مولد يلبّس تصميم المولد
    if (forced.startsWith("m|")) m = "mawlid";
    if (m) el.dataset.mood = m; else delete el.dataset.mood;
    // الألوان الملكية (اختيارية من «حسابي»): تلبس بدل الأخضر بالأيام العادية بس، والمناسبات تبقى على ثيمها
    const royal = palette === "royal" && !m && !black;
    if (royal) el.dataset.royal = "1"; else delete el.dataset.royal;
    const meta = document.querySelector('meta[name="theme-color"]');
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    if (meta) meta.setAttribute("content", black ? "#050505" : royal ? "#2b0b0e" : m === "grief" ? "#123528" : m === "mawlid" ? (dark ? "#082e22" : "#0d4a35") : m === "joy" ? (dark ? "#a8730c" : "#f6b928") : "#0f3a2c");
    setMood(m);
  }, [today, settings.hijriOffset, tick, black, forced, palette]);
  if (mood !== "mawlid") return null;
  return <Petals key={forced} restart={forced.startsWith("m|")} />;
}

/** الورد: أول دقيقة من فتح التطبيق، أو أول دقيقة بعد الضغط على مناسبة مولد */
function Petals({ restart }: { restart: boolean }) {
  const petals = usePetals(restart);
  if (petals === "off") return null;
  return (
    <div className={`mawlid-petals${petals === "fade" ? " fading" : ""}`} aria-hidden>
      {PETALS.map((p, i) => (
        <span key={i} style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ["--dx" as string]: `${p.drift * 60}px`, backgroundImage: `url(/mawlid/${p.white ? "petal-white" : "petal"}.svg)` }} />
      ))}
    </div>
  );
}
