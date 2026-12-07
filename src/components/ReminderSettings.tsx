"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import {
  DEFAULT_TIME, buildIcs, disableOnThisDevice, enableOnThisDevice, loadReminder, localToken, pushSupport, updateTime,
  type PushSupport, type Reminder,
} from "@/lib/reminders";

const SUPPORT_MSG: Partial<Record<PushSupport, string>> = {
  "not-configured": "الإشعارات مو مفعّلة في إعدادات التطبيق للحين (مفتاح VAPID). تقدر تستخدم التقويم تحت.",
  "ios-install": "في الآيفون، الإشعارات تشتغل بس لما تضيف التطبيق للشاشة الرئيسية: زر المشاركة ← إضافة إلى الشاشة الرئيسية، وبعدها افتحه من الأيقونة.",
  unsupported: "هذا المتصفح ما يدعم الإشعارات. استخدم التقويم تحت.",
  denied: "الإشعارات مرفوضة لهذا الموقع. فعّلها من إعدادات المتصفح أو الجوال، أو استخدم التقويم تحت.",
};

export default function ReminderSettings() {
  const { me } = useApp();
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [rem, setRem] = useState<Reminder | null | undefined>(undefined);
  const [time, setTime] = useState(DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    pushSupport().then(setSupport);
    loadReminder(me.id).then((r) => { setRem(r); if (r?.time) setTime(r.time); }).catch(() => setRem(null));
  }, [me.id]);

  const token = typeof window !== "undefined" ? localToken() : null;
  const onHere = !!(rem?.enabled && token && rem.tokens.includes(token));
  const otherDevices = (rem?.tokens.length ?? 0) - (onHere ? 1 : 0);

  async function act(fn: () => Promise<void>, done: string) {
    setBusy(true); setMsg("");
    try {
      await fn();
      setRem(await loadReminder(me.id));
      setMsg(done);
    } catch (e) {
      setMsg((e as Error).message === "permission"
        ? "ما انعطى إذن الإشعارات"
        : "ما قدرنا نفعّل الإشعارات على هذا الجهاز، حاول مرة ثانية");
      setSupport(await pushSupport());
    }
    setBusy(false);
  }

  function downloadIcs() {
    const url = URL.createObjectURL(new Blob([buildIcs(time)], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "dua-al-ahd.ics" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  return (
    <section className="card grid gap-4 p-5">
      <div>
        <h2 className="font-serif text-2xl font-bold">تذكير الصبح</h2>
        <p className="mt-1 text-sm text-mute">يوصلك إشعار بدعاء العهد كل صبح، وما يوصل إذا قد قرأته ذاك اليوم.</p>
      </div>

      <label className="flex items-center justify-between gap-3">
        <span>وقت التذكير</span>
        <input type="time" className="input w-36 text-center" dir="ltr" step={1800} value={time}
          onChange={(e) => setTime(e.target.value)}
          onBlur={() => { if (rem && time !== rem.time) act(() => updateTime(me.id, time), "تم تغيير الوقت"); }} />
      </label>
      <p className="-mt-2 text-xs text-mute">التذكير يوصل خلال نص ساعة من الوقت اللي تختاره.</p>

      {support === null || rem === undefined ? (
        <p className="text-sm text-mute">لحظة…</p>
      ) : support === "ok" || onHere ? (
        onHere ? (
          <div className="grid gap-2">
            <p className="rounded-xl bg-empty px-4 py-3 text-sm">مفعّل على هذا الجهاز ✓{otherDevices > 0 ? ` وعلى ${otherDevices} جهاز ثاني` : ""}</p>
            <button className="btn" disabled={busy} onClick={() => act(() => disableOnThisDevice(me.id), "تم إيقاف التذكير على هذا الجهاز")}>
              إيقاف على هذا الجهاز
            </button>
          </div>
        ) : (
          <button className="btn-solid" disabled={busy} onClick={() => act(() => enableOnThisDevice(me.id, time), "تم، بيوصلك التذكير كل صبح")}>
            {busy ? "لحظة…" : "فعّل التذكير على هذا الجهاز"}
          </button>
        )
      ) : (
        <p className="rounded-xl bg-empty px-4 py-3 text-sm leading-relaxed">{SUPPORT_MSG[support]}</p>
      )}

      {msg && <p role="status" className="text-sm text-mute">{msg}</p>}

      <div className="border-t border-line pt-4">
        <p className="text-sm text-mute">أو أضف تذكير يومي لتقويم جوالك (يشتغل على أي جوال، بس يذكّرك حتى لو قرأت):</p>
        <button className="btn mt-2 w-full" onClick={downloadIcs}>إضافة للتقويم</button>
      </div>
    </section>
  );
}
