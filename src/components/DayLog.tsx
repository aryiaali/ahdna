"use client";

import { useG } from "./useG";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "./AppData";
import Avatar, { displayName } from "./Avatar";
import Board from "./Board";
import GiftCloud from "./GiftCloud";
import { addDays, fmtDay, fmtHijri } from "@/lib/dates";
import { DEFAULT_END, DEFAULT_START, hourLabel, loadReminder } from "@/lib/reminders";
import { KINDS, type Kind, type Reading } from "@/lib/types";

const COLOR: Record<Kind, string> = { ashura: "var(--ashura)", ahd: "var(--ahd)", zahra: "var(--zahra)", layl: "var(--layl)", riwaya: "var(--ahd)", amal: "var(--layl)", tawassul: "var(--ahd)" };
const SHORT: Record<Kind, string> = { ashura: "الزيارة", ahd: "العهد", zahra: "التسبيحة", layl: "صلاة الليل", riwaya: "الروايات", amal: "أعمال اليوم", tawassul: "التوسل" };
const TICKS = [0, 3, 6, 9, 12, 15, 18, 21];

const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" });
const hourOf = (ms: number) => { const d = new Date(ms); return d.getHours() + d.getMinutes() / 60; };

export default function DayLog() {
  const G = useG();
  const { me, members, readings, today, settings } = useApp();
  const [day, setDay] = useState(today);
  const [win, setWin] = useState({ start: DEFAULT_START, end: DEFAULT_END });

  useEffect(() => { loadReminder(me.id).then((r) => r && setWin({ start: r.start, end: r.end })).catch(() => {}); }, [me.id]);

  // فهرس: day -> uid -> kind -> reading
  const byDay = useMemo(() => {
    const m = new Map<string, Map<string, Partial<Record<Kind, Reading>>>>();
    for (const r of readings) {
      if (!m.has(r.day)) m.set(r.day, new Map());
      const u = m.get(r.day)!;
      u.set(r.uid, { ...(u.get(r.uid) ?? {}), [r.kind]: r });
    }
    return m;
  }, [readings]);
  const get = (d: string, uid: string, k: Kind) => byDay.get(d)?.get(uid)?.[k];

  const isToday = day === today;
  const nowH = isToday ? hourOf(Date.now()) : null;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-[calc(24px+env(safe-area-inset-top))]">
      <h1 className="h2">الجدول</h1>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button className="btn w-11 px-0" onClick={() => setDay(addDays(day, -1))} aria-label="اليوم السابق">→</button>
        <div className="text-center leading-tight">
          <b className="block text-lg">{isToday ? "اليوم" : fmtDay(day, { weekday: "long", day: "numeric", month: "long" })}</b>
          <small className="text-mute">{fmtHijri(day, settings.hijriOffset)}</small>
        </div>
        <button className="btn w-11 px-0" onClick={() => setDay(addDays(day, 1))} disabled={isToday} aria-label="اليوم التالي">←</button>
      </div>

      <Board day={day} />

      <GiftCloud />

      <h2 className="mt-8 font-serif text-2xl font-bold">أوقات القراءة</h2>
      <section className="card mt-3 p-4 sm:p-5">
        {/* محور الساعات: من اليمين (منتصف الليل) لليسار */}
        <div className="relative ms-[112px] h-5 text-[11px] text-mute" aria-hidden>
          {TICKS.map((h) => (
            <span key={h} className="absolute -translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${(h / 24) * 100}%` }}>
              {(h % 12 || 12).toLocaleString("ar-SA")}{h < 12 ? "ص" : "م"}
            </span>
          ))}
        </div>

        <div className="mt-1 grid gap-3">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3">
              <div className="flex w-[100px] shrink-0 items-center gap-2">
                <Avatar p={m} size={30} />
                <span className="truncate text-sm">{displayName(m, me.id)}</span>
              </div>
              <div className="relative h-[86px] flex-1 rounded-xl bg-empty">
                <div className="absolute inset-y-0 rounded-xl bg-ahd/15" title="وقت التذكير"
                  style={{ insetInlineStart: `${(win.start / 24) * 100}%`, width: `${((win.end + 1 - win.start) / 24) * 100}%` }} />
                {TICKS.slice(1).map((h) => (
                  <span key={h} className="absolute inset-y-2 w-px bg-line" style={{ insetInlineStart: `${(h / 24) * 100}%` }} />
                ))}
                {nowH !== null && <span className="absolute inset-y-0 w-0.5 bg-ink/60" style={{ insetInlineStart: `${(nowH / 24) * 100}%` }} title="الآن" />}
                {KINDS.map(({ kind }, i) => {
                  const r = get(day, m.id, kind);
                  if (!r?.firstAt) return null;
                  return (
                    <span key={kind} className="absolute grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full text-[11px] font-bold text-white shadow rtl:translate-x-1/2"
                      style={{ insetInlineStart: `${(hourOf(r.firstAt) / 24) * 100}%`, top: 2 + i * 20, background: COLOR[kind] }}
                      title={`${SHORT[kind]} ${fmtTime(r.firstAt)}`}>
                      {r.count > 1 ? r.count.toLocaleString("ar-SA") : "✓"}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
          {KINDS.map(({ kind, title }) => (
            <span key={kind}><span className="me-1 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: COLOR[kind] }} />{title}</span>
          ))}
          <span><span className="me-1 inline-block h-2.5 w-4 rounded bg-ahd/25 align-middle" />وقت التذكير ({hourLabel(win.start)} إلى {hourLabel(win.end)})</span>
        </p>

        <ul className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
          {members.map((m) => (
            <li key={m.id}>
              <b>{displayName(m, me.id)}</b>
              <ul className="mt-1 grid gap-0.5 text-sm">
                {KINDS.map(({ kind, title }) => {
                  const r = get(day, m.id, kind);
                  return (
                    <li key={kind} className="flex justify-between gap-3">
                      <span className="text-mute">{title}</span>
                      <span className="font-medium tabular-nums" style={{ color: r ? COLOR[kind] : undefined }}>
                        {r ? `${r.firstAt ? fmtTime(r.firstAt) : "✓"}${r.count > 1 ? ` · ${r.count.toLocaleString("ar-SA")} مرات` : ""}` : "—"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="h2 mt-10">آخر أسبوعين</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line" tabIndex={0} role="region" aria-label="الجدول (يمكن تمريره أفقيًا)">
        <table className="w-full border-collapse bg-card text-center text-sm">
          <thead>
            <tr className="text-mute">
              <th className="px-3 py-2.5 text-start font-medium">اليوم</th>
              {members.map((m) => KINDS.map((k) => (
                <th key={m.id + k.kind} className="whitespace-nowrap px-3 py-2.5 font-medium">{displayName(m, me.id)} · {SHORT[k.kind]}</th>
              )))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 14 }, (_, i) => addDays(today, -i)).map((d, i) => (
              <tr key={d} onClick={() => { setDay(d); scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`cursor-pointer border-t border-line hover:bg-empty/60 ${d === day ? "bg-empty/60" : ""}`}>
                <td className="whitespace-nowrap px-3 py-2 text-start">{i === 0 ? "اليوم" : fmtDay(d)}</td>
                {members.map((m) => KINDS.map(({ kind }) => {
                  const r = get(d, m.id, kind);
                  return (
                    <td key={m.id + kind} className="whitespace-nowrap px-3 py-2 tabular-nums" style={{ color: r ? COLOR[kind] : "var(--mute)" }}>
                      {r ? (r.firstAt ? fmtTime(r.firstAt) : "✓") : "·"}
                    </td>
                  );
                }))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 pb-6 text-xs text-mute">{G("اضغط على أيِّ يوم لترى", "اضغطي على أيِّ يوم لتري")} جدوله في الأعلى. الوقت المكتوب هو وقت أول قراءة في اليوم.</p>
    </main>
  );
}
