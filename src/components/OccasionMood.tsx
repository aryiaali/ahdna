"use client";

import { useEffect } from "react";
import { useApp } from "./AppData";
import { upcoming } from "@/lib/occasions";

/** يغيّر ألوان التطبيق حسب مناسبة اليوم: ثيم المولد (أخضر زمردي وفوانيس وذهب) للمواليد، ذهبي مشرق للأعياد، أسود ورمادي لأيام الوفاة والاستشهاد، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  useEffect(() => {
    const todays = upcoming(today, settings.hijriOffset, 1).filter((o) => o.inDays === 0);
    const isMawlid = (t: string) => /ولادة|المولد/.test(t);
    let mood = todays.some((o) => o.type === "grief") ? "grief"
      : todays.some((o) => o.type === "joy" && isMawlid(o.title)) ? "mawlid"
      : todays.some((o) => o.type === "joy" || o.type === "eid") ? "joy" : "";
    // للمعاينة: ?mood=mawlid أو joy أو grief
    try { const q = new URLSearchParams(location.search).get("mood"); if (q && ["mawlid", "joy", "grief", "none"].includes(q)) { sessionStorage.setItem("ahdna:mood", q); } const f = sessionStorage.getItem("ahdna:mood"); if (f) mood = f === "none" ? "" : f; } catch {}
    const el = document.documentElement;
    if (mood) el.dataset.mood = mood; else delete el.dataset.mood;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mood === "grief" ? "#000000" : mood === "mawlid" ? "#0b4a3b" : mood === "joy" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "#a8730c" : "#f6b928") : "#0f3a2c");
  }, [today, settings.hijriOffset]);
  return null;
}
