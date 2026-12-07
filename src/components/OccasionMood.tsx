"use client";

import { useEffect } from "react";
import { useApp } from "./AppData";
import { upcoming } from "@/lib/occasions";

/** يغيّر ألوان التطبيق حسب مناسبة اليوم: وردي للمواليد والأعياد، أسود لأيام الوفاة والاستشهاد، والأخضر باقي الأيام */
export default function OccasionMood() {
  const { today, settings } = useApp();
  useEffect(() => {
    const todays = upcoming(today, settings.hijriOffset, 1).filter((o) => o.inDays === 0);
    const mood = todays.some((o) => o.type === "grief") ? "grief" : todays.some((o) => o.type === "joy" || o.type === "eid") ? "joy" : "";
    const el = document.documentElement;
    if (mood) el.dataset.mood = mood; else delete el.dataset.mood;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mood === "grief" ? "#121012" : mood === "joy" ? "#5b3442" : "#0f3a2c");
  }, [today, settings.hijriOffset]);
  return null;
}
