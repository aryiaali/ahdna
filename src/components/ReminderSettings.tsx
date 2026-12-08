"use client";

import { useEffect, useState } from "react";
import { useApp } from "./AppData";
import {
  DEFAULT_END, DEFAULT_START, buildIcs, disableOnThisDevice, enableOnThisDevice, hourLabel, loadReminder, localToken,
  pushSupport, updateHours, type PushSupport, type Reminder,
} from "@/lib/reminders";

const SUPPORT_MSG: Partial<Record<PushSupport, string>> = {
  "not-configured": "الإشعارات مو مفعّلة في إعدادات التطبيق للحين (مفتاح VAPID). تقدر تستخدم التقويم تحت.",
  "ios-install": "في الآيفون، الإشعارات تشتغل بس لما تضيف التطبيق للشاشة الرئيسية: زر المشاركة ← إضافة إلى الشاشة الرئيسية، وبعدها افتحه من الأيقونة.",
  unsupported: "هذا المتصفح ما يدعم الإشعارات. استخدم التقويم تحت.",
  denied: "الإشعارات مرفوضة لهذا الموقع. فعّلها من إعدادات المتصفح أو الجوال، أو استخدم التقويم تحت.",
};

const HOURS = Array.from({ length: 24 }, (_, h) => h);

export default function ReminderSettings() {
  const { me } = useApp();
  const [support, setSupport] = useState<PushSupport | null>(null);
  const [rem, setRem] = useState<Reminder | null | undefined>(undefined);
  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(DEFAULT_END);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    pushSupport().then(setSupport);
    loadReminder(me.id)
      .then((r) => { setRem(r); if (r) { setStart(r.start); setEnd(r.end); } })
      .catch(() => setRem(null));
  }, [me.id]);

  const token = typeof window !== "undefined" ? localToken() : null;
  const onHere = !!(rem?.enabled && token && rem.tokens.includes(token));
  const otherDevices = (rem?.tokens.length ?? 0) - (onHere ? 1 : 0);
  const times = end - start + 1;

  async function act(fn: () => Promise<void>, done: string) {
    setBusy(true); setMsg("");
    try {
      await fn();
      setRem(await loadReminder(me.id));
      setMsg(done);
    } catch (e) {
      setMsg((e as Error).message === "permission" ? "ما انعطى إذن الإشعارات" : "ما قدرنا نحفظ، حاول مرة ثانية");
      setSupport(await pushSupport());
    }
    setBusy(false);
  }

  function changeHours(s: number, e: number) {
    if (e < s) e = s;
    setStart(s); setEnd(e);
    if (rem) act(() => updateHours(me.id, s, e), "تم تغيير الوقت");
  }

  function downloadIcs() {
    const url = URL.createObjectURL(new Blob([buildIcs(start)], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "dua-al-ahd.ics" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  return (
    <section className="card grid gap-4 p-5">
      <div>
        <h2 className="font-serif text-2xl font-bold">تذكير دعاء العهد</h2>
        <p className="mt-1 text-sm text-mute">
          إشعار كل ساعة لين تسجّل إنك قرأت. أول ما تسجّل يوقف، ويوصل لمجموعتك إشعار إنك قرأت.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm">
          من الساعة
          <select className="input" value={start} disabled={busy} onChange={(e) => changeHours(Number(e.target.value), end)}>
            {HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          إلى الساعة
          <select className="input" value={end} disabled={busy} onChange={(e) => changeHours(start, Number(e.target.value))}>
            {HOURS.filter((h) => h >= start).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
        </label>
      </div>
      <p className="-mt-2 text-xs text-mute">
        حد أقصى {times.toLocaleString("ar-SA")} {times > 2 && times < 11 ? "تذكيرات" : "تذكير"} باليوم. كل تذكير يوصل خلال نص ساعة من وقته.
      </p>

      {support === null || rem === undefined ? (
        <p className="text-sm text-mute">لحظة…</p>
      ) : onHere ? (
        <div className="grid gap-2">
          <p className="rounded-xl bg-empty px-4 py-3 text-sm">مفعّل على هذا الجهاز ✓{otherDevices > 0 ? ` وعلى ${otherDevices.toLocaleString("ar-SA")} جهاز ثاني` : ""}</p>
          <button className="btn" disabled={busy} onClick={() => act(() => disableOnThisDevice(me.id), "تم إيقاف التذكير على هذا الجهاز")}>
            إيقاف على هذا الجهاز
          </button>
        </div>
      ) : support === "ok" ? (
        <button className="btn-solid" disabled={busy} onClick={() => act(() => enableOnThisDevice(me.id, start, end), "تم، بيوصلك التذكير كل يوم")}>
          {busy ? "لحظة…" : "فعّل التذكير على هذا الجهاز"}
        </button>
      ) : (
        <p className="rounded-xl bg-empty px-4 py-3 text-sm leading-relaxed">{SUPPORT_MSG[support]}</p>
      )}

      {msg && <p role="status" className="text-sm text-mute">{msg}</p>}

      <div className="border-t border-line pt-4">
        <p className="text-sm text-mute">أو أضف تذكير يومي لتقويم جوالك عند {hourLabel(start)}. يشتغل على أي جوال، بس مرة وحدة باليوم، ويذكّرك حتى لو قرأت.</p>
        <button className="btn mt-2 w-full" onClick={downloadIcs}>إضافة للتقويم</button>
      </div>
    </section>
  );
}
