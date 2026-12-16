"use client";

import { useEffect, useState } from "react";

/** هل الألوان الملكية لابسة الحين؟ (OccasionMood يحط data-royal على <html>) — للصور اللي لها نسخة عاجية بدل الأخضر */
export function useRoyal() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setOn(el.dataset.royal === "1");
    read();
    const ob = new MutationObserver(read);
    ob.observe(el, { attributes: true, attributeFilter: ["data-royal"] });
    return () => ob.disconnect();
  }, []);
  return on;
}

/** مسار النسخة العاجية من الصورة (scripts/royal_recolor.py) */
export const royalSrc = (src: string, on: boolean) => {
  if (!on) return src;
  if (src.startsWith("/icons/")) return src.replace("/icons/", "/icons/royal/");
  if (src.startsWith("/lux/set/")) return src.replace("/lux/set/", "/lux/set-royal/");
  if (src === "/cloud/karam-tile.webp") return "/cloud/karam-tile-royal.webp";
  if (src === "/cloud/hero.webp" || src === "/cloud/corner.webp") return src.replace(".webp", "-royal.webp");
  if (src === "/gallery-icon.png") return "/gallery-icon-royal.png";
  return src;
};
