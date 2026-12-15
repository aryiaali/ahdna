"use client";

import { useG } from "./useG";
import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";

/**
 * يتعامل مع الرجوع من الإشعار:
 *   ?confirm=ahd  الضغط على زر «قرأته ✓»: يسجّل القراءة مباشرة
 *   ?remind=ahd   الضغط على الإشعار نفسه: يعرض سؤال تأكيد إذا لسه ما سجّل
 */
export default function ConfirmFromNotification() {
  const G = useG();
  const { me, index, today, setCount } = useApp();
  const [mode, setMode] = useState<"ask" | "done" | null>(null);
  const read = countOn(index, me.id, "ahd", today) > 0;

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const confirm = q.get("confirm") === "ahd", remind = q.get("remind") === "ahd";
    if (!confirm && !remind) return;
    history.replaceState(null, "", location.pathname);
    if (confirm) {
      if (!read) setCount("ahd", today, 1);
      setMode("done");
    } else setMode(read ? "done" : "ask");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== "done") return;
    const t = setTimeout(() => setMode(null), 5000);
    return () => clearTimeout(t);
  }, [mode]);

  if (!mode) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-30 mx-auto max-w-md rounded-2xl border-2 border-ahd bg-card p-4 text-ink shadow-xl">
      {mode === "done" ? (
        <p className="font-serif text-xl">سُجِّل دعاء العهد اليوم ✓ تقبَّل الله</p>
      ) : (
        <>
          <p className="font-serif text-xl">{G("هل قرأتَ", "هل قرأتِ")} دعاء العهد اليوم؟</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-solid flex-1" onClick={async () => { await setCount("ahd", today, 1); setMode("done"); }}>نعم، قرأتُه ✓</button>
            <button className="btn" onClick={() => setMode(null)}>ليس بعد</button>
          </div>
        </>
      )}
    </div>
  );
}
