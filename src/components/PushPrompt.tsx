"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { localToken, pushSupport, registerDevice, type PushSupport } from "@/lib/reminders";

/** زر تشغيل الإشعارات على هذا الجهاز (يختفي إذا مشغّلة) */
export default function PushPrompt() {
  const { me } = useApp();
  const [state, setState] = useState<PushSupport | "on" | "busy" | "err" | null>(null);
  useEffect(() => {
    pushSupport().then((s) => setState(s === "ok" && Notification.permission === "granted" && localToken() ? "on" : s), () => setState("unsupported"));
  }, []);
  if (!state || state === "on" || state === "unsupported" || state === "not-configured") return null;
  const turnOn = async () => {
    setState("busy");
    try { await registerDevice(me.id); setState("on"); } catch { setState(Notification.permission === "denied" ? "denied" : "err"); }
  };
  return (
    <div className="mb-4 rounded-2xl border border-ahd/40 bg-card p-4 text-sm">
      {state === "ios-install" ? (
        <p>🔔 عشان توصلك الإشعارات بالآيفون والآيباد: افتح الموقع من سفاري ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، وافتح التطبيق من الأيقونة.</p>
      ) : state === "denied" ? (
        <p>🔕 الإشعارات مقفلة لهالتطبيق. شغّلها من إعدادات الجهاز ← الإشعارات ← عهدنا.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex-1">🔔 شغّل الإشعارات عشان توصلك الرسائل والصور الجديدة حتى والتطبيق مسكّر.</p>
          <button onClick={turnOn} disabled={state === "busy"} className="rounded-full bg-band px-4 py-2 font-bold text-band-ink">{state === "busy" ? "لحظة…" : state === "err" ? "جرّب مرة ثانية" : "شغّل الإشعارات"}</button>
        </div>
      )}
    </div>
  );
}
