"use client";

import { useMemo, useState } from "react";
import { AmalCard } from "./AmaalToday";
import Link from "./Link";
import { addDays, fmtDay, fmtNum, fromKey } from "@/lib/dates";
import { HIJRI_MONTHS, TYPE_LABEL, hijriOf, upcoming, type OccasionType } from "@/lib/occasions";
import { amaalOf } from "@/lib/amaal";
import { forcedFor, forcedRaw, setForced, toggleForced } from "@/lib/black";

const WEEK = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const CELL: Record<OccasionType, string> = {
  joy: "bg-[#f7c948]/35 ring-1 ring-[#e0a800]/60",
  eid: "bg-[#f7c948]/55 ring-1 ring-[#e0a800]",
  grief: "bg-[#1b1b1b] text-[#e8e8e8]",
  night: "bg-[#7c6cf0]/15 ring-1 ring-[#7c6cf0]/40",
};

/** أول يوم في الشهر الهجري اللي فيه `day` */
const monthStart = (day: string, off: number) => addDays(day, 1 - hijriOf(day, off).d);

/** تقويم شهر هجري: المناسبات ملوّنة، والنجمة يعني فيه أعمال مستحَبّة، واضغط اليوم تشوف تفاصيله */
export default function HijriCalendar({ today, offset }: { today: string; offset: number }) {
  const [start, setStart] = useState(() => monthStart(today, offset));
  const [sel, setSel] = useState(today);

  const days = useMemo(() => {
    const out: string[] = [];
    const m = hijriOf(start, offset).m;
    for (let d = start; hijriOf(d, offset).m === m && out.length < 31; d = addDays(d, 1)) out.push(d);
    return out;
  }, [start, offset]);
  const info = useMemo(() => {
    const occ = upcoming(start, offset, days.length + 1);
    return days.map((d) => {
      const os = occ.filter((o) => o.day === d);
      const a = amaalOf(d, offset);
      const type: OccasionType | null = os.some((o) => o.type === "grief") ? "grief" : os.some((o) => o.type === "eid") ? "eid" : os.some((o) => o.type === "joy") ? "joy" : os.length ? "night" : null;
      // الأعمال بدون الجمعة الأسبوعية، عشان النجمة تكون للمناسبات الخاصة
      const special = [...a.night, ...a.day].filter((x) => !x.key.startsWith("jumua"));
      return { d, os, a, type, special: special.length > 0 };
    });
  }, [days, start, offset]);

  const h = hijriOf(start, offset);
  const lead = (fromKey(start).getDay() + 1) % 7; // السبت أول الأسبوع
  const s = info.find((x) => x.d === sel);
  const go = (n: number) => {
    const next = n > 0 ? addDays(start, days.length) : monthStart(addDays(start, -1), offset);
    setStart(next);
    setSel(today >= next && monthStart(today, offset) === next ? today : next);
  };

  return (
    <section className="card mt-6 p-4 sm:p-5" aria-label="التقويم الهجري">
      <div className="flex items-center justify-between gap-2">
        <button className="btn w-11 px-0" onClick={() => go(-1)} aria-label="الشهر السابق">→</button>
        <div className="text-center leading-tight">
          <b className="block font-serif text-2xl">{HIJRI_MONTHS[h.m - 1]} {h.y.toLocaleString("ar-SA", { useGrouping: false })}</b>
          <small className="text-mute">{fmtDay(start, { month: "long", year: "numeric" })}{days.length > 0 && fmtDay(days[days.length - 1], { month: "long" }) !== fmtDay(start, { month: "long" }) ? ` - ${fmtDay(days[days.length - 1], { month: "long" })}` : ""}</small>
        </div>
        <button className="btn w-11 px-0" onClick={() => go(1)} aria-label="الشهر التالي">←</button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {WEEK.map((w) => <small key={w} className="pb-1 text-[11px] text-mute">{w.replace("ال", "")}</small>)}
        {Array.from({ length: lead }, (_, i) => <span key={"e" + i} />)}
        {info.map((x, i) => (
          <button key={x.d} onClick={() => { setSel(x.d); const k = x.type === "grief" ? "g" : x.os.map(forcedFor).find((f) => f === "m"); if (k) toggleForced(k, "d:" + x.d); else if (forcedRaw()) setForced(null); }} aria-pressed={sel === x.d}
            aria-label={`${fmtNum(i + 1)} ${HIJRI_MONTHS[h.m - 1]}${x.os.length ? "، " + x.os.map((o) => o.title).join("، ") : ""}`}
            className={`relative grid aspect-square place-items-center rounded-xl text-center leading-none transition ${x.type ? CELL[x.type] : "bg-empty/50"} ${sel === x.d ? "outline outline-2 outline-offset-1 outline-ink" : ""} ${x.d === today ? "font-bold" : ""}`}>
            <span>
              <span className="block text-lg sm:text-xl">{fmtNum(i + 1)}</span>
              <span className="block text-[10px] opacity-70">{fmtNum(fromKey(x.d).getDate())}</span>
            </span>
            {x.special && <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#d9a77f,#8a5434)]" aria-hidden />}
            {x.d === today && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-current" aria-hidden />}
          </button>
        ))}
      </div>

      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute">
        <span><span className={`me-1 inline-block h-3 w-3 rounded align-middle ${CELL.joy}`} />مولد وفرح</span>
        <span><span className={`me-1 inline-block h-3 w-3 rounded align-middle ${CELL.grief}`} />وفاة وحزن</span>
        <span><span className={`me-1 inline-block h-3 w-3 rounded align-middle ${CELL.night}`} />ليلة ويوم</span>
        <span><span className="me-1 inline-block h-2 w-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#d9a77f,#8a5434)] align-middle" />فيه أعمال مستحَبّة</span>
      </p>

      <Link href="/book/amaal/" className="btn mt-4 w-full">📖 كتاب أعمال الشهور كاملًا (مفاتيح الجنان)</Link>

      {s && (
        <div className="mt-5 border-t border-line pt-4">
          <b className="font-serif text-xl">
            {fmtNum(hijriOf(s.d, offset).d)} {HIJRI_MONTHS[h.m - 1]} · {fmtDay(s.d, { weekday: "long", day: "numeric", month: "long" })}
            {s.d === today && <span className="ms-2 text-sm font-normal text-mute">(اليوم)</span>}
          </b>
          {s.os.map((o) => (
            <p key={o.title} className="mt-2"><span className="text-sm text-mute">{TYPE_LABEL[o.type]}: </span>{o.title}{o.note && <small className="text-mute"> · {o.note}</small>}</p>
          ))}
          {s.a.night.length + s.a.day.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[...s.a.night, ...s.a.day].map((a) => <AmalCard key={a.key + a.when} a={a} />)}
            </div>
          ) : !s.os.length && <p className="mt-2 text-sm text-mute">لا مناسبة ولا أعمال خاصة بهذا اليوم.</p>}
          {s.a.night.length > 0 && <p className="mt-2 text-xs text-mute">تبدأ الليلة من مغرب اليوم الذي قبله.</p>}
        </div>
      )}
    </section>
  );
}
