"use client";
import { useEffect } from "react";

// التطبيق المثبّت على الشاشة الرئيسية (خصوصًا الآيباد) يظل مفتوح بالذاكرة
// ويعرض نسخة قديمة. نتأكد كل شوي إذا نزلت نسخة جديدة ونحدّث الصفحة.
export default function AutoUpdate() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    let busy = false;
    // رقم النسخة (buildId) مكتوب داخل الصفحة نفسها
    const idOf = (t: string) => t.match(/\\?"b\\?":\\?"([\w-]{8,})\\?"/)?.[1];
    const mine = idOf([...document.scripts].map((x) => x.textContent ?? "").join("\n"));
    const check = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const html = await (await fetch(location.pathname, { cache: "no-store" })).text();
        const latest = idOf(html);
        const stale = !!mine && !!latest && latest !== mine;
        const typing = document.activeElement?.matches("input, textarea, [contenteditable=true]");
        if (stale && !typing) location.reload();
      } catch { /* بدون نت: نجرب بعدين */ }
      busy = false;
    };
    const t = setTimeout(check, 4000);
    const iv = setInterval(check, 3 * 60 * 1000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => { clearTimeout(t); clearInterval(iv); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, []);
  return null;
}
