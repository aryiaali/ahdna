import { countOn, type ReadingIndex } from "./stats";
import type { Kind } from "./types";
import type { WirdDay } from "./wird";

/** نقاط المنافسة اليومية */
export const POINTS: Record<Kind, number> = { ashura: 10, layl: 10, ahd: 5, zahra: 3, riwaya: 2, amal: 5, tawassul: 50 };
/** كل ٥٠ ذكر من الورد = نقطة */
export const DHIKR_PER_POINT = 50;

export function dayScore(idx: ReadingIndex, wird: WirdDay[], uid: string, day: string) {
  let pts = 0;
  for (const k of Object.keys(POINTS) as Kind[]) pts += countOn(idx, uid, k, day) * POINTS[k];
  const w = wird.find((x) => x.uid === uid && x.day === day);
  const dhikr = w ? Object.values(w.counts).reduce((a, n) => a + (typeof n === "number" ? n : 0), 0) : 0;
  return pts + Math.floor(dhikr / DHIKR_PER_POINT);
}

/** الفايزين باليوم: أعلى نقاط (أكثر من واحد لو تعادل). فاضي إذا محد سوّى شي */
export function winners(idx: ReadingIndex, wird: WirdDay[], uids: string[], day: string) {
  const s = uids.map((u) => ({ u, p: dayScore(idx, wird, u, day) }));
  const top = Math.max(0, ...s.map((x) => x.p));
  return top > 0 ? s.filter((x) => x.p === top).map((x) => x.u) : [];
}
