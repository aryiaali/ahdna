"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "./AppData";
import HijriCalendar from "./HijriCalendar";
import { EVT, blackOn, toggleBlack } from "@/lib/black";
import { fmtDay, fmtNum } from "@/lib/dates";
import { HIJRI_MONTHS, TYPE_LABEL, hijriLabel, hijriOf, upcoming, type DatedOccasion, type OccasionType } from "@/lib/occasions";

export const TYPE_COLOR: Record<OccasionType, string> = {
  eid: "var(--ahd)",
  joy: "var(--zahra)",
  grief: "var(--ashura)",
  night: "var(--mute)",
};

const FILTERS: { key: "all" | OccasionType; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "joy", label: "المواليد والأفراح" },
  { key: "grief", label: "الوفيات والأحزان" },
  { key: "eid", label: "الأعياد" },
  { key: "night", label: "ليالٍ وأيام" },
];

export const inDaysLabel = (n: number) =>
  n === 0 ? "اليوم" : n === 1 ? "غدًا" : n === 2 ? "بعد يومين" : n <= 10 ? `بعد ${fmtNum(n)} أيام` : `بعد ${fmtNum(n)} يوم`;

export default function Occasions() {
  const { settings, updateSettings, today } = useApp();
  const offset = settings.hijriOffset;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [saving, setSaving] = useState(false);
  const [black, setBlackId] = useState("");
  useEffect(() => { const on = () => setBlackId(blackOn()); on(); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);

  const list = useMemo(() => upcoming(today, offset, 365), [today, offset]);
  const shown = filter === "all" ? list : list.filter((o) => o.type === filter);
  const next = list.find((o) => o.inDays > 0) ?? list[0];
  const todays = list.filter((o) => o.inDays === 0);

  // نجمع حسب الشهر الهجري
  const groups: { key: string; title: string; items: DatedOccasion[] }[] = [];
  for (const o of shown) {
    const key = `${o.hijri.y}-${o.hijri.m}`;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) groups.push((g = { key, title: `${HIJRI_MONTHS[o.hijri.m - 1]} ${o.hijri.y.toLocaleString("ar-SA", { useGrouping: false })}`, items: [] }));
    g.items.push(o);
  }

  async function setOffset(v: number) {
    if (v < -2 || v > 2) return;
    setSaving(true);
    try { await updateSettings({ hijriOffset: v }); } catch {}
    setSaving(false);
  }

  return (
    <main>
      <header className="bg-band px-4 pb-8 pt-[calc(24px+env(safe-area-inset-top))] text-band-ink">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">المناسبات</h1>
          <p className="mt-2 text-sm text-band-mute">اليوم {hijriLabel(hijriOf(today, offset))}</p>

          {todays.length > 0 && (
            <div className="mt-5 grid gap-2">
              {todays.map((o) => (
                <p key={o.title} className="rounded-2xl border px-4 py-3 font-serif text-2xl" style={{ borderColor: TYPE_COLOR[o.type] }}>
                  اليوم: {o.title}
                </p>
              ))}
            </div>
          )}

          {next && next.inDays > 0 && (
            <div className="mt-5 flex items-center gap-5">
              <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full border-2 text-center leading-none" style={{ borderColor: TYPE_COLOR[next.type] }}>
                <span>
                  <b className="block text-4xl font-semibold">{fmtNum(next.inDays)}</b>
                  <small className="text-xs text-band-mute">يوم</small>
                </span>
              </div>
              <div>
                <small className="text-band-mute">المناسبة القادمة</small>
                <p className="font-serif text-2xl leading-snug">{next.title}</p>
                <small className="text-band-mute">{hijriLabel(next.hijri)} · {fmtDay(next.day, { weekday: "long", day: "numeric", month: "long" })}</small>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 pt-2">
        <HijriCalendar key={offset} today={today} offset={offset} />

        <h2 className="mt-8 font-serif text-3xl font-bold">كل المناسبات</h2>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="تصفية">
          {FILTERS.map((f) => (
            <button key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
              className={`btn shrink-0 rounded-full ${filter === f.key ? "border-ink bg-ink text-bg" : ""}`}>
              {f.label}
            </button>
          ))}
        </div>

        {groups.map((g) => (
          <section key={g.key} className="mt-7">
            <h2 className="font-serif text-2xl font-bold">{g.title}</h2>
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
              {g.items.map((o) => (
                <li key={o.title + o.day} className={`flex items-start gap-4 px-4 py-3 ${o.type === "grief" ? "cursor-pointer select-none transition" : ""} ${o.type === "grief" && black === "d:" + o.day ? "black-on" : ""}`}
                  {...(o.type === "grief" ? { role: "button", tabIndex: 0, "aria-pressed": black === "d:" + o.day, onClick: () => toggleBlack("d:" + o.day), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleBlack("d:" + o.day); } } } : {})}>
                  <div className="w-12 shrink-0 text-center leading-tight">
                    <b className="block text-2xl font-semibold" style={{ color: TYPE_COLOR[o.type] }}>{fmtNum(o.hijri.d)}</b>
                    <small className="text-xs text-mute">{HIJRI_MONTHS[o.hijri.m - 1].replace("شهر ", "")}</small>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium leading-snug">{o.title}</p>
                    <p className="mt-0.5 text-sm text-mute">
                      <span style={{ color: TYPE_COLOR[o.type] }}>{TYPE_LABEL[o.type]}</span>
                      {" · "}{fmtDay(o.day, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                      {o.note && <> · {o.note}</>}
                    </p>
                  </div>
                  <span className={`shrink-0 whitespace-nowrap text-sm ${o.inDays === 0 ? "font-semibold" : "text-mute"}`}>{inDaysLabel(o.inDays)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!groups.length && <p className="mt-8 text-center text-mute">لا توجد مناسبات من هذا النوع خلال السنة القادمة.</p>}

        <section className="card mt-8 grid gap-3 p-5">
          <h2 className="font-serif text-2xl font-bold">ضبط التاريخ الهجري</h2>
          <p className="text-sm text-mute">
            التواريخ محسوبة على تقويم أم القرى. وإذا اختلفت رؤية الهلال عندكم، فعدِّلها هنا لتتغيّر للمجموعة كلِّها.
          </p>
          <div className="flex items-center gap-3">
            <button className="btn w-11 px-0" onClick={() => setOffset(offset - 1)} disabled={saving || offset <= -2} aria-label="يوم أقل">−</button>
            <span className="min-w-40 text-center tabular-nums">
              {offset === 0 ? "مثل أم القرى" : offset < 0 ? `متأخِّر ${fmtNum(-offset)} يوم` : `متقدِّم ${fmtNum(offset)} يوم`}
            </span>
            <button className="btn w-11 px-0" onClick={() => setOffset(offset + 1)} disabled={saving || offset >= 2} aria-label="يوم أكثر">+</button>
          </div>
          <p className="text-sm text-mute">اليوم حسب هذا الضبط: {hijriLabel(hijriOf(today, offset))}</p>
        </section>

        <p className="mt-6 pb-8 text-xs leading-relaxed text-mute">
          التواريخ على المشهور عند الشيعة الإمامية، وفي بعضها أكثر من رواية، وهي مذكورة بجانبها.
        </p>
      </div>
    </main>
  );
}
