"use client";

import { royalSrc, useRoyal } from "@/lib/royal";
import { useState } from "react";
import { useApp } from "./AppData";
import { countOn } from "@/lib/stats";
import { fmtNum } from "@/lib/dates";
import Link from "./Link";
import { MAX_COUNT, type Kind } from "@/lib/types";
import { READ_SLUGS } from "@/lib/texts";
import { POINTS } from "@/lib/score";

export default function TodayCard({ kind, title, hint, color }: { kind: Kind; title: string; hint: string; color: string }) {
  const royal = useRoyal();
  const { me, index, today, setCount } = useApp();
  const n = countOn(index, me.id, kind, today);
  const [busy, setBusy] = useState(false);
  const set = async (v: number) => { setBusy(true); await setCount(kind, today, v); setBusy(false); };

  return (
    <div className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-4 transition" style={{ borderColor: n ? color : undefined, borderWidth: n ? 2 : 1 }}>
      <button
        onClick={() => set(n ? 0 : 1)}
        disabled={busy}
        aria-pressed={n > 0}
        className="flex min-h-16 flex-1 items-center gap-4 text-start"
      >
        <span className="relative shrink-0" aria-hidden>
          <img src={royalSrc(`/icons/${kind}.png`, royal)} alt="" className="h-16 w-16 rounded-2xl shadow-md" />
          <span
            className="absolute -bottom-1.5 -end-1.5 grid h-7 w-7 place-items-center rounded-full border-2 text-sm text-white transition"
            style={{ borderColor: n ? "white" : "var(--line)", background: n ? color : "var(--card)" }}
          >
            {n ? "✓" : ""}
          </span>
        </span>
        <span>
          <b className="block font-serif text-2xl leading-tight">{title}</b>
          <small className="text-mute">{n ? "تمّت، تقبَّل الله" : hint}</small>
          {!n && <small className="mt-0.5 block font-semibold" style={{ color }}>+{fmtNum(POINTS[kind])} {POINTS[kind] > 10 ? "نقطة" : "نقاط"}{kind === "zahra" ? " لكل تسبيحة" : ""}</small>}
        </span>
      </button>
      {((READ_SLUGS as readonly string[]).includes(kind) || kind === "zahra") && (
        <Link href={kind === "zahra" ? "/counter?tab=zahra" : `/read/${kind}`} className="grid h-11 shrink-0 place-items-center rounded-xl border px-3 text-sm font-medium" style={{ borderColor: color, color }} aria-label={`اقرأ ${title}`}>
          📖 اقرأ
        </Link>
      )}
      {n > 0 && MAX_COUNT[kind] > 1 && (
        <div className="flex basis-full items-center justify-end gap-1" aria-label="عدد المرات اليوم">
          <button className="btn h-9 min-h-9 w-9 px-0" onClick={() => set(n - 1)} disabled={busy} aria-label="إنقاص">−</button>
          <span className="w-7 text-center font-semibold tabular-nums">{fmtNum(n)}</span>
          <button className="btn h-9 min-h-9 w-9 px-0" onClick={() => set(n + 1)} disabled={busy || n >= MAX_COUNT[kind]} aria-label="زيادة">+</button>
        </div>
      )}
    </div>
  );
}
