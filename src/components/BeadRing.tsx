"use client";

import { addDays, fmtNum } from "@/lib/dates";
import { countOn, type ReadingIndex } from "@/lib/stats";
import type { Kind } from "@/lib/types";

const N = 40, CX = 160, CY = 160, R = 128, r = 11;

/**
 * مسبحة الأربعين: كل خرزة يوم، نصفها الأيمن للشخص الأول والأيسر للثاني (أو كاملة إذا شخص واحد).
 * الرقم في الوسط = أيام قرأ فيها الجميع.
 */
export default function BeadRing({
  kind, color, start, today, index, memberIds, label,
}: {
  kind: Kind; color: string; start: string; today: string; index: ReadingIndex; memberIds: string[]; label: string;
}) {
  const [a, b] = memberIds;
  let together = 0;
  const beads = Array.from({ length: N }, (_, i) => {
    const day = addDays(start, i);
    const ang = -Math.PI / 2 - (i * 2 * Math.PI) / N; // عكس عقارب الساعة: يمين لليسار
    const x = CX + R * Math.cos(ang);
    const y = CY + R * Math.sin(ang);
    const hasA = a ? countOn(index, a, kind, day) > 0 : false;
    const hasB = b ? countOn(index, b, kind, day) > 0 : false;
    if (hasA && (hasB || !b)) together++;
    return { day, x, y, hasA, hasB, future: day > today, isToday: day === today };
  });

  return (
    <svg viewBox="0 0 320 320" className="mx-auto block aspect-square w-full max-w-[320px]" role="img" aria-label={`${label}: ${together} من ٤٠ يوماً مع بعض`}>
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--line)" strokeWidth={1} />
      {beads.map((bd) => {
        const top = `${bd.x.toFixed(1)} ${(bd.y - r).toFixed(1)}`;
        const bottom = `${bd.x.toFixed(1)} ${(bd.y + r).toFixed(1)}`;
        return (
          <g key={bd.day} opacity={bd.future ? 0.4 : 1}>
            <title>{bd.day}</title>
            <circle cx={bd.x} cy={bd.y} r={r} fill="var(--empty)" />
            {bd.hasA && (b ? <path d={`M${top}A${r} ${r} 0 0 1 ${bottom}Z`} fill={color} /> : <circle cx={bd.x} cy={bd.y} r={r} fill={color} />)}
            {bd.hasB && <path d={`M${top}A${r} ${r} 0 0 0 ${bottom}Z`} fill={color} opacity={0.6} />}
            {bd.isToday && <circle cx={bd.x} cy={bd.y} r={r + 4} fill="none" stroke="var(--ink)" strokeWidth={1.5} />}
          </g>
        );
      })}
      <text x={CX} y={CY + 4} textAnchor="middle" fontSize={64} fontWeight={600} fill="var(--ink)">{fmtNum(together)}</text>
      <text x={CX} y={CY + 40} textAnchor="middle" fontSize={15} fill="var(--mute)">{b ? "من ٤٠ يوماً مع بعض" : "من ٤٠ يوماً"}</text>
    </svg>
  );
}
