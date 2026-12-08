"use client";

import { useEffect } from "react";
import { useApp } from "./AppData";
import { upcoming } from "@/lib/occasions";

/** يغيّر ألوان التطبيق حسب مناسبة اليوم: ذهبي مشرق للمواليد والأعياد، أسود ورمادي لأيام الوفاة والاستشهاد، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  useEffect(() => {
    const todays = upcoming(today, settings.hijriOffset, 1).filter((o) => o.inDays === 0);
    const mood = todays.some((o) => o.type === "grief") ? "grief" : todays.some((o) => o.type === "joy" || o.type === "eid") ? "joy" : "";
    const el = document.documentElement;
    if (mood) el.dataset.mood = mood; else delete el.dataset.mood;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mood === "grief" ? "#000000" : mood === "joy" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "#a8730c" : "#f6b928") : "#0f3a2c");
  }, [today, settings.hijriOffset]);
  return null;
}
